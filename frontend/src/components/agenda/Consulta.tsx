"use client";
import { useCallback, useEffect, useState } from "react";
import { AbrirPedido, arrumaCodigo as arruma, FeitosAqui } from "@/components/compra/Procurar";
import { PULSOS, reais } from "@/lib/catalogo/catalogo";
import { quando } from "./Agendar";

type R = { protocolo: string; status: string } & (
  | { tipo: "agendamento"; inicio_em: string; servico: string; especialista: string; modelo: string | null }
  | { tipo: "pedido"; criado_em: string; total_centavos: number; pulso: keyof typeof PULSOS; /** Tem e-mail: quem comprou abre o pedido inteiro. */ abre: boolean | null; itens: { modelo: string; cor: string; pulseira: string; quantidade: number }[] });
const ETAPAS = {
  agendamento: [["pendente", "Reservado"], ["confirmado", "Confirmado"], ["concluido", "Atendido"]],
  pedido: [["recebido", "Recebido"], ["em_producao", "Em montagem"], ["enviado", "Enviado"], ["entregue", "Entregue"]],
} as const;

export function Consulta({ inicial }: { inicial: string }) {
  const [cod, setCod] = useState(arruma(inicial));
  const [r, setR] = useState<R | null>(null);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState(false);
  const consultar = useCallback(async (c: string) => {
    setBusca(true); setErro(""); setR(null);
    try {
      const x = await fetch(`/api/protocolo/${encodeURIComponent(c)}`), d = await x.json();
      if (x.ok) setR(d); else setErro(d.erro);
    } catch { setErro("Sem conexão. Tente de novo."); }
    finally { setBusca(false); }
  }, []);
  useEffect(() => { if (inicial) consultar(arruma(inicial)); }, [inicial, consultar]);
  const etapas = r ? ETAPAS[r.tipo] : [], em = r ? etapas.findIndex(([k]) => k === r.status) : -1;
  return (
    <>
      <h1>Consultar protocolo</h1>
      <form className="consulta" onSubmit={(e) => { e.preventDefault(); consultar(cod); }}>
        <label className="campo"><span>Código do pedido ou do agendamento</span><input value={cod} onChange={(e) => setCod(arruma(e.target.value))} placeholder="P-XXXXX-XXXXX" autoComplete="off" spellCheck={false} required /></label>
        <button className="botao cheio" disabled={busca}>{busca ? "Buscando" : "Consultar"}</button>
      </form>
      <p className="erro" role="alert">{erro}</p>
      {r && (
        <section className="andamento" aria-live="polite">
          {r.status === "cancelado" ? <p className="cancelado">{r.tipo === "pedido" ? "Este pedido foi cancelado." : "Este agendamento foi cancelado."}</p> : r.status === "aguardando_pagamento" ? <p className="cancelado">Este pedido está esperando o pagamento.</p> :
            <ol>{etapas.map(([k, t], i) => <li key={k} className={i <= em ? "sim" : ""} aria-current={i === em ? "step" : undefined}>{t}</li>)}</ol>}
          {r.tipo === "agendamento" ? (
            <dl><div><dt>Quando</dt><dd>{quando(r.inicio_em)}</dd></div><div><dt>Serviço</dt><dd>{r.servico}</dd></div><div><dt>Especialista</dt><dd>{r.especialista}</dd></div>{r.modelo && <div><dt>Modelo para provar</dt><dd>{r.modelo}</dd></div>}</dl>
          ) : (
            <dl>{r.itens.map((i, k) => <div key={k}><dt>{i.quantidade} × {i.modelo}</dt><dd>Pulseira de {i.pulseira.toLowerCase()}</dd></div>)}<div><dt>Tamanho</dt><dd>{PULSOS[r.pulso]}</dd></div><div><dt>Total</dt><dd>{reais(r.total_centavos)}</dd></div></dl>
          )}
          {r.tipo === "pedido" && r.abre && <><h2>Foi você quem comprou?</h2><p>Com o e-mail da compra, você vê o endereço, a entrega e o pagamento.</p><AbrirPedido key={r.protocolo} codigo={r.protocolo} /></>}
        </section>
      )}
      {!r && <FeitosAqui />}
    </>
  );
}
