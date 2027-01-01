import "server-only";
import { catalogo } from "./catalogo";

type P = { modelos: Record<string, number>; pulseiras: Record<string, number> };
let memo: { ate: number; v: P } | null = null;

/** O preço mudou no meio de uma compra: a próxima página busca o novo. */
export const esquecerPrecos = () => { memo = null; };
/** Preços do banco com memória de 60 s. Sem banco, o site abre e a compra fica indisponível. */
export async function precos(): Promise<P | null> {
  if (memo && memo.ate > Date.now()) return memo.v;
  try {
    const c = await catalogo();
    memo = { ate: Date.now() + 60_000, v: { modelos: Object.fromEntries(c.modelos.map((m) => [m.slug, m.preco])), pulseiras: Object.fromEntries(c.pulseiras.map((l) => [l.slug, l.acrescimo])) } };
    return memo.v;
  } catch (e) {
    console.error("catálogo indisponível:", (e as Error).message);
    return memo?.v ?? null;
  }
}
