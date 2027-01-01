/* Desenha um QR code sem depender de ninguém: texto em bytes, correção de erro M (15%), versões 1 a 10 (até 213 bytes, folga para um Pix). */
const POR_BLOCO = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

const modulosLivres = (v: number) => {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; }
  return n;
};
const bytesDeDados = (v: number) => Math.floor(modulosLivres(v) / 8) - POR_BLOCO[v]! * BLOCOS[v]!;

/* contas no corpo finito de 256 elementos, a base da correção de erro */
export const vezes = (x: number, y: number) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
export function correcao(dados: number[], grau: number) {
  const g = Array<number>(grau).fill(0); g[grau - 1] = 1;
  for (let i = 0, raiz = 1; i < grau; i++, raiz = vezes(raiz, 2)) for (let j = 0; j < grau; j++) { g[j] = vezes(g[j]!, raiz); if (j + 1 < grau) g[j]! ^= g[j + 1]!; }
  const resto = Array<number>(grau).fill(0);
  for (const b of dados) { const f = b ^ resto.shift()!; resto.push(0); g.forEach((c, i) => { resto[i]! ^= vezes(c, f); }); }
  return resto;
}
export const MASCARAS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0, (_, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];
/** Os 15 bits que dizem o nível de correção (M = 0) e a máscara. */
export const formato = (mascara: number) => { let r = mascara; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); return ((mascara << 10) | r) ^ 0x5412; };

/** Quanto a figura atrapalha a leitura: filas da mesma cor, quadrados cheios, desenhos parecidos com os cantos e desequilíbrio. */
function castigo(m: boolean[][]) {
  const n = m.length; let p = 0, pretos = 0;
  for (const linhas of [m, m.map((_, x) => m.map((l) => l[x]!))]) for (const l of linhas) {
    const t = l.map((c) => (c ? 1 : 0)).join("");
    for (const f of t.match(/0{5,}|1{5,}/g) ?? []) p += f.length - 2;
    for (let i = 0; i + 11 <= n; i++) if (/^(10111010000|00001011101)$/.test(t.slice(i, i + 11))) p += 40;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y]![x]) pretos++; if (y && x && m[y]![x] === m[y - 1]![x] && m[y]![x] === m[y]![x - 1] && m[y]![x] === m[y - 1]![x - 1]) p += 3; }
  return p + Math.floor(Math.abs((pretos * 20) / (n * n) - 10)) * 10;
}

/** A figura, linha por linha: true é o quadradinho escuro. */
export function qr(texto: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(texto)], v = POR_BLOCO.findIndex((_, i) => i > 0 && bytes.length + (i < 10 ? 2 : 3) <= bytesDeDados(i));
  if (v < 0) throw new Error("Texto grande demais para o QR.");
  // o conteúdo: modo byte, tamanho, texto e enchimento
  const bits: number[] = [], por = (valor: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
  por(4, 4); por(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => por(b, 8));
  const cabe = bytesDeDados(v) * 8;
  por(0, Math.min(4, cabe - bits.length)); por(0, (8 - (bits.length % 8)) % 8);
  for (let x = 0xec; bits.length < cabe; x ^= 0xec ^ 0x11) por(x, 8);
  const dados = Array.from({ length: cabe / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => (a << 1) | b, 0));
  // em blocos, cada um com a sua correção, e depois embaralhados
  const nb = BLOCOS[v]!, ec = POR_BLOCO[v]!, curto = Math.floor(dados.length / nb), curtos = nb - (dados.length % nb), blocos: number[][] = [], ecs: number[][] = [];
  for (let i = 0, k = 0; i < nb; i++) { const t = curto + (i < curtos ? 0 : 1); blocos.push(dados.slice(k, (k += t))); ecs.push(correcao(blocos[i]!, ec)); }
  const tudo: number[] = [];
  for (let i = 0; i <= curto; i++) for (const b of blocos) if (i < b.length) tudo.push(b[i]!);
  for (let i = 0; i < ec; i++) for (const b of ecs) tudo.push(b[i]!);

  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array<boolean>(n).fill(false)), fixo = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const pinta = (x: number, y: number, c: boolean) => { if (x < 0 || y < 0 || x >= n || y >= n) return; m[y]![x] = c; fixo[y]![x] = true; };
  for (let i = 0; i < n; i++) { pinta(6, i, i % 2 === 0); pinta(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]] as const) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); pinta(cx + dx, cy + dy, d !== 2 && d !== 4); }
  if (v >= 2) {
    const na = Math.floor(v / 7) + 2, passo = Math.ceil((n - 13) / (na * 2 - 2)) * 2, onde = [6, ...Array.from({ length: na - 1 }, (_, i) => n - 7 - i * passo).reverse()];
    onde.forEach((cx, i) => onde.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pinta(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  }
  const porFormato = (mascara: number) => {
    const f = formato(mascara), b = (i: number) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) pinta(8, i, b(i));
    pinta(8, 7, b(6)); pinta(8, 8, b(7)); pinta(7, 8, b(8));
    for (let i = 9; i < 15; i++) pinta(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) pinta(n - 1 - i, 8, b(i));
    for (let i = 8; i < 15; i++) pinta(8, n - 15 + i, b(i));
    pinta(8, n - 8, true);
  };
  porFormato(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const f = (v << 12) | r; for (let i = 0; i < 18; i++) { const c = ((f >>> i) & 1) === 1, a = n - 11 + (i % 3), b = Math.floor(i / 3); pinta(a, b, c); pinta(b, a, c); } }
  // o conteúdo sobe e desce em colunas de dois, da direita para a esquerda
  let k = 0;
  for (let dir = n - 1; dir >= 1; dir -= 2) { if (dir === 6) dir = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = dir - j, y = ((dir + 1) & 2) === 0 ? n - 1 - i : i; if (!fixo[y]![x] && k < tudo.length * 8) { m[y]![x] = ((tudo[k >>> 3]! >>> (7 - (k & 7))) & 1) === 1; k++; } } }
  const inverte = (mascara: number) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixo[y]![x] && MASCARAS[mascara]!(x, y)) m[y]![x] = !m[y]![x]; };
  const notas = MASCARAS.map((_, i) => { inverte(i); porFormato(i); const p = castigo(m); inverte(i); return p; }), melhor = notas.indexOf(Math.min(...notas));
  inverte(melhor); porFormato(melhor);
  return m;
}
/** A mesma figura como um caminho de SVG, com a margem clara que a câmera precisa. */
export function qrSvg(texto: string, margem = 3) {
  const m = qr(texto), lado = m.length + margem * 2;
  return { lado, d: m.map((l, y) => l.map((c, x) => (c ? `M${x + margem} ${y + margem}h1v1h-1z` : "")).join("")).join("") };
}
