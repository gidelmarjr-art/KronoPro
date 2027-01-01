import * as T from "three";
import { agora, aro, desenha, type Aro, type Tela } from "./telas";
import { aroDeLuz, carregador, conjuntos, estudio, halo, material, modeloLeve, mola, type Mola } from "./pecas3d";

/**
 * O Kairo que se desmonta com a rolagem. Cada ato diz onde está cada peça (milímetros sobre o eixo do relógio),
 * de onde a câmera olha e o que a tela e o aro mostram; entre dois atos, tudo é interpolado.
 */
export type Peca = "cristal" | "aro" | "luz" | "tela" | "chip" | "placa" | "bateria" | "motor" | "som" | "bobina" | "coroa" | "caixa" | "sensores" | "fundo" | "pulseiras";
type Grupo = Exclude<Peca, "pulseiras"> | "vedacao" | "parafusos" | "chassi" | "botao" | "pulseiraA" | "pulseiraB";
type Ato = { z: Partial<Record<Grupo, number>>; pul: number; coroa?: number; mira?: [number, number]; giro: [number, number, number]; olha: number; larg: number; tela: Tela; aro: Aro; pe?: Partial<Pick<Ato, "giro" | "mira" | "olha" | "larg">> };

const LONGE = 150;
const ABERTO: Record<Grupo, number> = { cristal: 48, aro: 39, luz: 32, tela: 23, vedacao: 16, parafusos: 12, chip: 9.5, placa: 4, bateria: -6, motor: -6, som: -6, chassi: -15, bobina: -23, caixa: -34, coroa: -34, botao: -34, sensores: -46, fundo: -56, pulseiraA: -34, pulseiraB: -34 };
/** Peças que já saíram do quadro: as de cima vão para a frente, as de baixo para trás. */
const fora = (...g: Grupo[]) => Object.fromEntries(g.map((x, i) => [x, LONGE - Math.min(i, 5) * 9])) as Partial<Record<Grupo, number>>;
const atras = (...g: Grupo[]) => Object.fromEntries(g.map((x, i) => [x, -LONGE + Math.min(i, 5) * 9])) as Partial<Record<Grupo, number>>;
const longe = (z: number) => Math.abs(z) >= LONGE - 45;
const TAMPA: Grupo[] = ["cristal", "aro", "luz", "tela", "vedacao", "parafusos"], PI = Math.PI;

