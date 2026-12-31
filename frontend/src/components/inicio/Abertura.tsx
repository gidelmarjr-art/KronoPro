"use client";
import { useEffect, useRef } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { Marca } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { reais } from "@/lib/catalogo/catalogo";
import CANTOS from "@/lib/relogio/hero.json";
import { semMovimento } from "@/components/base/Rolagem";
import { TelaViva } from "@/components/base/TelaViva";
import { Janela } from "./Janela";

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
    <div className="hero" ref={r} data-topo="claro">
      <div className="hero-fundo" />
      <div className="hero-letras" aria-hidden><Marca id="ha" texto="KRON" rotulo={null} className="hero-kron" /><Marca id="hb" texto="PRO" de={5} rotulo={null} className="hero-pro" /><Marca id="hc" texto="OPRO" de={4} rotulo={null} className="hero-opro" /></div>
      <div className="hero-relogio"><span className="hero-foto" /><TelaViva cantos={CANTOS} desperta /></div>
      <div className="hero-texto">
        <h1>O relógio que responde antes do celular</h1>
        <p>KronoPro é um relógio inteligente com IA própria e um aro de luz que avisa sem fazer barulho.{aPartir !== null && ` A partir de ${reais(aPartir)}.`}</p>
        <div><Ligacao href="/#montar" className="botao cheio">Montar o meu</Ligacao><button className="liga" onClick={() => provar(null)}>Provar no pulso</button></div>
      </div>
      <Janela />
    </div>
  );
}
