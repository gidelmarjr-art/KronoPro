import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Montador } from "@/components/modelo/Montador";
import { Medidas } from "@/components/modelo/Medidas";
import { Peca } from "@/components/modelo/Vitrine";
import { Passagem } from "@/components/base/Passagem";
import { Foto } from "@/components/base/Foto";
import { Ligacao } from "@/components/base/Ligacao";
import { Palavras, Revela } from "@/components/base/Revela";
import { Rodape } from "@/components/estrutura/Rodape";
import { CAPA, CORES, CORES_DE, foto, mm, modeloDe, MODELOS } from "@/lib/catalogo/catalogo";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const m = modeloDe((await params).slug);
  return m ? { title: m.nome, description: `${m.nome}: ${m.linha.toLowerCase()}, em ${m.material.toLowerCase()}. ${m.texto}` } : {};
}
const FICHA = (e: number) => [
  ["Caixa", `Titânio grau 5, ${mm(e)} de espessura`], ["Cristal", "Safira curva com antirreflexo"], ["Tela", "AMOLED sempre ligada, até 2.000 nits"], ["Aro", "60 LEDs, um por minuto"],
  ["IA", "Chip KP1, funciona sem internet"], ["Bateria", "Cinco dias, 80% em 45 minutos"], ["Sensores", "Batimento, oxigênio, sono e temperatura"], ["Água", "50 metros, doce ou salgada"], ["Na caixa", "Relógio, pulseira, base de carga e cabo"],
];

export default async function Modelo({ params }: P) {
  const m = modeloDe((await params).slug);
  if (!m) notFound();
  const k = MODELOS.findIndex((x) => x.slug === m.slug), outros = [1, 2].map((d) => MODELOS[(k + d) % MODELOS.length]), capa = CAPA[m.slug];
  return (
    <Passagem key={m.slug}>
      <main id="conteudo" className="pagina produto">
        <Montador fixo={m.slug}><header className="produto-cabeca"><h1>{m.nome}</h1><p>{m.linha}. {m.texto}</p></header></Montador>
        <section className="produto-medidas"><div><h2>Medidas do {m.nome}</h2><p>De ponta a ponta é a medida que decide: ela precisa caber na largura do seu pulso.</p><Ligacao className="botao" href="/#pulso">Conferir no meu pulso</Ligacao></div><Medidas m={m} /></section>
        <section className="produto-ficha"><div className="produto-perfil"><Foto src={foto(m.slug, capa, "perfil")} alt={`${m.nome} de lado`} width={1200} height={1200} sizes="(max-width:900px) 100vw, 50vw" /></div>
          <div><h2>O que vem nele</h2><dl>{FICHA(m.medidas.espessura).map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div></section>
        <section className="produto-cores"><h2 className="oculto">Cores do {m.nome}</h2>{CORES_DE[m.slug].map((c) => <figure key={c}><Foto src={foto(m.slug, c, "frente")} alt={`${m.nome} em ${CORES[c].nome.toLowerCase()}`} width={900} height={900} sizes="(max-width:700px) 100vw, 33vw" /><figcaption>{CORES[c].nome}</figcaption></figure>)}</section>
        <section className="vitrine"><Revela como="header" className="cabeca"><h2><Palavras t="Compare com estes" /></h2></Revela><div className="grade">{outros.map((o) => <Peca key={o.slug} m={o} />)}</div></section>
      </main>
      <Rodape />
    </Passagem>
  );
}