/** Na ordem de etapas.ts: fechado, uma etapa por peça, todas juntas e fechado de novo. `mira` é o ponto (x, y) para onde a câmera olha, quando a peça não está no eixo; `pe`, o que muda com a tela em pé. */
export const ATOS: Ato[] = [
  { z: {}, pul: 0, giro: [-.26, .52, -.1], olha: 0, larg: 104, tela: "mostrador", aro: "segundos" },
  /* cristal   */ { z: { cristal: 25 }, pul: LONGE, giro: [-.36, .78, -.08], olha: 13, larg: 74, tela: "mostrador", aro: "segundos" },
  /* aro       */ { z: { ...fora("cristal"), aro: 19 }, pul: LONGE, giro: [-.62, .5, .12], olha: 12, larg: 68, tela: "mostrador", aro: "segundos" },
  /* luz       */ { z: { ...fora("cristal", "aro"), luz: 15 }, pul: LONGE, giro: [-.42, .5, .1], olha: 9, larg: 62, tela: "escuta", aro: "escuta" },
  /* tela      */ { z: { ...fora("cristal", "aro", "luz"), tela: 17 }, pul: LONGE, giro: [-.3, .72, -.04], olha: 9, larg: 60, tela: "ponteiros", aro: "segundos" },
  /* chip      */ { z: { ...fora(...TAMPA), chip: 11 }, pul: LONGE, mira: [-1, 1.2], giro: [-.66, .46, .2], olha: 7, larg: 38, tela: "ponteiros", aro: "apagado", pe: { mira: [-.5, 1], larg: 49 } },
  /* placa     */ { z: { ...fora(...TAMPA, "chip"), placa: 17 }, pul: LONGE, giro: [-.5, -.42, .14], olha: 13, larg: 54, tela: "ponteiros", aro: "apagado" },
  /* bateria   */ { z: { ...fora(...TAMPA, "chip", "placa"), bateria: 17 }, pul: LONGE, giro: [-.62, .56, -.12], olha: 10, larg: 54, tela: "carga", aro: "apagado" },
  /* motor     */ { z: { ...fora(...TAMPA, "chip", "placa", "bateria"), motor: 12 }, pul: LONGE, mira: [7, -1], giro: [-.6, -.5, .1], olha: 6, larg: 41, tela: "carga", aro: "apagado", pe: { mira: [2, 0], larg: 55 } },
  /* som       */ { z: { ...fora(...TAMPA, "chip", "placa", "bateria"), som: 12 }, pul: LONGE, mira: [-7, 0], giro: [-.6, .52, -.1], olha: 6, larg: 38, tela: "carga", aro: "apagado", pe: { mira: [-1, 0], larg: 55 } },
  /* coroa     */ { z: { ...fora(...TAMPA, "chip", "placa", "bateria") }, pul: LONGE, coroa: 10, mira: [15, 7], giro: [-.5, -.72, -.2], olha: 0, larg: 50, tela: "carga", aro: "apagado", pe: { mira: [9, 4], larg: 60 } },
  /* caixa     */ { z: { ...fora(...TAMPA, "chip", "placa", "bateria", "motor", "som"), chassi: 24 }, pul: LONGE, giro: [-.46, .82, .06], olha: 6, larg: 76, tela: "carga", aro: "apagado" },
  /* fundo     */ { z: { fundo: -21 }, pul: LONGE, giro: [-.3, PI + .74, .08], olha: -11, larg: 68, tela: "pulso", aro: "todos" },
  /* sensores  */ { z: { ...atras("fundo"), sensores: -15 }, pul: LONGE, giro: [-.42, PI + .46, .1], olha: -13, larg: 52, tela: "pulso", aro: "todos", pe: { larg: 58 } },
  /* bobina    */ { z: { ...atras("fundo", "sensores"), bobina: -14 }, pul: LONGE, giro: [-.34, PI - .6, -.06], olha: -10, larg: 56, tela: "pulso", aro: "todos", pe: { larg: 61 } },
  /* pulseiras */ { z: {}, pul: 24, giro: [-.42, 2 * PI - .7, .16], olha: -16, larg: 176, tela: "mostrador", aro: "segundos", pe: { larg: 158 } },
  /* todas     */ { z: ABERTO, pul: 18, coroa: 9, giro: [-.3, 2 * PI - .98, -.05], olha: -4, larg: 162, tela: "mostrador", aro: "segundos", pe: { giro: [-.74, 2 * PI - .62, -.1], olha: -9, larg: 132 } },
  { z: {}, pul: 0, giro: [-.2, 2 * PI - .36, .06], olha: 0, larg: 104, tela: "mostrador", aro: "segundos" },
];
export const TUDO = ATOS.length - 2;
/** De onde a cena parte ao chegar: a vista de todas as peças, como na foto de espera. */
const CHEGADA: Ato = { ...ATOS[TUDO], giro: [-.3, -.98, -.05], pe: { larg: 124 } };
/** A mesma sequência para a tela em pé. */
const emPeDe = (a: Ato): Ato => ({ ...a, ...a.pe }), ATOS_PE = ATOS.map(emPeDe), CHEGADA_PE = emPeDe(CHEGADA);

/** Peça escolhida na vista aberta: quantos milímetros cabem no palco quando ela vem à frente, e se vira de costas. */
const PERTO: Record<Peca, { larg: number; vira?: number; de?: Grupo[] }> = {
  cristal: { larg: 92 }, aro: { larg: 92 }, luz: { larg: 88 }, tela: { larg: 86 }, chip: { larg: 38 }, placa: { larg: 74 }, bateria: { larg: 70 }, motor: { larg: 40 }, som: { larg: 40 },
  bobina: { larg: 74, vira: 1 }, coroa: { larg: 36 }, caixa: { larg: 114, de: ["caixa", "botao"] }, sensores: { larg: 54, vira: 1 }, fundo: { larg: 88, vira: 1 }, pulseiras: { larg: 268, de: ["pulseiraA", "pulseiraB"] },
};

