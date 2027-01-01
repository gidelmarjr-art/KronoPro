import * as T from "three";
import { agora, aro } from "@/lib/relogio/telas";
import { aroDeLuz, carregador, estudio, mapa, material, mola, tecidos, type Cor, type Mola } from "@/lib/relogio/pecas3d";

/** Cena do configurador. Não toca no DOM: roda dentro de um worker (ou na página, onde não houver suporte). */
const VOLTA = Math.PI * 2, DISSOLVE = .5, REPOUSO = { y: .46, x: -.2 };

export type Medida = { w: number; h: number; k: number };
export type Cena = {
  /** `prop` é a proporção da tela do modelo (altura por largura) e `face`, o mostrador já desenhado nela: os dois entram em cena com o relógio. */
  mostrar: (slug: string, cor: string, pulseira: string, lado?: number, prop?: number, face?: ImageBitmap) => Promise<void>;
  rosto: (b: ImageBitmap, prop?: number) => void;
  medir: (m: Medida) => void;
  visivel: (v: boolean) => void;
  olhar: (x: number, y: number) => void;
  pegar: () => void;
  arrastar: (dx: number, dy: number) => void;
  soltar: () => void;
  destruir: () => void;
};

export function criarCena(tela: HTMLCanvasElement | OffscreenCanvas, op: Medida & { calmo?: boolean; origem?: string }): Cena {
  const rend = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "high-performance" });
  rend.toneMapping = T.NeutralToneMapping; rend.toneMappingExposure = 1.02;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(15, 1, 50, 2000); cena.environment = estudio(rend, false);
  const sol = new T.DirectionalLight("#fff4e6", 1.1); sol.position.set(-60, 110, 140); cena.add(sol);
  const eixo = new T.Group(); cena.add(eixo);
  const chao = new T.MeshBasicMaterial({ map: mancha(), transparent: true, depthWrite: false, opacity: .5 }), sombra = new T.Mesh(new T.PlaneGeometry(92, 34), chao);
  sombra.position.set(3, -39, -14); sombra.rotation.x = -Math.PI / 2 + .2; cena.add(sombra);

  const base = op.origem ?? "", modelos = new Map<string, Promise<T.Group>>();
  const carrega = (n: string) => { let m = modelos.get(n); if (!m) { m = carregador.loadAsync(`${base}/modelos/${n}.glb`).then((g) => g.scene); m.catch(() => modelos.delete(n)); modelos.set(n, m); } return m; };
  const imagem = new T.Texture(); imagem.colorSpace = T.SRGBColorSpace; imagem.flipY = false; imagem.anisotropy = 8;
  const luz = aroDeLuz(), panos = tecidos(); let fundo: Promise<T.Texture> | null = null; const mapas: Record<string, T.Texture> = { ...panos };
  const materiais = new Map<string, T.Material>();
  const pega = (n: string, cor: Cor) => { const k = n + cor; let m = materiais.get(k); if (!m) materiais.set(k, (m = material(n, cor, { mapas, tela: imagem, luz: luz.material }))); return m; };

  let medida: Medida = { w: op.w, h: op.h, k: op.k }, atual: T.Group | null = null, pedido = 0, sujo = true, visivel = true, vivo = true, arrasto = false;
  let alvoY = REPOUSO.y, alvoX = REPOUSO.x, bY = 0, bX = 0; const giroY: Mola = { x: op.calmo ? alvoY : -.5, v: 0 }, giroX: Mola = { x: alvoX, v: 0 };

  function vestir(partes: T.Group[], cor: Cor) {
    const g = new T.Group();
    for (const p of partes) {
      const c = p.clone(true), pecas: T.Mesh[] = []; c.traverse((o) => { if ((o as T.Mesh).isMesh) pecas.push(o as T.Mesh); });
      for (const m of pecas) { const mat = (m.name || m.parent?.name || "").split("__")[1]?.replace(/_?\d+$/, "") ?? "resina"; m.material = pega(mat, cor); if (mat === "safira") m.renderOrder = 3; }
      g.add(c);
    }
    g.position.z = 17; return g; // o centro do giro é o meio do pulso, não o da caixa
  }

  /* ---- troca: o último quadro fica congelado numa textura e se dissolve sobre o relógio novo ---- */
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), cena2 = new T.Scene();
  let foto: T.FramebufferTexture | null = null, resta = 0, proximo: { g: T.Group; lado: number; prop: number; face?: ImageBitmap } | null = null, prop = 1;
  const veste = (b: ImageBitmap) => { const velha = imagem.image as ImageBitmap | null; if (velha && (velha.width !== b.width || velha.height !== b.height)) imagem.dispose(); imagem.image = b; imagem.needsUpdate = true; velha?.close?.(); sujo = true; };
  const veu = new T.RawShaderMaterial({
    uniforms: { t: { value: null }, a: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusConstantAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusConstantAlphaFactor,
    vertexShader: "attribute vec3 position; varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "precision highp float; uniform sampler2D t; uniform float a; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u) * a; }",
  });
  const pano = new T.Mesh(new T.PlaneGeometry(2, 2), veu); pano.frustumCulled = false; cena2.add(pano);

  function quadro() {
    aro("segundos", agora(), luz.valores); luz.atualiza(); eixo.rotation.set(giroX.x, giroY.x, 0);
    rend.autoClear = true; rend.render(cena, cam);
    if (resta > 0 && foto) {
      const p = resta / DISSOLVE, a = p * p * (3 - 2 * p); veu.uniforms.t.value = foto; veu.uniforms.a.value = a; veu.blendAlpha = a;
      rend.autoClear = false; rend.render(cena2, cam2);
    }
  }
  function medir(m: Medida) {
    medida = m; const { w, h, k } = m; if (!w || !h) return;
    rend.setPixelRatio(k); rend.setSize(w, h, false); foto?.dispose(); foto = null; resta = 0;
    cam.aspect = w / h; const tan = Math.tan((cam.fov * Math.PI) / 360); cam.position.set(0, 0, Math.max(96 / 2 / tan, 92 / 2 / tan / cam.aspect)); cam.lookAt(0, -1, 0); cam.updateProjectionMatrix(); sujo = true;
    if (atual) quadro(); // redesenha já: mudar o tamanho apaga a tela
  }
  medir(medida);

  let q = 0, antes = 0, ultimo = 0;
  const laco = (t: number) => {
    if (!vivo) return; q = requestAnimationFrame(laco); if (!visivel) { antes = t; return; }
    const parado = Math.abs(alvoY - giroY.x) + Math.abs(alvoX - giroX.x) + Math.abs(giroY.v) + Math.abs(giroX.v) < .0008;
    if (!sujo && parado && resta <= 0 && !proximo && t - ultimo < (op.calmo ? 1000 : 50)) return; // parado, só o aro dos segundos anda
    const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = ultimo = t; sujo = false;
    if (proximo) {
      if (atual && !op.calmo) {
        quadro(); const b = rend.getDrawingBufferSize(new T.Vector2()); foto ??= new T.FramebufferTexture(b.x, b.y);
        rend.copyFramebufferToTexture(foto); resta = DISSOLVE; giroY.v += proximo.lado * 5;
      }
      if (atual) eixo.remove(atual); atual = proximo.g; eixo.add(atual); prop = proximo.prop; if (proximo.face) veste(proximo.face); proximo = null;
    }
    mola(giroY, alvoY, arrasto ? 22 : 5.5, dt); mola(giroX, alvoX, arrasto ? 22 : 5.5, dt); quadro();
    if (resta > 0 && (resta -= dt) <= 0) sujo = true; // um último quadro já sem o véu
  };
  q = requestAnimationFrame(laco);

  return {
    async mostrar(slug, cor, pulseira, lado = 0, p = 1, face) {
      const n = ++pedido; fundo ??= mapa(`${base}/modelos/tex/verso-cor.webp`).then((t) => (mapas.fundo = t));
      const [a, b] = await Promise.all([carrega(slug), carrega(`${slug}-${pulseira}`), fundo]);
      if (n !== pedido || !vivo) return face?.close();
      const g = vestir([a, b], cor as Cor); await rend.compileAsync(g, cam, cena); // só entra em cena com os shaders prontos
      if (n !== pedido || !vivo) return face?.close(); proximo?.face?.close(); proximo = { g, lado, prop: p, face };
    },
    rosto(b, p = 1) { // desenho feito para outra proporção não serve ao relógio que está em cena
      if (proximo?.prop === p && proximo.face) { proximo.face.close(); proximo.face = b; } else if (p === prop) veste(b); else b.close();
    },
    medir,
    visivel(v) { visivel = v; sujo = true; },
    olhar(x, y) { if (arrasto || op.calmo) return; const v = Math.round((alvoY - REPOUSO.y) / VOLTA) * VOLTA; alvoY = v + REPOUSO.y + x * .55; alvoX = REPOUSO.x + y * .2; },
    pegar() { arrasto = true; bY = alvoY; bX = alvoX; },
    arrastar(dx, dy) { alvoY = bY + dx * .008; alvoX = Math.max(-1.2, Math.min(.9, bX + dy * .006)); },
    soltar() { arrasto = false; }, // fica onde a pessoa deixou, para dar tempo de olhar o verso
    destruir() {
      vivo = false; cancelAnimationFrame(q); modelos.forEach((m) => m.then((g) => g.traverse((o) => (o as T.Mesh).geometry?.dispose())).catch(() => {}));
      materiais.forEach((m) => m.dispose()); Object.values(mapas).forEach((t) => t.dispose()); imagem.dispose(); luz.solta(); foto?.dispose(); cena.environment?.dispose(); rend.dispose(); rend.forceContextLoss();
    },
  };
}

function mancha() {
  const c = typeof document === "undefined" ? new OffscreenCanvas(512, 128) : Object.assign(document.createElement("canvas"), { width: 512, height: 128 });
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.scale(4, 1); const r = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  r.addColorStop(0, "rgba(12,14,18,.6)"); r.addColorStop(.45, "rgba(12,14,18,.24)"); r.addColorStop(1, "rgba(12,14,18,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}
