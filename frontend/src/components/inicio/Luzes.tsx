"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TelaViva } from "@/components/base/TelaViva";
import { semMovimento } from "@/components/base/Rolagem";
import CANTOS from "@/lib/relogio/frente.json";
import type { Aro, Tela } from "@/lib/relogio/telas";

const RECADOS: { t: string; d: string; tela: Tela; luz: Aro }[] = [
  { t: "Faltam vinte minutos", d: "Um ponto aceso para cada minuto. Eles se apagam um a um até a hora de levantar.", tela: "reuniao", luz: "vinte" },
  { t: "Vire à direita", d: "A luz aparece do lado da curva. Você não precisa tirar os olhos da rua.", tela: "rota", luz: "direita" },
  { t: "Estou ouvindo", d: "O aro inteiro pulsa enquanto o microfone está aberto. Apagado, ninguém ouve.", tela: "escuta", luz: "escuta" },
  { t: "Está forte demais", d: "A luz cresce com o esforço. Perto do limite ela fecha a volta, e é hora de segurar.", tela: "corrida", luz: "zona" },
  { t: "Você dormiu bem", d: "O arco vai da hora em que você dormiu até a hora em que acordou.", tela: "sono", luz: "sono" },
  { t: "Tem um recado", d: "Um ponto só, parado. Ele espera você olhar, sem tocar nem insistir.", tela: "aviso", luz: "um" },
];

/** O aro de luz explicado por ele mesmo: escolher um recado muda a tela e a luz do relógio ao lado. Sem ninguém mexer, os recados se revezam. */
export function Luzes() {
  const r = useRef<HTMLElement>(null), [k, set] = useState(0), [mexeu, setMexeu] = useState(false), x = RECADOS[k];
  useEffect(() => {
    if (mexeu || semMovimento()) return; let t = 0;
    const io = new IntersectionObserver(([e]) => { clearInterval(t); if (e.isIntersecting) t = window.setInterval(() => set((v) => (v + 1) % RECADOS.length), 4600); }, { threshold: .4 });
    io.observe(r.current!); return () => { clearInterval(t); io.disconnect(); };
  }, [mexeu]);
  return (
    <section className="luzes" ref={r} id="luzes">
      <div className="luz-relogio"><Image src="/fotos/frente.webp" alt="Kairo de frente, com o aro de luz aceso" width={1500} height={1500} sizes="(max-width: 900px) 120vw, 62vw" /><TelaViva cantos={CANTOS} tela={x.tela} luz={x.luz} /></div>
      <div className="luz-lado">
        <h2>Cada luz quer dizer uma coisa</h2>
        <ul onPointerEnter={() => setMexeu(true)}>{RECADOS.map((y, i) => <li key={y.t} className={i === k ? "sim" : ""}><button aria-expanded={i === k} onClick={() => { setMexeu(true); set(i); }} onFocus={() => setMexeu(true)}>{y.t}</button><div><p>{y.d}</p></div></li>)}</ul>
      </div>
    </section>
  );
}
