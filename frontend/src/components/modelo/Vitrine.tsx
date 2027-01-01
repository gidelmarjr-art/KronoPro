"use client";
import { useState, ViewTransition, type CSSProperties } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { CAPA, CORES, CORES_DE, foto, PULSEIRA_DA_FOTO, reais, tamanho, type Modelo } from "@/lib/catalogo/catalogo";
import { useLoja } from "@/components/compra/Loja";
import { Cruza, Foto } from "@/components/base/Foto";

/** Um relógio na vitrine: foto, nome, preço e as cores. `vao` é a largura que ele ocupa na fila. */
export function Peca({ m, prioridade, ordem = 0, vao = "" }: { m: Modelo; prioridade?: boolean; ordem?: number; vao?: string }) {
  const { preco } = useLoja(), capa = CAPA[m.slug], [cor, setCor] = useState<string>(capa), v = preco(m.slug, PULSEIRA_DA_FOTO[m.slug][cor]);
  return (
    <article className={`peca ${vao}`}>
      <Ligacao href={`/modelo/${m.slug}`} className="peca-foto" aria-label={`${m.nome}, ${m.linha.toLowerCase()}`}>
        <ViewTransition name={`foto-${m.slug}`} share="morfa" default="none"><span className="peca-pilha" style={{ "--o": ordem } as CSSProperties}>
          <Cruza src={foto(m.slug, cor, "frente")} alt={`${m.nome} em ${CORES[cor].nome.toLowerCase()}`} width={1200} height={1200} sizes="(max-width:700px) 100vw, 58vw" loading={prioridade ? "eager" : "lazy"} />
        </span></ViewTransition>
        {cor === capa && <Foto className="verso" src={foto(m.slug, capa, "perfil")} alt="" width={1200} height={1200} sizes="(max-width:700px) 100vw, 58vw" />}
      </Ligacao>
      <div className="peca-leg">
        <h3><Ligacao href={`/modelo/${m.slug}`}>{m.nome}</Ligacao></h3><p key={v} className="vira">{v === null ? "" : reais(v)}</p>
        <span>{m.linha}, {tamanho(m)}</span>
        <div className="bolas" role="radiogroup" aria-label={`Cor do ${m.nome}`}>{CORES_DE[m.slug].map((c) => <label key={c} title={CORES[c].nome}><input type="radio" name={`peca-${m.slug}`} aria-label={CORES[c].nome} checked={c === cor} onChange={() => setCor(c)} /><i style={{ background: CORES[c].hex }} /></label>)}</div>
      </div>
    </article>
  );
}
