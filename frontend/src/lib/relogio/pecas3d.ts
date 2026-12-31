import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import CORES from "@/lib/catalogo/cores.json";

/** Peças e materiais do relógio em tempo real. Não toca no DOM: serve à página (desmonte) e ao worker (configurador). */
export type Cor = keyof typeof CORES;
export const SINAL = "#ff5324";
const RAIO = 21.5;

/** Softboxes de estúdio. `escuro` deixa só as faixas de luz, para o metal desenhar as arestas sobre um palco escuro. */
export function estudio(rend: T.WebGLRenderer, escuro: boolean) {
  const s = new T.Scene(); s.background = new T.Color(...(escuro ? [.075, .083, .097] : [.5, .53, .56]) as [number, number, number]);
  const caixa = (w: number, h: number, x: number, y: number, z: number, f: number, cor = "#fff") => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  // caixa de luz de verdade: forte no meio, morrendo nas bordas. É esse degradê, refletido, que faz o metal parecer metal
  const macia = (w: number, h: number, x: number, y: number, z: number, f: number, cor = "#fff", miolo = .35) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(cor).multiplyScalar(f) }, m: { value: miolo } }, vertexShader: "varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform vec3 c; uniform float m; varying vec2 u; void main(){ vec2 a = smoothstep(vec2(1.), vec2(m), abs(u)); float q = a.x * a.y; gl_FragColor = vec4(c * (.35 + .65 * q), q); }" }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  if (escuro) {
    macia(17, 9, -2, 11, 5, 8, "#f6f8ff", .1); macia(4, 18, -13, 2, 5, 5, "#e3ecff", .1); macia(3, 15, 13, 3, 1, 8, "#fff0dd", .2); macia(20, 14, 3, 5, 15, 1.8, "#fffdf9", 0);
    macia(20, 5, 1, -9, 10, .9, "#cfd8e6", .1); macia(5, 12, 3, 4, -13, 6, "#e6ecf5", .2); macia(8, 6, -9, 7, -9, 5, "#eaf1ff", .2); caixa(26, 10, 0, -12, 0, .16, "#c3cad4");
  }
  else { caixa(16, 6, 0, 10, 2, 8); caixa(3, 14, -11, 2, 5, 6, "#eef6ff"); caixa(2.4, 12, 11, 3, 3, 5, "#fff0de"); caixa(16, 1.4, 0, 5, 13, 1.6); caixa(30, 14, 0, -9, 4, .8); }
  const g = new T.PMREMGenerator(rend), r = g.fromScene(s, .03).texture; g.dispose(); return r;
}

