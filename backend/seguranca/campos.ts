/** O que cada campo do pedido precisa ter. O formulário e o servidor usam este mesmo arquivo: lá as regras ajudam, aqui elas valem. */
export const so = (v: string) => v.replace(/[^0-9]/g, "");

export type Dados = { nome: string; email: string; telefone: string; cpf: string };
export type Endereco = { cep: string; rua: string; numero: string; semNumero: boolean; complemento: string; bairro: string; cidade: string; uf: string; referencia: string };
export type Erros<T> = Partial<Record<keyof T, string>>;
/** O maior tamanho de cada campo, em letras. O banco tem os mesmos limites. */
export const MAXIMO = { nome: 80, email: 90, rua: 90, numero: 8, complemento: 40, bairro: 60, cidade: 60, referencia: 60, recado: 120 } as const;

/** Confere os dois últimos números, que saem de uma conta com os outros nove. */
export function cpfValido(v: string) {
  const d = so(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const digito = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); return ((s * 10) % 11) % 10; };
  return digito(9) === +d[9] && digito(10) === +d[10];
}

/** Os códigos de área que existem no Brasil. */
const DDDS = new Set("11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(" "));
const EMAIL = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\.]{2,}$/;

export function errosDosDados(d: Dados): Erros<Dados> {
  const e: Erros<Dados> = {}, tel = so(d.telefone), email = d.email.trim();
  if (!/\p{L}\S*\s+\S*\p{L}/u.test(d.nome.trim())) e.nome = "Escreva nome e sobrenome.";
  if (!EMAIL.test(email)) e.email = email ? "Confira o e-mail, parece incompleto." : "Escreva o seu e-mail.";
  if (tel.length < 10 || tel.length > 11) e.telefone = "Escreva o DDD e o número.";
  else if (!DDDS.has(tel.slice(0, 2))) e.telefone = `O DDD ${tel.slice(0, 2)} não existe.`;
  else if (tel.length === 11 && tel[2] !== "9") e.telefone = "Celular começa com 9 depois do DDD.";
  if (!cpfValido(d.cpf)) e.cpf = so(d.cpf).length !== 11 ? "O CPF tem 11 números." : "Confira o CPF, algum número está trocado.";
  return e;
}

export const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
/** O primeiro número do CEP diz de que estados ele pode ser. */
const UFS_DO_CEP = ["SP", "SP", "RJ ES", "MG", "BA SE", "PE AL PB RN", "CE PI MA PA AP AM RR AC", "DF GO TO MT MS RO", "PR SC", "RS"];

export function errosDoEndereco(a: Endereco): Erros<Endereco> {
  const e: Erros<Endereco> = {}, cep = so(a.cep);
  if (cep.length !== 8) e.cep = "O CEP tem 8 números.";
  if (a.rua.trim().length < 3) e.rua = "Escreva a rua ou avenida.";
  if (!a.semNumero && !a.numero.trim()) e.numero = "Falta o número.";
  if (a.bairro.trim().length < 2) e.bairro = "Escreva o bairro.";
  if (a.cidade.trim().length < 2) e.cidade = "Escreva a cidade.";
  if (!UFS.includes(a.uf)) e.uf = "Escolha.";
  // o preço da entrega sai do CEP: ele e o estado precisam falar do mesmo lugar
  else if (!e.cep && !UFS_DO_CEP[+cep[0]].split(" ").includes(a.uf)) e.cep = `Este CEP não é de ${a.uf}.`;
  return e;
}

export const formatoCep = (v: string) => so(v).slice(0, 8).replace(/(\d{5})(?=\d)/, "$1-");
export const linhasDoEndereco = (a: Omit<Endereco, "semNumero" | "referencia">) => [
  `${a.rua}, ${a.numero.trim() || "s/n"}${a.complemento.trim() ? `, ${a.complemento.trim()}` : ""}`,
  `${a.bairro}, ${a.cidade}, ${a.uf}`,
  `CEP ${formatoCep(a.cep)}`,
];
