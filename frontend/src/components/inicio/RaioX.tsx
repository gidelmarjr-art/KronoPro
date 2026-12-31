"use client";
import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { semMovimento } from "@/components/base/Rolagem";

/** Onde está o centro do mostrador em cada foto (fração da largura e da altura) e o raio dele (fração da largura). */
const DEITADA = { w: 2200, h: 1300, x: .675, y: .5, r: .155 }, EM_PE = { w: 1000, h: 1640, x: .5, y: .4, r: .275 };
function Camada({ lado, alt }: { lado: "fora" | "dentro"; alt: string }) {
  const p = { alt, sizes: "(max-aspect-ratio: 1/1) 100vw, 110vw", quality: 82 }, { props: { srcSet: larga, ...img } } = getImageProps({ ...p, src: `/fotos/raiox-${lado}.jpg`, width: DEITADA.w, height: DEITADA.h }), { props: { srcSet: alta } } = getImageProps({ ...p, src: `/fotos/raiox-p-${lado}.jpg`, width: EM_PE.w, height: EM_PE.h });
  return <picture className={`rx-${lado}`}><source media="(max-aspect-ratio: 1/1)" srcSet={alta} sizes={p.sizes} /><source srcSet={larga} sizes={p.sizes} />
    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt vem de getImageProps */}
    <img {...img} loading="lazy" draggable={false} /></picture>;
}

/** A lente feita do próprio aro de luz: onde ela passa, o relógio fica transparente. Segue o cursor ou o dedo; sozinha, passeia pelo mostrador. */
export function RaioX() {
  const r = useRef<HTMLElement>(null);
  useEffect(() => {
    const secao = r.current!, el = secao.querySelector<HTMLElement>(".rx-cena")!, calmo = semMovimento(); let id = 0, vis = false, antes = 0, x = -1, y = -1, mao: [number, number] | null = null, solta = 0;
    const centro = () => {
      const w = el.clientWidth, h = el.clientHeight, f = matchMedia("(max-aspect-ratio: 1/1)").matches ? EM_PE : DEITADA, e = Math.max(w / f.w, h / f.h), pos = getComputedStyle(el.querySelector("img")!).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      return { x: f.x * f.w * e - (f.w * e - w) * pos[0], y: f.y * f.h * e - (f.h * e - h) * pos[1], r: f.r * f.w * e };
    };
    let c = centro(); const poe = () => { el.style.setProperty("--x", `${x}px`); el.style.setProperty("--y", `${y}px`); };
    const medir = () => { c = centro(); el.style.setProperty("--r", `${c.r * .66}px`); if (x < 0 || calmo) { x = c.x; y = c.y; poe(); } };
    const laco = (t: number) => {
      if (!vis) { id = 0; return; } const dt = Math.min(50, t - antes); antes = t; const k = 1 - Math.exp(-dt * (mao ? .011 : .0022)), s = t / 1000;
      const [ax, ay] = mao ?? [c.x + Math.cos(s * .7) * c.r * .5, c.y + Math.sin(s * 1.05) * c.r * .42]; x += (ax - x) * k; y += (ay - y) * k; poe(); id = requestAnimationFrame(laco);
    };
    const segue = (e: PointerEvent) => { const b = el.getBoundingClientRect(); mao = [e.clientX - b.x, e.clientY - b.y]; clearTimeout(solta); if (e.pointerType !== "mouse") solta = window.setTimeout(() => { mao = null; }, 1600); }, larga = () => { mao = null; };
    const ro = new ResizeObserver(medir); ro.observe(el); medir();
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !id && !calmo) { antes = performance.now(); id = requestAnimationFrame(laco); } }); io.observe(el);
    if (!calmo) { secao.addEventListener("pointermove", segue); secao.addEventListener("pointerdown", segue); secao.addEventListener("pointerleave", larga); }
    return () => { cancelAnimationFrame(id); clearTimeout(solta); ro.disconnect(); io.disconnect(); secao.removeEventListener("pointermove", segue); secao.removeEventListener("pointerdown", segue); secao.removeEventListener("pointerleave", larga); };
  }, []);
  return (
    <section className="raiox" ref={r} id="por-dentro">
      <div className="rx-cena">
        <Camada lado="fora" alt="Kairo de titânio com pulseira laranja, marcando dez e nove" /><Camada lado="dentro" alt="" />
        <svg className="rx-lente" viewBox="-100 -100 200 200" aria-hidden>{Array.from({ length: 60 }, (_, i) => <rect key={i} x={-2.7} y={-100} width={5.4} height={8} rx={.8} transform={`rotate(${i * 6})`} />)}</svg>
      </div>
      <div className="rx-texto">
        <h2>Tem uma cidade embaixo do vidro</h2>
        <p>São quinze peças em dez milímetros. Na página dele, o Kairo se desmonta conforme você desce, e cada peça conta para que serve.</p>
        <Ligacao href="/por-dentro" className="botao cheio">Ver por dentro</Ligacao>
      </div>
    </section>
  );
}
