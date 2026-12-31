"use client";
import { useEffect, useRef } from "react";

/**
 * Letreiro KRONOPRO: traço único e pesado. Os três O são mostradores e marcam a hora de quem visita:
 * o primeiro tem o ponteiro das horas, o segundo o dos minutos e o terceiro o dos segundos.
 */
const G = 19, VAO = 11;
const LETRAS: Record<string, { w: number; d: string[]; corta?: boolean }> = {
  K: { w: 88, d: ["M9.5,0 V100", "M86,-12 L12,66", "M36,34 L92,112"], corta: true },
  R: { w: 84, d: ["M9.5,0 V100", "M9.5,9.5 H47 A24.5,24.5 0 0 1 47,58.5 H9.5", "M42,54 L82,112"], corta: true },
  O: { w: 100, d: ["M50,9.5 A40.5,40.5 0 1 1 49.9,9.5 Z"] },
  N: { w: 92, d: ["M9.5,0 V100", "M82.5,0 V100", "M1,-12 L91,112"], corta: true },
  P: { w: 80, d: ["M9.5,0 V100", "M9.5,9.5 H45 A25.5,25.5 0 0 1 45,60.5 H9.5"] },
};
const PONTEIROS = [{ c: "p-h", y: 25, l: 10 }, { c: "p-m", y: 21, l: 8 }, { c: "p-s", y: 21, l: 6 }];

/** `texto` é um pedaço de KRONOPRO; `de` é a posição dele na palavra, para cada O saber qual ponteiro leva. */
export function Marca({ className = "", id, texto = "KRONOPRO", de = 0, rotulo = "KronoPro" }: { className?: string; id: string; texto?: string; de?: number; rotulo?: string | null }) {
  const r = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = r.current!, p = PONTEIROS.map((x) => el.querySelector<SVGElement>("." + x.c)), calmo = matchMedia("(prefers-reduced-motion: reduce)").matches; let t = 0, vis = false;
    const acerta = () => {
      const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, a = [((d.getHours() % 12) + m / 60) * 30, m * 6, s * 6 + (Math.floor(d.getTime() / 60000) % 1000) * 360];
      p.forEach((x, i) => x && (x.style.transform = `rotate(${a[i]}deg)`));
    };
    const bate = () => { clearTimeout(t); if (!vis) return; acerta(); t = window.setTimeout(bate, calmo ? 15000 : 1000 - (Date.now() % 1000) + 4); };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; bate(); }); io.observe(el); acerta();
    return () => { clearTimeout(t); io.disconnect(); };
  }, []);
  let x = 0; const largura = [...texto].reduce((s, c) => s + LETRAS[c].w + VAO, -VAO);
  return (
    <svg ref={r} className={`marca ${className}`} viewBox={`0 0 ${largura} 100`} role={rotulo ? "img" : undefined} aria-label={rotulo ?? undefined} aria-hidden={rotulo ? undefined : true} fill="none" stroke="currentColor" strokeWidth={G} overflow="visible">
      {[...texto].map((c, i) => {
        const l = LETRAS[c], aqui = x, o = c === "O" ? [2, 4, 7].indexOf(i + de) : -1; x += l.w + VAO;
        return (
          <g key={i} transform={`translate(${aqui} 0)`}>
            {l.corta && <clipPath id={`${id}${i}`}><rect width={l.w} height={100} /></clipPath>}
            <g className="letra" style={{ "--i": i } as React.CSSProperties} clipPath={l.corta ? `url(#${id}${i})` : undefined}>
              {l.d.map((d) => <path key={d} d={d} />)}
              {o >= 0 && <g className={`ponteiro ${PONTEIROS[o].c}`} strokeLinecap="round" strokeWidth={PONTEIROS[o].l}><path d={`M50,50 V${PONTEIROS[o].y}`} /></g>}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export const Mais = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M8 1v14M1 8h14" /></svg>
);

/** Contorno do modelo visto de frente, na escala real: todos dividem a mesma janela em milímetros. */
export const Silhueta = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="-32 -38 64 76" fill="none" stroke="currentColor" aria-hidden><path d={d} strokeWidth="1.8" strokeLinejoin="round" /></svg>
);
