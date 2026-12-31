import "server-only";
import { pool } from "../banco/conexao";

export async function catalogo() {
  const [m, p] = await Promise.all([
    pool.query("SELECT slug, nome, formato, preco_base_centavos AS preco, cores FROM modelos WHERE ativo ORDER BY id"),
    pool.query("SELECT slug, nome, acrescimo_centavos AS acrescimo FROM pulseiras ORDER BY acrescimo_centavos, slug"),
  ]);
  return {
    modelos: m.rows as { slug: string; nome: string; formato: string; preco: number; cores: string[] }[],
    pulseiras: p.rows as { slug: string; nome: string; acrescimo: number }[],
  };
}
