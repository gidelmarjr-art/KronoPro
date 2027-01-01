"use client";
import { formatoCep } from "@backend/seguranca/campos";
import { reais } from "@backend/servicos/contas";
import { DA_LOJA } from "@backend/servicos/entrega";
import { PULSOS } from "@/lib/catalogo/catalogo";
import { mudar, useCompra } from "@/lib/compra/guarda";
import { Campo } from "./Campo";
import { Desfazer, ListaItens } from "./Carrinho";
import { useEtapa } from "./Compra";
import { useLoja } from "./Loja";

function Tamanho() {
  const { pulso, faltaPulso } = useEtapa(), { abrir } = useLoja();
  return (
    <fieldset id="tamanho" aria-describedby={faltaPulso ? "t-tamanho" : undefined}>
      <legend>Tamanho da pulseira</legend>
      <div className="opcoes tres">{(["p", "m", "g"] as const).map((k) => { const [nome, para] = PULSOS[k].split(", "); return <label key={k}><input type="radio" name="pulso" checked={pulso === k} onChange={() => mudar({ pulso: k })} aria-invalid={faltaPulso || undefined} /><span><strong>{nome}</strong><small>{para}</small></span></label>; })}</div>
      {faltaPulso && <p id="t-tamanho" className="campo-nota erro" role="alert">Escolha o tamanho para continuar.</p>}
      <p className="nota">A troca por tamanho é livre nos primeiros trinta dias. <button type="button" className="risco" onClick={() => abrir("medir")}>Veja como medir em casa</button></p>
    </fieldset>
  );
}

/** Quanto custa e quando chega, só com o CEP. */
function ConsultaCep() {
  const { cep } = useCompra(), { consulta, entrega } = useEtapa();
  return (
    <section aria-labelledby="t-cep"><h2 id="t-cep">Entrega</h2>
      <div className="consulta-cep">
        <Campo nome="consulta-cep" rotulo="Seu CEP" valor={cep} mudar={(v) => mudar({ cep: v })} mascara={formatoCep} inputMode="numeric" autoComplete="postal-code" dica={entrega ? `Entrega para ${entrega.regiao}.` : "Para ver o preço e o dia."} />
        <ul aria-live="polite">
          {consulta.fora && <li>A loja não respondeu. <button type="button" className="risco" onClick={consulta.refazer}>Tentar de novo</button></li>}
          {!entrega && !consulta.fora && <li>Na Grande São Paulo a entrega é nossa, a partir de {reais(DA_LOJA[0].preco_centavos)}. No resto do Brasil vai a transportadora, em 2 a 9 dias úteis.</li>}
          {entrega?.opcoes.map((o) => <li key={o.id} className="linha-preco"><span><strong>{o.nome}</strong>{entrega.dia && o.pode ? `${entrega.dia.titulo}, ` : ""}{o.pode ? o.quando : "fechou por hoje"}</span><strong>{reais(o.preco_centavos)}</strong></li>)}
        </ul>
      </div>
    </section>
  );
}

export const EtapaCarrinho = () => <div className="form"><div><Desfazer /><ListaItens /></div><Tamanho /><ConsultaCep /></div>;
