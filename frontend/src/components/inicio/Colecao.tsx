import { Foto } from "@/components/base/Foto";
import { Ligacao } from "@/components/base/Ligacao";
import { Palavras, Revela } from "@/components/base/Revela";
import { modeloDe, NOVOS } from "@/lib/catalogo/catalogo";

const FOTOS = { prumo: [1000, 1900, "34vw"], nivel: [2000, 950, "66vw"], seixo: [1100, 1000, "33vw"], basalto: [1100, 1000, "33vw"] } as Record<string, [number, number, string]>;

/** A página inicial só apresenta: a foto dos dez leva à página de todos, e as quatro formas novas levam cada uma à sua. */
export function Colecao() {
  return (
    <section className="colecao" id="colecao">
      <div className="faixa"><Foto src="/fotos/dez.jpg" alt="Os dez relógios KronoPro em duas fileiras sobre fundo azul" fill sizes="(max-aspect-ratio: 1/1) 180vh, 100vw" /><Foto className="em-pe" src="/fotos/dez-pe.jpg" alt="Os dez relógios KronoPro em três fileiras sobre fundo azul" fill sizes="100vw" />
        <Revela className="faixa-texto"><h2><Palavras t="Dez relógios, um só cérebro" /></h2><div className="sobe"><p>A IA e os sensores são os mesmos em todos. Na página dos relógios você compara forma, tamanho e preço.</p><Ligacao className="botao claro" href="/colecao">Ver todos os relógios</Ligacao></div></Revela></div>
      <div className="novos">{NOVOS.map((s) => { const m = modeloDe(s)!, [w, h, t] = FOTOS[s]; return (
        <Ligacao key={s} href={`/modelo/${s}`} className={`novo-${s}`}><span className="novo-foto"><Foto src={`/fotos/novo-${s}.jpg`} alt="" width={w} height={h} sizes={`(max-width: 600px) 100vw, ${t}`} /></span><strong>{m.nome}</strong><span>{m.linha}</span></Ligacao>); })}</div>
    </section>
  );
}
