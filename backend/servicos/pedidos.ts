import "server-only";
import type { PoolClient } from "pg";
import { pool, transacao } from "../banco/conexao";
import { TRANSICOES, type NovoPedido, type StatusPedido } from "../seguranca/esquemas";
import { assinado, Falha, novoProtocolo } from "../seguranca/seguranca";
import { contas, parcelas, reais, RESERVA_MINUTOS, TESTE } from "./contas";
import { acharCupom, devolverCupom, exigirMinimo, usarCupom } from "./cupons";
import { escolher, type Escolhida } from "./entrega";
import * as meio from "./meio-pagamento";
import { anotarResultado, devolverTudo, gerarPix, novaDeCartao, recusado } from "./pagamentos";

type Motivo = "pix_vencido" | "cliente" | "loja" | "cartao_recusado";
type Travado = { id: string; protocolo: string; status: StatusPedido; total_centavos: number; cupom: string | null; pagamento_tipo: string | null; pagamento_situacao: string | null; entrega_local: boolean | null; venceu: boolean };
const TRAVAR = "SELECT id, protocolo, status, total_centavos, cupom, pagamento_tipo, pagamento_situacao, entrega_local, COALESCE(reserva_ate <= now(), false) AS venceu FROM pedidos";

/** A chave que abre um pedido só. Não fica gravada: confere-se pela assinatura. O navegador de quem comprou guarda. */
export const chaveDoPedido = (protocolo: string) => assinado("pedido", protocolo).slice(0, 32);

const auditar = (c: PoolClient, acao: string, meta: Record<string, unknown>, ip: string | null = null) => c.query("INSERT INTO audit_logs (acao, ip_hash, metadata_json) VALUES ($1,$2,$3)", [acao, ip, meta]);

/** Muda a etapa do pedido e escreve a hora no histórico. */
async function anotar(c: PoolClient, p: Travado, para: StatusPedido) {
  await c.query("UPDATE pedidos SET status=$2, atualizado_em=now(), reserva_ate=NULL WHERE id=$1", [p.id, para]);
  await c.query("INSERT INTO historico_pedido (pedido_id, status) VALUES ($1,$2) ON CONFLICT DO NOTHING", [p.id, para]);
}

/** O dinheiro, o uso do cupom e o pedido voltam atrás na mesma transação. */
async function cancelar(c: PoolClient, p: Travado, motivo: Motivo, ip: string | null = null) {
  const voltou = await devolverTudo(c, p.id);
  if (p.cupom) await devolverCupom(c, p.cupom);
  await c.query("UPDATE pedidos SET motivo=$2, pagamento_situacao = CASE WHEN pagamento_tipo IS NOT NULL THEN $3 END WHERE id=$1", [p.id, motivo, voltou ? "devolvido" : "cancelado"]);
  await anotar(c, p, "cancelado");
  await auditar(c, "pedido_status", { id: p.id, de: p.status, para: "cancelado" }, ip);
}

/** Pedido que esperou demais pelo pagamento é cancelado. Um por vez, cada um com a sua transação. Roda quando alguém compra, olha o pedido ou abre o painel. */
export async function vencerReservas() {
  const vencidos = (await pool.query("SELECT id FROM pedidos WHERE reserva_ate <= now() LIMIT 50")).rows;
  for (const { id } of vencidos)
    await transacao(async (c) => {
      const p = (await c.query<Travado>(`${TRAVAR} WHERE id=$1 AND reserva_ate <= now() FOR UPDATE SKIP LOCKED`, [id])).rows[0];
      if (p) await cancelar(c, p, p.pagamento_tipo === "cartao" ? "cartao_recusado" : "pix_vencido");
    });
}

function textoDoPagamento(p: NovoPedido["pagamento"], total: number) {
  if (p.tipo === "pix") return "Pix";
  if (p.tipo === "cartao") {
    const { bandeira, final } = meio.lerToken(p.token), x = parcelas(total).find((o) => o.n === p.parcelas);
    if (!x) throw new Falha(409, "Esse número de parcelas não vale para este total.", { motivo: "preco" });
    return `${bandeira} com final ${final}, ${x.n > 1 ? `${x.n} vezes de ${reais(x.valor)}` : "à vista"}`;
  }
  if (p.modo === "maquininha") return "Cartão na maquininha, na entrega";
  if (p.troco_centavos > 0 && p.troco_centavos < total) throw new Falha(409, `O pedido é de ${reais(total)}. O troco precisa ser para um valor maior.`, { motivo: "preco" });
  return `Dinheiro na entrega, ${p.troco_centavos > total ? `troco para ${reais(p.troco_centavos)}` : "sem troco"}`;
}

