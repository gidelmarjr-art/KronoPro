"use client";
import { useEffect, useRef, ViewTransition } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { semMovimento } from "@/components/base/Rolagem";

/** O quadro no canto da abertura: um filme curto do Kairo se abrindo. O clique faz o quadro crescer e virar a página do relógio por dentro. */
export function Janela() {
  const r = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = r.current!, economia = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData; if (semMovimento() || economia) return;
    const emPe = matchMedia("(max-aspect-ratio: 1/1)"), arquivo = () => { v.src = emPe.matches ? "/fotos/janela-p.mp4" : "/fotos/janela.mp4"; v.play().catch(() => {}); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); });
    // o filme espera a entrada da abertura terminar: a foto dele já está no lugar
    const t = setTimeout(() => { arquivo(); io.observe(v); }, document.documentElement.dataset.entrada ? 2800 : 1200); emPe.addEventListener("change", arquivo);
    return () => { clearTimeout(t); io.disconnect(); emPe.removeEventListener("change", arquivo); };
  }, []);
  return (
    <Ligacao href="/por-dentro" className="janela">
      <ViewTransition name="por-dentro" share="morfa" default="none">
        <span className="janela-cena">
          <picture><source media="(max-aspect-ratio: 1/1)" srcSet="/fotos/janela-p.jpg" />
            {/* eslint-disable-next-line @next/next/no-img-element -- foto pequena, já no tamanho do quadro */}
            <img src="/fotos/janela.jpg" alt="" width={800} height={500} /></picture>
          <video ref={r} muted loop playsInline disableRemotePlayback preload="none" aria-hidden tabIndex={-1} onPlaying={(e) => e.currentTarget.classList.add("anda")} />
        </span>
      </ViewTransition>
      <span className="janela-nome">Ver por dentro</span>
    </Ligacao>
  );
}
