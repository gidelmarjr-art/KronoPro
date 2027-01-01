/**
 * As telas do relógio, desenhadas em canvas. O mesmo código pinta o 3D ao vivo no site e as fotos (estudio/telas.mjs),
 * então a interface que aparece na foto é a que roda no configurador. T é o lado da tela, em pixels; o centro é (0, 0).
 * `prop` é a altura dividida pela largura: 1 nas telas redondas e quadradas. Nas compridas, o lado menor vale 100 e a imagem sai
 * espremida num quadrado, que a caixa estica de volta.
 */
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Hora = { h: number; m: number; s: number };
export type Tela = "mostrador" | "ponteiros" | "escuta" | "sono" | "reuniao" | "rota" | "traducao" | "corrida" | "alarme" | "pulso" | "aviso" | "carga";

export const agora = (d = new Date()): Hora => ({ h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() + d.getMilliseconds() / 1000 });
const dois = (n: number) => String(Math.floor(n)).padStart(2, "0");
const CLARO = "#f4f6f7", MEIO = "#98a1a8", SINAL = "#ff5a2a", TAU = Math.PI * 2;

export function desenha(g: Ctx, T: number, tela: Tela, t: Hora, fonte = "system-ui, sans-serif", prop = 1) {
  const u = T / 100; // 1 u = 1% do lado
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, T, T); g.translate(T / 2, T / 2);
  if (prop > 1) g.scale(1, 1 / prop); else if (prop < 1) g.scale(prop, 1);
  g.lineCap = "round"; g.lineJoin = "round";
  const txt = (s: string, x: number, y: number, tam: number, peso = 500, cor = CLARO, onde: CanvasTextAlign = "center", larga = false) => {
    g.font = `${peso} ${tam * u}px ${fonte}`; (g as CanvasRenderingContext2D).fontStretch = larga ? "expanded" : "normal";
    g.letterSpacing = `${(larga ? -.03 : -.01) * tam * u}px`; g.fillStyle = cor; g.textAlign = onde; g.textBaseline = "alphabetic"; g.fillText(s, x * u, y * u);
  };
  const larg = (s: string, tam: number) => { g.font = `500 ${tam * u}px ${fonte}`; (g as CanvasRenderingContext2D).fontStretch = "expanded"; g.letterSpacing = `${-.03 * tam * u}px`; return g.measureText(s).width / u; };
  const risco = (x1: number, y1: number, x2: number, y2: number, l: number, cor: string) => { g.strokeStyle = cor; g.lineWidth = l * u; g.beginPath(); g.moveTo(x1 * u, y1 * u); g.lineTo(x2 * u, y2 * u); g.stroke(); };
  const arco = (r: number, de: number, ate: number, l: number, cor: string) => { g.strokeStyle = cor; g.lineWidth = l * u; g.beginPath(); g.arc(0, 0, r * u, de * TAU - TAU / 4, ate * TAU - TAU / 4); g.stroke(); };
  const dia = () => `${["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][new Date().getDay()]} ${new Date().getDate()}`;
  const ponteiro = (x: number, y: number, v: number, r: number, l: number, cor: string, tras = 0) => { const a = v * TAU; risco(x - Math.sin(a) * tras, y + Math.cos(a) * tras, x + Math.sin(a) * r, y - Math.cos(a) * r, l, cor); };
  const batida = (x0: number, larg: number, y0: number, f: number, volta: number) => {
    const p = (t.s * .9) % 1; g.strokeStyle = SINAL; g.lineWidth = 1.8 * f * u; g.beginPath();
    for (let i = 0; i <= 80; i++) { const k = ((i / 80) * volta + 1 - p) % 1, y = k > .42 && k < .47 ? 3 : k >= .47 && k < .53 ? -11 : k >= .53 && k < .58 ? 5 : k > .7 && k < .82 ? -2 : 0; if (i) g.lineTo((x0 + i * larg / 80) * u, (y0 + y * f) * u); else g.moveTo((x0 + i * larg / 80) * u, (y0 + y * f) * u); } g.stroke();
  };
  const comprida = prop !== 1 && (tela === "mostrador" || tela === "ponteiros" || tela === "pulso"), alta = prop > 1, fim = alta ? 50 * prop : 50 / prop;
  const pequena = () => txt(`${dois(t.h)}:${dois(t.m)}`, 0, -36, 7, 600, MEIO);

  if (comprida && tela === "mostrador") {
    if (alta) { txt(dia(), 0, -fim + 30, 13, 600, MEIO); txt(dois(t.h), 0, -4, 60, 500, CLARO, "center", true); txt(dois(t.m), 0, 46, 60, 500, SINAL, "center", true); for (let i = 0; i < 12; i++) risco(-27.5 + i * 5, fim - 32, -27.5 + i * 5, fim - 23, 2.2, i <= t.s / 5 ? SINAL : "#3a4249"); }
    else { const a = larg(dois(t.h), 50), b = larg(dois(t.m), 50), x = -(a + 4 + b) / 2; txt(dois(t.h), x, 14, 50, 500, CLARO, "left", true); txt(dois(t.m), x + a + 4, 14, 50, 500, SINAL, "left", true); txt(dia(), 0, 37, 9.5, 600, MEIO); }
  } else if (comprida && tela === "ponteiros") {
    // dois mostradores, um para as horas e outro para os minutos
    const e = alta ? 1 : .92, c = fim - (alta ? 46 : 41), lugar = (s: number): [number, number] => (alta ? [0, s * c] : [s * c, 0]), [hx, hy] = lugar(-1), [mx, my] = lugar(1);
    for (const [x, y] of [[hx, hy], [mx, my]]) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, s = Math.sin(a), k = -Math.cos(a), r = (i % 3 ? 33 : 29) * e; risco(x + s * r, y + k * r, x + s * 37 * e, y + k * 37 * e, i % 3 ? 1.4 : 2.6, i % 3 ? MEIO : CLARO); }
    ponteiro(hx, hy, (t.h % 12 + t.m / 60) / 12, 23 * e, 5 * e, CLARO); ponteiro(mx, my, (t.m + t.s / 60) / 60, 31 * e, 3.6 * e, CLARO); ponteiro(mx, my, t.s / 60, 34 * e, 1.4, SINAL, 8);
    g.fillStyle = SINAL; for (const [x, y] of [[hx, hy], [mx, my]]) { g.beginPath(); g.arc(x * u, y * u, 3.2 * u, 0, TAU); g.fill(); }
  } else if (comprida) {
    if (alta) { txt(`${dois(t.h)}:${dois(t.m)}`, 0, -fim + 30, 13, 600, MEIO); txt("62", 0, 10, 62, 500, CLARO, "center", true); txt("bpm", 0, 27, 13, 500, SINAL); batida(-34, 68, 66, 1.35, 1.6); }
    else { txt("62", -38, 14, 46, 500, CLARO, "center", true); txt("bpm", -38, 30, 10, 500, SINAL); batida(-2, 62, 3, 1.5, 1.7); }
  } else if (tela === "mostrador") {
    txt(dois(t.h), 0, -1.5, 45, 500, CLARO, "center", true); txt(dois(t.m), 0, 33, 45, 500, SINAL, "center", true);
    txt(dia(), 0, 43.5, 6.6, 600, MEIO);
  } else if (tela === "ponteiros") {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, s = Math.sin(a), c = -Math.cos(a), r = i % 3 ? 41 : 36; risco(s * r, c * r, s * 45, c * 45, i % 3 ? 1.1 : 2, i % 3 ? MEIO : CLARO); }
    const p = (v: number, r: number, l: number, cor: string, tras = 0) => ponteiro(0, 0, v, r, l, cor, tras);
    txt("KRONOPRO", 0, 18, 4.4, 600, MEIO, "center", true); p((t.h % 12 + t.m / 60) / 12, 23, 4, CLARO); p((t.m + t.s / 60) / 60, 37, 2.6, CLARO); p(t.s / 60, 41, 1, SINAL, 9);
    g.fillStyle = SINAL; g.beginPath(); g.arc(0, 0, 2.4 * u, 0, TAU); g.fill();
  } else if (tela === "escuta") {
    const f = t.s * 3.2;
    for (let i = -4; i <= 4; i++) { const h = 5 + 13 * Math.abs(Math.sin(f + i * .9)) * (1 - Math.abs(i) / 6.5); risco(i * 6.4, -h - 3, i * 6.4, h - 3, 3, i ? CLARO : SINAL); }
    txt("Estou ouvindo", 0, 29, 7.6, 500, CLARO);
  } else if (tela === "sono") {
    pequena(); txt("7h12", 0, 5, 29, 500, CLARO, "center", true); txt("de sono", 0, 15, 8, 500, MEIO);
    [[0, .1, 6], [.1, .34, 16], [.34, .5, 9], [.5, .66, 14], [.66, .84, 7], [.84, 1, 4]].forEach(([a, b, h], i) => { g.fillStyle = i === 1 ? SINAL : "#4f5a63"; g.beginPath(); g.roundRect((-29 + a * 58 + .6) * u, (37 - h) * u, ((b - a) * 58 - 1.2) * u, h * u, 1.6 * u); g.fill(); });
  } else if (tela === "reuniao") {
    pequena(); txt("20", 0, 9, 42, 500, CLARO, "center", true); txt("minutos", 0, 18.5, 8.4, 500, SINAL); txt("Sala 4, com Dora", 0, 31, 7, 500, MEIO);
  } else if (tela === "rota") {
    pequena(); risco(-17, 7, -17, -6, 6.4, CLARO); g.strokeStyle = CLARO; g.lineWidth = 6.4 * u; g.beginPath(); g.moveTo(-17 * u, 7 * u); g.lineTo(-17 * u, -4 * u); g.quadraticCurveTo(-17 * u, -13 * u, -8 * u, -13 * u); g.lineTo(17 * u, -13 * u); g.stroke();
    g.beginPath(); g.moveTo(8 * u, -23 * u); g.lineTo(18 * u, -13 * u); g.lineTo(8 * u, -3 * u); g.stroke(); txt("300 m", 0, 26, 17, 500, CLARO, "center", true); txt("Rua das Hortas", 0, 36, 6.8, 500, MEIO);
  } else if (tela === "traducao") {
    pequena(); txt("Assinamos", 0, -4, 14.4, 500, CLARO); txt("na sexta.", 0, 12, 14.4, 500, CLARO); txt("金曜日に契約します", 0, 25, 6.4, 500, MEIO); txt("do japonês", 0, 36, 6.2, 500, SINAL);
  } else if (tela === "corrida") {
    pequena(); txt("5:12", 0, 4, 33, 500, CLARO, "center", true); txt("por quilômetro", 0, 13, 7, 500, MEIO); txt("152", -4, 32, 16, 500, SINAL, "center", true); txt("bpm", 19.5, 32, 7, 500, SINAL);
  } else if (tela === "alarme") {
    txt("06:30", 0, 5, 28, 500, "#c9ced3", "center", true); txt("Vibrar no pulso", 0, 18, 7.4, 500, "#7d858c");
  } else if (tela === "pulso") {
    pequena(); txt("62", -6, 11, 38, 500, CLARO, "center", true); txt("bpm", 28.5, 11, 7.6, 500, SINAL);
    batida(-32, 64, 28, 1, 2.2);
  } else if (tela === "aviso") {
    pequena(); txt("Leva o casaco.", 0, -4, 11.6, 500, CLARO); txt("Chove às 17h,", 0, 10, 8.4, 500, MEIO); txt("bem na sua volta.", 0, 20.5, 8.4, 500, MEIO);
  } else if (tela === "carga") {
    arco(36, 0, 1, 4.6, "#22282d"); arco(36, 0, .8, 4.6, SINAL); txt("80%", 0, 6, 25, 500, CLARO, "center", true); txt("faltam 4 dias", 0, 17.5, 7, 500, MEIO);
  }
  g.restore();
}

