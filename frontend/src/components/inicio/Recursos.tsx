"use client";
import { useEffect, useRef, useState } from "react";
import { Foto } from "@/components/base/Foto";

const R = [
  { f: "aro", t: "Avisa sem fazer barulho", d: "O aro acende em volta da tela e o motor toca o pulso. Só você percebe, mesmo numa sala em silêncio.", alt: "Kairo no escuro com o aro de luz aceso, ouvindo" },
  { f: "pulso", t: "Entende o seu corpo", d: "Ele aprende o seu normal em duas semanas. Depois disso, avisa quando o batimento ou o sono saem da linha.", alt: "Fundo do relógio com as cinco luzes verdes acesas" },
  { f: "treino", t: "Treina junto com você", d: "Corrida, bicicleta, natação e força. A IA corrige o ritmo durante o treino, e não só no resumo do fim.", alt: "Três relógios em fila sobre fundo laranja, o da frente com o ritmo da corrida" },
  { f: "carga", t: "Passa cinco dias fora da tomada", d: "Pouse na base enquanto toma banho e café. Em 45 minutos ele volta a 80%, o bastante para quatro dias.", alt: "Kairo pousado na base de carga, com 80% na tela" },
];

/** A foto acompanha o texto que está no meio da tela; no celular, cada texto leva a própria foto. */
export function Recursos() {
  const r = useRef<HTMLElement>(null), [k, set] = useState(0);
  useEffect(() => {
    const l = [...r.current!.querySelectorAll(".rec-item")], io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && set(l.indexOf(e.target))), { rootMargin: "-49% 0px -50% 0px" });
    l.forEach((x) => io.observe(x)); return () => io.disconnect();
  }, []);
  return (
    <section className="recursos" ref={r}>
      <div className="rec-fotos" aria-hidden>{R.map((x, i) => <div key={x.f} className={i === k ? "sim" : i < k ? "foi" : ""}><Foto src={`/fotos/recurso-${x.f}.jpg`} alt="" fill sizes="(max-width: 900px) 1px, 50vw" /></div>)}</div>
      <div className="rec-lista">
        <h2 className="oculto">O que ele faz por você</h2>
        {R.map((x, i) => <article key={x.f} className={`rec-item ${i === k ? "sim" : ""}`}><Foto className="rec-propria" src={`/fotos/recurso-${x.f}.jpg`} alt={x.alt} width={1240} height={1440} sizes="(max-width: 900px) 100vw, 1px" /><h3>{x.t}</h3><p>{x.d}</p></article>)}
      </div>
    </section>
  );
}
