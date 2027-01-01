"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { errosDoEndereco, errosDosDados, formatoCep, linhasDoEndereco, MAXIMO, so, UFS, type Dados, type Endereco, type Erros } from "@backend/seguranca/campos";
import { reais, TESTE } from "@backend/servicos/contas";
import { CORTE } from "@backend/servicos/entrega";
import { chamar, Recusa } from "@/lib/compra/api";
import { EXEMPLO, mascaraCpf, mascaraTelefone } from "@/lib/compra/formulario";
import { compraAgora, fecharRascunho, mudar, SEM_ENDERECO, tirarEndereco, useCompra, type EnderecoGuardado } from "@/lib/compra/guarda";
import { Campo, focarErro, Lista, SemLoja } from "./Campo";
import { useEtapa } from "./Compra";

type Busca = "" | "buscando" | "falhou" | "sem-rua";
const DICA: Record<Busca, string | undefined> = { "": undefined, buscando: "Buscando a rua.", falhou: "A busca não respondeu. Escreva o endereço à mão.", "sem-rua": "Este CEP vale para a cidade toda. Escreva a rua." };

function FormEndereco({ e, erros, mudar: muda, semCep }: { e: EnderecoGuardado; erros: Erros<Endereco>; mudar: (p: Partial<EnderecoGuardado>) => void; /** A busca disse que este CEP não existe. */ semCep: (cep: string, texto: string) => void }) {
  const [busca, setBusca] = useState<Busca>(""), pedido = useRef<AbortController>(null), doCep = useRef({ rua: e.rua, bairro: e.bairro, cidade: e.cidade, uf: e.uf });
  const cep = async (v: string) => {
    // mudou o CEP: a rua que veio do anterior sai, senão o relógio iria para o lugar errado. O que a pessoa escreveu à mão fica
    const velho = Object.fromEntries(Object.entries(doCep.current).filter(([k, x]) => x && e[k as "rua"] === x).map(([k]) => [k, ""]));
    muda(so(v) === so(e.cep) ? { cep: v } : { cep: v, ...velho }); pedido.current?.abort(); setBusca("");
    if (so(v).length !== 8) return;
    const c = (pedido.current = new AbortController()); setBusca("buscando");
    try {
      const a = await chamar<{ rua: string; bairro: string; cidade: string; uf: string }>(`/api/cep/${so(v)}`, { sinal: c.signal });
      if (c.signal.aborted) return;
      // cidade pequena tem um CEP só: a rua vem em branco e a pessoa escreve
      doCep.current = a; muda(a.rua ? a : { cidade: a.cidade, uf: a.uf }); setBusca(a.rua ? "" : "sem-rua");
      if (document.activeElement?.id === "c-cep") document.getElementById(a.rua ? "c-numero" : "c-rua")?.focus();
    } catch (x) {
      if (c.signal.aborted) return;
      if (x instanceof Recusa && x.status === 404) { setBusca(""); semCep(so(v), x.message); } else setBusca("falhou");
    }
  };
  // quem já consultou o CEP no carrinho encontra a rua preenchida
  useEffect(() => {
    const c = compraAgora(), v = e.cep || (c.enderecos.length ? "" : c.cep);
    if (so(v).length === 8 && !e.rua) void cep(v);
    return () => pedido.current?.abort();
    // só na chegada
  }, []);
  const campo = (nome: "rua" | "complemento" | "bairro" | "cidade" | "referencia") => ({ nome, valor: e[nome], mudar: (v: string) => muda({ [nome]: v }), erro: erros[nome], maxLength: MAXIMO[nome] });
  return (
    <div className="campos">
      <Campo className="c5" nome="cep" rotulo="CEP" valor={e.cep} mudar={(v) => void cep(v)} mascara={formatoCep} erro={erros.cep} inputMode="numeric" autoComplete="postal-code" dica={DICA[busca]} />
      <p className="c7 sem-cep"><a className="risco" href="https://buscacepinter.correios.com.br/" target="_blank" rel="noreferrer">Não sei o CEP</a></p>
      <Campo className="c8" {...campo("rua")} rotulo="Rua ou avenida" autoComplete="address-line1" />
      <Campo className="c4" nome="numero" rotulo="Número" valor={e.semNumero ? "Sem número" : e.numero} mudar={(v) => muda({ numero: v })} erro={erros.numero} disabled={e.semNumero} maxLength={MAXIMO.numero} autoComplete="off"
        fim={<button type="button" className="campo-botao" aria-pressed={e.semNumero} aria-label="Meu endereço não tem número" onClick={() => muda({ semNumero: !e.semNumero, numero: "" })}>s/n</button>} />
      <Campo className="c5" {...campo("complemento")} rotulo="Complemento" opcional autoComplete="address-line2" />
      <Campo className="c7" {...campo("referencia")} rotulo="Referência" opcional autoComplete="off" />
      <Campo className="c5" {...campo("bairro")} rotulo="Bairro" autoComplete="address-level3" />
      <Campo className="c4 m8" {...campo("cidade")} rotulo="Cidade" autoComplete="address-level2" />
      <Lista className="c3 m4" nome="uf" rotulo="Estado" valor={e.uf} mudar={(uf) => muda({ uf })} erro={erros.uf} autoComplete="address-level1"><option value="" disabled hidden />{UFS.map((u) => <option key={u}>{u}</option>)}</Lista>
      <fieldset className="c12"><legend>Nome deste endereço</legend><div className="opcoes tres curtas">{["Casa", "Trabalho", "Outro"].map((a) => <label key={a}><input type="radio" name="apelido" checked={e.apelido === a} onChange={() => muda({ apelido: a })} /><span>{a}</span></label>)}</div></fieldset>
    </div>
  );
}

