import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import CORES from "@/lib/catalogo/cores.json";

/** Peças e materiais do relógio em tempo real. Não toca no DOM: serve à página (desmonte) e ao worker (configurador). */
export type Cor = keyof typeof CORES;
export const SINAL = "#ff5324";
const RAIO = 21.5;

/** Softboxes de estúdio. `escuro` deixa só as faixas de luz, para o metal desenhar as arestas sobre um palco escuro. */
export function estudio(rend: T.WebGLRenderer, escuro: boolean) {
  const s = new T.Scene(); s.background = new T.Color(...(escuro ? [.05, .058, .072] : [.5, .53, .56]) as [number, number, number]);
  const caixa = (w: number, h: number, x: number, y: number, z: number, f: number, cor = "#fff") => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  if (escuro) { caixa(14, 5, 0, 11, 4, 11, "#f3f7ff"); caixa(2.2, 16, -12, 1, 5, 9, "#dfeaff"); caixa(2, 13, 12, 2, 2, 7, "#fff4e8"); caixa(9, 1.2, 3, -4, 13, 1.6); caixa(22, 8, 0, -11, 2, .5, "#c3cad4"); caixa(4, 10, 2, 3, -13, 5, "#e6ecf5"); }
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

type Extra = { mapas: Record<string, T.Texture>; tela: T.Texture; luz: T.Material; calmo?: boolean };
/** Material de uma parte, pelo nome que ela traz do estúdio. */
export function material(nome: string, cor: Cor, e: Extra): T.Material {
  const C = CORES[cor], P = (o: T.MeshPhysicalMaterialParameters) => new T.MeshPhysicalMaterial(o), h = (x: unknown) => (x as string[])[1];
  switch (nome) {
    case "metal": return P({ color: C.hex, metalness: 1, roughness: C.rug * .92, envMapIntensity: 1.2 });
    // só o reflexo soma sobre o que está atrás: o vidro não apaga nada
    case "safira": return P({ color: "#000", roughness: .03, ior: 1.42, envMapIntensity: 1.1, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    case "imagem": return new T.MeshBasicMaterial({ map: e.tela, toneMapped: false });
    case "luz": return e.luz;
    case "vidro": return P({ color: "#050608", roughness: .16, clearcoat: .5, clearcoatRoughness: .08 });
    case "sinal": return P({ color: SINAL, roughness: .5 });
    case "aco": case "escudo": return P({ color: nome === "aco" ? "#d2d6d9" : "#b4b9bd", metalness: 1, roughness: nome === "aco" ? .22 : .34, envMapIntensity: 1.15 });
    case "ouro": return P({ color: "#e0ad55", metalness: 1, roughness: .28, envMapIntensity: 1.2 });
    case "cobre": return P({ color: "#d8743f", metalness: 1, roughness: .26, clearcoat: .5, envMapIntensity: 1.35 });
    case "placa": return P({ map: e.mapas.placa, roughness: .42, clearcoat: .5, clearcoatRoughness: .2 });
    case "chip": return P({ map: e.mapas.chip, roughness: .5, envMapIntensity: .8 });
    case "bateria": return P({ map: e.mapas.bateria, roughness: .42, clearcoat: .35, clearcoatRoughness: .25 });
    case "ceramica": return P({ map: e.mapas.fundo, roughness: .2, clearcoat: .5 });
    case "led": return P({ color: "#0c3a22", emissive: "#2cff92", emissiveIntensity: 1.1, roughness: .2 });
    case "fotodiodo": return P({ color: "#1b2338", roughness: .1, clearcoat: 1 });
    case "silicone": return P({ color: h(C.silicone), roughness: .56, envMapIntensity: .75 });
    case "couro": return P({ color: h(C.couro), roughness: .52, envMapIntensity: .8, bumpMap: e.mapas.couro ?? null, bumpScale: 1.2 });
    case "trama": return P({ color: h(C.trama), roughness: .92, envMapIntensity: .7, map: e.mapas.trama ?? null, bumpMap: e.mapas.trama ?? null, bumpScale: 2.4 });
    case "linha": return P({ color: "#e6dccb", roughness: .85 });
    case "furo": return new T.MeshBasicMaterial({ color: "#050505" });
    case "malha": return P({ color: "#5a5f66", metalness: 1, roughness: .5 });
    case "substrato": return P({ color: "#17463e", roughness: .45 });
    case "capacitor": return P({ color: "#8d7252", roughness: .5 });
    case "cabo": case "fita": return P({ color: "#b8741f", roughness: .4, clearcoat: .4, side: T.DoubleSide });
    default: return P({ color: ({ resina: "#1c1e22", polimero: "#2b2f35", ferrite: "#3c3e43" } as Record<string, string>)[nome] ?? "#24272b", roughness: .52, envMapIntensity: 1.1 });
  }
}

export const carregador = new GLTFLoader();
export async function mapa(url: string, cor = true) {
  const b = await new T.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" }).loadAsync(url);
  const t = new T.Texture(b); t.flipY = false; if (cor) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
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
