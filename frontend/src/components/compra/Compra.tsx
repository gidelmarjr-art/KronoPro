"use client";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { errosDoEndereco, errosDosDados } from "@backend/seguranca/campos";
import { contas, reais, type Contas } from "@backend/servicos/contas";
import { Ligacao } from "@/components/base/Ligacao";
import { pulseiraPara } from "@/lib/catalogo/catalogo";
import { chamar, novaChave, Recusa, type Pedido } from "@/lib/compra/api";
import { entregaPara, useCotacao, type Consulta, type Entrega } from "@/lib/compra/entrega";
import { compraAgora, enderecoAtual, lembrar, mudar, useCompra, type Tamanho } from "@/lib/compra/guarda";
import { Desfazer } from "./Carrinho";
import { useLoja } from "./Loja";
import { Resumo } from "./Resumo";

export type Pagamento = { tipo: "pix" } | { tipo: "cartao"; token: string; parcelas: number } | { tipo: "entrega"; modo: "maquininha" | "dinheiro"; troco_centavos: number };
/** Por que o pedido não entrou. O motivo diz qual saída oferecer. */
export type Nao = { motivo: string; texto: string };
type Ctx = { consulta: Consulta; entrega: Entrega | null; c: Contas; pulso: Tamanho | ""; faltaPulso: boolean; tipo: Pagamento["tipo"]; escolher: (t: Pagamento["tipo"]) => void; ocupado: boolean; /** Fecha o pedido. Devolve o motivo quando a loja ou o banco recusa. */ fechar: (p: Pagamento) => Promise<Nao | null> };
const C = createContext<Ctx>(null as unknown as Ctx);
export const useEtapa = () => useContext(C);

const ETAPAS = [["/pedido", "Carrinho", "Seu carrinho"], ["/pedido/entrega", "Entrega", "Para onde vai?"], ["/pedido/pagamento", "Pagamento", "Como quer pagar?"]] as const;

