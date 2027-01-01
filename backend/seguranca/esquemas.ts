import { z } from "zod";
import { errosDosDados, errosDoEndereco, MAXIMO, so } from "./campos";

const limpo = (min: number, max: number) =>
  z.string().transform((s) => s.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim()).pipe(z.string().min(min).max(max));

const email = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i;
export const contato = limpo(5, 120).refine((v) => email.test(v) || /^\d{10,13}$/.test(v.replace(/\D/g, "")) && /^[\d\s()+-]+$/.test(v), "Informe um e-mail ou telefone com DDD.");
export const nome = limpo(2, 80).refine((v) => /\p{L}/u.test(v), "Informe seu nome.");
export const slug = z.string().regex(/^[a-z-]{2,20}$/);
export const dia = z.iso.date();

export const esquemaAgendamento = z.strictObject({
  especialista_id: z.int().min(1).max(32767),
  servico_id: z.int().min(1).max(32767),
  modelo: slug.nullish(),
  cliente_nome: nome,
  cliente_contato: contato,
  inicio_em: z.iso.datetime({ offset: true }),
});

/** As regras de `campos.ts`, as mesmas do formulário, viram erros deste esquema. */
const apontar = (x: z.RefinementCtx, erros: Record<string, string | undefined>) => { for (const [campo, message] of Object.entries(erros)) if (message) x.addIssue({ code: "custom", path: [campo], message }); };
const numeros = z.string().max(30).transform(so);

const cliente = z.strictObject({ nome: limpo(1, MAXIMO.nome), email: limpo(1, MAXIMO.email), telefone: numeros, cpf: numeros }).superRefine((d, x) => apontar(x, errosDosDados(d)));
const endereco = z.strictObject({
  cep: numeros, rua: limpo(1, MAXIMO.rua), numero: limpo(0, MAXIMO.numero), complemento: limpo(0, MAXIMO.complemento), bairro: limpo(1, MAXIMO.bairro),
  cidade: limpo(1, MAXIMO.cidade), uf: z.string().max(2), referencia: limpo(0, MAXIMO.referencia),
}).superRefine((e, x) => apontar(x, errosDoEndereco({ ...e, semNumero: !e.numero }))); // em branco: o endereço não tem número

/** Não tem preço por item: quem diz quanto custa é o banco. `total_visto_centavos` só serve para avisar se mudou. */
export const esquemaPedido = z.strictObject({
  chave_envio: z.uuid(),
  cliente, endereco,
  recado: limpo(0, MAXIMO.recado),
  pulso: z.enum(["p", "m", "g"]),
  itens: z.array(z.strictObject({ modelo: slug, cor: slug, pulseira: slug, quantidade: z.int().min(1).max(5) })).min(1).max(10),
  cupom: z.string().min(1).max(20).nullable(),
  entrega: z.strictObject({ metodo: z.enum(["manha", "noite", "comum", "expressa"]), dia: dia.nullable() }),
  pagamento: z.discriminatedUnion("tipo", [
    z.strictObject({ tipo: z.literal("pix") }),
    // o token vem do meio de pagamento, criado no navegador. O número do cartão não tem campo aqui, de propósito
    z.strictObject({ tipo: z.literal("cartao"), token: z.string().min(1).max(80), parcelas: z.int().min(1).max(12) }),
    z.strictObject({ tipo: z.literal("entrega"), modo: z.enum(["maquininha", "dinheiro"]), troco_centavos: z.int().min(0).max(99_999_999) }),
  ]),
  total_visto_centavos: z.int().min(0),
});
export type NovoPedido = z.infer<typeof esquemaPedido>;
export const CODIGO_PEDIDO = /^P-[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/;
export const rastreio = z.string().transform((v) => v.trim().toUpperCase()).pipe(z.string().regex(/^[A-Z0-9-]{4,40}$/));

export const statusAgendamento = z.enum(["pendente", "confirmado", "concluido", "cancelado"]);
export const statusPedido = z.enum(["aguardando_pagamento", "recebido", "em_producao", "enviado", "entregue", "cancelado"]);

export type StatusPedido = z.infer<typeof statusPedido>;

export const TRANSICOES = {
  agendamento: { pendente: ["confirmado", "cancelado"], confirmado: ["concluido", "cancelado"], concluido: [], cancelado: [] },
  pedido: { aguardando_pagamento: ["cancelado"], recebido: ["em_producao", "cancelado"], em_producao: ["enviado", "cancelado"], enviado: ["entregue"], entregue: [], cancelado: [] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export const primeiroErro = (e: z.ZodError) => {
  const i = e.issues[0];
  const campo: Record<string, string> = { cliente_nome: "nome", cliente_contato: "contato", inicio_em: "horário", pulso: "tamanho da pulseira", numero: "número", referencia: "referência", uf: "estado", cep: "CEP", cpf: "CPF", email: "e-mail", dia: "dia da entrega", metodo: "tipo de entrega" };
  const c = String(i?.path.findLast((p) => typeof p === "string") ?? "");
  return { campo: c, erro: i?.code === "custom" ? i.message : `Confira o campo ${campo[c] ?? c ?? "enviado"}.` };
};
