import { getImageProps } from "next/image";
import { Ligacao } from "@/components/base/Ligacao";
import { Palavras, Revela } from "@/components/base/Revela";
import { PECAS } from "@/lib/relogio/etapas";
import SITIO from "@/lib/relogio/mesa.json";

type Lugar = Record<string, number[]>;
const DEITADA = SITIO.mesa as Lugar, EM_PE = SITIO["mesa-p"] as Lugar;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
/** A pulseira tem duas metades na foto e um nome só. */
const lugar = (l: Lugar, p: string) => l[p === "pulseiras" ? "pulseiraA" : p];

/** As quinze peças deitadas lado a lado, na mesma escala. Cada nome leva de volta à etapa da peça. */
export function Mesa() {
  const alt = "As quinze peças do Kairo sobre uma mesa clara, vistas de cima", { props: { srcSet: larga, ...img } } = getImageProps({ src: "/fotos/mesa.jpg", alt, width: 2400, height: 1860, sizes: "100vw", quality: 82 }), { props: { srcSet: alta } } = getImageProps({ src: "/fotos/mesa-p.jpg", alt, width: 1100, height: 2900, sizes: "100vw", quality: 82 });
  return (
    <section className="mesa-pecas">
      <Revela como="header" className="cabeca"><h2><Palavras t="Quinze peças, e todas se trocam" /></h2><p className="sobe">O Kairo fecha com parafusos e encaixes. Dá para abrir, trocar só o que gastou e fechar de novo.</p></Revela>
      <div className="mesa-foto">
        <picture><source media="(max-aspect-ratio: 1/1)" srcSet={alta} sizes="100vw" /><source srcSet={larga} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt vem de getImageProps */}
          <img {...img} loading="lazy" /></picture>
        <ul>{PECAS.map((x) => { const [a, b, c] = lugar(DEITADA, x.p), [d, e, f] = lugar(EM_PE, x.p); return (
          <li key={x.p} /* no celular o nome do alto-falante desce uma linha: ao lado dele está o do motor */ style={{ "--x": pct(a), "--y": pct(b), "--w": pct(c), "--xp": pct(d), "--yp": pct(x.p === "som" ? e + .018 : e), "--wp": pct(f) } as React.CSSProperties}><Ligacao href={`/por-dentro#${x.p}`} replace scroll={false}>{x.nome}</Ligacao></li>); })}</ul>
      </div>
    </section>
  );
}
