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
  p: "Pequena, para pulsos de 130 a 155\u00a0mm",
  m: "Média, para pulsos de 150 a 180\u00a0mm",
  g: "Grande, para pulsos de 175 a 210\u00a0mm",
  medir: "Quero medir na visita",
} as const;
export type Pulso = keyof typeof PULSOS;
export const pulseiraPara = (mm: number): Exclude<Pulso, "medir"> => (mm < 153 ? "p" : mm < 178 ? "m" : "g");
/** O pulso visto de cima tem perto de um terço da circunferência. O relógio assenta quando as pontas não passam dessa largura. */
const TERCO = 3.02;
export const larguraDoPulso = (mm: number) => mm / TERCO;
/** A menor volta de pulso em que o relógio assenta, em milímetros. */
export const pulsoMinimo = (slug: Slug) => Math.ceil((medidas[slug].ponta - 1) * TERCO);
export const assenta = (slug: Slug, mm: number) => medidas[slug].ponta <= larguraDoPulso(mm) + 1;

/** As famílias de forma, na ordem do filtro. */
export const FORMAS = { redondo: "Redondos", reto: "Quadrados e retangulares", outro: "Oval e de oito lados" } as const;
export type Forma = keyof typeof FORMAS;
const TEXTO: Record<Slug, { nome: string; forma: Forma; material: string; linha: string; texto: string }> = {
  kairo: { nome: "Kairo", forma: "redondo", material: "Titânio e safira", linha: "O disco solto da base", texto: "O desenho que deu origem aos outros. Uma fresta separa o disco da base, e a borda traz sessenta riscos, um por minuto." },
  prumo: { nome: "Prumo", forma: "reto", material: "Titânio e safira", linha: "Fino e em pé", texto: "Tem 21 milímetros de largura e a hora em duas linhas, uma sobre a outra. A caixa se curva com o pulso e é a mais fina de todas." },
  vesper: { nome: "Vésper", forma: "reto", material: "Titânio e safira", linha: "Almofada de cantos cheios", texto: "Nem redondo, nem quadrado. A tela ganha os cantos, e o relógio continua macio de olhar." },
  alba: { nome: "Alba", forma: "redondo", material: "Titânio e safira", linha: "O redondo mais fino", texto: "Tem 8,5 milímetros de altura e some debaixo do punho da camisa. A borda é lisa, sem marca nenhuma." },
  nivel: { nome: "Nível", forma: "reto", material: "Titânio e safira", linha: "Retângulo deitado", texto: "Mais largo do que alto, com a hora inteira em uma linha. É o mais curto de ponta a ponta, e por isso assenta até no pulso fino." },
  cume: { nome: "Cume", forma: "redondo", material: "Titânio e safira", linha: "Borda recartilhada", texto: "O maior da coleção. A borda funda gira com luva, e a coroa tem o dobro da pegada." },
  seixo: { nome: "Seixo", forma: "outro", material: "Titânio e safira", linha: "Oval, sem nenhum canto", texto: "A borda é arredondada por inteiro, como uma pedra de rio. Passa pelo punho da camisa sem prender no tecido." },
  norte: { nome: "Norte", forma: "reto", material: "Titânio e safira", linha: "Retângulo macio", texto: "Mais alto do que largo, para ler mensagens inteiras sem rolar. É o que mostra mais texto por vez." },
  basalto: { nome: "Basalto", forma: "outro", material: "Titânio e safira", linha: "Oito lados", texto: "A borda larga tem oito faces inclinadas, e cada uma pega a luz de um jeito. É o desenho mais anguloso da coleção." },
  mare: { nome: "Maré", forma: "redondo", material: "Titânio e safira", linha: "Borda de moeda", texto: "Cento e vinte dentes finos na borda, como os relógios de mergulho antigos. Gira debaixo d'água sem escorregar." },
};
export type Modelo = { slug: Slug; medidas: (typeof medidas)[Slug]; silhueta: string } & (typeof TEXTO)[Slug];
export const MODELOS: Modelo[] = (Object.keys(TEXTO) as Slug[]).map((slug) => ({ slug, ...TEXTO[slug], medidas: medidas[slug], silhueta: silhuetas[slug] }));
/** Os que chegaram agora, na ordem em que a página inicial mostra. */
export const NOVOS: Slug[] = ["prumo", "nivel", "seixo", "basalto"];
export const modeloDe = (s: string) => MODELOS.find((m) => m.slug === s);
export const mm = (n: number) => `${n.toLocaleString("pt-BR")}\u00a0mm`;
export const tamanho = (m: Modelo) => (m.medidas.largura === m.medidas.altura ? mm(m.medidas.largura) : `${m.medidas.largura}\u00a0×\u00a0${m.medidas.altura}\u00a0mm`);
export const foto = (slug: string, cor: string, vista: "frente" | "perfil") => `/fotos/${slug}-${cor}-${vista}.jpg`;
export { reais } from "@backend/servicos/contas";