/** Do carrinho ao pedido feito. As três etapas dividem o mesmo resumo, que acompanha a pessoa. */
export function Compra({ children }: { children: ReactNode }) {
  const rota = usePathname(), router = useRouter(), { itens, total, pronto, esvaziar, pulso: medida } = useLoja(), compra = useCompra(), para = enderecoAtual(compra);
  const [tipo, escolher] = useState<Pagamento["tipo"]>("pix"), [ocupado, setOcupado] = useState(false), [feito, setFeito] = useState(false), [faltaPulso, setFalta] = useState(false), [confere, setConfere] = useState(false);
  const atual = Math.max(0, ETAPAS.findIndex(([r]) => r === rota)), vazio = !itens.length, pulso = compra.pulso || (medida ? pulseiraPara(medida) : "");
  const consulta = useCotacao(pronto ? atual ? para?.cep ?? "" : compra.cep : ""), entrega = consulta.cotacao && entregaPara(consulta.cotacao, compra);
  const c = contas(total ?? 0, entrega?.opcao.preco_centavos ?? null, compra.cupom);
  // pagar na entrega só existe onde a própria loja entrega
  const forma = tipo === "entrega" && !entrega?.local ? "pix" : tipo;
  // a mesma tentativa leva a mesma chave: se a resposta se perder no caminho, tentar de novo não faz dois pedidos
  const chave = useRef("");
  useEffect(() => { chave.current = ""; }, [itens]);
  useEffect(() => { if (pulso) setFalta(false); }, [pulso]);

  // quem abre uma etapa direto, ou recarrega, volta para o que ficou faltando
  const falta = !pronto || feito || !atual ? null : vazio || !pulso ? 0 : atual === 2 && (compra.rascunho || !para || Object.keys({ ...errosDosDados(compra.dados), ...errosDoEndereco(para) }).length) ? 1 : null;
  useEffect(() => {
    if (falta === null) return;
    if (falta) setConfere(true); else if (!vazio) setFalta(true);
    router.replace(ETAPAS[falta][0]);
  }, [falta, vazio, router]);
  useEffect(() => { if (atual !== 1 && falta === null) setConfere(false); }, [atual, falta]);

  const fechar = async (pagamento: Pagamento): Promise<Nao | null> => {
    if (!entrega || !para || !pulso || ocupado) return null;
    setOcupado(true); chave.current ||= novaChave();
    try {
      const p = await chamar<Pedido>("/api/pedidos", { corpo: {
        chave_envio: chave.current, cliente: compra.dados, pulso, recado: compra.recado, cupom: c.cupom, itens, pagamento, total_visto_centavos: c.total,
        endereco: { cep: para.cep, rua: para.rua, numero: para.semNumero ? "" : para.numero, complemento: para.complemento, bairro: para.bairro, cidade: para.cidade, uf: para.uf, referencia: para.referencia },
        entrega: { metodo: entrega.opcao.id, dia: entrega.dia?.iso ?? null },
      } });
      chave.current = ""; lembrar(p); mudar({ recado: "", cupom: null }); setFeito(true); esvaziar();
      router.push(`/pedido/${p.codigo}`);
      return null;
    } catch (e) {
      const motivo = e instanceof Recusa ? e.motivo : "", chegou = e instanceof Recusa && e.status > 0;
      if (chegou) chave.current = "";
      if (motivo === "cupom") mudar({ cupom: null });
      if (motivo === "preco" || motivo === "itens") router.refresh();
      consulta.refazer();
      return { motivo, texto: chegou ? e.message : "A resposta da loja se perdeu no caminho. Tente de novo: o pedido não vai ser feito duas vezes." };
    } finally { setOcupado(false); }
  };

  const seguir = () => { if (pulso) return; setFalta(true); requestAnimationFrame(() => document.querySelector("#tamanho")?.scrollIntoView({ block: "center" })); };
  const sem = total === null, acao = atual === 0
    ? pulso && !sem ? <Ligacao className="botao cheio" href="/pedido/entrega">Ir para a entrega</Ligacao> : <button type="button" className="botao cheio" disabled={sem} onClick={seguir}>Ir para a entrega</button>
    : atual === 1 ? <button type="submit" form="etapa" className="botao cheio">Ir para o pagamento</button>
      : <button type="submit" form="etapa" className="botao cheio" disabled={!entrega || sem} aria-disabled={ocupado}>{ocupado ? "Confirmando" : forma === "pix" ? "Gerar o Pix" : forma === "cartao" ? `Pagar ${reais(c.total)}` : "Fazer o pedido"}</button>;

  if (feito) return <><h1>Pedido feito</h1><p className="carregando" role="status">Abrindo o seu pedido</p></>;
  if (!pronto) return <><h1>{ETAPAS[atual][2]}</h1><p className="carregando">Abrindo o carrinho</p></>;
  if (vazio) return (
    <><h1>Seu carrinho está vazio</h1><Desfazer />
      <div className="vazio"><p>Escolha um relógio, e ele aparece aqui.</p><div className="lado-a-lado"><Ligacao className="botao cheio" href="/colecao">Ver todos os relógios</Ligacao>{compra.pedidos[0] && <Ligacao className="liga" href={`/pedido/${compra.pedidos[0].codigo}`}>Ver o último pedido</Ligacao>}</div></div></>
  );
  return (
    <C.Provider value={{ consulta, entrega, c, pulso, faltaPulso, tipo: forma, escolher, ocupado, fechar }}>
      <div className="compra-topo">
        <h1 key={atual} className="assenta">{ETAPAS[atual][2]}</h1>
        <nav aria-label="Etapas da compra"><ol className="etapas">{ETAPAS.map(([r, nome], i) => <li key={r}>{i < atual ? <Ligacao href={r}>{nome}</Ligacao> : <span aria-current={i === atual ? "step" : undefined}>{nome}</span>}</li>)}</ol></nav>
      </div>
      <div role="status">{confere && atual === 1 && <p className="aviso">Confira os seus dados antes de pagar.</p>}</div>
      <div className="compra-corpo">
        <div key={atual} className="compra-etapa assenta">{falta === null && children}</div>
        <Resumo itens={itens.map((i) => ({ slug: i.modelo, cor: i.cor, quantidade: i.quantidade }))} fotos={atual > 0} c={c} semPreco={sem} entrega={entrega?.opcao.nome} acao={acao} />
      </div>
      <div className="barra-compra"><p>Total<strong>{sem ? "Indisponível" : reais(c.total)}</strong></p>{acao}</div>
    </C.Provider>
  );
}
