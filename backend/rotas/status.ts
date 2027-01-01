import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { transacao } from "../banco/conexao";
import { rastreio, statusAgendamento, statusPedido, TRANSICOES } from "../seguranca/esquemas";
import { exigirSessao, Falha, ipHash, lerJson, limitar, rota } from "../seguranca/seguranca";
import { mudar } from "../servicos/pedidos";

const entrada = async (req: Request, params: Promise<{ id: string }>) => {
  await exigirSessao(req);
  await limitar(req, "painel-status", 120, 60);
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) throw new Falha(400, "Status inválido.");
  return { id: id.data, corpo: await lerJson(req, 512) };
};
type Ctx = { params: Promise<{ id: string }> };

/** Muda a etapa de um agendamento, só pelos caminhos permitidos. */
export const agendamento = rota(async (req, { params }: Ctx) => {
  const { id, corpo } = await entrada(req, params), v = z.strictObject({ status: statusAgendamento }).safeParse(corpo);
  if (!v.success) throw new Falha(400, "Status inválido.");
  const novo = v.data.status;
  await transacao(async (c) => {
    const { rows } = await c.query("SELECT status FROM agendamentos WHERE id=$1 FOR UPDATE", [id]);
    if (!rows[0]) throw new Falha(404, "Registro não encontrado.");
    const de = rows[0].status as keyof typeof TRANSICOES.agendamento;
    if (!(TRANSICOES.agendamento[de] as readonly string[]).includes(novo)) throw new Falha(409, `Não dá para passar de ${de} para ${novo}.`);
    await c.query("UPDATE agendamentos SET status=$2 WHERE id=$1", [id, novo]);
    await c.query("INSERT INTO audit_logs (acao, ip_hash, metadata_json) VALUES ('agendamento_status',$1,$2)", [ipHash(req), { id, de, para: novo }]);
  });
  return NextResponse.json({ status: novo });
});

/** Muda a etapa de um pedido. Ao sair para a transportadora, pode levar o código de rastreio. */
export const pedido = rota(async (req, { params }: Ctx) => {
  const { id, corpo } = await entrada(req, params), v = z.strictObject({ status: statusPedido, rastreio: rastreio.optional() }).safeParse(corpo);
  if (!v.success) throw new Falha(400, v.error.issues[0].path[0] === "rastreio" ? "No rastreio, use só letras e números, sem espaço." : "Status inválido.");
  await mudar(id, v.data.status, v.data.rastreio ?? null, ipHash(req));
  return NextResponse.json({ status: v.data.status });
});
