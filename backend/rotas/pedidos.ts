import { after, NextResponse } from "next/server";
import { z } from "zod";
import { CODIGO_PEDIDO, esquemaPedido, primeiroErro } from "../seguranca/esquemas";
import { auditar, confere, Falha, ipHash, lerJson, limitar, limiteDeErros, rota } from "../seguranca/seguranca";
import { assinarAviso } from "../servicos/meio-pagamento";
import { cancelarPeloCliente, chaveDoPedido, combina, fechar, limpar, outroPix, pixAberto, ver } from "../servicos/pedidos";
import { esquecerPrecos } from "../servicos/precos";
import { receber } from "./pagamentos";

// quem testa cartão roubado tenta muitos em sequência
const CARTOES = limiteDeErros("cartoes", 6, 900, "Muitos cartões recusados. Espere 15 minutos ou pague com Pix.");
const CHUTES = limiteDeErros("chutes", 15, 600, "Muitas tentativas. Espere alguns minutos e tente de novo.");

export const criar = rota(async (req) => {
  await limitar(req, "pedir", 20, 600);
  const v = esquemaPedido.safeParse(await lerJson(req, 16_384));
  if (!v.success) {
    const { campo, erro } = primeiroErro(v.error);
    await auditar("pedido_invalido", req, { campo });
    throw new Falha(400, erro, { campo, motivo: "dados" });
  }
  const cartao = v.data.pagamento.tipo === "cartao";
  if (cartao) await CARTOES.conferir(req);
  try {
    const r = await fechar(v.data, ipHash(req));
    after(() => limpar().catch((e) => console.error("limpeza falhou", e.message)));
    return NextResponse.json(await ver(r.protocolo), { status: r.novo ? 201 : 200 });
  } catch (e) {
    if (e instanceof Falha) {
      if (e.status === 402 || cartao && e.status === 400) await CARTOES.contar(req);
      if (e.extra.motivo === "preco" || e.extra.motivo === "itens") esquecerPrecos();
    }
    throw e;
  }
});

type Ctx = { params: Promise<{ id: string }> };
/** Abre para quem tem a chave do pedido, que só o navegador de quem comprou guarda. O código sozinho não basta. */
const doDono = (fazer?: (codigo: string, req: Request) => Promise<unknown>) => rota(async (req, { params }: Ctx) => {
  const codigo = (await params).id.toUpperCase();
  if (!CODIGO_PEDIDO.test(codigo) || !confere(chaveDoPedido(codigo), (req.headers.get("authorization") ?? "").replace(/^Bearer /, ""))) throw new Falha(401, "Abra o pedido pelo código e pelo e-mail da compra.");
  await fazer?.(codigo, req);
  return NextResponse.json(await ver(codigo));
});
export const abrir = doDono();
export const pix = doDono(async (codigo, req) => { await limitar(req, "pix", 20, 600); await outroPix(codigo); });
export const cancelar = doDono((codigo, req) => cancelarPeloCliente(codigo, ipHash(req)));
/** Faz o papel do banco: monta o aviso assinado e entrega na mesma porta em que o de verdade chegaria. */
export const simular = doDono(async (codigo) => {
  const cobranca = await pixAberto(codigo);
  if (!cobranca) throw new Falha(409, "Este pedido não espera mais um Pix.");
  const corpo = JSON.stringify({ cobranca, situacao: "aprovada" });
  await receber(corpo, assinarAviso(corpo));
});

/** Para quem perdeu o link. A recusa é a mesma para código errado e e-mail errado, para não contar quem comprou. */
export const consultar = rota(async (req) => {
  await CHUTES.conferir(req);
  const v = z.strictObject({ codigo: z.string().max(20).transform((c) => c.trim().toUpperCase()), email: z.string().max(90).transform((e) => e.trim()) }).safeParse(await lerJson(req, 1024));
  if (!v.success || !CODIGO_PEDIDO.test(v.data.codigo) || !(await combina(v.data.codigo, v.data.email))) {
    await CHUTES.contar(req);
    throw new Falha(404, "Não achamos um pedido com esse código e esse e-mail.");
  }
  return NextResponse.json(await ver(v.data.codigo));
});
