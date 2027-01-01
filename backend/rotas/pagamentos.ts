import { z } from "zod";
import { Falha, lerTexto, rota } from "../seguranca/seguranca";
import { avisoVale } from "../servicos/meio-pagamento";
import { resultado } from "../servicos/pedidos";

const aviso = z.object({ cobranca: z.uuid(), situacao: z.enum(["aprovada", "recusada"]) });

export async function receber(corpo: string, assinatura: string) {
  if (!avisoVale(corpo, assinatura)) throw new Falha(401, "Assinatura inválida.");
  let v; try { v = aviso.parse(JSON.parse(corpo)); } catch { throw new Falha(422, "Aviso em outro formato."); }
  // cobrança que não é nossa: responde que recebeu, senão o meio de pagamento insiste por dias
  await resultado(v.cobranca, v.situacao === "aprovada");
}
/** O meio de pagamento chama aqui quando o Pix cai. Pode chamar mais de uma vez: só a primeira vale. */
export const avisar = rota(async (req) => {
  await receber(await lerTexto(req, 4096), req.headers.get("x-kronopro-assinatura") ?? "");
  return new Response(null, { status: 204 });
});
