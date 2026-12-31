"use client";
import { useState } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { useLoja } from "@/components/compra/Loja";
import { assenta, larguraDoPulso, MODELOS, pulseiraPara, tamanho } from "@/lib/catalogo/catalogo";

const NOME = { p: "pequena", m: "média", g: "grande" };

/** Os seis relógios na mesma escala sobre um pulso que muda de largura: mostra na hora qual assenta e qual sobra. */
export function Pulso() {
  const { pulso, medir, abrir, provar } = useLoja(), [local, set] = useState<number | null>(null);
  const v = local ?? pulso ?? 155, w = larguraDoPulso(v), cabem = MODELOS.filter((m) => assenta(m.slug, v)).length;
  return (
    <section className="pulso" id="pulso">
      <header><h2>Qual tamanho assenta em você</h2>
        <p>{cabem === MODELOS.length ? "Os seis assentam no seu pulso." : cabem === 0 ? "Todos passam um pouco da largura do seu pulso. O Alba é o que fica mais perto." : `${cabem === 1 ? "Um dos seis assenta" : `${["", "", "Dois", "Três", "Quatro", "Cinco"][cabem]} dos seis assentam`} no seu pulso.`} A pulseira certa é a {NOME[pulseiraPara(v)]}.</p></header>
      <ul className="pulso-fila">{MODELOS.map((m) => { const ok = assenta(m.slug, v); return (
        <li key={m.slug} className={ok ? "sim" : ""}>
          <Ligacao href={`/modelo/${m.slug}`}>
            <svg viewBox="-37 -44 74 88" aria-hidden><rect className="braco" x={-37} width={74} y={-w / 2} height={w} /><path className="corpo" d={m.silhueta} /></svg>
            <strong>{m.nome}</strong><span>{tamanho(m)}</span><span className="pulso-diz">{ok ? "Assenta" : "Fica grande"}</span>
          </Ligacao>
        </li>); })}</ul>
      <div className="pulso-regua">
        <label><span>Volta do seu pulso</span><output>{(v / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1 })} cm</output>
          <input type="range" min={130} max={210} step={1} value={v} style={{ "--p": `${((v - 130) / 80) * 100}%` } as React.CSSProperties} aria-valuetext={`${(v / 10).toLocaleString("pt-BR")} centímetros`} onChange={(e) => { set(+e.target.value); medir(+e.target.value); }} /></label>
        <button className="liga" onClick={() => abrir("medir")}>Como medir em casa</button><button className="botao" onClick={() => provar(null)}>Provar no pulso</button>
      </div>
    </section>
  );
}
