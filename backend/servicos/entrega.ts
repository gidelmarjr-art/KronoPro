/**
 * Quando chega e quanto custa, sempre no horário de São Paulo.
 * Na Grande São Paulo a entrega é da loja: a da manhã leva o que foi pedido até as 14h da véspera, a da noite aceita pedido até o fim da véspera.
 * Não há entrega aos domingos, no Natal e no Ano-Novo. No resto do Brasil vai a transportadora, em dias úteis.
 */
export const CORTE = 14;
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"], MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const SEM_ENTREGA = ["01-01", "12-25"], NACIONAIS = new Set([...SEM_ENTREGA, "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20"]);

export type Metodo = "manha" | "noite" | "comum" | "expressa";
export type Dia = { iso: string; titulo: string; data: string; /** A entrega da manhã deste dia ainda aceita pedido. */ manha_aberta: boolean };
export type Opcao = { id: Metodo; nome: string; quando: string; preco_centavos: number };
export type Cotacao = { local: boolean; regiao: string; dias: Dia[]; opcoes: Opcao[] };
export type Escolhida = { local: boolean; metodo: Metodo; nome: string; chega: string; dia: string; preco_centavos: number };

// Preços e prazos de exemplo.
export const DA_LOJA: Opcao[] = [
  { id: "manha", nome: "Entrega da manhã", quando: "das 9h às 13h", preco_centavos: 2900 },
  { id: "noite", nome: "Entrega da noite", quando: "das 18h às 21h", preco_centavos: 3900 },
];
/** O primeiro número do CEP diz a região; o 0 é a Grande São Paulo. Região, preço e dias úteis da comum, preço e dias úteis da expressa. */
const REGIOES: Record<string, [string, number, number, number, number]> = {
  1: ["interior e litoral de São Paulo", 3900, 3, 6200, 2],
  2: ["Rio de Janeiro e Espírito Santo", 4900, 4, 7800, 2],
  3: ["Minas Gerais", 4900, 4, 7800, 2],
  4: ["Bahia e Sergipe", 6900, 7, 11000, 4],
  5: ["Pernambuco, Alagoas, Paraíba e Rio Grande do Norte", 6900, 7, 11000, 4],
  6: ["Ceará, Piauí, Maranhão e Norte", 7900, 9, 12600, 5],
  7: ["Centro-Oeste, Tocantins e Rondônia", 5900, 6, 9400, 3],
  8: ["Paraná e Santa Catarina", 5500, 5, 8800, 3],
  9: ["Rio Grande do Sul", 5500, 5, 8800, 3],
};

// um dia é a meia-noite dele em UTC: somar 24 horas nunca tropeça em horário de verão
const DIA = 864e5, iso = (d: number) => new Date(d).toISOString().slice(0, 10), semana = (d: number) => SEMANA[new Date(d).getUTCDay()];
const escrever = (d: number) => `${new Date(d).getUTCDate()} de ${MESES[new Date(d).getUTCMonth()]}`;
const maiuscula = (v: string) => v[0].toUpperCase() + v.slice(1);
function emSaoPaulo(agora: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(agora).map((x) => [x.type, x.value]));
  return { dia: Date.UTC(+p.year, +p.month - 1, +p.day), hora: +p.hour };
}
/** Dois dias antes da Páscoa, pela conta de Gauss. */
function sextaSanta(ano: number) {
  const q = Math.floor, a = ano % 19, b = q(ano / 100), c = ano % 100;
  const h = (19 * a + b - q(b / 4) - q((b - q((b + 8) / 25) + 1) / 3) + 15) % 30, n = (32 + 2 * (b % 4) + 2 * q(c / 4) - h - (c % 4)) % 7;
  const m = h + n - 7 * q((a + 11 * h + 22 * n) / 451) + 114;
  return Date.UTC(ano, q(m / 31) - 1, (m % 31) + 1) - 2 * DIA;
}
const util = (d: number) => { const s = new Date(d).getUTCDay(); return s > 0 && s < 6 && !NACIONAIS.has(iso(d).slice(5)) && d !== sextaSanta(new Date(d).getUTCFullYear()); };

/** Os próximos dias em que a loja entrega. */
export function diasDeEntrega(agora: Date, quantos = 3): Dia[] {
  const { dia, hora } = emSaoPaulo(agora), dias: Dia[] = [];
  for (let i = 1; dias.length < quantos; i++) {
    const d = dia + i * DIA;
    if (new Date(d).getUTCDay() && !SEM_ENTREGA.includes(iso(d).slice(5))) dias.push({ iso: iso(d), titulo: i === 1 ? "Amanhã" : maiuscula(semana(d)), data: escrever(d), manha_aberta: i > 1 || hora < CORTE });
  }
  return dias;
}
/** Passou das 14h, o despacho fica para o dia seguinte. */
export function diaUtilDepois(agora: Date, quantos: number) {
  const { dia, hora } = emSaoPaulo(agora);
  let d = dia + (hora >= CORTE ? DIA : 0);
  while (!util(d)) d += DIA;
  while (quantos) { d += DIA; if (util(d)) quantos--; }
  return d;
}

export function cotar(cep: string, agora: Date): Cotacao {
  if (cep[0] === "0") return { local: true, regiao: "São Paulo e Grande São Paulo", dias: diasDeEntrega(agora), opcoes: DA_LOJA };
  const [regiao, comum, dias, expressa, rapidos] = REGIOES[cep[0]];
  const ate = (n: number) => { const d = diaUtilDepois(agora, n); return `até ${semana(d)}, ${escrever(d)}`; };
  return { local: false, regiao, dias: [], opcoes: [
    { id: "comum", nome: "Transportadora", quando: ate(dias), preco_centavos: comum },
    { id: "expressa", nome: "Transportadora expressa", quando: ate(rapidos), preco_centavos: expressa },
  ] };
}

/** Confere se a entrega marcada ainda existe. Às 14h a da manhã seguinte fecha. Devolve o que dizer a quem compra quando não dá mais. */
export function escolher(cep: string, metodo: Metodo, dia: string | null, agora: Date): Escolhida | string {
  const c = cotar(cep, agora), o = c.opcoes.find((x) => x.id === metodo);
  if (!o) return "Essa entrega não existe para o seu CEP. Escolha outra.";
  const base = { local: c.local, metodo: o.id, nome: o.nome, preco_centavos: o.preco_centavos };
  if (!c.local) return { ...base, chega: maiuscula(o.quando), dia: iso(diaUtilDepois(agora, REGIOES[cep[0]][metodo === "comum" ? 2 : 4])) };
  const d = c.dias.find((x) => x.iso === dia);
  if (!d) return "Esse dia de entrega já passou. Escolha outro.";
  if (metodo === "manha" && !d.manha_aberta) return `A entrega que você marcou fechou às ${CORTE}h. Escolha outro dia ou horário.`;
  return { ...base, chega: `${maiuscula(semana(Date.parse(d.iso)))}, ${d.data}, ${o.quando}`, dia: d.iso };
}
