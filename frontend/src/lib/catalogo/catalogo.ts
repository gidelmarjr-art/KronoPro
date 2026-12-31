import CORES_JSON from "./cores.json";
import DE from "./cores-de.json";
import medidas from "./medidas.json";
import silhuetas from "./silhuetas.json";

export type Slug = keyof typeof medidas;
export type Cor = keyof typeof CORES_JSON;
export type Pulseira = "silicone" | "trama" | "couro" | "metal";

export const CORES = CORES_JSON as unknown as Record<string, { nome: string; hex: string; silicone: [string, string]; couro: [string, string]; trama: [string, string] }>;
/** Cores de cada modelo, com a pulseira em que ele foi fotografado. A primeira é a de capa. */
export const CORES_DE = Object.fromEntries(Object.entries(DE).map(([s, l]) => [s, l.map((x) => x[0])])) as Record<Slug, Cor[]>;
export const PULSEIRA_DA_FOTO = Object.fromEntries(Object.entries(DE).map(([s, l]) => [s, Object.fromEntries(l.map((x) => [x[0], x[1]]))])) as Record<Slug, Record<string, Pulseira>>;
export const CAPA = Object.fromEntries(Object.entries(CORES_DE).map(([s, l]) => [s, l[0]])) as Record<Slug, Cor>;

export const PULSEIRAS: Record<Pulseira, { nome: string; texto: string }> = {
  silicone: { nome: "Silicone", texto: "Para suar e molhar" },
  trama: { nome: "Trama", texto: "Leve, seca rápido" },
  couro: { nome: "Couro", texto: "Amacia com o uso" },
  metal: { nome: "Elos", texto: "Do metal da caixa" },
};
export const ORDEM_PULSEIRAS = Object.keys(PULSEIRAS) as Pulseira[];
/** A pulseira acompanha a cor da caixa: devolve o nome e a cor que ela terá. */
export const tomDe = (p: Pulseira, cor: string): [string, string] => (p === "metal" ? [`Elos em ${CORES[cor].nome.toLowerCase()}`, CORES[cor].hex] : CORES[cor][p]);

export const PULSOS = {
  p: "Pequena, para pulsos de 130 a 155 mm",
  m: "Média, para pulsos de 150 a 180 mm",
  g: "Grande, para pulsos de 175 a 210 mm",
  medir: "Quero medir na visita",
} as const;
export type Pulso = keyof typeof PULSOS;
export const pulseiraPara = (mm: number): Exclude<Pulso, "medir"> => (mm < 153 ? "p" : mm < 178 ? "m" : "g");
/** O pulso visto de cima tem perto de um terço da circunferência. O relógio assenta quando as pontas não passam dessa largura. */
export const larguraDoPulso = (mm: number) => mm / 3.02;
export const assenta = (slug: Slug, mm: number) => medidas[slug].ponta <= larguraDoPulso(mm) + 1;

const TEXTO: Record<Slug, { nome: string; material: string; linha: string; texto: string }> = {
  kairo: { nome: "Kairo", material: "Titânio e safira", linha: "O disco solto da base", texto: "O desenho que deu origem aos outros. Uma fresta separa o disco da base, e a borda traz sessenta riscos, um por minuto." },
  alba: { nome: "Alba", material: "Titânio e safira", linha: "O mais fino", texto: "Tem 8,5 milímetros de altura e some debaixo do punho da camisa. A borda é lisa, sem marca nenhuma." },
  vesper: { nome: "Vésper", material: "Titânio e safira", linha: "Almofada de cantos cheios", texto: "Nem redondo, nem quadrado. A tela ganha os cantos, e o relógio continua macio de olhar." },
  norte: { nome: "Norte", material: "Titânio e safira", linha: "Retângulo macio", texto: "Mais alto do que largo, para ler mensagens inteiras sem rolar. É o que mostra mais texto por vez." },
  cume: { nome: "Cume", material: "Titânio e safira", linha: "Borda recartilhada", texto: "O maior da coleção. A borda funda gira com luva, e a coroa tem o dobro da pegada." },
  mare: { nome: "Maré", material: "Titânio e safira", linha: "Borda de moeda", texto: "Cento e vinte dentes finos na borda, como os relógios de mergulho antigos. Gira debaixo d'água sem escorregar." },
};
export type Modelo = { slug: Slug; medidas: (typeof medidas)[Slug]; silhueta: string } & (typeof TEXTO)[Slug];
export const MODELOS: Modelo[] = (Object.keys(TEXTO) as Slug[]).map((slug) => ({ slug, ...TEXTO[slug], medidas: medidas[slug], silhueta: silhuetas[slug] }));
export const modeloDe = (s: string) => MODELOS.find((m) => m.slug === s);
export const mm = (n: number) => `${n.toLocaleString("pt-BR")}\u00a0mm`;
export const tamanho = (m: Modelo) => (m.medidas.largura === m.medidas.altura ? mm(m.medidas.largura) : `${m.medidas.largura}\u00a0×\u00a0${m.medidas.altura}\u00a0mm`);
export const foto = (slug: string, cor: string, vista: "frente" | "perfil") => `/fotos/${slug}-${cor}-${vista}.jpg`;
export const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: c % 100 ? 2 : 0 });
