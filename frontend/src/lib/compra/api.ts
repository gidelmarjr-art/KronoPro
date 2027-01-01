import type { PedidoDoCliente } from "@backend/servicos/pedidos";

export type Pedido = PedidoDoCliente;
/** O que o servidor respondeu quando não deu certo. `status` 0: nem chegou lá. */
export class Recusa extends Error { constructor(public status: number, texto: string, public motivo = "") { super(texto); } }
export const SEM_RESPOSTA = "A loja não respondeu. Confira a sua internet e tente de novo.";

export async function chamar<T>(rota: string, { corpo, chave, metodo, sinal }: { corpo?: unknown; chave?: string; metodo?: "GET" | "POST"; sinal?: AbortSignal } = {}): Promise<T> {
  const m = metodo ?? (corpo === undefined ? "GET" : "POST");
  let r: Response, d: { erro?: string; motivo?: string } | null;
  try {
    r = await fetch(rota, { method: m, signal: sinal, headers: { ...(m === "POST" && { "content-type": "application/json" }), ...(chave && { authorization: `Bearer ${chave}` }) }, body: m === "POST" ? JSON.stringify(corpo ?? {}) : undefined });
    d = await r.json();
  } catch { throw new Recusa(0, SEM_RESPOSTA); }
  if (!r.ok) throw new Recusa(r.status, d?.erro ?? SEM_RESPOSTA, d?.motivo);
  return d as T;
}
export const fraseDe = (e: unknown) => (e instanceof Recusa ? e.message : SEM_RESPOSTA);

export type Acesso = { codigo: string; chave: string };
const mexer = (fim: string) => (a: Acesso) => chamar<Pedido>(`/api/pedidos/${a.codigo}${fim}`, { chave: a.chave, metodo: "POST" });
export const verPedido = (a: Acesso, sinal?: AbortSignal) => chamar<Pedido>(`/api/pedidos/${a.codigo}`, { chave: a.chave, sinal });
export const outroPix = mexer("/pix"), simularPix = mexer("/pix/simular"), cancelarPedido = mexer("/cancelar");

/** A chave de uma tentativa de compra. `crypto.randomUUID` não existe quando se abre o site pelo endereço da rede, no celular. */
export function novaChave() {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
}
