import "server-only";
import { pool } from "../banco/conexao";
import { FUSO } from "./agenda";
import { HISTORICO, ITENS, limpar, vencerReservas } from "./pedidos";

/** O que a equipe vê em /painel. Quem chama confere a sessão antes (temSessao). */
export const agendaDoDia = async (dia: string) => (await pool.query(
  `SELECT a.id, a.protocolo, a.cliente_nome, a.cliente_contato, a.inicio_em, a.fim_em, a.status, e.nome AS especialista, s.nome AS servico, m.nome AS modelo
     FROM agendamentos a JOIN especialistas e ON e.id=a.especialista_id JOIN servicos s ON s.id=a.servico_id LEFT JOIN modelos m ON m.id=a.modelo_id
     WHERE a.inicio_em >= ($1::date)::timestamp AT TIME ZONE $2 AND a.inicio_em < ($1::date + 1)::timestamp AT TIME ZONE $2
     ORDER BY a.inicio_em, e.nome`, [dia, FUSO])).rows;

export async function ultimosPedidos() {
  await vencerReservas(); await limpar();
  return (await pool.query(`SELECT p.*, ${ITENS} FROM pedidos p ORDER BY p.criado_em DESC LIMIT 100`)).rows;
}
/** Um pedido inteiro, com o endereço, o CPF da nota e tudo o que já aconteceu. */
export async function umPedido(id: string) {
  await vencerReservas();
  return (await pool.query(`SELECT p.*, ${ITENS}, ${HISTORICO} FROM pedidos p WHERE p.id=$1`, [id])).rows[0];
}

export const registroDeAtividade = async () => (await pool.query("SELECT id, acao, ip_hash, metadata_json, criado_em FROM audit_logs ORDER BY id DESC LIMIT 100")).rows;
