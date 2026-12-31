import { mm, type Modelo } from "@/lib/catalogo/catalogo";

/** O relógio em tamanho real de proporção (1 unidade = 1 mm), com as medidas que decidem se ele serve. */
export function Medidas({ m }: { m: Modelo }) {
  const { largura: w, altura: h, espessura: e, pulseira: p, ponta } = m.medidas, x = -w / 2 - 7, y = ponta / 2 + 13;
  return (
    <figure className="medidas">
      <svg viewBox="-46 -40 92 90" role="img" aria-label={`Largura ${mm(w)}, de ponta a ponta ${mm(ponta)}, espessura ${mm(e)}, pulseira de ${mm(p)}`}>
        <path className="corpo" d={m.silhueta} />
        <path d={`M${-w / 2},${y} H${w / 2} M${-w / 2},${y - 1.4} v2.8 M${w / 2},${y - 1.4} v2.8 M${x},${-ponta / 2} V${ponta / 2} M${x - 1.4},${-ponta / 2} h2.8 M${x - 1.4},${ponta / 2} h2.8`} />
        <text x={0} y={y + 5.2}>{w}</text><text x={x - 4.6} y={1.4}>{ponta}</text>
      </svg>
      <figcaption><dl>{[["Largura", w], ["Altura", h], ["Ponta a ponta", ponta], ["Espessura", e], ["Pulseira", p]].map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{mm(v as number)}</dd></div>)}</dl></figcaption>
    </figure>
  );
}