/** O aro de 60 pontos: um valor de brilho por ponto, desenhado no shader com vãos entre eles. */
export function aroDeLuz() {
  const valores = new Float32Array(60), dados = new Uint8Array(60), tex = new T.DataTexture(dados, 60, 1, T.RedFormat);
  tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true;
  const material = new T.ShaderMaterial({
    uniforms: { luz: { value: tex }, cor: { value: new T.Color(SINAL) }, forca: { value: 1 } }, toneMapped: false,
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D luz; uniform vec3 cor; uniform float forca; varying vec2 u;
      void main(){ float x = fract(u.x) * 60.; float v = texture2D(luz, vec2((floor(x) + .5) / 60., .5)).r * forca; float b = abs(fract(x) - .5) * 2.;
      float a = max(fwidth(x) * 2., .06); float m = smoothstep(.76 + a * .5, .76 - a * .5, b) * smoothstep(.02, .16, u.y) * smoothstep(1., .86, u.y);
      vec3 c = mix(vec3(.012, .013, .016), cor * (.1 + v * 1.05) + vec3(.16, .1, .05) * v * v, m); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }`,
  });
  return { valores, material, atualiza() { for (let i = 0; i < 60; i++) dados[i] = Math.round(Math.min(1, valores[i]) * 255); tex.needsUpdate = true; }, solta() { tex.dispose(); material.dispose(); } };
}

/** As três imagens de um conjunto de estudio/mapas.py: cor, relevo e brilho (R oclusão, G rugosidade, B metal). */
export type Conjunto = { map: T.Texture; normalMap: T.Texture; aoMap: T.Texture; roughnessMap: T.Texture; metalnessMap: T.Texture };
type Extra = { mapas: Record<string, T.Texture>; conj?: Record<string, Conjunto>; tela: T.Texture; luz: T.Material; calmo?: boolean };
/** Material do relógio -> conjunto de imagens. */
const CONJUNTO: Record<string, string> = { placa: "placa", pecas: "pecas", bateria: "bateria", chassi: "chassi", ferrite: "bobina", ceramica: "fundo", flex: "flex", laminado: "laminado" };
/** Material de uma parte, pelo nome que ela traz do estúdio. */
export function material(nome: string, cor: Cor, e: Extra): T.Material {
  const C = CORES[cor], P = (o: T.MeshPhysicalMaterialParameters) => new T.MeshPhysicalMaterial(o), h = (x: unknown) => (x as string[])[1];
  const c = e.conj?.[CONJUNTO[nome]];
  if (c) return new T.MeshStandardMaterial({ ...c, metalness: 1, roughness: 1, aoMapIntensity: 1, envMapIntensity: nome === "laminado" ? 1.05 : nome === "placa" || nome === "pecas" ? 1.45 : 1.2, side: nome === "flex" ? T.DoubleSide : T.FrontSide });
  switch (nome) {
    case "metal": { const m = e.conj?.metal; return m ? new T.MeshStandardMaterial({ color: C.hex, metalness: 1, roughness: Math.min(1, C.rug * 1.9), roughnessMap: m.roughnessMap, normalMap: m.normalMap, envMapIntensity: 1.2 }) : P({ color: C.hex, metalness: 1, roughness: C.rug * .92, envMapIntensity: 1.2 }); }
    // só o reflexo soma sobre o que está atrás: o vidro não apaga nada
    case "safira": return P({ color: "#000", roughness: .03, ior: 1.42, envMapIntensity: 1.1, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    case "imagem": return new T.MeshBasicMaterial({ map: e.tela, toneMapped: false });
    case "luz": return e.luz;
    case "vidro": return P({ color: "#050608", roughness: .16, clearcoat: .5, clearcoatRoughness: .08 });
    case "sinal": return P({ color: SINAL, roughness: .5 });
    case "aco": return P({ color: "#d2d6d9", metalness: 1, roughness: .22, envMapIntensity: 1.15 });
    // fio esmaltado: cobre avermelhado debaixo de um verniz
    case "cobre": return P({ color: "#a34e27", metalness: 1, roughness: .36, clearcoat: .7, clearcoatRoughness: .2, envMapIntensity: 1.1 });
    case "placa": return P({ color: "#0f1a28", roughness: .4 });
    case "borracha": return P({ color: "#141517", roughness: .62 });
    case "poliimida": return P({ color: "#c77a16", roughness: .16, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide });
    // resina transparente sobre os diodos: só o reflexo soma
    case "lente": return P({ color: "#000", roughness: .04, ior: 1.5, envMapIntensity: 1.3, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    case "halo": return new T.MeshBasicMaterial({ map: e.mapas.halo ?? null, color: "#14c86a", transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    case "ceramica": return P({ map: e.mapas.fundo, roughness: .2, clearcoat: .5 });
    case "led": return e.conj ? new T.MeshBasicMaterial({ color: "#c9ffe2", toneMapped: false }) : P({ color: "#0c3a22", emissive: "#2cff92", emissiveIntensity: 1.1, roughness: .2 });
    case "fotodiodo": return P({ color: "#1b2338", roughness: .1, clearcoat: 1 });
    case "silicone": return P({ color: h(C.silicone), roughness: .56, envMapIntensity: .75 });
    case "couro": return P({ color: h(C.couro), roughness: .52, envMapIntensity: .8, bumpMap: e.mapas.couro ?? null, bumpScale: 1.2 });
    case "trama": return P({ color: h(C.trama), roughness: .92, envMapIntensity: .7, map: e.mapas.trama ?? null, bumpMap: e.mapas.trama ?? null, bumpScale: 2.4 });
    case "linha": return P({ color: "#e6dccb", roughness: .85 });
    case "furo": return new T.MeshBasicMaterial({ color: "#050505" });
    default: return P({ color: "#24272b", roughness: .52, envMapIntensity: 1.1 });
  }
}

export const carregador = new GLTFLoader();

/** Abre um modelo que também existe compactado (.gz). Nem toda hospedagem comprime arquivo 3D, então a conta é feita aqui. */
export async function modeloLeve(url: string) {
  if ("DecompressionStream" in globalThis) {
    const r = await fetch(url + ".gz").catch(() => null);
    if (r?.ok) {
      const b = await r.arrayBuffer(), q = new Uint8Array(b, 0, 2), zip = q[0] === 0x1f && q[1] === 0x8b; // há servidor que já entrega aberto
      return carregador.parseAsync(zip ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b, "");
    }
  }
  return carregador.loadAsync(url);
}
export async function mapa(url: string, cor = true) {
  const b = await new T.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" }).loadAsync(url);
  const t = new T.Texture(b); t.flipY = false; if (cor) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/** Baixa os conjuntos do miolo. No celular vêm na metade do tamanho. */
export async function conjuntos(pasta: string, leve: boolean): Promise<Record<string, Conjunto>> {
  const um = async (n: string, repete = false, so = false) => {
    const f = leve && !repete ? "-p" : "", [cor, rel, mat] = await Promise.all([so ? null : mapa(`${pasta}${n}-cor${f}.webp`), mapa(`${pasta}${n}-rel${f}.webp`, false), mapa(`${pasta}${n}-mat${f}.webp`, false)]);
    if (repete) for (const t of [cor, rel, mat]) if (t) t.wrapS = t.wrapT = T.RepeatWrapping;
    return [n, { map: cor, normalMap: rel, aoMap: mat, roughnessMap: mat, metalnessMap: mat }] as [string, Conjunto];
  };
  return Object.fromEntries(await Promise.all([um("placa"), um("pecas"), um("bateria"), um("chassi"), um("bobina"), um("fundo"), um("flex", true), um("laminado", true), um("metal", true, true)]));
}

/** Halo redondo para somar em volta de uma luz acesa. */
export function halo() {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }), g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, v] of [[0, 1], [.12, .62], [.3, .24], [.6, .06], [1, 0]]) r.addColorStop(p, `rgba(255,255,255,${v})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}

/** Trama e grão de couro, desenhados na hora: pesam nada e repetem ao longo da pulseira (UV em larguras de pulseira). */
export function tecidos() {
  const nova = (n: number) => { const c = typeof document === "undefined" ? new OffscreenCanvas(n, n) : Object.assign(document.createElement("canvas"), { width: n, height: n }); return [c, c.getContext("2d") as CanvasRenderingContext2D] as const; };
  const [a, g] = nova(128); g.fillStyle = "#5a5a5a"; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const X = x * 64 + (y % 2) * 32, Y = y * 32, r = g.createLinearGradient(0, Y, 0, Y + 32); r.addColorStop(0, "#777"); r.addColorStop(.45, "#fff"); r.addColorStop(1, "#777"); g.fillStyle = r; g.beginPath(); g.roundRect(X + 3, Y + 3, 58, 26, 11); g.fill(); }
  const trama = new T.CanvasTexture(a as HTMLCanvasElement); trama.wrapS = trama.wrapT = T.RepeatWrapping; trama.repeat.set(9, 9); trama.colorSpace = T.SRGBColorSpace; trama.anisotropy = 8;
  const [b, q] = nova(256); q.fillStyle = "#808080"; q.fillRect(0, 0, 256, 256);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const v = 90 + rnd() * 90; q.strokeStyle = `rgb(${v},${v},${v})`; q.lineWidth = 1 + rnd() * 2; q.beginPath(); const x = rnd() * 256, y = rnd() * 256; q.moveTo(x, y); q.quadraticCurveTo(x + rnd() * 16 - 8, y + rnd() * 16 - 8, x + rnd() * 26 - 13, y + rnd() * 26 - 13); q.stroke(); }
  const couro = new T.CanvasTexture(b as HTMLCanvasElement); couro.wrapS = couro.wrapT = T.RepeatWrapping; couro.repeat.set(2, 2);
  return { trama, couro };
}

/** Mola sem oscilação, resolvida de forma exata: o movimento é o mesmo a 60 ou a 144 quadros por segundo. */
export type Mola = { x: number; v: number };
export const mola = (m: Mola, alvo: number, w: number, dt: number) => { const e = Math.exp(-w * dt), d = m.x - alvo, b = (m.v + w * d) * dt; m.x = alvo + (d + b) * e; m.v = (m.v - w * b) * e; };
export { RAIO };