async function registrar(c: PoolClient, d: NovoPedido, ip: string) {
  const entrega = escolher(d.endereco.cep, d.entrega.metodo, d.entrega.dia, new Date());
  if (typeof entrega === "string") throw new Falha(409, entrega, { motivo: "entrega" });
  const tipo = d.pagamento.tipo;
  if (tipo === "entrega" && !entrega.local) throw new Falha(409, "Pagar na entrega só vale na Grande São Paulo.", { motivo: "entrega" });

  // preço sempre do banco: o navegador manda só o que foi escolhido. O total que ele viu serve para avisar se mudou
  const ms = (await c.query("SELECT id, slug, cores, preco_base_centavos FROM modelos WHERE ativo AND slug = ANY($1)", [d.itens.map((i) => i.modelo)])).rows;
  const ps = (await c.query("SELECT slug, acrescimo_centavos FROM pulseiras WHERE slug = ANY($1)", [d.itens.map((i) => i.pulseira)])).rows;
  const itens = d.itens.map((i) => {
    const m = ms.find((x) => x.slug === i.modelo), p = ps.find((x) => x.slug === i.pulseira);
    if (!m || !p || !m.cores.includes(i.cor)) throw new Falha(422, "Um dos itens não está mais disponível. Revise o carrinho.", { motivo: "itens" });
    return { ...i, id: m.id as number, unit: (m.preco_base_centavos + p.acrescimo_centavos) as number };
  });
  const sub = itens.reduce((s, i) => s + i.unit * i.quantidade, 0), cupom = d.cupom ? await acharCupom(c, d.cupom, true) : null;
  if (cupom) exigirMinimo(cupom, sub);
  const k = contas(sub, entrega.preco_centavos, cupom);
  if (k.total !== d.total_visto_centavos) throw new Falha(409, `O preço mudou enquanto você comprava. O total agora é ${reais(k.total)}. Confira antes de pagar.`, { motivo: "preco" });
  const texto = textoDoPagamento(d.pagamento, k.total), status: StatusPedido = tipo === "entrega" ? "recebido" : "aguardando_pagamento";
  if (cupom) await usarCupom(c, cupom.codigo);

  const q = d.cliente, e = d.endereco, x: Escolhida = entrega;
  const campos = {
    protocolo: novoProtocolo("P"), chave_envio: d.chave_envio, status, pulso: d.pulso,
    cliente_nome: q.nome, email: q.email, telefone: q.telefone, cpf: q.cpf,
    cep: e.cep, rua: e.rua, numero: e.numero, complemento: e.complemento, bairro: e.bairro, cidade: e.cidade, uf: e.uf, referencia: e.referencia, recado: d.recado,
    entrega_local: x.local, entrega_metodo: x.metodo, entrega_nome: x.nome, entrega_chega: x.chega, entrega_dia: x.dia,
    sub_centavos: k.sub, desconto_centavos: k.desconto, frete_centavos: k.frete, total_centavos: k.total, cupom: k.cupom,
    pagamento_tipo: tipo, pagamento_texto: texto, pagamento_situacao: tipo === "entrega" ? "na_entrega" : "pendente",
    reserva_ate: tipo === "entrega" ? null : new Date(Date.now() + RESERVA_MINUTOS * 6e4),
  }, nomes = Object.keys(campos);
  const p = (await c.query<Travado>(`INSERT INTO pedidos (${nomes.join(",")}) VALUES (${nomes.map((_, i) => `$${i + 1}`).join(",")}) RETURNING id, protocolo, total_centavos`, Object.values(campos))).rows[0];
  for (const i of itens)
    await c.query("INSERT INTO itens_pedido (pedido_id, modelo_id, cor, pulseira_slug, quantidade, preco_unitario_centavos) VALUES ($1,$2,$3,$4,$5,$6)", [p.id, i.id, i.cor, i.pulseira, i.quantidade, i.unit]);
  await c.query("INSERT INTO historico_pedido (pedido_id, status) VALUES ($1,$2)", [p.id, status]);
  await auditar(c, "pedido_criado", { id: p.id, total: k.total }, ip);
  if (tipo === "pix") await gerarPix(c, p);
  return { protocolo: p.protocolo, cobranca: tipo === "cartao" ? await novaDeCartao(c, p) : null, total: k.total };
}

/** O pedido que já nasceu desta tentativa de compra, se houver. */
async function daChave(chave: string) {
  const p = (await pool.query("SELECT protocolo, motivo FROM pedidos WHERE chave_envio=$1", [chave])).rows[0];
  if (p?.motivo === "cartao_recusado") throw recusado();
  return p?.protocolo as string | undefined;
}

