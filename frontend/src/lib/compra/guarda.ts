/**
 * O que a pessoa já escreveu na compra, para não perder ao trocar de página ou recarregar.
 * Sem o "guardar neste aparelho", tudo some quando a aba fecha. O CPF não é gravado em nenhum dos casos, e o cartão nem passa por aqui.
 */
import { useSyncExternalStore } from "react";
import type { Dados, Endereco } from "@backend/seguranca/campos";
import type { Cupom } from "@backend/servicos/contas";
import type { Acesso } from "./api";

export type EnderecoGuardado = Endereco & { id: string; apelido: string };
export type Tamanho = "p" | "m" | "g";
export type Compra = {
  dados: Dados;
  enderecos: EnderecoGuardado[]; /** O escolhido, entre os guardados. */ endereco: string; /** O que está sendo escrito agora. Nulo quando a pessoa só escolhe. */ rascunho: EnderecoGuardado | null;
  /** O último CEP escrito, no carrinho ou na entrega. */ cep: string;
  dia: string; metodo: string; recado: string; /** Vazio: ainda não escolheu. */ pulso: Tamanho | ""; cupom: Cupom | null; guardar: boolean;
  /** Os pedidos feitos aqui, do mais novo para o mais velho. O pedido em si fica no servidor. */ pedidos: Acesso[];
};
export const SEM_ENDERECO: EnderecoGuardado = { id: "", apelido: "Casa", cep: "", rua: "", numero: "", semNumero: false, complemento: "", bairro: "", cidade: "", uf: "", referencia: "" };
const INICIAL: Compra = { dados: { nome: "", email: "", telefone: "", cpf: "" }, enderecos: [], endereco: "", rascunho: SEM_ENDERECO, cep: "", dia: "", metodo: "manha", recado: "", pulso: "", cupom: null, guardar: false, pedidos: [] };
const CHAVE = "kronopro:compra:1", CUPOM: Cupom = { codigo: "", texto: "", porcento: 0, frete_gratis: false, minimo_centavos: 0 };

/** O que veio do navegador pode ser antigo ou estar quebrado: só entra o que tem o mesmo formato do molde. */
const molde = <T extends object>(m: T, v: unknown) => Object.fromEntries(Object.entries(m).map(([k, x]) => { const y = (v as Record<string, unknown> | null)?.[k]; return [k, typeof y === typeof x ? y : x]; })) as T;
const lista = (v: unknown) => (Array.isArray(v) ? v : []);
function abrir(): Compra {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? sessionStorage.getItem(CHAVE) ?? "{}"), { dados, rascunho: _r, cupom: _c, enderecos: _e, pedidos: _p, ...simples } = INICIAL;
    const enderecos = lista(v.enderecos).map((e) => molde(SEM_ENDERECO, e)).filter((e) => e.id);
    return {
      ...molde(simples, v), pulso: ["p", "m", "g"].includes(v.pulso) ? v.pulso : "", dados: molde(dados, v.dados), enderecos,
      rascunho: v.rascunho || !enderecos.length ? molde(SEM_ENDERECO, v.rascunho) : null,
      cupom: v.cupom?.codigo ? molde(CUPOM, v.cupom) : null, pedidos: lista(v.pedidos).map((p) => molde({ codigo: "", chave: "" }, p)).filter((p) => p.codigo && p.chave),
    };
  } catch { return INICIAL; }
}
function salvar({ dia: _d, metodo: _m, ...c }: Compra) {
  try {
    const [fica, sai] = c.guardar ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
    fica.setItem(CHAVE, JSON.stringify({ ...c, dados: { ...c.dados, cpf: "" } })); sai.removeItem(CHAVE);
  } catch {}
}

let atual: Compra | null = null;
const ouvintes = new Set<() => void>();
export const compraAgora = () => (atual ??= abrir());
export function mudar(p: Partial<Compra>) { atual = { ...compraAgora(), ...p }; salvar(atual); ouvintes.forEach((f) => f()); }
export const useCompra = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, compraAgora, () => INICIAL);

/** O endereço que vale agora: o que está sendo escrito ou o escolhido. */
export const enderecoAtual = (c: Compra) => c.rascunho ?? c.enderecos.find((e) => e.id === c.endereco);
/** O que estava sendo escrito entra na lista e fica escolhido. */
export function fecharRascunho() {
  const { rascunho: r, enderecos } = compraAgora(); if (!r) return;
  const pronto = { ...r, id: r.id || Math.random().toString(36).slice(2, 9) };
  mudar({ rascunho: null, endereco: pronto.id, cep: pronto.cep, enderecos: enderecos.some((e) => e.id === pronto.id) ? enderecos.map((e) => (e.id === pronto.id ? pronto : e)) : [...enderecos, pronto] });
}
export function tirarEndereco(id: string) {
  const c = compraAgora(), enderecos = c.enderecos.filter((e) => e.id !== id);
  mudar({ enderecos, endereco: c.endereco === id ? enderecos[0]?.id ?? "" : c.endereco, rascunho: enderecos.length ? null : SEM_ENDERECO });
}
export const lembrar = ({ codigo, chave }: Acesso) => mudar({ pedidos: [{ codigo, chave }, ...compraAgora().pedidos.filter((p) => p.codigo !== codigo)].slice(0, 12) });
export const esquecer = (codigo: string) => mudar({ pedidos: compraAgora().pedidos.filter((p) => p.codigo !== codigo) });
