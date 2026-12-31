import { Foto } from "@/components/base/Foto";
import { Ligacao } from "@/components/base/Ligacao";
import { CAPA, foto, MODELOS } from "@/lib/catalogo/catalogo";

/** Fecho da página: o que se viu por dentro é igual nos seis; falta escolher a forma. */
export function Escolha() {
  return (
    <section className="escolha">
      <h2>O mesmo miolo, seis formas</h2>
      <div className="escolha-linha"><p>O chip, os sensores e a IA que você viu são os mesmos em todos. Falta escolher o desenho.</p><Ligacao href="/#montar" className="botao">Montar o meu</Ligacao></div>
      <ul>{MODELOS.map((m) => <li key={m.slug}><Ligacao href={`/modelo/${m.slug}`}><span className="escolha-foto"><Foto src={foto(m.slug, CAPA[m.slug], "frente")} alt="" fill sizes="(max-width: 900px) 54vw, 27vw" /></span><strong>{m.nome}</strong><span>{m.linha}</span></Ligacao></li>)}</ul>
    </section>
  );
}
