import type { Cena, Medida } from "./cena3d";
import { agora, desenha, type Tela } from "@/lib/relogio/telas";
import { fonteDasTelas } from "@/lib/relogio/hora";
import medidas from "@/lib/catalogo/medidas.json";

export type Palco = Pick<Cena, "mostrar" | "destruir"> & { mostrador: (t: Tela) => void };

/** Há placa de vídeo de verdade? Sem ela, compilar a cena segura o navegador inteiro, então não vale adiantar. */
export function temPlaca() {
  try {
    const g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    g?.getExtension("WEBGL_lose_context")?.loseContext(); return !!g;
  } catch { return false; }
}

/** Monta a tela dentro de `dono` e liga ponteiro, tamanho e visibilidade à cena, que roda fora da linha principal da página. */
export async function abrirPalco(dono: HTMLElement, op: { calmo?: boolean }): Promise<Palco> {
  const tela = document.createElement("canvas"); dono.append(tela);
  const medida = (): Medida => ({ w: dono.clientWidth, h: dono.clientHeight, k: Math.min(devicePixelRatio, 2) });
  let c: Cena, fim = () => {};
  try {
    if (typeof Worker === "function" && "transferControlToOffscreen" in tela) {
      const w = new Worker(new URL("./cena3d.worker.ts", import.meta.url), { type: "module" }), espera = new Map<number, [() => void, (e: Error) => void]>(); let n = 0;
      w.onmessage = (e) => { const p = espera.get(e.data.n); espera.delete(e.data.n); if (e.data.erro) p?.[1](new Error(e.data.erro)); else p?.[0](); };
      w.onerror = (e) => { espera.forEach((p) => p[1](new Error(e.message || "worker"))); espera.clear(); };
      const pede = (f: string, a: unknown[], t: Transferable[] = []) => new Promise<void>((ok, no) => { espera.set(++n, [ok, no]); w.postMessage({ f, a, n }, t); });
      const manda = (f: string) => (...a: unknown[]) => w.postMessage({ f, a });
      fim = () => w.terminate();
      const fora = tela.transferControlToOffscreen();
      await pede("criar", [fora, { ...op, ...medida(), origem: location.origin }], [fora]);
      c = { mostrar: (...a) => pede("mostrar", a, a[5] ? [a[5]] : []), rosto: (b, p) => w.postMessage({ f: "rosto", a: [b, p] }, [b]), medir: manda("medir"), visivel: manda("visivel"), olhar: manda("olhar"), pegar: manda("pegar"), arrastar: manda("arrastar"), soltar: manda("soltar"), destruir: () => { manda("destruir")(); setTimeout(fim, 300); } };
    } else c = (await import("./cena3d")).criarCena(tela, { ...op, ...medida() });
  } catch (e) { fim(); tela.remove(); throw e; }

  /* o mostrador é desenhado aqui, onde a fonte do site existe, e vai pronto para a cena */
  const lona = document.createElement("canvas"); lona.width = lona.height = 640; const g = lona.getContext("2d")!, fonte = await fonteDasTelas();
  let nome: Tela = "mostrador", visto = true, vivo = true, t = 0, feito = "", prop = 1, vez = 0;
  const retrato = (p: number) => { desenha(g, 640, nome, agora(), fonte, p); return createImageBitmap(lona, { imageOrientation: "flipY", premultiplyAlpha: "none" }); };
  const pinta = async () => {
    clearTimeout(t); if (!vivo) return; const h = agora(), chave = nome === "mostrador" ? `${h.h}:${h.m}` : String(Math.floor(h.s * (nome === "pulso" ? 14 : 5)));
    if (visto && feito !== nome + chave) { feito = nome + chave; const p = prop, b = await retrato(p); if (!vivo) return b.close(); c.rosto(b, p); }
    t = window.setTimeout(pinta, op.calmo || nome === "mostrador" ? 1000 : nome === "pulso" ? 70 : 200);
  };
  await pinta();
  /* cada caixa tem a proporção da sua tela: o mostrador novo vai junto com o relógio, para os dois trocarem no mesmo quadro */
  const mostrar: Cena["mostrar"] = async (slug, cor, pulseira, lado) => {
    const n = ++vez, p = medidas[slug as keyof typeof medidas]?.tela ?? 1, face = await retrato(p);
    if (n !== vez || !vivo) return face.close();
    await c.mostrar(slug, cor, pulseira, lado, p, face);
    if (n === vez && vivo) { prop = p; feito = ""; void pinta(); } // o mostrador pode ter mudado enquanto o relógio carregava
  };

  const ro = new ResizeObserver(() => c.medir(medida())); ro.observe(dono);
  const io = new IntersectionObserver(([e]) => { visto = e.isIntersecting; c.visivel(visto); }, { rootMargin: "80px" }); io.observe(dono);
  const corte = new AbortController(), o = { signal: corte.signal };
  let x0 = 0, y0 = 0, preso = false;
  const solta = () => { if (preso) { preso = false; c.soltar(); } };
  tela.addEventListener("pointerdown", (e) => { preso = true; x0 = e.clientX; y0 = e.clientY; tela.setPointerCapture(e.pointerId); c.pegar(); }, o);
  tela.addEventListener("pointermove", (e) => {
    if (preso) c.arrastar(e.clientX - x0, e.pointerType === "mouse" ? e.clientY - y0 : 0);
    else if (e.pointerType === "mouse") { const b = tela.getBoundingClientRect(); c.olhar((e.clientX - b.x) / b.width - .5, (e.clientY - b.y) / b.height - .5); }
  }, o);
  tela.addEventListener("pointerup", solta, o); tela.addEventListener("pointercancel", solta, o);
  tela.addEventListener("pointerleave", () => { if (!preso) c.olhar(0, 0); }, o);
  return { mostrar, mostrador(n) { nome = n; void pinta(); }, destruir() { vivo = false; clearTimeout(t); corte.abort(); ro.disconnect(); io.disconnect(); c.destruir(); tela.remove(); } };
}
