"use client";
import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { irPara, jaNavegou, semMovimento } from "@/components/base/Rolagem";
import { Ligacao } from "@/components/base/Ligacao";
import type { Desmonte as Cena, Faixa, Peca } from "@/lib/relogio/desmonte";
import { ABRE, ETAPAS, FECHA, PECAS, TODAS } from "@/lib/relogio/etapas";
import { fonteDasTelas } from "@/lib/relogio/hora";

const COMECO = .15, PASSO = .95, ALTURA = COMECO + (ETAPAS - 1) * PASSO + 1.3; // em alturas de tela
const TUDO = ETAPAS - 2, FIM = ETAPAS - 1;
const NEUTRO = "#12151a", FUNDO: Partial<Record<Peca, string>> = { luz: "#08090b", tela: "#0c0f14", chip: "#0d1b2b", placa: "#0b1620", bateria: "#1b1510", motor: "#15171c", som: "#171419", coroa: "#1c1411", fundo: "#0d1a18", sensores: "#0b1f1a", bobina: "#1d130d" };
const onde = (i: number) => `${(COMECO + i * PASSO) * 100}svh`;
const nome = (i: number) => (i === 0 ? "fechado" : i === TUDO ? "todas as peças" : i === FIM ? "fechado de novo" : PECAS[i - 1].nome);

