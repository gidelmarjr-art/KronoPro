"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { Silhueta } from "@/components/base/Marca";
import { Palavras, Revela } from "@/components/base/Revela";
import { useLoja } from "@/components/compra/Loja";
import { assenta, mm, MODELOS, pulsoMinimo, reais, tamanho } from "@/lib/catalogo/catalogo";

const LISTA = [...MODELOS].sort((a, b) => a.medidas.ponta - b.medidas.ponta || a.medidas.espessura - b.medidas.espessura);
const cm = (v: number) => `${(v / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0cm`;

/** As medidas dos dez numa tabela só, do menor ao maior de ponta a ponta. Os contornos estão todos na mesma escala. */
export function LadoALado() {
  const { precos, pulso, provar } = useLoja();
  return (
    <section className="lado">
      <Revela como="header" className="cabeca"><h2><Palavras t="Lado a lado, do menor ao maior" /></h2><p className="sobe">A ordem é pela medida de ponta a ponta, a que decide se o relógio cabe no seu pulso. Os contornos estão todos na mesma escala.</p></Revela>
      <table>
        <thead><tr><td /><th scope="col">Modelo</th><th scope="col">Caixa</th><th scope="col">Espessura</th><th scope="col">Ponta a ponta</th><th scope="col">Pulso mínimo</th><th scope="col">Preço a partir de</th></tr></thead>
        <tbody>{LISTA.map((m) => { const p = precos?.modelos[m.slug], ok = pulso !== null && assenta(m.slug, pulso); return (
          <tr key={m.slug}>
            <td><Silhueta d={m.silhueta} /></td>
            <th scope="row"><Ligacao href={`/modelo/${m.slug}`}>{m.nome}</Ligacao><span>{m.linha}</span></th>
            <td data-t="Caixa">{tamanho(m)}</td><td data-t="Espessura">{mm(m.medidas.espessura)}</td><td data-t="Ponta a ponta">{mm(m.medidas.ponta)}</td>
            <td data-t="Pulso mínimo">{cm(pulsoMinimo(m.slug))}{ok && <span>Assenta</span>}</td><td data-t="Preço a partir de">{p === undefined ? "" : reais(p)}</td>
          </tr>); })}</tbody>
      </table>
      <div className="lado-fim"><p>Ficou entre dois? Na loja você prova os dez e sai com a medida anotada.</p><button className="botao cheio" onClick={() => provar(null)}>Provar no pulso</button></div>
    </section>
  );
}