/** Com a tela em pé, o que sobra para o relógio em cada etapa: onde começa e onde termina, em pixels do palco. */
export type Faixa = [topo: number, base: number];
export type Desmonte = {
  /** A página rolou: `u` é a etapa, com a fração entre uma e outra. */
  progresso: (u: number) => void;
  /** Toque na setinha: passeia até a etapa `n` no tempo dela, sem depender da rolagem. */
  passeia: (n: number) => void;
  /** A página parou entre duas peças: a mais perto termina de chegar. */
  assenta: () => void;
  /** `macio` é o ritmo do celular: trocas mais longas, com a peça que sai cruzando o quadro antes de a próxima subir. */
  medir: (faixas?: Faixa[], macio?: boolean) => void;
  escolhe: (p: Peca | null) => void; visivel: (v: boolean) => void; destruir: () => void };
type Op = { calmo: boolean; inicio: number; fonte: string; aoEscolher: (p: Peca | null) => void };

const FOLGA = 1.15; // as pontas da pulseira podem passar um pouco da faixa: elas se apagam antes do texto
/** Ritmo das molas no celular: seguindo o dedo, passeando até a próxima peça e terminando uma troca que parou no meio. */
const DEDO = 9, PASSEIO = 3, POUSO = 4;
const suave = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), leve3 = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;

