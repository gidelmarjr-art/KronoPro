"use client";
import { useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Foto } from "@/components/base/Foto";
import { irPara, semMovimento } from "@/components/base/Rolagem";

const CENAS = [
  { h: "06:40", p: "Como eu dormi?", r: "Sete horas e doze minutos. Você acordou uma vez, às três.", alt: "Alba champanhe sobre um lençol azul, com a noite de sono na tela" },
  { h: "09:15", p: "Quanto falta para a reunião?", r: "Vinte minutos. O aro apaga um ponto a cada minuto.", alt: "Vésper azul sobre folhas de papel, mostrando vinte minutos" },
  { h: "12:30", p: "Para que lado fica o restaurante?", r: "À direita, a trezentos metros. O aro acende desse lado.", alt: "Maré em degraus ao sol, com uma seta para a direita" },
  { h: "15:20", p: "O que ela acabou de dizer?", r: "“Assinamos na sexta.” Traduzido do japonês enquanto ela fala.", alt: "Norte de aço entre copos d'água, com a tradução na tela" },
  { h: "18:10", p: "Estou correndo rápido demais?", r: "Um pouco. Segure em cinco e quarenta por quilômetro até a ponte.", alt: "Cume grafite numa pista de corrida, com ritmo e batimento" },
  { h: "22:30", p: "Me acorda às seis e meia.", r: "Combinado. Vou tocar só no seu pulso, sem som.", alt: "Kairo grafite na cabeceira, à noite, com o alarme marcado" },
];
const PASSO = .75;

export function Dia() {
  const r = useRef<HTMLElement>(null), [k, set] = useState(0);
  useGSAP(() => {
    if (semMovimento()) return;
    const f = (s: ScrollTrigger) => set(Math.max(0, Math.min(CENAS.length - 1, Math.floor((s.scroll() - s.start) / (innerHeight * PASSO)))));
    ScrollTrigger.create({ trigger: r.current, start: "top top", end: "bottom bottom", onUpdate: f, onRefresh: f });
  }, { scope: r });
  const vai = (i: number) => { set(i); if (!semMovimento()) irPara(r.current!.getBoundingClientRect().top + scrollY + innerHeight * PASSO * (i + .5)); };
  return (
    <section className="dia" ref={r} style={{ "--alt": `${(CENAS.length * PASSO + 1) * 100}svh` } as React.CSSProperties}>
      <div className="dia-fixo">
        <div className="dia-fotos">{CENAS.map((c, i) => <div key={c.h} className={i === k ? "sim" : i < k ? "foi" : ""}><Foto src={`/fotos/dia-${i + 1}.jpg`} alt={i === k ? c.alt : ""} fill sizes="(max-aspect-ratio: 1/1) 180vh, 100vw" /></div>)}</div>
        <h2>Um dia com ele</h2>
        <div className="dia-falas" aria-live="polite">{CENAS.map((c, i) => <div key={c.h} className={i === k ? "sim" : i < k ? "foi" : ""} aria-hidden={i !== k}><h3>{c.p}</h3><p>{c.r}</p></div>)}</div>
        <div className="dia-horas">{CENAS.map((c, i) => <button key={c.h} aria-current={i === k} onClick={() => vai(i)}>{c.h}</button>)}</div>
      </div>
    </section>
  );
}
