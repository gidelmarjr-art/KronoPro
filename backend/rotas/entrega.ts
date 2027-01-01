import { NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "../banco/conexao";
import { so } from "../seguranca/campos";
import { Falha, lerJson, limitar, limiteDeErros, rota } from "../seguranca/seguranca";
import { acharCupom } from "../servicos/cupons";
import { cotar } from "../servicos/entrega";

const cep = z.string().max(12).transform(so).pipe(z.string().length(8));

/** Quanto custa e quando chega, só com o CEP. */
export const quanto = rota(async (req) => {
  const v = z.strictObject({ cep }).safeParse(await lerJson(req, 256));
  if (!v.success) throw new Falha(400, "O CEP tem 8 números.");
  return NextResponse.json(cotar(v.data.cep, new Date()));
});

const CUPONS = limiteDeErros("cupons", 15, 600, "Muitas tentativas de cupom. Espere alguns minutos.");
export const cupom = rota(async (req) => {
  await CUPONS.conferir(req);
  const v = z.strictObject({ codigo: z.string().min(1).max(20) }).safeParse(await lerJson(req, 256));
  if (!v.success) throw new Falha(400, "Confira o código do cupom.");
  try { return NextResponse.json(await acharCupom(pool, v.data.codigo)); }
  catch (e) { if (e instanceof Falha) await CUPONS.contar(req); throw e; }
});

type Achado = { rua: string; bairro: string; cidade: string; uf: string };
const achados = new Map<string, Achado | null>();
/** A rua pelo CEP, no ViaCEP, um serviço público e gratuito. Quem pergunta é o servidor: o ViaCEP recebe só o CEP e nunca fica sabendo quem está comprando. */
export const rua = rota(async (req, { params }: { params: Promise<{ cep: string }> }) => {
  const v = cep.safeParse((await params).cep);
  if (!v.success) throw new Falha(400, "O CEP tem 8 números.");
  await limitar(req, "cep", 60, 600);
  let a = achados.get(v.data);
  if (a === undefined) {
    try {
      const r = await fetch(`https://viacep.com.br/ws/${v.data}/json/`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as Record<string, string | undefined>, t = (x: string | undefined, n: number) => String(x ?? "").slice(0, n);
      a = d.erro ? null : { rua: t(d.logradouro, 90), bairro: t(d.bairro, 60), cidade: t(d.localidade, 60), uf: t(d.uf, 2) };
    } catch (e) {
      console.error("busca de CEP sem resposta:", (e as Error).message);
      throw new Falha(503, "A busca não respondeu. Escreva o endereço à mão.");
    }
    if (achados.size > 500) achados.clear();
    achados.set(v.data, a);
  }
  if (!a) throw new Falha(404, "Este CEP não existe. Confira os números.");
  return NextResponse.json(a);
});