export async function criarDesmonte(tela: HTMLCanvasElement, op: Op): Promise<Desmonte> {
  // os arquivos saem na frente: baixam e abrem fora da linha principal enquanto a luz do estúdio é calculada aqui
  const leve = Math.min(innerWidth, innerHeight) < 700, pedidos = Promise.all([conjuntos("/modelos/tex/", leve), modeloLeve("/modelos/kairo-aberto.glb"), carregador.loadAsync("/modelos/kairo-silicone.glb")]); pedidos.catch(() => {});
  const rend = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "high-performance" }); rend.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // perguntar por erro trava a tela até o shader compilar
  rend.toneMapping = T.NeutralToneMapping; rend.toneMappingExposure = 1.06; rend.setClearColor(0, 0);
  const folga = () => new Promise<void>((ok) => setTimeout(ok)); await folga(); // cada etapa pesada numa volta própria, para o toque e a rolagem passarem no meio
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(15, 1.6, 10, 3000); cena.environment = estudio(rend, true);
  const chave = new T.DirectionalLight("#fff8ef", leve ? 1.5 : 2.6), contra = new T.DirectionalLight("#dbe6f7", 1); contra.position.set(80, 40, -120); cena.add(chave, chave.target, contra);
  // sombra de uma peça na outra. No celular fica só a oclusão que já vem gravada nas peças: a sombra ao vivo desenha tudo duas vezes
  rend.shadowMap.enabled = !leve; rend.shadowMap.type = T.PCFShadowMap; chave.castShadow = !leve; chave.shadow.mapSize.setScalar(2048); chave.shadow.camera.near = 20; chave.shadow.camera.far = 420; chave.shadow.radius = 3; chave.shadow.normalBias = .05; chave.shadow.bias = -.0004;
  const LUZ = new T.Vector3(-.42, .62, .66).normalize();
  const giro = new T.Group(), corpo = new T.Group(); giro.add(corpo); cena.add(giro);

  /* ---- tela viva ---- */
  const lona = document.createElement("canvas"); lona.width = lona.height = 768; const g2 = lona.getContext("2d")!;
  const velha = document.createElement("canvas"); velha.width = velha.height = 768; const gv = velha.getContext("2d")!; let noVidro = "", mudou = -9, visto = 0; // a imagem anterior, para uma tela se dissolver na outra
  const imagem = new T.CanvasTexture(lona); imagem.colorSpace = T.SRGBColorSpace; imagem.anisotropy = 8;
  const luz = aroDeLuz(), acende = new Float32Array(60);

  const [conj, aberto, pulseira] = await pedidos; await folga();
  const brilho = halo(), extra = { mapas: { halo: brilho }, conj, tela: imagem, luz: luz.material };

  /* ---- cada peça ganha seu grupo ---- */
  const grupos = new Map<Grupo, T.Group>(), centros = new Map<Grupo, T.Vector3>(), feitos = new Map<string, T.Material>(), alvosRaio: T.Mesh[] = [];
  // com oclusão assada nos vértices (estudio/exportar.py), o material multiplica a cor por ela
  const pega = (n: string, ao: boolean) => { const k = n + (ao ? "+ao" : ""); let m = feitos.get(k); if (!m) { m = material(n, "titanio", extra); if (ao) m.vertexColors = true; feitos.set(k, m); } return m; };
  const SEM_SOMBRA = /^(safira|lente|halo|luz|led|poliimida)/;
  for (const cenario of [aberto.scene, pulseira.scene]) {
    const pecas: T.Mesh[] = []; cenario.traverse((o) => { if ((o as T.Mesh).isMesh) pecas.push(o as T.Mesh); });
    for (const m of pecas) {
      const [parte, mat] = (m.name || m.parent?.name || "").split("__"), nome = parte.split("_")[0] as Grupo;
      let g = grupos.get(nome); if (!g) { g = new T.Group(); g.name = nome; grupos.set(nome, g); corpo.add(g); }
      m.material = pega(mat.replace(/_?\d+$/, ""), !!m.geometry.attributes.color); m.userData.sombra = !SEM_SOMBRA.test(mat); m.receiveShadow = !SEM_SOMBRA.test(mat) && mat !== "imagem"; if (mat.startsWith("safira") && nome === "cristal") m.renderOrder = 4; else if (mat.startsWith("safira")) m.renderOrder = 2;
      m.userData.g = nome; g.add(m); alvosRaio.push(m);
    }
  }
  corpo.updateMatrixWorld(true);
  grupos.forEach((g, n) => { const c = new T.Box3().setFromObject(g).getCenter(new T.Vector3()); centros.set(n, c); });

  /* ---- estado ---- */
  let u = op.inicio, alvoU = op.inicio, chegada = op.inicio > .15 || op.calmo ? 0 : 1, nasceu = 0, vivo = true, vis = true, largura = 1, altura = 1, w0 = 0, h0 = 0, sujo = true, desenhada = "", ultimo = 0;
  // no celular a etapa anda por mola: guarda a velocidade, então uma troca pode começar, mudar de rumo ou ser interrompida sem tranco
  let macio = false, ritmo = DEDO, passeio: number | null = null; const pos: Mola = { x: op.inicio, v: 0 }, alvo = () => (macio && passeio !== null ? passeio : alvoU);
  let escolhida: Peca | null = null; const focos = new Map<Peca, Mola>(); (Object.keys(PERTO) as Peca[]).forEach((p) => focos.set(p, { x: 0, v: 0 }));
  const livreY: Mola = { x: 0, v: 0 }, livreX: Mola = { x: 0, v: 0 }, olharX: Mola = { x: 0, v: 0 }, olharY: Mola = { x: 0, v: 0 }; let aY = 0, aX = 0, oX = 0, oY = 0, arrasto = false, bY = 0, bX = 0, px = 0, py = 0, andou = 0;
  const de = (p: Peca) => PERTO[p].de ?? [p as Grupo];
  const frente = new T.Vector3(), v1 = new T.Vector3(), eixoPulso = new T.Vector3(0, 0, -20), qBase = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler();
  const veu = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.MeshBasicMaterial({ color: "#12151a", transparent: true, depthWrite: false, toneMapped: false })); veu.renderOrder = 5; veu.visible = false; cena.add(veu);

  let faixas: Faixa[] = [];
  const faixa = (i: number): Faixa => faixas[i] ?? [altura * .12, altura * .54];
  function medir(novas?: Faixa[], jeito?: boolean) {
    if (novas) { faixas = novas; sujo = true; }
    if (jeito !== undefined && jeito !== macio) { macio = jeito; passeio = null; pos.x = u; pos.v = 0; }
    const dono = tela.parentElement!, w = dono.clientWidth, h = dono.clientHeight; if (!w || !h) return;
    const k = Math.min(devicePixelRatio, 1.75);
    if (w === w0 && h === h0 && Math.abs(rend.getPixelRatio() - k) < .01) return;
    w0 = w; h0 = h; largura = w; altura = h; rend.setPixelRatio(k); rend.setSize(w, h, false); cam.aspect = w / h; sujo = true;
  }

  function posa(t: number) {
    const emPe = largura / altura < 1, c = Math.min(ATOS.length - 1, Math.max(0, u)), i = Math.min(ATOS.length - 2, Math.floor(c)), chega = chegada > 0, x = c - i, calma = macio && !chega, f = chega ? suave(1 - chegada) : calma ? mix(leve3(x), x, .6 * leve3((Math.abs(pos.v) - 1.2) / 1.5)) : suave(Math.min(1, Math.max(0, (x - .2) / .6)));
    const lista = emPe ? ATOS_PE : ATOS, A = chega ? (emPe ? CHEGADA_PE : CHEGADA) : lista[i], B = chega ? lista[0] : lista[i + 1], za = (a: Ato, g: Grupo) => a.z[g] ?? 0;
    // (em uma troca só, a passagem começa e termina devagar; em várias seguidas, o relógio não para em cada peça do caminho)
    /* no celular as peças se revezam: a que sai ganha velocidade aos poucos e cruza o quadro; a que vem só sobe depois que o caminho abriu. Na volta, o mesmo ao contrário */
    const leva = (a: number, b: number) => {
      if (!calma || a === b) return mix(a, b, f); const la = longe(a), lb = longe(b);
      return mix(a, b, la === lb ? (Math.abs(b) > Math.abs(a) ? leve3((x - .2) / .8) : leve3(x / .8)) : lb ? f ** 1.6 : 1 - (1 - f) ** 1.6);
    };
    const foco = Math.max(0, ...[...focos.values()].map((m) => m.x));

    const ra = A.giro, rb = B.giro, voo = op.calmo ? 0 : 1;
    const rx = mix(ra[0], rb[0], f) + livreX.x + olharY.x * .08 + Math.sin(t * .5) * .012 * voo, ry = mix(ra[1], rb[1], f) + livreY.x + olharX.x * .14 + Math.sin(t * .37) * .03 * voo, rz = mix(ra[2], rb[2], f);
    giro.rotation.set(rx, ry, rz);

    // câmera: enquadra `larg` milímetros na largura útil do palco e centra no ponto `olha` do eixo
    const ma = A.mira ?? [0, 0], mb = B.mira ?? [0, 0], olha = new T.Vector3(mix(ma[0], mb[0], f), mix(ma[1], mb[1], f), mix(A.olha, B.olha, f)).applyEuler(giro.rotation), eTudo = chega ? 1 - f : Math.max(0, 1 - Math.abs(c - TUDO) * 2.2), larg = mix(A.larg, B.larg, f) * (calma ? 1 + .1 * (4 * x * (1 - x)) ** 2 : 1); // e a câmera recua um pouco no meio da troca
    // em pé, o relógio ocupa a faixa livre entre a barra de progresso e o texto da etapa; com o celular deitado, só desce da barra (`cima`)
    const fa = faixa(chega ? 0 : i), fb = faixa(chega ? 0 : i + 1), cabe = (x: Faixa, n: number) => Math.min(largura * .5, (x[1] - x[0]) * .5 * (n === TUDO ? 1 : FOLGA));
    const cima = altura < 480 ? 70 : 0, meia = emPe ? mix(cabe(fa, i), cabe(fb, i + 1), f) : Math.min(largura * .29, (altura - cima) * .5), tan = Math.tan((cam.fov * Math.PI) / 360), dist = ((larg / 2) / (meia * (emPe ? 1 : mix(1, 1.5, eTudo)) / (altura / 2))) / tan;
    cam.position.set(olha.x, olha.y, olha.z + dist); cam.lookAt(olha); cam.near = Math.max(10, dist * .45); cam.far = dist + 600;
    // o relógio mora à direita do texto; em pé, acima dele
    const dx = emPe ? 0 : mix(.2, 0, eTudo), dy = emPe ? mix(fa[0] + fa[1], fb[0] + fb[1], f) / 2 / altura - .5 : cima / 2 / altura + mix(0, -.015, eTudo);
    cam.setViewOffset(largura, altura, -dx * largura, -dy * altura, largura, altura); cam.updateProjectionMatrix();

    // a peça escolhida sai da fila, vem para a frente de tudo, cresce e vira de frente; um véu escurece as outras
    const perto = dist * .36; frente.set(olha.x, olha.y, olha.z + perto).applyQuaternion(qBase.setFromEuler(giro.rotation).invert());
    veu.position.set(olha.x, olha.y, olha.z + Math.min(95, perto * .7)); veu.visible = foco > .002; (veu.material as T.MeshBasicMaterial).opacity = .88 * foco;
    // a luz segue o enquadramento, para a sombra ter sempre a mesma nitidez; com uma peça à frente, segue a peça
    chave.target.position.set(olha.x, olha.y, olha.z + perto * foco); chave.position.copy(chave.target.position).addScaledVector(LUZ, 200); const lado = larg * mix(mix(.8, 1.05, eTudo), .7, foco), sc = chave.shadow.camera; if (Math.abs(sc.right - lado) > .01) { sc.left = sc.bottom = -lado; sc.right = sc.top = lado; sc.updateProjectionMatrix(); }
    grupos.forEach((g, n) => {
      const z = leva(za(A, n), za(B, n)); let y = 0, lx = 0;
      const pul = leva(A.pul, B.pul); if (n === "pulseiraA") y = pul; if (n === "pulseiraB") y = -pul;
      if (n === "coroa") lx = leva(A.coroa ?? 0, B.coroa ?? 0);
      g.position.set(lx, y, z); g.quaternion.identity(); g.scale.setScalar(1);
      for (const [p, m] of focos) if (m.x > .001 && de(p).includes(n)) {
        const meio = p === "pulseiras" ? eixoPulso : centros.get(p as Grupo)!, k = mix(1, (larg / PERTO[p].larg) * (1 - perto / dist) * (emPe ? 1.75 : 1), m.x);
        q1.setFromEuler(e1.set(-.42 + livreX.x, (PERTO[p].vira ? Math.PI : 0) + .42 + livreY.x, 0)).premultiply(qBase); q2.identity().slerp(q1, m.x);
        g.position.add(meio).lerp(frente, m.x).sub(v1.copy(meio).multiplyScalar(k).applyQuaternion(q2)); if (p === "pulseiras") g.position.add(v1.set(0, y * k * m.x, 0).applyQuaternion(q2)); g.quaternion.copy(q2); g.scale.setScalar(k);
      }
      // o que está guardado longe não é desenhado. No celular, a peça que vai ou volta aparece o caminho inteiro: sumir no meio dele seria um salto
      const anda = calma && x > .001 && x < .999 && (longe(za(A, n)) !== longe(za(B, n)) || A.pul !== B.pul); g.visible = anda || (Math.abs(z) < LONGE - 45 && Math.abs(y) < LONGE - 10);
      const perde = Math.abs(z) > 62; g.children.forEach((m) => { m.castShadow = m.userData.sombra && !perde; }); // o que já saiu do quadro não faz sombra em quem ficou
    });

    /* tela e aro do ato mais próximo */
    const P = chega ? CHEGADA : ATOS[Math.round(c)], h = agora(), nome = escolhida === "luz" ? "escuta" : P.tela, vai = calma ? Math.min(1, (t - (nome === noVidro ? mudou : t)) / .55) : 1, quadro = nome === "escuta" || nome === "pulso" || vai < 1 ? String(t) : `${nome}${h.h}${h.m}${nome === "ponteiros" ? Math.floor(h.s * 8) : ""}`;
    if (nome !== noVidro) { if (noVidro && calma) { gv.drawImage(lona, 0, 0); mudou = t; } noVidro = nome; }
    if (quadro !== desenhada) {
      desenhada = quadro; desenha(g2, 768, nome, { ...h, s: nome === "escuta" || nome === "pulso" ? t : h.s }, op.fonte); imagem.needsUpdate = true;
      if (vai < 1) { g2.save(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalAlpha = 1 - leve3(vai); g2.drawImage(velha, 0, 0); g2.restore(); }
    }
    const padrao = escolhida === "luz" ? "escuta" : P.aro; aro(padrao, padrao === "escuta" ? { ...h, s: t % 60 } : h, acende);
    const passa = calma ? 1 - Math.exp(-Math.min(.05, t - visto) * 9) : 1; visto = t; for (let k = 0; k < 60; k++) luz.valores[k] += (acende[k] - luz.valores[k]) * passa; luz.atualiza();
    return foco;
  }

  let id = 0, antes = 0, mouse: [number, number] | null = null, olhado = 0;
  const laco = (ms: number) => {
    if (!vivo) return; id = requestAnimationFrame(laco); if (!vis) { antes = ms; return; }
    // o raio testa todos os triângulos: o cursor é conferido no máximo oito vezes por segundo, nunca a cada movimento
    if (mouse && !arrasto && ms - olhado > 125) { tela.style.cursor = naVista() && acha(...mouse) ? "pointer" : "grab"; mouse = null; olhado = ms; }
    const dt = Math.min(.05, (ms - antes) / 1000 || .016);
    const parado = !chegada && Math.abs(alvo() - u) < .0004 && !arrasto && Math.abs(aY - livreY.x) + Math.abs(aX - livreX.x) + Math.abs(oX - olharX.x) + Math.abs(oY - olharY.x) < .002 && [...focos].every(([p, m]) => Math.abs((p === escolhida ? 1 : 0) - m.x) < .001);
    if (parado && !sujo && ms - ultimo < (op.calmo ? 1000 : 30)) return; // em repouso, só a deriva lenta e o segundo que passa
    antes = ms; ultimo = ms; sujo = false;
    // as peças chegam separadas e se juntam; se a pessoa já começou a descer, juntam-se depressa
    if (chegada) { nasceu ||= ms; if (ms - nasceu > 500 || alvoU > .1) chegada = Math.max(0, chegada - dt / (alvoU > .1 ? .5 : 1.9)); }
    else if (macio) { mola(pos, alvo(), ritmo, dt); u = pos.x; }
    else u += (alvoU - u) * (1 - Math.exp(-dt * (op.calmo ? 60 : 9)));
    mola(livreY, aY, arrasto ? 24 : 7, dt); mola(livreX, aX, arrasto ? 24 : 7, dt); mola(olharX, oX, 5, dt); mola(olharY, oY, 5, dt);
    focos.forEach((m, p) => { mola(m, p === escolhida ? 1 : 0, p === escolhida ? 5.2 : 7, dt); if (m.x < .0005 && p !== escolhida) { m.x = 0; m.v = 0; } });
    posa(ms / 1000); rend.render(cena, cam);
  };

  /* ---- ponteiro: arrasta para girar, toca para escolher ---- */
  const corte = new AbortController(), o = { signal: corte.signal }, raio = new T.Raycaster(), ponto = new T.Vector2();
  const naVista = () => Math.abs(u - TUDO) < .45;
  const acha = (x: number, y: number): Peca | null => {
    const b = tela.getBoundingClientRect(); ponto.set(((x - b.x) / b.width) * 2 - 1, -((y - b.y) / b.height) * 2 + 1); raio.setFromCamera(ponto, cam);
    const h = raio.intersectObjects(alvosRaio.filter((m) => m.parent?.visible), false)[0]; if (!h) return null; const n = h.object.userData.g as Grupo;
    return n === "pulseiraA" || n === "pulseiraB" ? "pulseiras" : n === "botao" || n === "chassi" ? "caixa" : n === "vedacao" ? "aro" : n === "parafusos" ? "placa" : n;
  };
  tela.addEventListener("pointerdown", (e) => { arrasto = true; andou = 0; px = e.clientX; py = e.clientY; bY = aY; bX = aX; if (e.pointerType === "mouse") tela.setPointerCapture(e.pointerId); }, o);
  tela.addEventListener("pointermove", (e) => {
    if (arrasto) { const dx = e.clientX - px, dy = e.clientY - py; andou = Math.max(andou, Math.hypot(dx, dy)); aY = bY + dx * .007; aX = e.pointerType === "mouse" ? Math.max(-.7, Math.min(.9, bX + dy * .005)) : 0; }
    else if (e.pointerType === "mouse") { const b = tela.getBoundingClientRect(); oX = (e.clientX - b.x) / b.width - .5; oY = (e.clientY - b.y) / b.height - .5; mouse = [e.clientX, e.clientY]; }
  }, o);
  const solta = (e: PointerEvent) => { if (!arrasto) return; arrasto = false; if (andou < 7 && e.type === "pointerup" && naVista()) { const p = acha(e.clientX, e.clientY); op.aoEscolher(p === escolhida ? null : p); } if (!escolhida) { aY = 0; aX = 0; } else { aY = Math.max(-1.2, Math.min(1.2, aY)); } };
  tela.addEventListener("pointerup", solta, o); tela.addEventListener("pointercancel", solta, o);
  tela.addEventListener("pointerleave", () => { oX = oY = 0; mouse = null; }, o);

  medir(); posa(0);
  // materiais compilam em paralelo; as imagens sobem para a placa de vídeo uma por quadro, sem travar a página
  const compila = rend.compileAsync(cena, cam);
  for (const t of new Set(Object.values(conj).flatMap((c) => Object.values(c)))) if (t && vivo) { rend.initTexture(t); await folga(); }
  await compila;
  grupos.forEach((g) => { g.visible = true; }); rend.render(cena, cam); id = requestAnimationFrame(laco);
  return {
    progresso(v) { alvoU = v; if (op.calmo) u = v; if (passeio !== null && Math.abs(v - passeio) > .06) { passeio = null; ritmo = DEDO; } }, // rolou para longe do passeio: o dedo retoma o comando
    passeia(n) { const d = Math.max(1, Math.abs(n - u)); const volta = d < 1.5 ? Math.abs(ATOS[n].giro[1] - ATOS[Math.round(u)].giro[1]) : 0; passeio = alvoU = n; ritmo = Math.max(1.8, PASSEIO / (1 + .2 * (d - 1) + .1 * volta)); }, // toques seguidos somam etapas, e o passeio inteiro ganha tempo; virar o relógio de costas também
    assenta() { if (passeio !== null) return; passeio = Math.round(alvoU); ritmo = POUSO; },
    escolhe(p) { if (p !== escolhida) { aY = 0; aX = 0; } escolhida = p; sujo = true; const v = grupos.get("cristal"); v?.children.forEach((m) => { m.renderOrder = p === "cristal" ? 6 : 4; }); },
    medir, visivel(v) { vis = v; sujo = true; },
    destruir() {
      vivo = false; cancelAnimationFrame(id); corte.abort(); feitos.forEach((m) => m.dispose()); luz.solta(); [imagem, brilho, ...Object.values(conj).flatMap((c) => Object.values(c))].forEach((t) => t?.dispose()); chave.shadow.map?.dispose();
      alvosRaio.forEach((m) => m.geometry.dispose()); cena.environment?.dispose(); rend.dispose(); rend.forceContextLoss();
    },
  };
}
