"use client";
import { useRef, useState, type FormEvent } from "react";
import { linhasDoEndereco, so } from "@backend/seguranca/campos";
import { parcelas, PIX_MINUTOS, reais, TESTE } from "@backend/servicos/contas";
import { Ligacao } from "@/components/base/Ligacao";
import { Marca } from "@/components/base/Marca";
import { semMovimento } from "@/components/base/Rolagem";
import { bandeiraDe, CARTAO_TESTE, errosDoCartao, mascaraCartao, SEM_CARTAO, tokenDeTeste, type Cartao } from "@/lib/compra/cartao";
import { mascaraDinheiro, mascaraValidade } from "@/lib/compra/formulario";
import { enderecoAtual, useCompra } from "@/lib/compra/guarda";
import { Campo, focarErro, Lista, SemLoja } from "./Campo";
import { useEtapa, type Nao, type Pagamento } from "./Compra";

/** O cartão que se preenche junto com a pessoa e vira quando ela chega no código de trás. */
function CartaoVisual({ c, virado }: { c: Cartao; virado: boolean }) {
  const b = bandeiraDe(c.numero), modelo = b?.id === "amex" ? "•••• •••••• •••••" : "•••• •••• •••• ••••";
  return (
    <div aria-hidden className="cartao" data-virado={virado || undefined}>
      <div><p><Marca id="cartao" rotulo={null} /><strong>{b?.nome}</strong></p><p className="cartao-numero">{c.numero + modelo.slice(c.numero.length)}</p><p><span>{c.nome || "Nome no cartão"}</span><span>{c.validade || "mm/aa"}</span></p></div>
      <div className="cartao-verso"><i /><p>{c.cvv || "•".repeat(b?.cvv ?? 3)}</p></div>
    </div>
  );
}

const PASSOS_PIX = [["Gere o Pix", `O código vale por ${PIX_MINUTOS} minutos, e o pedido fica guardado para você.`], ["Abra o app do banco", "Leia o QR code ou copie o código e cole no Pix."], ["Pronto", "O pagamento cai na hora e o relógio vai para a montagem."]];