/** Grava o pedido e só então cobra: o banco nunca recebe por um pedido que não existe. */
export async function fechar(d: NovoPedido, ip: string): Promise<{ protocolo: string; novo: boolean }> {
  const ja = await daChave(d.chave_envio);
  if (ja) return { protocolo: ja, novo: false };
  await vencerReservas();
  let r: Awaited<ReturnType<typeof registrar>>;
  try { r = await transacao((c) => registrar(c, d, ip)); }
  catch (e) {
    // o mesmo clique pode ter chegado duas vezes ao mesmo tempo, e o outro levado o último cupom
    const outro = e instanceof Falha || (e as { code?: string }).code === "23505" ? await daChave(d.chave_envio) : undefined;
    if (outro) return { protocolo: outro, novo: false };
    throw e;
  }
  if (r.cobranca && d.pagamento.tipo === "cartao") {
    const aprovada = await meio.cobrarCartao(r.cobranca, r.total, meio.lerToken(d.pagamento.token), d.pagamento.parcelas);
    await resultado(r.cobranca, aprovada, ip);
    if (!aprovada) throw recusado();
  }
  return { protocolo: r.protocolo, novo: true };
}

/** O banco respondeu a uma cobrança. Cobrança que não é nossa não faz nada. */
export async function resultado(cobranca: string, aprovada: boolean, ip: string | null = null) {
  await transacao(async (c) => {
    const p = (await c.query<Travado>(`${TRAVAR} WHERE id=(SELECT pedido_id FROM cobrancas WHERE id=$1) FOR UPDATE`, [cobranca])).rows[0];
    if (!p) return;
    const r = await anotarResultado(c, cobranca, p.status === "aguardando_pagamento", aprovada);
    if (r === "recusado") { await cancelar(c, p, "cartao_recusado", ip); await auditar(c, "cartao_recusado", { id: p.id }, ip); }
    if (r === "pago") {
      await c.query("UPDATE pedidos SET pagamento_situacao='pago', pago_em=now() WHERE id=$1", [p.id]);
      await anotar(c, p, "recebido");
      await auditar(c, "pedido_pago", { id: p.id }, ip);
    }
  });
}

const travar = async (c: PoolClient, coluna: "id" | "protocolo", v: string) => {
  const p = (await c.query<Travado>(`${TRAVAR} WHERE ${coluna}=$1 FOR UPDATE`, [v])).rows[0];
  if (!p) throw new Falha(404, "Não achamos esse pedido. Confira o código.");
  return p;
};
const podeCancelar = (s: StatusPedido) => s === "aguardando_pagamento" || s === "recebido";

export const cancelarPeloCliente = (protocolo: string, ip: string) => transacao(async (c) => {
  const p = await travar(c, "protocolo", protocolo);
  if (!podeCancelar(p.status)) throw new Falha(409, "O relógio já entrou na montagem. Fale com a loja para desistir da compra.");
  await cancelar(c, p, "cliente", ip);
});

/** O código venceu, mas o pedido ainda espera: gera outro. */
export async function outroPix(protocolo: string) {
  const venceu = await transacao(async (c) => {
    const p = await travar(c, "protocolo", protocolo);
    if (p.status !== "aguardando_pagamento" || p.pagamento_tipo !== "pix") throw new Falha(409, "Este pedido não espera mais um Pix.");
    if (p.venceu) { await cancelar(c, p, "pix_vencido"); return true; }
    await gerarPix(c, p);
  });
  if (venceu) throw new Falha(409, "O tempo para pagar acabou, e o pedido foi cancelado. Nada foi cobrado.");
}

/** A equipe anda com o pedido, um passo por vez. */
export const mudar = (id: string, para: StatusPedido, rastreio: string | null, ip: string) => transacao(async (c) => {
  const p = await travar(c, "id", id);
  if (!(TRANSICOES.pedido[p.status] as readonly string[]).includes(para)) throw new Falha(409, "Esse pedido já mudou de etapa. Atualize a lista.");
  if (para === "cancelado") return cancelar(c, p, "loja", ip);
  if (para === "enviado" && rastreio) await c.query("UPDATE pedidos SET rastreio=$2 WHERE id=$1", [p.id, rastreio]);
  if (para === "entregue" && p.pagamento_situacao === "na_entrega") await c.query("UPDATE pedidos SET pagamento_situacao='pago', pago_em=now() WHERE id=$1", [p.id]);
  await anotar(c, p, para);
  await auditar(c, "pedido_status", { id: p.id, de: p.status, para }, ip);
});

export const ITENS = `(SELECT json_agg(json_build_object('slug', m.slug, 'modelo', m.nome, 'cor', i.cor, 'material', l.slug, 'pulseira', l.nome, 'quantidade', i.quantidade, 'unitario_centavos', i.preco_unitario_centavos) ORDER BY i.id)
  FROM itens_pedido i JOIN modelos m ON m.id=i.modelo_id JOIN pulseiras l ON l.slug=i.pulseira_slug WHERE i.pedido_id=p.id) AS itens`;
