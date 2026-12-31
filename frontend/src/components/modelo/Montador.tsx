"use client";
import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition, type ReactNode } from "react";
import { abrirPalco, temPlaca, type Palco } from "@/lib/visor3d/palco3d";
import { CAPA, CORES, CORES_DE, foto, modeloDe, MODELOS, ORDEM_PULSEIRAS, PULSEIRA_DA_FOTO, PULSEIRAS, reais, tamanho, tomDe, type Pulseira, type Slug } from "@/lib/catalogo/catalogo";
import type { Tela } from "@/lib/relogio/telas";
import { Silhueta } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { TAMANHO_PALCO } from "@/components/base/Ligacao";
import { semMovimento } from "@/components/base/Rolagem";

/** Liga o palco à foto do cartão que trouxe a pessoa até aqui: na troca de página, uma cresce até virar o outro. */
const Compartilha = ({ nome, children }: { nome?: string; children: ReactNode }) => (nome ? <ViewTransition name={nome} share="morfa" default="none">{children}</ViewTransition> : children);
const TELAS: [Tela, string][] = [["mostrador", "Números"], ["ponteiros", "Ponteiros"], ["pulso", "Batimento"]];

/** Configurador 3D: usado na página inicial (com troca de modelo) e na página do produto (modelo fixo). */
export function Montador({ fixo, children }: { fixo?: Slug; children?: ReactNode }) {
  const { preco, por, provar } = useLoja(), nasce = fixo ?? "kairo";
  const lugar = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null), lado = useRef(0);
  const [slug, setSlug] = useState<Slug>(nasce), [cor, setCor] = useState<string>(CAPA[nasce]), [pulseira, setPulseira] = useState<Pulseira>(PULSEIRA_DA_FOTO[nasce][CAPA[nasce]]), [tela, setTela] = useState<Tela>("mostrador");
  const [estado, setEstado] = useState<"espera" | "pronto" | "sem3d">("espera");
  const m = modeloDe(slug)!, valor = preco(slug, pulseira), agora = useRef({ slug, cor, pulseira, tela }); agora.current = { slug, cor, pulseira, tela };

  useEffect(() => {
    let vivo = true, ligado = false;
    const liga = async () => {
      if (ligado || !vivo) return; ligado = true; io.disconnect();
      try {
        const c = await abrirPalco(lugar.current!, { calmo: semMovimento() }); if (!vivo) return c.destruir();
        palco.current = c; c.mostrador(agora.current.tela); await c.mostrar(agora.current.slug, agora.current.cor, agora.current.pulseira);
        if (vivo) setEstado("pronto");
      } catch (err) { console.warn("3D indisponível", err); if (vivo) setEstado("sem3d"); }
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (temPlaca()) liga(); else setTimeout(liga, 200); } }, { rootMargin: "1400px" }); io.observe(lugar.current!);
    return () => { vivo = false; io.disconnect(); palco.current?.destruir(); palco.current = null; };
  }, []);
  useEffect(() => { palco.current?.mostrar(slug, cor, pulseira, lado.current).catch(() => setEstado("sem3d")); lado.current = 0; }, [slug, cor, pulseira]);
  useEffect(() => { palco.current?.mostrador(tela); }, [tela]);

  const troca = (n: Slug) => { if (n === slug) return; lado.current = MODELOS.findIndex((x) => x.slug === n) > MODELOS.findIndex((x) => x.slug === slug) ? 1 : -1; setSlug(n); if (!CORES_DE[n].includes(cor as never)) setCor(CAPA[n]); };
  return (
    <div className={`montador ${estado}`} data-cor={cor}>
      <Compartilha nome={fixo && `foto-${fixo}`}><div className="palco">
        <span className="capa-3d"><Image src={foto(nasce, CAPA[nasce], "frente")} alt="" fill sizes={TAMANHO_PALCO} loading={fixo ? "eager" : "lazy"} fetchPriority={fixo ? "high" : "auto"} /></span>
        <div className="tela" ref={lugar} role="img" aria-label={`${m.nome} em ${CORES[cor].nome.toLowerCase()}, com pulseira ${tomDe(pulseira, cor)[0].toLowerCase()}. Arraste para girar.`} />
        {estado === "sem3d" && <Image className="palco-foto" src={foto(slug, cor, "frente")} alt={m.nome} fill sizes={TAMANHO_PALCO} />}
        <fieldset className="grupo abas"><legend className="oculto">Mostrador</legend>
          {TELAS.map(([k, t]) => <label key={k}><input type="radio" name={`tela-${fixo ?? "inicio"}`} checked={k === tela} onChange={() => setTela(k)} /><span>{t}</span></label>)}</fieldset>
      </div></Compartilha>
      <div className="mesa">
        {children}
        {!fixo && <fieldset className="grupo"><legend>Caixa <span key={slug} className="vira">{m.nome}, {tamanho(m)}</span></legend>
          <div className="formas">{MODELOS.map((x) => <label key={x.slug}><input type="radio" name="caixa" checked={x.slug === slug} onChange={() => troca(x.slug)} /><span><Silhueta d={x.silhueta} />{x.nome}</span></label>)}</div></fieldset>}
        <fieldset className="grupo"><legend>Cor <span key={cor} className="vira">{CORES[cor].nome}</span></legend>
          <div className="bolas">{CORES_DE[slug].map((c) => <label key={c} title={CORES[c].nome}><input type="radio" name={`cor-${fixo ?? "inicio"}`} aria-label={CORES[c].nome} checked={c === cor} onChange={() => setCor(c)} /><i style={{ background: CORES[c].hex }} /></label>)}</div></fieldset>
        <fieldset className="grupo"><legend>Pulseira <span key={pulseira + cor} className="vira">{tomDe(pulseira, cor)[0]}</span></legend>
          <div className="tiras">{ORDEM_PULSEIRAS.map((p) => <label key={p}><input type="radio" name={`pulseira-${fixo ?? "inicio"}`} checked={p === pulseira} onChange={() => setPulseira(p)} /><span><i className={p} style={{ background: tomDe(p, cor)[1] }} />{PULSEIRAS[p].nome}<small>{PULSEIRAS[p].texto}</small></span></label>)}</div></fieldset>
        <div className="fecho">
          <p><strong key={valor} className="vira">{valor === null ? "Preço indisponível agora" : reais(valor)}</strong><span>{m.nome} com pulseira de {PULSEIRAS[pulseira].nome.toLowerCase()}</span></p>
          <button className="botao cheio" disabled={valor === null} onClick={() => por({ modelo: slug, cor, pulseira, quantidade: 1 })}>Pôr no carrinho</button>
          <button className="liga" onClick={() => provar(slug)}>Provar antes</button>
        </div>
      </div>
    </div>
  );
}
