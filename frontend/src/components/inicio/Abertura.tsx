"use client";
import { useEffect, useRef } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { Marca } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { reais } from "@/lib/catalogo/catalogo";
import CANTOS from "@/lib/relogio/hero.json";
import { agora, aro, desenha } from "@/lib/relogio/telas";
import { fonteDasTelas } from "@/lib/relogio/hora";
import { semMovimento } from "@/components/base/Rolagem";
import { Desmonte } from "./Desmonte";

/** Matriz que leva um quadrado de lado L aos quatro cantos da tela fotografada (px): a tela viva cola na foto em perspectiva. */
function perspectiva(L: number, q: [number, number][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const d = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / L, (y1 - y0 + g * y1) / L, 0, g / L, (x3 - x0 + h * x3) / L, (y3 - y0 + h * y3) / L, 0, h / L, 0, 0, 1, 0, x0, y0, 0, 1].join(",")})`;
}
const LADO = 720, MM = LADO / 38.4; // o quadro cobre 38,4 mm: a tela e o aro de luz

function TelaViva() {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = r.current!, dono = el.parentElement!, g = el.getContext("2d")!, lona = document.createElement("canvas"); lona.width = lona.height = 600; const g2 = lona.getContext("2d")!;
    const v = new Float32Array(60), lado = 35.5 * MM; let t = 0, vis = true, vivo = true, fonte = "system-ui";
    const pinta = () => {
      const h = agora(); desenha(g2, 600, "mostrador", h, fonte); aro("segundos", h, v);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LADO, LADO); g.translate(LADO / 2, LADO / 2);
      g.save(); g.beginPath(); g.arc(0, 0, lado / 2, 0, Math.PI * 2); g.clip(); g.drawImage(lona, -lado / 2, -lado / 2, lado, lado); g.restore();
      for (let i = 0; i < 60; i++) { g.save(); g.rotate((i / 60) * Math.PI * 2); g.fillStyle = `rgb(255 ${83 + v[i] * 50} ${36 + v[i] * 40} / ${.1 + v[i] * .9})`; g.fillRect(-.72 * MM, -18.95 * MM, 1.44 * MM, 1.0 * MM); g.restore(); }
    };
    const bate = () => { clearTimeout(t); if (!vivo || !vis) return; pinta(); t = window.setTimeout(bate, semMovimento() ? 1000 : 66); };
    const mede = () => { const w = dono.clientWidth, h = dono.clientHeight; el.style.transform = perspectiva(LADO, CANTOS.map(([x, y]) => [x * w, y * h]) as [number, number][]); };
    const ro = new ResizeObserver(mede); ro.observe(dono); mede();
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; bate(); }); io.observe(dono);
    fonteDasTelas().then((f) => { fonte = f; el.classList.add("acesa"); bate(); });
    return () => { vivo = false; clearTimeout(t); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={r} className="hero-tela" width={LADO} height={LADO} aria-hidden />;
}

export function Abertura({ aPartir }: { aPartir: number | null }) {
  const r = useRef<HTMLDivElement>(null); const { provar } = useLoja();
  useEffect(() => {
    // o relógio e o túnel andam em passos diferentes com o cursor: dá para sentir a distância entre os dois
    if (semMovimento() || matchMedia("(hover: none)").matches) return;
    const el = r.current!, f = el.querySelector<HTMLElement>(".hero-fundo")!, w = el.querySelector<HTMLElement>(".hero-relogio")!; let x = 0, y = 0, ax = 0, ay = 0, id = 0, antes = 0;
    const laco = (t: number) => { const k = 1 - Math.exp(-Math.min(50, t - antes) * .006); antes = t; ax += (x - ax) * k; ay += (y - ay) * k; f.style.transform = `translate3d(${ax * 14}px, ${ay * 10}px, 0)`; w.style.transform = `translate3d(${ax * -16}px, ${ay * -11}px, 0)`; id = Math.abs(x - ax) + Math.abs(y - ay) > .002 ? requestAnimationFrame(laco) : 0; };
    const mv = (e: PointerEvent) => { x = e.clientX / innerWidth - .5; y = e.clientY / innerHeight - .5; if (!id) { antes = performance.now(); id = requestAnimationFrame(laco); } };
    el.addEventListener("pointermove", mv); return () => { cancelAnimationFrame(id); el.removeEventListener("pointermove", mv); };
  }, []);
  return (
    <div className="abre">
      <div className="hero" ref={r}>
        <div className="hero-fundo" />
        <div className="hero-letras" aria-hidden><Marca id="ha" texto="KRON" rotulo={null} className="hero-kron" /><Marca id="hb" texto="PRO" de={5} rotulo={null} className="hero-pro" /><Marca id="hc" texto="OPRO" de={4} rotulo={null} className="hero-opro" /></div>
        <div className="hero-relogio"><span className="hero-foto" /><TelaViva /></div>
        <div className="hero-texto">
          <h1>O relógio que responde antes do celular</h1>
          <p>KronoPro é um relógio inteligente com IA própria e um aro de luz que avisa sem fazer barulho.{aPartir !== null && ` A partir de ${reais(aPartir)}.`}</p>
          <div><Ligacao href="/#montar" className="botao cheio">Montar o meu</Ligacao><button className="liga" onClick={() => provar(null)}>Provar no pulso</button></div>
        </div>
      </div>
      <Desmonte />
    </div>
  );
}
