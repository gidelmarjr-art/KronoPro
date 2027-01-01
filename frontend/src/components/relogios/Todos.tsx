"use client";
import { useState } from "react";
import { Regua } from "@/components/base/Regua";
import { Palavras, Revela } from "@/components/base/Revela";
import { useLoja } from "@/components/compra/Loja";
import { Peca } from "@/components/modelo/Vitrine";
import { assenta, FORMAS, MODELOS, type Forma } from "@/lib/catalogo/catalogo";

/** Quantos relógios em cada fila, para nenhuma sobrar com um buraco, seja qual for o filtro. */
const FILAS = [[], [1], [2], [3], [2, 2], [2, 3], [3, 3], [2, 3, 2], [3, 2, 3], [2, 3, 2, 2], [2, 3, 2, 3]];
function larguras(n: number) {
  let pares = 0;
  return FILAS[n].flatMap((q) => (q === 2 ? (pares++ % 2 ? ["v5", "v7"] : ["v7", "v5"]) : Array<string>(q).fill(q === 1 ? "v12" : "v4")));
}
const ABAS: [Forma | "todos", string][] = [["todos", "Todos"], ...(Object.entries(FORMAS) as [Forma, string][])];

/** A coleção inteira, com dois filtros: a forma da caixa e a largura do pulso de quem olha. */
export function Todos() {
  const { pulso, medir, abrir } = useLoja(), volta = pulso ?? 155, [forma, setForma] = useState<Forma | "todos">("todos"), [soMeus, setMeus] = useState(false);
  const passa = (f: Forma | "todos") => MODELOS.filter((m) => (f === "todos" || m.forma === f) && (!soMeus || assenta(m.slug, volta)));
  const lista = passa(forma), v = larguras(lista.length);
  return (
    <section className="todos">
      <Revela como="header" className="cabeca"><h1><Palavras t={"Dez relógios,\num só cérebro"} /></h1><p className="sobe">A IA e os sensores são os mesmos em todos. O que muda é a forma, o tamanho e como ele assenta em você.</p></Revela>
      <div className="peneira">
        <fieldset className="peneira-formas"><legend className="oculto">Forma da caixa</legend>
          {ABAS.map(([k, t]) => <label key={k}><input type="radio" name="forma" checked={k === forma} onChange={() => setForma(k)} /><span>{t} <b>{passa(k).length}</b></span></label>)}</fieldset>
        <label className="peneira-pulso"><input type="checkbox" checked={soMeus} onChange={(e) => setMeus(e.target.checked)} /><i aria-hidden /><span>Só os que assentam no meu pulso</span></label>
        {soMeus && <div className="pulso-regua" id="pulso"><Regua v={volta} mudar={medir} /><button className="liga" onClick={() => abrir("medir")}>Como medir em casa</button></div>}
      </div>
      <p className="oculto" role="status">{lista.length === 1 ? "1 relógio" : `${lista.length} relógios`}</p>
      {lista.length ? <div className="grade">{lista.map((m, i) => <Peca key={m.slug} m={m} vao={v[i]} ordem={i % 3} prioridade={i < 2} />)}</div>
        : <div className="peneira-vazia"><p>Nenhum dessa forma assenta em um pulso de {(volta / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1 })} cm.</p><button className="botao claro" onClick={() => setForma("todos")}>Ver as outras formas</button></div>}
    </section>
  );
}
