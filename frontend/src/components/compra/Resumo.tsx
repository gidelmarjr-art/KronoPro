"use client";
import Image from "next/image";
import { useState, type FormEvent, type ReactNode } from "react";
import { CUPONS_DE_TESTE, reais, TESTE, type Contas, type Cupom } from "@backend/servicos/contas";
import { foto, modeloDe } from "@/lib/catalogo/catalogo";
import { chamar, fraseDe } from "@/lib/compra/api";
import { mudar, useCompra } from "@/lib/compra/guarda";
import { Campo } from "./Campo";

/** A conta do pedido, linha por linha. */
export const Conta = ({ quantos, c, entrega }: { quantos: number; c: Omit<Contas, "total"> & { total: number | null }; entrega?: string }) => (
  <dl className="conta">
    <div><dt>{quantos} {quantos > 1 ? "relógios" : "relógio"}</dt><dd>{reais(c.sub)}</dd></div>
    {c.desconto > 0 && <div><dt>Cupom {c.cupom}</dt><dd>− {reais(c.desconto)}</dd></div>}
    <div><dt>{entrega ?? "Entrega"}</dt><dd>{c.frete === null ? "Depois do CEP" : c.frete ? reais(c.frete) : "Grátis"}</dd></div>
    <div className="conta-total"><dt>Total</dt><dd key={c.total} className="vira">{c.total === null ? "Indisponível agora" : reais(c.total)}</dd></div>
  </dl>
);
export const Fotinhas = ({ itens }: { itens: { slug: string; cor: string; quantidade: number }[] }) => (
  <ul className="fotinhas">{itens.map((i, k) => <li key={k}><Image src={foto(i.slug, i.cor, "frente")} alt="" width={140} height={140} sizes="72px" /><span>{i.quantidade} × {modeloDe(i.slug)?.nome}</span></li>)}</ul>
);

function CupomDoPedido({ c }: { c: Contas }) {
  const { cupom } = useCompra(), [codigo, setCodigo] = useState(""), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  if (cupom) return <p className="cupom"><span><strong>{cupom.codigo}</strong>: {c.cupom ? cupom.texto.toLowerCase() : `vale a partir de ${reais(cupom.minimo_centavos)} em relógios`}</span><button type="button" className="risco" onClick={() => mudar({ cupom: null })}>Tirar cupom</button></p>;
  const usar = async (e: FormEvent) => {
    e.preventDefault();
    if (!codigo.trim()) return setErro("Escreva o código.");
    setIndo(true);
    try { mudar({ cupom: await chamar<Cupom>("/api/cupons", { corpo: { codigo: codigo.trim() } }) }); setCodigo(""); setErro(""); } catch (x) { setErro(fraseDe(x)); } finally { setIndo(false); }
  };
  return (
    <form onSubmit={usar} noValidate>
      <Campo nome="cupom" rotulo="Cupom" opcional valor={codigo} mudar={(v) => { setCodigo(v.toUpperCase()); setErro(""); }} erro={erro || undefined} dica={TESTE ? `Para testar: ${CUPONS_DE_TESTE.join(" ou ")}.` : undefined} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false}
        fim={<button type="submit" className="campo-botao" disabled={indo}>Usar</button>} />
    </form>
  );
}

/** Acompanha as três etapas. No celular, o total e o botão descem para a barra presa embaixo. */
export function Resumo({ itens, fotos, c, semPreco, entrega, acao }: { itens: { slug: string; cor: string; quantidade: number }[]; fotos: boolean; c: Contas; semPreco: boolean; entrega?: string; acao: ReactNode }) {
  return (
    <aside className="resumo" aria-labelledby="t-resumo">
      <h2 id="t-resumo">Resumo</h2>
      {fotos && <Fotinhas itens={itens} />}
      <Conta quantos={itens.reduce((s, i) => s + i.quantidade, 0)} c={{ ...c, total: semPreco ? null : c.total }} entrega={entrega} />
      <CupomDoPedido c={c} />
      <div className="resumo-acao">{acao}{TESTE && <p className="nota">Loja de demonstração: nada é cobrado nem enviado.</p>}</div>
    </aside>
  );
}
