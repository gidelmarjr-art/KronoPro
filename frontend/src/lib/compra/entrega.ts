import { useCallback, useEffect, useState } from "react";
import { so } from "@backend/seguranca/campos";
import type { Cotacao } from "@backend/servicos/entrega";
import { chamar } from "./api";

/** As entregas de uma cotação, com a escolhida já marcada. Se a que a pessoa queria fechou, marca a primeira que ainda pode. */
export function entregaPara(c: Cotacao, { dia: d, metodo }: { dia: string; metodo: string }) {
  const dia = c.dias.find((x) => x.iso === d) ?? c.dias[0] ?? null, opcoes = c.opcoes.map((o) => ({ ...o, pode: o.id !== "manha" || !!dia?.manha_aberta }));
  const opcao = opcoes.find((o) => o.id === metodo && o.pode) ?? opcoes.find((o) => o.pode)!;
  return { ...c, dia, opcoes, opcao, chega: dia ? `${dia.titulo}, ${dia.data}, ${opcao.quando}` : opcao.quando[0].toUpperCase() + opcao.quando.slice(1) };
}
export type Entrega = ReturnType<typeof entregaPara>;
export type Consulta = { cotacao: Cotacao | null; /** O servidor não respondeu para este CEP. */ fora: boolean; refazer: () => void };

/** Quanto custa e quando chega neste CEP. Pergunta de novo a cada minuto: às 14h a entrega da manhã seguinte fecha com a página aberta. */
export function useCotacao(cep: string): Consulta {
  const d = so(cep), [volta, setVolta] = useState(0), [r, setR] = useState<{ cep: string; cotacao: Cotacao | null; fora: boolean }>({ cep: "", cotacao: null, fora: false });
  const refazer = useCallback(() => setVolta((v) => v + 1), []);
  useEffect(() => { const id = setInterval(() => !document.hidden && refazer(), 60_000); return () => clearInterval(id); }, [refazer]);
  useEffect(() => {
    if (d.length !== 8) return;
    const c = new AbortController();
    chamar<Cotacao>("/api/entrega", { corpo: { cep: d }, sinal: c.signal }).then((cotacao) => setR({ cep: d, cotacao, fora: false }), () => { if (!c.signal.aborted) setR((x) => ({ cep: d, cotacao: x.cep === d ? x.cotacao : null, fora: true })); });
    return () => c.abort();
  }, [d, volta]);
  return d.length === 8 && r.cep === d ? { cotacao: r.cotacao, fora: r.fora && !r.cotacao, refazer } : { cotacao: null, fora: false, refazer };
}