function Quando() {
  const { entrega: x, consulta } = useEtapa();
  if (consulta.fora) return <SemLoja tentar={consulta.refazer} />;
  if (!x) return <p className="nota">Escreva o CEP para ver os dias, os horários e o preço.</p>;
  const outro = x.local ? x.dias.find((d) => d.manha_aberta && d !== x.dia) : undefined;
  return (
    <>
      <p className="nota">{x.local ? `Pedido feito até as ${CORTE}h sai na manhã seguinte.` : `Entrega para ${x.regiao}.`}</p>
      {x.local && <fieldset><legend className="oculto">Dia da entrega</legend><div className="opcoes tres">{x.dias.map((d) => <label key={d.iso}><input type="radio" name="dia" checked={d === x.dia} onChange={() => mudar({ dia: d.iso })} /><span><strong>{d.titulo}</strong><small>{d.data}</small></span></label>)}</div></fieldset>}
      <fieldset><legend className="oculto">Tipo de entrega</legend><div className="opcoes">{x.opcoes.map((o) => <label key={o.id}><input type="radio" name="metodo" disabled={!o.pode} checked={o === x.opcao} onChange={() => mudar({ metodo: o.id })} /><span className="linha-preco"><span><strong>{o.nome}</strong><small>{o.quando}</small></span><strong>{o.pode ? reais(o.preco_centavos) : `Fechou às ${CORTE}h`}</strong></span></label>)}</div></fieldset>
      {x.dia && !x.dia.manha_aberta && <p className="nota" role="status">A entrega de amanhã cedo já fechou. Fique com a da noite{outro && <> ou <button type="button" className="risco" onClick={() => mudar({ dia: outro.iso, metodo: "manha" })}>vá na manhã de {outro.titulo.toLowerCase()}</button></>}.</p>}
    </>
  );
}

