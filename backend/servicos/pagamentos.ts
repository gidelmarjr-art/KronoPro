import "server-only";
import type { PoolClient } from "pg";
import { Falha } from "../seguranca/seguranca";
import { PIX_MINUTOS } from "./contas";
import * as meio from "./meio-pagamento";

/** O dinheiro de cada pedido: cobrar e devolver. Quem fala com o banco é `meio-pagamento`. Quem chama já travou o pedido. */
type DoPedido = { id: string; protocolo: string; total_centavos: number };
const virar = (c: PoolClient, id: string, situacao: string) => c.query("UPDATE cobrancas SET situacao=$2, atualizada_em=clock_timestamp() WHERE id=$1", [id, situacao]);

export async function novaDeCartao(c: PoolClient, p: DoPedido) {
  return (await c.query("INSERT INTO cobrancas (pedido_id, tipo, valor_centavos) VALUES ($1,'cartao',$2) RETURNING id", [p.id, p.total_centavos])).rows[0].id as string;
}
/** Um código novo. O anterior deixa de valer, e nenhum passa do tempo em que o pedido espera. */
export async function gerarPix(c: PoolClient, p: DoPedido) {
  await c.query("UPDATE cobrancas SET situacao='vencida', atualizada_em=clock_timestamp() WHERE pedido_id=$1 AND situacao='pendente'", [p.id]);
  const { id } = (await c.query(
    `INSERT INTO cobrancas (pedido_id, tipo, valor_centavos, vence_em)
     SELECT id, 'pix', total_centavos, LEAST(now() + make_interval(mins => $2), reserva_ate) FROM pedidos WHERE id=$1 RETURNING id`, [p.id, PIX_MINUTOS])).rows[0];
  await c.query("UPDATE cobrancas SET codigo=$2 WHERE id=$1", [id, await meio.criarPix(id, p.total_centavos, p.protocolo)]);
}
/** Estorna o que foi pago e encerra o que estava aberto. Verdadeiro se havia dinheiro para voltar. */
export async function devolverTudo(c: PoolClient, pedido: string) {
  let voltou = false;
  for (const x of (await c.query("SELECT id, situacao, valor_centavos FROM cobrancas WHERE pedido_id=$1 AND situacao IN ('aprovada','pendente')", [pedido])).rows) {
    if (x.situacao === "aprovada") { await meio.devolver(x.id, x.valor_centavos); voltou = true; }
    await virar(c, x.id, x.situacao === "aprovada" ? "devolvida" : "vencida");
  }
  return voltou;
}
/**
 * O que o banco respondeu, na hora (cartão) ou depois, por aviso (Pix). Chegar duas vezes não muda nada.
 * Devolve o que o pedido deve fazer com isso.
 */
export async function anotarResultado(c: PoolClient, cobranca: string, esperando: boolean, aprovada: boolean): Promise<"pago" | "recusado" | null> {
  const x = (await c.query("SELECT tipo, situacao, valor_centavos FROM cobrancas WHERE id=$1 FOR UPDATE", [cobranca])).rows[0];
  if (!["pendente", "vencida"].includes(x.situacao)) return null;
  if (!aprovada) { await virar(c, cobranca, "recusada"); return x.tipo === "cartao" && esperando ? "recusado" : null; }
  await virar(c, cobranca, "aprovada");
  if (esperando) return "pago";
  // caiu tarde demais, com o pedido já cancelado, ou foi pago duas vezes: o dinheiro volta
  await meio.devolver(cobranca, x.valor_centavos);
  await virar(c, cobranca, "devolvida");
  return null;
}
/** Mesma recusa nos dois casos: não há cartão aprovado para contar a quem tenta adivinhar. */
export const recusado = () => new Falha(402, "O banco não aprovou este cartão.", { motivo: "cartao" });