/** O aro: quais dos 60 pontos acendem, de 0 a 1. O ponto 0 fica às 12 horas. */
export type Aro = "segundos" | "todos" | "escuta" | "sono" | "vinte" | "direita" | "zona" | "um" | "apagado";
export function aro(tipo: Aro, t: Hora, saida: Float32Array) {
  const s = t.s % 60;
  for (let i = 0; i < 60; i++) {
    let v = 0;
    if (tipo === "segundos") { const d = (s - i + 60) % 60; v = i === t.m ? 1 : d < 14 ? .95 * (1 - d / 14) ** 1.6 : .05; }
    else if (tipo === "todos") v = 1;
    else if (tipo === "escuta") v = .28 + .72 * Math.max(0, Math.sin(t.s * 4 - Math.abs(((i + 30) % 60) - 30) * .28)) ** 2;
    else if (tipo === "sono") v = i >= 57 || i <= 33 ? .95 : .03;            // das 23h20 às 6h32, como num mostrador de 12 horas
    else if (tipo === "vinte") v = i < 20 ? .95 : .03;
    else if (tipo === "direita") { const d = Math.abs(i - 15); v = d < 5 ? 1 - d * .16 : .03; }
    else if (tipo === "zona") v = i < 44 ? .25 + .75 * (i / 44) ** 2 : .03;
    else if (tipo === "um") v = i === 32 ? 1 : .012;
    saida[i] = v;
  }
  return saida;
}