export const HISTORICO = "(SELECT json_agg(json_build_object('status', h.status, 'em', h.em) ORDER BY h.em, h.status) FROM historico_pedido h WHERE h.pedido_id=p.id) AS historico";

/** O pedido inteiro, para quem comprou. O CPF e o telefone ficam de fora: a página não precisa deles. */
export async function ver(protocolo: string) {
  const ler = async () => (await pool.query(
    `SELECT p.*, p.entrega_dia::text AS dia, COALESCE(p.reserva_ate <= now(), false) AS venceu, ${ITENS}, ${HISTORICO},
       (SELECT json_build_object('codigo', x.codigo, 'segundos', GREATEST(0, ceil(extract(epoch FROM x.vence_em - now())))) FROM cobrancas x WHERE x.pedido_id=p.id AND x.tipo='pix' ORDER BY x.criada_em DESC LIMIT 1) AS pix
     FROM pedidos p WHERE p.protocolo=$1 AND p.pagamento_tipo IS NOT NULL`, [protocolo])).rows[0];
  let p = await ler();
  if (p?.venceu) { await vencerReservas(); p = await ler(); }
  if (!p) throw new Falha(404, "Não achamos esse pedido. Confira o código.");
  return {
    codigo: p.protocolo as string, chave: chaveDoPedido(p.protocolo), status: p.status as StatusPedido, motivo: p.motivo as Motivo | null,
    nome: p.cliente_nome as string, email: p.email as string, pulso: p.pulso as string, recado: p.recado as string,
    endereco: { cep: p.cep, rua: p.rua, numero: p.numero, complemento: p.complemento, bairro: p.bairro, cidade: p.cidade, uf: p.uf, referencia: p.referencia } as Record<"cep" | "rua" | "numero" | "complemento" | "bairro" | "cidade" | "uf" | "referencia", string>,
    entrega: { local: p.entrega_local as boolean, metodo: p.entrega_metodo as string, nome: p.entrega_nome as string, chega: p.entrega_chega as string, dia: p.dia as string, rastreio: p.rastreio as string | null },
    pagamento: { tipo: p.pagamento_tipo as "pix" | "cartao" | "entrega", texto: p.pagamento_texto as string, situacao: p.pagamento_situacao as "pendente" | "pago" | "na_entrega" | "devolvido" | "cancelado",
      pix: p.status === "aguardando_pagamento" ? p.pix as { codigo: string; segundos: number } | null : null },
    contas: { sub: p.sub_centavos, desconto: p.desconto_centavos, frete: p.frete_centavos, total: p.total_centavos, cupom: p.cupom } as { sub: number; desconto: number; frete: number; total: number; cupom: string | null },
    itens: p.itens as { slug: string; modelo: string; cor: string; material: string; pulseira: string; quantidade: number; unitario_centavos: number }[],
    historico: p.historico as { status: StatusPedido; em: string }[],
    pode_cancelar: podeCancelar(p.status), teste: TESTE,
  };
}
export type PedidoDoCliente = Awaited<ReturnType<typeof ver>>;

/** Para quem perdeu o link: o código e o e-mail da compra, juntos, abrem o pedido. */
export const combina = async (protocolo: string, email: string) => !!(await pool.query("SELECT 1 FROM pedidos WHERE protocolo=$1 AND lower(email)=lower($2) AND email <> ''", [protocolo, email])).rowCount;

/** Simula o banco do Pix: devolve a cobrança que o aviso vai confirmar. */
export const pixAberto = async (protocolo: string) => (await pool.query("SELECT x.id FROM cobrancas x JOIN pedidos p ON p.id=x.pedido_id WHERE p.protocolo=$1 AND p.status='aguardando_pagamento' AND x.tipo='pix' ORDER BY x.criada_em DESC LIMIT 1", [protocolo])).rows[0]?.id as string | undefined;

/** O que a página de privacidade promete: dado pessoal não fica aqui para sempre. O que foi vendido, quanto e quando continua, para as contas da loja. */
export const APAGADO = "Cliente removido";
export const limpar = () => pool.query(
  `UPDATE pedidos SET cliente_nome=$1, cliente_contato=NULL, email=LEFT(email,0), telefone=LEFT(telefone,0), cpf=LEFT(cpf,0), rua=LEFT(rua,0), numero=LEFT(numero,0),
     complemento=LEFT(complemento,0), bairro=LEFT(bairro,0), referencia=LEFT(referencia,0), recado=LEFT(recado,0)
   WHERE cliente_nome <> $1 AND (status='cancelado' AND atualizado_em < now() - interval '90 days' OR status='entregue' AND atualizado_em < now() - interval '5 years 1 day')`, [APAGADO]);
