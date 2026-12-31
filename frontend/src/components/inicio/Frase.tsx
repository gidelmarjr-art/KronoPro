"use client";
import { useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { semMovimento } from "@/components/base/Rolagem";

/** Um aro de sessenta pontos em volta da frase: cada ponto acende conforme a página desce, como os segundos. */
export function Frase() {
  const r = useRef<HTMLElement>(null);
  useGSAP(() => {
    const p = [...r.current!.querySelectorAll<SVGElement>("rect")]; if (semMovimento()) { p.forEach((x) => x.classList.add("sim")); return; }
    const f = (s: ScrollTrigger) => { const n = Math.round(s.progress * 60); p.forEach((x, i) => x.classList.toggle("sim", i < n)); };
    ScrollTrigger.create({ trigger: r.current, start: "top 60%", end: "center 42%", onUpdate: f, onRefresh: f });
  }, { scope: r });
  return (
    <section className="frase" ref={r} aria-label="A ideia">
      <svg viewBox="-100 -100 200 200" aria-hidden>{Array.from({ length: 60 }, (_, i) => <rect key={i} x={-2.6} y={-97} width={5.2} height={8.5} rx={.8} transform={`rotate(${i * 6})`} />)}</svg>
      <p>O celular pede a sua atenção. O KronoPro responde numa frase e volta a ser um relógio.</p>
    </section>
  );
}
