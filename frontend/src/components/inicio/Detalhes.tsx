"use client";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { preso } from "@/components/base/Rolagem";
import { Foto } from "@/components/base/Foto";

const D = [
  { f: "coroa", t: "Coroa", d: "Trinta e seis dentes por volta, com um clique que se sente no dedo. Aperte e fale.", alt: "Coroa do Kairo em titânio com anel laranja" },
  { f: "aro", t: "Aro de luz", d: "O difusor fica inclinado para dentro. A luz aparece de lado e não ofusca de frente.", alt: "Aro de luz do Maré champanhe visto de perto" },
  { f: "ponte", t: "Ponte", d: "A pulseira nasce da base da caixa, sem alça nem parafuso à vista.", alt: "Encaixe da pulseira de couro no Vésper azul" },
  { f: "elos", t: "Elos", d: "Cada elo sai sem ferramenta. Você acerta o tamanho em casa, em dois minutos.", alt: "Pulseira de elos de aço do Norte vista de lado" },
];

export function Detalhes() {
  const r = useRef<HTMLElement>(null), fila = useRef<HTMLUListElement>(null);
  useGSAP(() => {
    gsap.matchMedia().add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const t = fila.current!;
      gsap.to(t, { x: () => -(t.scrollWidth - innerWidth), ease: "none", scrollTrigger: { trigger: r.current, start: "top top", end: "bottom bottom", scrub: preso(), invalidateOnRefresh: true } });
    });
  }, { scope: r });
  return (
    <section className="detalhes" ref={r}><div className="det-fixo">
      <h2>De perto, tudo tem um motivo</h2>
      <ul ref={fila} tabIndex={-1}>{D.map((x) => <li key={x.f}><div><Foto src={`/fotos/detalhe-${x.f}.jpg`} alt={x.alt} width={1500} height={1100} sizes="(max-width: 900px) 84vw, 56vw" /></div><h3>{x.t}</h3><p>{x.d}</p></li>)}</ul>
    </div></section>
  );
}