export function EtapaEntrega() {
  const c = useCompra(), { dados, rascunho, enderecos } = c, { entrega, consulta } = useEtapa(), form = useRef<HTMLFormElement>(null), router = useRouter();
  const [eDados, setEDados] = useState<Erros<Dados>>({}), [eEnd, setEEnd] = useState<Erros<Endereco>>({}), naoExiste = useRef({ cep: "", texto: "" });
  const campo = (nome: keyof Dados) => ({ nome, valor: dados[nome], erro: eDados[nome], mudar: (v: string) => { mudar({ dados: { ...compraAgora().dados, [nome]: v } }); setEDados((e) => ({ ...e, [nome]: undefined })); } });
  const mudarEnd = (p: Partial<EnderecoGuardado>) => {
    const r = compraAgora().rascunho;
    if (r) mudar({ rascunho: { ...r, ...p }, ...(p.cep !== undefined && { cep: p.cep }) });
    // trocar o estado também resolve o aviso de que o CEP não é dele
    setEEnd((e) => ({ ...e, ...Object.fromEntries(Object.keys(p).flatMap((k) => (k === "semNumero" ? ["numero"] : k === "uf" ? ["uf", "cep"] : [k])).map((k) => [k, undefined])) }));
  };
  const seguir = (ev: FormEvent) => {
    ev.preventDefault();
    const d = errosDosDados(dados), e = rascunho ? errosDoEndereco(rascunho) : {};
    // que o CEP não existe só a busca sabe, e vale até a pessoa mudar o CEP
    if (rascunho && !e.cep && so(rascunho.cep) === naoExiste.current.cep) e.cep = naoExiste.current.texto;
    setEDados(d); setEEnd(e);
    if (Object.keys(d).length || Object.keys(e).length) return focarErro(form.current);
    if (!entrega) return consulta.refazer();
    fecharRascunho(); router.push("/pedido/pagamento");
  };
  return (
    <form id="etapa" ref={form} onSubmit={seguir} noValidate className="form">
      <section aria-labelledby="t-dados">
        <h2 id="t-dados">Quem recebe</h2>
        {TESTE && <p className="aviso"><span>Esta loja é de demonstração. <strong>Não use os seus dados de verdade.</strong></span><button type="button" className="risco" onClick={() => { mudar({ dados: EXEMPLO.dados, rascunho: { ...EXEMPLO.endereco, apelido: "Casa", id: rascunho?.id ?? "" }, cep: EXEMPLO.endereco.cep }); setEDados({}); setEEnd({}); }}>Preencher com um exemplo</button></p>}
        <div className="campos">
          <Campo className="c7" {...campo("nome")} rotulo="Nome e sobrenome" autoComplete="name" maxLength={MAXIMO.nome} />
          <Campo className="c5" {...campo("cpf")} rotulo="CPF, para a nota" mascara={mascaraCpf} inputMode="numeric" autoComplete="off" />
          <Campo className="c7" {...campo("email")} rotulo="E-mail" type="email" inputMode="email" autoComplete="email" maxLength={MAXIMO.email} />
          <Campo className="c5" {...campo("telefone")} rotulo="Celular com DDD" mascara={mascaraTelefone} type="tel" inputMode="tel" autoComplete="tel-national" />
        </div>
      </section>
      <section aria-labelledby="t-onde">
        <div className="titulo-e-acao"><h2 id="t-onde">Endereço</h2>{enderecos.length > 0 && <button type="button" className="risco" onClick={() => { setEEnd({}); mudar({ rascunho: rascunho ? null : { ...SEM_ENDERECO, apelido: "Trabalho" } }); }}>{rascunho ? "Usar um endereço guardado" : "Outro endereço"}</button>}</div>
        {rascunho ? <FormEndereco key={rascunho.id} e={rascunho} erros={eEnd} mudar={mudarEnd} semCep={(cep, texto) => { naoExiste.current = { cep, texto }; setEEnd((x) => ({ ...x, cep: texto })); }} /> : (
          <ul className="enderecos opcoes">{enderecos.map((e) => (
            <li key={e.id}>
              <label><input type="radio" name="endereco" checked={c.endereco === e.id} onChange={() => mudar({ endereco: e.id, cep: e.cep })} /><span><strong>{e.apelido}</strong>{linhasDoEndereco(e).map((l) => <span key={l}>{l}</span>)}</span></label>
              <p><button type="button" className="risco" onClick={() => mudar({ endereco: e.id, rascunho: e })} aria-label={`Mudar o endereço ${e.apelido}`}>Mudar</button><button type="button" className="risco" onClick={() => tirarEndereco(e.id)} aria-label={`Apagar o endereço ${e.apelido}`}>Apagar</button></p>
            </li>))}</ul>
        )}
      </section>
      <section aria-labelledby="t-quando" className="quando"><h2 id="t-quando">Quando chega</h2><Quando /></section>
      <section aria-labelledby="t-recado">
        <h2 id="t-recado">Recado para quem entrega</h2>
        <Campo nome="recado" rotulo="Portaria, campainha, melhor entrada" opcional valor={c.recado} mudar={(recado) => mudar({ recado })} maxLength={MAXIMO.recado} autoComplete="off" />
        <label className="marcar"><input type="checkbox" checked={c.guardar} onChange={(e) => mudar({ guardar: e.target.checked })} /><span><strong>Guardar os meus dados neste aparelho</strong><small>O CPF e o cartão nunca ficam guardados.</small></span></label>
      </section>
    </form>
  );
}
