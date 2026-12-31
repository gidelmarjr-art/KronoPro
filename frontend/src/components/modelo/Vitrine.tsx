"use client";
import { useState, ViewTransition, type CSSProperties } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { CAPA, CORES, CORES_DE, foto, MODELOS, PULSEIRA_DA_FOTO, reais, tamanho, type Modelo } from "@/lib/catalogo/catalogo";
import { useLoja } from "@/components/compra/Loja";
import { Cruza, Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";

export function Peca({ m, prioridade, ordem = 0 }: { m: Modelo; prioridade?: boolean; ordem?: number }) {
  const { preco } = useLoja(), capa = CAPA[m.slug], [cor, setCor] = useState<string>(capa), v = preco(m.slug, PULSEIRA_DA_FOTO[m.slug][cor]);
  return (
    <article className="peca">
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

export function Vitrine({ titulo, texto, nivel = 2 }: { titulo?: string; texto?: string; nivel?: 1 | 2 }) {
  const T = `h${nivel}` as "h1" | "h2";
  return (
    <section className="vitrine" id="colecao">
      {titulo && <Revela como="header" className="cabeca"><T><Palavras t={titulo} /></T>{texto && <p className="sobe">{texto}</p>}</Revela>}
      <div className="grade">{MODELOS.map((m, i) => <Peca key={m.slug} m={m} ordem={i % 2} prioridade={nivel === 1 && i < 2} />)}</div>
    </section>
  );
}

/** Na página inicial, a foto dos seis abre a coleção. */
export function Colecao() {
  return (
    <>
      <div className="faixa"><Foto src="/fotos/faixa.jpg" alt="Os seis relógios KronoPro em arco sobre fundo azul" fill sizes="(max-aspect-ratio: 1/1) 180vh, 100vw" />
        <Revela className="faixa-texto"><h2><Palavras t="Seis relógios, um só cérebro" /></h2><p className="sobe">A IA, a tela e os sensores são os mesmos em todos. Você escolhe a forma e o tamanho.</p></Revela></div>
      <Vitrine />
    </>
  );
}