export function EtapaPagamento() {
  const { c: { total }, entrega, consulta, tipo, escolher, ocupado, fechar } = useEtapa(), compra = useCompra(), para = enderecoAtual(compra), form = useRef<HTMLFormElement>(null), aviso = useRef<HTMLDivElement>(null);
  // o cartão vive só aqui: não entra na memória do navegador nem sai desta tela
  const [c, setC] = useState(SEM_CARTAO), [erros, setErros] = useState<Partial<Cartao>>({}), [virado, setVirado] = useState(false), [vezes, setVezes] = useState(1), [recusa, setRecusa] = useState<Nao | null>(null);
  const [modo, setModo] = useState<"maquininha" | "dinheiro">("maquininha"), [troco, setTroco] = useState(""), [erroTroco, setErroTroco] = useState("");
  if (!entrega) return consulta.fora ? <SemLoja tentar={consulta.refazer} /> : <p className="nota" role="status">Calculando a entrega.</p>;
  const opcoes = parcelas(total), parcela = opcoes.find((p) => p.n === vezes) ?? opcoes[0], cvv = bandeiraDe(c.numero)?.cvv ?? 3;
  const muda = (k: keyof Cartao) => (v: string) => { setC((x) => ({ ...x, [k]: v })); setErros((e) => ({ ...e, [k]: undefined })); setRecusa(null); };
  const trocar = (t: Pagamento["tipo"]) => { escolher(t); setRecusa(null); };
  const pagar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (ocupado) return;
    let pagamento: Pagamento = { tipo: "pix" };
    if (tipo === "cartao") {
      const e = errosDoCartao(c, new Date()); setErros(e);
      if (Object.keys(e).length) return focarErro(form.current);
      pagamento = { tipo, token: tokenDeTeste(c.numero), parcelas: parcela.n };
    }
    if (tipo === "entrega") {
      const nota = Number(so(troco));
      if (modo === "dinheiro" && nota && nota < total) { setErroTroco(`O pedido é de ${reais(total)}. Escreva um valor maior.`); return focarErro(form.current); }
      pagamento = { tipo, modo, troco_centavos: modo === "dinheiro" ? nota : 0 };
    }
    setRecusa(null);
    const nao = await fechar(pagamento);
    setRecusa(nao);
    if (nao) requestAnimationFrame(() => aviso.current?.scrollIntoView({ block: "center", behavior: semMovimento() ? "instant" : "smooth" }));
  };
  const campo = (nome: keyof Cartao) => ({ nome, valor: c[nome], mudar: muda(nome), erro: erros[nome], autoComplete: "off", disabled: ocupado });
  const forma = (t: Pagamento["tipo"], nome: string, linha: string) => <label><input type="radio" name="forma" checked={tipo === t} disabled={ocupado} onChange={() => trocar(t)} /><span><strong>{nome}</strong><small>{linha}</small></span></label>;
  return (
    <form id="etapa" ref={form} onSubmit={(e) => void pagar(e)} noValidate className="form">
      <fieldset><legend className="oculto">Forma de pagamento</legend>
        <div className={`opcoes forma ${entrega.local ? "tres" : "duas"}`}>
          {forma("pix", "Pix", "Aprova na hora")}
          {forma("cartao", "Cartão de crédito", opcoes.length > 1 ? `Até ${opcoes.length} vezes sem juros` : "À vista")}
          {entrega.local && forma("entrega", "Na entrega", "Maquininha ou dinheiro")}
        </div>
      </fieldset>

      {tipo === "pix" && <section aria-labelledby="t-pix"><h2 id="t-pix">O código aparece no próximo passo</h2><ol className="tres-passos">{PASSOS_PIX.map(([t, d]) => <li key={t}><strong>{t}</strong>{d}</li>)}</ol></section>}

      {tipo === "cartao" && <section aria-labelledby="t-cartao">
        <h2 id="t-cartao">Dados do cartão</h2>
        {TESTE && <p className="aviso"><span>Esta loja é de demonstração. <strong>Não digite o seu cartão:</strong> só os de teste funcionam.</span><button type="button" className="risco" disabled={ocupado} onClick={() => { setC({ numero: CARTAO_TESTE.aprova, nome: compra.dados.nome.toUpperCase().slice(0, 26), validade: `12/${(new Date().getFullYear() + 3) % 100}`, cvv: "123" }); setErros({}); setRecusa(null); }}>Usar um cartão de teste</button></p>}
        <div className="com-cartao">
          <div className="campos">
            <Campo className="c12" {...campo("numero")} rotulo="Número do cartão" mascara={mascaraCartao} inputMode="numeric" dica={TESTE ? `Para ver uma recusa, use ${CARTAO_TESTE.recusa}.` : undefined} />
            <Campo className="c12" {...campo("nome")} mudar={(v) => muda("nome")(v.toUpperCase())} rotulo="Nome no cartão" maxLength={26} autoCapitalize="characters" spellCheck={false} />
            <Campo className="c6 m6" {...campo("validade")} rotulo="Validade" mascara={mascaraValidade} inputMode="numeric" />
            <Campo className="c6 m6" {...campo("cvv")} rotulo="CVV" mascara={(v) => so(v).slice(0, cvv)} inputMode="numeric" onFocus={() => setVirado(true)} onBlur={() => setVirado(false)} />
            <Lista className="c12" nome="parcelas" rotulo="Parcelas" valor={String(parcela.n)} mudar={(v) => setVezes(Number(v))} disabled={ocupado || opcoes.length === 1}>{opcoes.map((p) => <option key={p.n} value={p.n}>{p.n > 1 ? `${p.n} vezes de ${reais(p.valor)}` : `À vista, ${reais(total)}`}</option>)}</Lista>
          </div>
          <CartaoVisual c={c} virado={virado} />
        </div>
      </section>}

      {tipo === "entrega" && <section aria-labelledby="t-na-entrega" className="na-entrega">
        <h2 id="t-na-entrega">Você paga quando o relógio chegar</h2>
        <fieldset><legend className="oculto">Como vai pagar na entrega</legend><div className="opcoes duas curtas">{([["maquininha", "Maquininha"], ["dinheiro", "Dinheiro"]] as const).map(([id, nome]) => <label key={id}><input type="radio" name="na-entrega" checked={modo === id} disabled={ocupado} onChange={() => setModo(id)} /><span>{nome}</span></label>)}</div></fieldset>
        {modo === "maquininha" ? <p>O entregador leva a maquininha. Ela aceita débito, crédito à vista e aproximação.</p>
          : <Campo nome="troco" rotulo="Troco para quanto?" opcional valor={troco} mudar={(v) => { setTroco(v); setErroTroco(""); }} mascara={mascaraDinheiro} erro={erroTroco || undefined} dica="Deixe em branco se tiver o valor certo." inputMode="numeric" autoComplete="off" disabled={ocupado} />}
      </section>}

      <div ref={aviso} role="alert">{recusa && <p className="aviso ruim"><span><strong>{recusa.texto}</strong> {recusa.motivo === "cartao" ? "Nada foi cobrado. Tente outro cartão ou troque a forma de pagar." : recusa.motivo && "Nada foi cobrado."}</span>
        {recusa.motivo === "cartao" ? <button type="button" className="risco" onClick={() => trocar("pix")}>Pagar com Pix</button> : recusa.motivo === "itens" ? <Ligacao href="/pedido" className="risco">Voltar ao carrinho</Ligacao> : (recusa.motivo === "entrega" || recusa.motivo === "dados") && <Ligacao href="/pedido/entrega" className="risco">Voltar à entrega</Ligacao>}</p>}</div>

      {para && <dl className="confere">
        <div><dt>Vai para</dt><dd>{compra.dados.nome}{linhasDoEndereco({ ...para, numero: para.semNumero ? "" : para.numero }).slice(0, 2).map((l) => <span key={l}>{l}</span>)}</dd></div>
        <div><dt>Chega</dt><dd>{entrega.opcao.nome}<span>{entrega.chega}</span><Ligacao href="/pedido/entrega" className="risco">Mudar a entrega</Ligacao></dd></div>
      </dl>}
    </form>
  );
}
