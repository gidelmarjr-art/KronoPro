"use client";
import { useEffect, useRef } from "react";
import { semMovimento } from "./Rolagem";
import { agora, aro, desenha, type Aro, type Tela } from "@/lib/relogio/telas";
import { fonteDasTelas } from "@/lib/relogio/hora";

/** Matriz que leva um quadrado de lado L aos quatro cantos da tela fotografada (px): a tela viva cola na foto em perspectiva. */
function perspectiva(L: number, q: [number, number][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const d = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / L, (y1 - y0 + g * y1) / L, 0, g / L, (x3 - x0 + h * x3) / L, (y3 - y0 + h * y3) / L, 0, h / L, 0, 0, 1, 0, x0, y0, 0, 1].join(",")})`;
}
const LADO = 720, MM = LADO / 38.4; // o quadro cobre 38,4 mm: a tela e o aro de luz
const VOLTA = 950, HORA = 640, FIM = 1300; // o despertar, em ms: os sessenta pontos acendem em VOLTA, a hora surge a partir de HORA, e em FIM o aro passa a contar os segundos

/** A tela e o aro do Kairo, desenhados ao vivo sobre a foto dele. `cantos` vem do estúdio, em fração da foto. Trocar de tela dissolve uma na outra.
 *  Com `desperta`, na chegada ao site o relógio começa apagado e acende ponto por ponto (ver data-entrada em hora.ts). */
export function TelaViva({ cantos, tela = "mostrador", luz = "segundos", desperta = false }: { cantos: number[][]; tela?: Tela; luz?: Aro; desperta?: boolean }) {
  const r = useRef<HTMLCanvasElement>(null), quer = useRef({ tela, luz });
  useEffect(() => { quer.current = { tela, luz }; }, [tela, luz]);
  useEffect(() => {
    const el = r.current!, dono = el.parentElement!, g = el.getContext("2d")!, lona = document.createElement("canvas"); lona.width = lona.height = 600; const g2 = lona.getContext("2d")!;
    const alvo = new Float32Array(60), v = new Float32Array(60), lado = 35.5 * MM, calmo = semMovimento(); let t = 0, vis = true, vivo = true, fonte = "system-ui", na = quer.current.tela, forca = 1;
    const raiz = document.documentElement.dataset; let dorme = desperta && !!raiz.entrada && !calmo, nasce = 0, pronta = false;
    /** Um quadro do despertar: põe em `v` a luz de cada ponto e em `forca` a da hora. */
    const acorda = () => {
      if (!nasce && raiz.entrada === "vai") nasce = performance.now();
      const p = nasce ? performance.now() - nasce : 0, acesos = Math.sin(Math.min(1, p / VOLTA) * Math.PI / 2) * 60;
      for (let i = 0; i < 60; i++) v[i] += (Math.min(1, Math.max(0, acesos - i)) - v[i]) * .55;
      forca = pronta ? Math.min(1, Math.max(0, (p - HORA) / 420)) : 0; if (p > FIM && pronta) dorme = false;
    };
    const pinta = () => {
      const h = agora(), q = quer.current, s = q.luz === "escuta" ? { ...h, s: (performance.now() / 1000) % 60 } : h;
      if (dorme) acorda();
      else if (q.tela !== na) { forca -= calmo ? 1 : .2; if (forca <= 0) { na = q.tela; forca = 0; } } else forca = Math.min(1, forca + (calmo ? 1 : .16));
      if (forca) desenha(g2, 600, na, na === "escuta" || na === "pulso" ? { ...h, s: performance.now() / 1000 } : h, fonte); if (!dorme) aro(q.luz, s, alvo); for (let i = 0; !dorme && i < 60; i++) v[i] += (alvo[i] - v[i]) * (calmo ? 1 : .34);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LADO, LADO); g.translate(LADO / 2, LADO / 2);
      g.save(); g.globalAlpha = forca; g.beginPath(); g.arc(0, 0, lado / 2, 0, Math.PI * 2); g.clip(); g.drawImage(lona, -lado / 2, -lado / 2, lado, lado); g.restore();
      for (let i = 0; i < 60; i++) { g.save(); g.rotate((i / 60) * Math.PI * 2); g.fillStyle = `rgb(255 ${83 + v[i] * 50} ${36 + v[i] * 40} / ${.1 + v[i] * .9})`; g.fillRect(-.72 * MM, -18.95 * MM, 1.44 * MM, 1.0 * MM); g.restore(); }
    };
    const bate = () => { clearTimeout(t); if (!vivo || !vis) return; pinta(); t = window.setTimeout(bate, calmo ? 1000 : dorme ? 16 : 66); };
    const mede = () => { const w = dono.clientWidth, h = dono.clientHeight; el.style.transform = perspectiva(LADO, cantos.map(([x, y]) => [x * w, y * h]) as [number, number][]); };
    const ro = new ResizeObserver(mede); ro.observe(dono); mede();
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; bate(); }); io.observe(dono);
    fonteDasTelas().then((f) => { fonte = f; pronta = true; el.classList.add("acesa"); bate(); });
    return () => { vivo = false; clearTimeout(t); ro.disconnect(); io.disconnect(); };
  }, [cantos, desperta]);
  return <canvas ref={r} className="tela-viva" width={LADO} height={LADO} aria-hidden />;
}
