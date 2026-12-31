"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { irPara, semMovimento } from "@/components/base/Rolagem";
import { Ligacao } from "@/components/base/Ligacao";
import { temPlaca } from "@/lib/visor3d/palco3d";
import type { Desmonte as Cena, Peca } from "@/lib/relogio/desmonte";
import { ETAPAS, PECAS } from "@/lib/relogio/etapas";
import { fonteDasTelas } from "@/lib/relogio/hora";

const TUDO = 7, CRESCE = .9, PASSO = .95; // em alturas de tela: a janela cresce e cada etapa dura
const FUNDO = ["#12151a", "#12151a", "#08090b", "#0c0f14", "#0d1b2b", "#1b1510", "#0b1f1a", "#12151a", "#12151a"];
export const ALTURA = (CRESCE + .1 + (ETAPAS.length - 1) * PASSO + 1.25) * 100;

/** A janela pequena no canto da abertura cresce com a rolagem, toma a tela e vira a seção em que o relógio se desmonta. */
export function Desmonte() {
  const r = useRef<HTMLElement>(null), palco = useRef<HTMLDivElement>(null), lona = useRef<HTMLCanvasElement>(null), cena = useRef<Cena | null>(null), ult = useRef(0);
  const [passo, setPasso] = useState(-1), [peca, setPeca] = useState<Peca | null>(null), [estado, setEstado] = useState<"espera" | "pronto" | "sem3d">("espera");

  const aplica = (v: number) => {
    ult.current = v; const s = r.current!, p = palco.current!, g = Math.min(1, Math.max(0, v / CRESCE)), e = g < .5 ? 2 * g * g : 1 - (-2 * g + 2) ** 2 / 2;
    const w = innerWidth, h = innerHeight, m = w <= 600 ? 16 : 20, emPe = w < h, k0 = emPe ? .36 : Math.min(.25, 400 / w), k = k0 + (1 - k0) * e, corta = emPe ? 44 * (1 - e) : 0;
    p.style.transform = `translate3d(${-m * (1 - e)}px, ${-m * (1 - e)}px, 0) scale(${k})`; p.style.clipPath = corta ? `inset(${corta}% 0 0 0)` : "none";
    s.style.setProperty("--k", String(k0)); s.style.setProperty("--corta", String(emPe ? .56 : 1));
    s.classList.toggle("cheio", g >= 1); s.parentElement!.classList.toggle("coberto", g >= 1);
    const u = Math.min(ETAPAS.length - 1, Math.max(0, (v - CRESCE - .1) / PASSO)), n = g < .96 ? -1 : Math.round(u);
    cena.current?.abre(1 - e); cena.current?.progresso(u); p.style.backgroundColor = FUNDO[Math.max(0, n)];
    setPasso(n); if (n !== TUDO) setPeca(null);
  };
  useGSAP(() => {
    if (semMovimento()) return;
    const f = (s: ScrollTrigger) => aplica((s.scroll() - s.start) / innerHeight);
    ScrollTrigger.create({ trigger: r.current, start: "top top", end: "bottom bottom", onUpdate: f, onRefresh: f });
  }, { scope: r });

  useEffect(() => {
    if (semMovimento()) { setEstado("sem3d"); return; }
    let vivo = true, ligado = false; const el = r.current!, tela = lona.current!;
    const liga = async () => {
      if (ligado || !vivo) return; ligado = true;
      try {
        const [{ criarDesmonte }, fonte] = await Promise.all([import("@/lib/relogio/desmonte"), fonteDasTelas()]);
        if (!vivo) return;
        const c = await criarDesmonte(tela, { calmo: false, fonte, aoEscolher: (p) => setPeca(p) });
        if (!vivo) return c.destruir();
        cena.current = c; aplica(ult.current); setEstado("pronto");
      } catch (e) { console.warn("3D indisponível", e); if (vivo) setEstado("sem3d"); }
    };
    const ro = new ResizeObserver(() => cena.current?.medir()); ro.observe(tela.parentElement!);
    const io = new IntersectionObserver(([e]) => cena.current?.visivel(e.isIntersecting)); io.observe(el);
    const economia = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData, ja = () => { removeEventListener("scroll", ja); liga(); };
    addEventListener("scroll", ja, { passive: true });
    if (!economia) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 400)))(() => { if (vivo && temPlaca()) liga(); }, { timeout: 2000 });
    return () => { vivo = false; removeEventListener("scroll", ja); ro.disconnect(); io.disconnect(); cena.current?.destruir(); cena.current = null; };
    // a cena nasce uma vez por visita à página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { cena.current?.escolhe(peca); }, [peca, estado]);

  const entra = () => irPara(r.current!.getBoundingClientRect().top + scrollY + innerHeight * (CRESCE + .1 + PASSO));
  const ficha = PECAS.find((x) => x.p === peca);
  return (
    <section className={`desmonte ${estado}`} ref={r} style={{ "--alt": `${ALTURA}svh` } as React.CSSProperties} aria-label="O relógio por dentro">
      <span id="por-dentro" className="ancora" />
      <div className="des-fixo">
        <div className="des-palco" ref={palco}>
          <Image className="des-parado" src="/fotos/aberto.jpg" alt="O Kairo aberto em camadas: cristal, aro, luz, tela, placa, bateria, caixa, sensores e fundo" fill sizes="100vw" loading="eager" fetchPriority="low" />
          <canvas ref={lona} aria-hidden />
          <div className="des-textos">
            {ETAPAS.map((e, i) => (
              <article key={e.t} className={`des-etapa ${i === passo ? "sim" : ""} ${i < passo ? "foi" : ""} ${i === TUDO ? "tudo" : ""}`} aria-hidden={estado !== "sem3d" && i !== passo}>
                <h2>{e.t}</h2><p>{e.d}</p>{e.f && <strong>{e.f}</strong>}
                {i === ETAPAS.length - 1 && <Ligacao href="/#montar" className="botao cheio" tabIndex={passo === i || estado === "sem3d" ? 0 : -1}>Montar o meu</Ligacao>}
              </article>
            ))}
          </div>
          <div className={`des-pecas ${passo === TUDO ? "sim" : ""}`} inert={passo !== TUDO}>
            <p aria-live="polite">{ficha ? <span key={ficha.p}><strong>{ficha.nome}</strong> {ficha.d}</span> : "Escolha uma peça para ver de perto, ou arraste para girar o conjunto."}</p>
            <ul>{PECAS.map((x) => <li key={x.p}><button aria-pressed={peca === x.p} onClick={() => setPeca(peca === x.p ? null : x.p)}>{x.nome}</button></li>)}</ul>
          </div>
        </div>
        <button className="des-porta" onClick={entra} inert={passo >= 0}><span>Ver por dentro</span></button>
      </div>
    </section>
  );
}
