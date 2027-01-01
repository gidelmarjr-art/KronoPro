import "server-only";
import type { Pool, PoolClient } from "pg";
import { Falha } from "../seguranca/seguranca";
import { reais, type Cupom } from "./contas";

/** Dentro da compra (`travar`), ninguém mais usa o cupom até o pedido ser gravado: o limite de usos não estoura. */
export async function acharCupom(db: Pool | PoolClient, codigo: string, travar = false): Promise<Cupom> {
  const { rows } = await db.query(
    `SELECT codigo, texto, porcento, frete_gratis, minimo_centavos, ativo AND (vale_ate IS NULL OR vale_ate > now()) AND (limite IS NULL OR usos < limite) AS vale
     FROM cupons WHERE codigo=$1 ${travar ? "FOR UPDATE" : ""}`, [codigo.trim().toUpperCase()]);
  const { vale, ...cupom } = rows[0] ?? {};
  if (!vale) throw new Falha(404, "Este cupom não existe ou já acabou.", { motivo: "cupom" });
  return cupom as Cupom;
}
export function exigirMinimo(c: Cupom, sub: number) {
  if (sub < c.minimo_centavos) throw new Falha(409, `O cupom ${c.codigo} vale a partir de ${reais(c.minimo_centavos)} em relógios.`, { motivo: "cupom" });
}
export const usarCupom = (c: PoolClient, codigo: string) => c.query("UPDATE cupons SET usos=usos+1 WHERE codigo=$1", [codigo]);
export const devolverCupom = (c: PoolClient, codigo: string) => c.query("UPDATE cupons SET usos=GREATEST(0, usos-1) WHERE codigo=$1", [codigo]);
