"use client";
import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { jaNavegou, semMovimento } from "@/components/base/Rolagem";
import { Ligacao } from "@/components/base/Ligacao";
import type { Desmonte as Cena, Peca } from "@/lib/relogio/desmonte";
import { ABRE, ETAPAS, FECHA, PECAS, TODAS } from "@/lib/relogio/etapas";
import { fonteDasTelas } from "@/lib/relogio/hora";

const COMECO = .15, PASSO = .95, ALTURA = COMECO + (ETAPAS - 1) * PASSO + 1.3; // em alturas de tela
const TUDO = ETAPAS - 2, FIM = ETAPAS - 1;
const NEUTRO = "#12151a", FUNDO: Partial<Record<Peca, string>> = { luz: "#08090b", tela: "#0c0f14", chip: "#0d1b2b", placa: "#0b1620", bateria: "#1b1510", motor: "#15171c", som: "#171419", coroa: "#1c1411", fundo: "#0d1a18", sensores: "#0b1f1a", bobina: "#1d130d" };
const onde = (i: number) => `${(COMECO + i * PASSO) * 100}svh`;

/** O Kairo se desmonta com a rolagem: uma etapa para cada peça, depois todas juntas, depois fechado. */
export function Desmonte() {
  const r = useRef<HTMLElement>(null), palco = useRef<HTMLDivElement>(null), lona = useRef<HTMLCanvasElement>(null), cena = useRef<Cena | null>(null), ult = useRef(0);
  const [passo, setPasso] = useState(0), [peca, setPeca] = useState<Peca | null>(null), [estado, setEstado] = useState<"espera" | "pronto" | "sem3d">("espera");

  useGSAP(() => {
    if (semMovimento()) return;
    // a unidade é a da altura da seção: no celular, a barra do navegador muda innerHeight no meio do caminho
    const f = (s: ScrollTrigger) => {
      const tela = r.current!.offsetHeight / ALTURA, u = Math.min(FIM, Math.max(0, ((s.scroll() - s.start) / tela - COMECO) / PASSO)), n = Math.round(u);
      ult.current = u; cena.current?.progresso(u); palco.current!.style.backgroundColor = FUNDO[PECAS[n - 1]?.p] ?? NEUTRO; setPasso(n); if (n !== TUDO) setPeca(null);
    };
    ScrollTrigger.create({ trigger: r.current, start: "top top", end: "bottom bottom", onUpdate: f, onRefresh: f });
  }, { scope: r });

  useEffect(() => {
    if (semMovimento()) { setEstado("sem3d"); return; }
    let vivo = true; const tela = lona.current!;
    const liga = async () => {
      try {
        const [{ criarDesmonte }, fonte] = await Promise.all([import("@/lib/relogio/desmonte"), fonteDasTelas()]);
        if (!vivo) return;
        const c = await criarDesmonte(tela, { calmo: false, inicio: ult.current, fonte, aoEscolher: (p) => setPeca(p) });
        if (!vivo) return c.destruir();
        cena.current = c; c.progresso(ult.current); setEstado("pronto");
      } catch (e) { console.warn("3D indisponível", e); if (vivo) setEstado("sem3d"); }
    };
    // quem vem do quadro da abertura vê a foto crescer até a tela inteira; o 3D só começa depois, para não travar esse movimento
    const t = setTimeout(liga, jaNavegou() ? 900 : 0);
    const ro = new ResizeObserver(() => cena.current?.medir()); ro.observe(tela.parentElement!);
    const io = new IntersectionObserver(([e]) => cena.current?.visivel(e.isIntersecting)); io.observe(r.current!);
    return () => { vivo = false; clearTimeout(t); ro.disconnect(); io.disconnect(); cena.current?.destruir(); cena.current = null; };
  }, []);
  useEffect(() => { cena.current?.escolhe(peca); }, [peca, estado]);

  const ficha = PECAS.find((x) => x.p === peca), parado = estado === "sem3d";
  const etapa = (i: number, extra = "") => ({ className: `des-etapa ${extra} ${i === passo ? "sim" : i < passo ? "foi" : ""}`, "aria-hidden": !parado && i !== passo });
  return (
    <section className={`desmonte ${estado}`} ref={r} style={{ "--alt": `${ALTURA * 100}svh` } as React.CSSProperties} aria-label="O Kairo peça por peça" data-topo="claro">
      {PECAS.map((x, i) => <span key={x.p} id={x.p} className="ancora" style={{ top: onde(i + 1) }} />)}<span id="todas" className="ancora" style={{ top: onde(TUDO) }} />
      <div className="des-fixo">
        <ViewTransition name="por-dentro" share="morfa" default="none">
          <div className="des-palco" ref={palco}>
            <Image className="des-parado" src="/fotos/aberto.jpg" alt="O Kairo aberto em camadas: cristal, aro, luz, tela, placa, bateria, caixa, sensores e fundo" fill sizes="100vw" preload />
            <canvas ref={lona} aria-hidden />
          </div>
        </ViewTransition>
        <div className="des-textos">
          <article {...etapa(0)}><h1>{ABRE.t}</h1><p>{ABRE.d}</p></article>
          {PECAS.map((x, i) => (
            <article key={x.p} {...etapa(i + 1, "peca-etapa")}>
              <h2>{x.nome}</h2><p className="des-frase">{x.frase}</p><p>{x.texto}</p>
              <dl>{x.dados.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
            </article>
          ))}
          <article {...etapa(TUDO, "tudo")}><h2>{TODAS.t}</h2><p>{TODAS.d}</p></article>
          <article {...etapa(FIM)}><h2>{FECHA.t}</h2><p>{FECHA.d}</p><Ligacao href="/#montar" className="botao cheio" tabIndex={passo === FIM || parado ? 0 : -1}>Montar o meu</Ligacao></article>
        </div>
        <nav className={`des-riscos ${passo === TUDO ? "" : "sim"}`} aria-label="Peças do relógio" inert={passo === TUDO}>
          {PECAS.map((x, i) => <Ligacao key={x.p} href={`/por-dentro#${x.p}`} replace scroll={false} className={i + 1 === passo ? "sim" : i + 1 < passo ? "foi" : ""} aria-current={i + 1 === passo ? "step" : undefined}><span>{x.nome}</span></Ligacao>)}
        </nav>
        <div className={`des-pecas ${passo === TUDO ? "sim" : ""}`} inert={passo !== TUDO}>
          <p aria-live="polite">{ficha ? <span key={ficha.p}><strong>{ficha.nome}</strong> {ficha.curto}</span> : "Escolha uma peça para ver de perto, ou arraste para girar o conjunto."}</p>
          <ul>{PECAS.map((x) => <li key={x.p}><button aria-pressed={peca === x.p} onClick={() => setPeca(peca === x.p ? null : x.p)}>{x.nome}</button></li>)}</ul>
        </div>
      </div>
    </section>
  );
}
