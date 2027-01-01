"use client";
import type { CSSProperties } from "react";

/** A volta do pulso numa régua de arrastar, de 13 a 21 centímetros. */
export function Regua({ v, mudar }: { v: number; mudar: (mm: number) => void }) {
  return (
    <label><span>Volta do seu pulso</span><output>{(v / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1 })} cm</output>
      <input type="range" min={130} max={210} step={1} value={v} style={{ "--p": `${((v - 130) / 80) * 100}%` } as CSSProperties} aria-valuetext={`${(v / 10).toLocaleString("pt-BR")} centímetros`} onChange={(e) => mudar(+e.target.value)} /></label>
  );
}