const Seta = ({ volta }: { volta?: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={volta ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5"} /></svg>;
/** Onde a página precisa estar para mostrar a etapa `u`. */
const lugar = (s: HTMLElement, u: number) => s.getBoundingClientRect().top + scrollY + (u ? ((COMECO + u * PASSO) * s.offsetHeight) / ALTURA : 0);
/** Com a tela em pé, quanto sobra para o relógio em cada etapa, da barra de progresso até o texto. Na vista aberta, do título até a lista. */
const medeFaixas = (s: HTMLElement): Faixa[] => {
  const riscos = s.querySelector<HTMLElement>(".des-riscos")!, lista = s.querySelector<HTMLElement>(".des-pecas")!, topo = riscos.offsetTop + riscos.offsetHeight / 2 + 10;
  return [...s.querySelectorAll<HTMLElement>(".des-etapa")].map((e, i) => (i === TUDO ? [e.offsetTop + e.offsetHeight, lista.offsetTop] : [topo, e.offsetTop]));
};

/** As setinhas só aparecem no celular e no tablet, e com elas vem o ritmo mais macio das trocas. */
const comSetas = (e: HTMLElement | null) => !!e && getComputedStyle(e).display !== "none";

/** O Kairo se desmonta com a rolagem: uma etapa para cada peça, depois todas juntas, depois fechado. */
export function Desmonte() {
  const r = useRef<HTMLElement>(null), palco = useRef<HTMLDivElement>(null), lona = useRef<HTMLCanvasElement>(null), cena = useRef<Cena | null>(null), ult = useRef(0), destino = useRef<number | null>(null), alta = useRef(0), le = useRef(() => {}), setas = useRef<HTMLDivElement>(null), dedo = useRef(false), quieta = useRef(0);
  const [passo, setPasso] = useState(0), [peca, setPeca] = useState<Peca | null>(null), [estado, setEstado] = useState<"espera" | "pronto" | "sem3d">("espera"), [faixas, setFaixas] = useState<Faixa[]>([]);

  /** Com a página parada e o dedo fora da tela, o relógio não fica no meio de uma troca: a peça mais perto termina de chegar. */
  const descansa = () => { clearTimeout(quieta.current); quieta.current = window.setTimeout(() => { if (!dedo.current && comSetas(setas.current)) cena.current?.assenta(); }, 170); };
  useGSAP(() => {
    if (semMovimento()) return;
    // a unidade é a da altura da seção: no celular, a barra do navegador muda innerHeight no meio do caminho
    const f = (s: ScrollTrigger) => {
      if (alta.current && Math.abs(r.current!.offsetHeight - alta.current) > 1) return; // a tela acabou de mudar de altura: quem acerta a posição é o ResizeObserver, mais abaixo
      const tela = r.current!.offsetHeight / ALTURA, u = Math.min(FIM, Math.max(0, ((s.scroll() - s.start) / tela - COMECO) / PASSO)), n = Math.round(u);
      ult.current = u; cena.current?.progresso(u); palco.current!.style.backgroundColor = FUNDO[PECAS[n - 1]?.p] ?? NEUTRO; setPasso(n); if (n === destino.current) destino.current = null; if (n !== TUDO) setPeca(null); descansa();
    };
    const st = ScrollTrigger.create({ trigger: r.current, start: "top top", end: "bottom bottom", onUpdate: f, onRefresh: f }); le.current = () => f(st);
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
        cena.current = c; c.medir(medeFaixas(r.current!), comSetas(setas.current)); c.progresso(ult.current); setEstado("pronto");
      } catch (e) { console.warn("3D indisponível", e); if (vivo) setEstado("sem3d"); }
    };
    // quem vem do quadro da abertura vê a foto crescer até a tela inteira; o 3D só começa depois, para não travar esse movimento
    const t = setTimeout(liga, jaNavegou() ? 900 : 0);
    // o texto muda de altura com a fonte e com a largura, e o relógio se ajeita no que sobra
    const ro = new ResizeObserver(() => {
      const s = r.current!, f = medeFaixas(s), u = ult.current, mudou = alta.current && Math.abs(s.offsetHeight - alta.current) > 1; alta.current = s.offsetHeight; setFaixas(f); cena.current?.medir(f, comSetas(setas.current));
      // ao deitar o celular as etapas mudam de altura: a página fica na mesma peça
      if (mudou) { if (u > 0 && u < FIM) scrollTo(0, lugar(s, u)); else le.current(); }
    }); ro.observe(tela.parentElement!); r.current!.querySelectorAll(".des-etapa").forEach((e) => ro.observe(e));
    const io = new IntersectionObserver(([e]) => cena.current?.visivel(e.isIntersecting)); io.observe(r.current!);
    return () => { vivo = false; clearTimeout(t); clearTimeout(quieta.current); ro.disconnect(); io.disconnect(); cena.current?.destruir(); cena.current = null; };
  }, []);
  useEffect(() => { cena.current?.escolhe(peca); }, [peca, estado]);

  /** A página muda de lugar na hora, o que não se vê porque o palco está preso na tela, e o relógio passeia até a etapa no tempo dele. */
  const vai = (n: number) => { destino.current = n; cena.current?.passeia(n); irPara(lugar(r.current!, n), 0); };
  /** As setinhas andam uma etapa. Toques seguidos somam: contam a partir de onde o relógio já está indo. */
  const anda = (d: 1 | -1) => vai(Math.min(FIM, Math.max(0, (destino.current ?? passo) + d)));
  useEffect(() => {
    // quem volta a arrastar retoma o comando: a próxima seta conta de onde a pessoa parou
    const larga = (e: Event) => { if (!(e.target as Element).closest?.(".des-setas")) destino.current = null; }, c = new AbortController(), o = { passive: true, signal: c.signal };
    addEventListener("touchmove", larga, o); addEventListener("wheel", larga, o);
    addEventListener("touchstart", () => { dedo.current = true; }, o); for (const t of ["touchend", "touchcancel"]) addEventListener(t, (e) => { dedo.current = (e as TouchEvent).touches.length > 0; descansa(); }, o);
    return () => c.abort();
  }, []);

  const ficha = PECAS.find((x) => x.p === peca), parado = estado === "sem3d";
  const etapa = (i: number, extra = "") => ({ className: `des-etapa ${extra} ${i === passo ? "sim" : i < passo ? "foi" : ""}`, "aria-hidden": !parado && i !== passo });
  return (
    <section className={`desmonte ${estado}`} ref={r} style={{ "--alt": `${ALTURA * 100}svh` } as React.CSSProperties} aria-label="O Kairo peça por peça" data-topo="claro">
      {PECAS.map((x, i) => <span key={x.p} id={x.p} className="ancora" style={{ top: onde(i + 1) }} />)}<span id="todas" className="ancora" style={{ top: onde(TUDO) }} />
      <div className="des-fixo" style={faixas.length ? { "--texto": `${faixas[1][1]}px` } as React.CSSProperties : undefined}>
        <ViewTransition name="por-dentro" share="morfa" default="none">
          <div className="des-palco" ref={palco}>
            <Image className="des-parado" src="/fotos/aberto.jpg" alt="O Kairo aberto em camadas: cristal, aro, luz, tela, placa, bateria, caixa, sensores e fundo" fill sizes="100vw" preload />
            <canvas ref={lona} aria-hidden style={faixas.length ? { "--corte": `${passo === TUDO ? 3000 : faixas[passo][1]}px` } as React.CSSProperties : undefined} />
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
          {PECAS.map((x, i) => <Ligacao key={x.p} href={`/por-dentro#${x.p}`} replace scroll={false} onClick={(e) => { if (comSetas(setas.current)) { e.preventDefault(); vai(i + 1); } }} className={i + 1 === passo ? "sim" : i + 1 < passo ? "foi" : ""} aria-current={i + 1 === passo ? "step" : undefined}><span>{x.nome}</span></Ligacao>)}
        </nav>
        <div className="des-setas" ref={setas} role="group" aria-label="Passar de peça em peça">
          <button disabled={passo === 0} onClick={() => anda(-1)} aria-label={`Voltar: ${nome(Math.max(0, passo - 1))}`}><Seta volta /></button>
          <button disabled={passo === FIM} onClick={() => anda(1)} aria-label={`Avançar: ${nome(Math.min(FIM, passo + 1))}`}><Seta /></button>
        </div>
        <div className={`des-pecas ${passo === TUDO ? "sim" : ""}`} inert={passo !== TUDO}>
          <p aria-live="polite">{ficha ? <span key={ficha.p}><strong>{ficha.nome}</strong> {ficha.curto}</span> : "Escolha uma peça para ver de perto, ou arraste para girar o conjunto."}</p>
          <ul>{PECAS.map((x) => <li key={x.p}><button aria-pressed={peca === x.p} onClick={() => setPeca(peca === x.p ? null : x.p)}>{x.nome}</button></li>)}</ul>
        </div>
      </div>
    </section>
  );
}
