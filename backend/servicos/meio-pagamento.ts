import "server-only";
import { Falha, assinado, confere } from "../seguranca/seguranca";

/**
 * O banco de mentira: o único pedaço da compra que não é de verdade.
 * Ele tem o formato de um meio de pagamento real: o cartão chega como um token criado no navegador (o número nunca passa por aqui),
 * o Pix devolve um código, e a confirmação vem depois, num aviso assinado. Para cobrar de verdade, troque o miolo destas funções
 * pelas chamadas do Mercado Pago, Pagar.me ou Stripe, e o site passa a criar o token com o script deles.
 */
const BANDEIRAS: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", amex: "American Express", elo: "Elo", hipercard: "Hipercard" };
const RECUSA = "0002", TOLERANCIA = 300;
export type Cartao = { bandeira: string; final: string };

/** `teste_visa_4242`. No meio de pagamento real, a bandeira e o final vêm da resposta dele. */
export function lerToken(token: string): Cartao {
  const [, id, final] = /^teste_([a-z]+)_(\d{4})$/.exec(token) ?? [];
  if (!id || !Object.hasOwn(BANDEIRAS, id)) throw new Falha(400, "Aqui só entram cartões de teste.", { motivo: "cartao" });
  return { bandeira: BANDEIRAS[id], final };
}
/** Verdadeiro se o banco aprovou. `cobranca` é a chave que impede cobrar duas vezes. */
export async function cobrarCartao(_cobranca: string, _valor: number, cartao: Cartao, _parcelas: number) { return cartao.final !== RECUSA; }
/** O texto do copia e cola. Este não é um Pix válido, de propósito: nenhum aplicativo de banco paga. */
export async function criarPix(_cobranca: string, _valor: number, protocolo: string) { return `KronoPro, pedido ${protocolo}. Loja de demonstracao: este codigo nao cobra nada.`; }
/** Estorna. Pedir duas vezes a devolução da mesma cobrança não pode devolver em dobro. */
export async function devolver(_cobranca: string, _valor: number) {}

export const assinarAviso = (corpo: string, quando = Math.floor(Date.now() / 1000)) => `t=${quando},v1=${assinado("aviso", `${quando}.${corpo}`)}`;
/** O endereço do aviso é público: sem a assinatura certa, qualquer um marcaria um pedido como pago. */
export function avisoVale(corpo: string, assinatura: string) {
  const t = Number(/^t=(\d{1,12}),v1=[\w-]{43}$/.exec(assinatura)?.[1]);
  return Math.abs(Date.now() / 1000 - t) <= TOLERANCIA && confere(assinarAviso(corpo, t), assinatura);
}
