/** Como cada campo se escreve. O que cada um precisa ter está em `backend/seguranca/campos.ts`, o mesmo arquivo que o servidor usa. */
import { so, type Dados, type Endereco } from "@backend/seguranca/campos";

export const mascaraCpf = (v: string) => so(v).slice(0, 11).replace(/(\d{3})(?=\d)/, "$1.").replace(/(\.\d{3})(?=\d)/, "$1.").replace(/(\.\d{3}\.\d{3})(?=\d)/, "$1-");
export const mascaraTelefone = (v: string) => {
  // quem cola com o +55 não perde os últimos números
  const d = so(v).replace(/^55(?=\d{10,11}$)/, "").slice(0, 11), meio = d.length > 10 ? 7 : 6;
  return d.length <= 2 ? d && `(${d}` : `(${d.slice(0, 2)}) ${d.slice(2, meio)}${d.length > meio ? `-${d.slice(meio)}` : ""}`;
};
export const mascaraValidade = (v: string) => so(/^[2-9]/.test(v) ? `0${v}` : v).slice(0, 4).replace(/(\d{2})(?=\d)/, "$1/");
export const mascaraDinheiro = (v: string) => { const d = so(v).slice(0, 8); return d && `R$ ${(Number(d) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`; };

/** Onde o cursor fica depois da máscara: logo após os mesmos `n` números de antes. */
export function posicao(v: string, n: number) {
  let i = 0;
  for (let vistos = 0; i < v.length && vistos < n; i++) if (/\d/.test(v[i])) vistos++;
  return i;
}

/** Dados inventados, para testar sem digitar os de ninguém. O CEP é o da Praça da Sé. */
export const EXEMPLO = {
  dados: { nome: "Iara Lima", email: "iara@exemplo.com", telefone: "(11) 90000-0000", cpf: "111.444.777-35" } satisfies Dados,
  endereco: { cep: "01001-000", rua: "Praça da Sé", numero: "100", semNumero: false, complemento: "Apto 52", bairro: "Sé", cidade: "São Paulo", uf: "SP", referencia: "Portão azul" } satisfies Endereco,
};
