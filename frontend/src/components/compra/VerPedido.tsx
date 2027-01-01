"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { linhasDoEndereco } from "@backend/seguranca/campos";
import { reais } from "@backend/servicos/contas";
import { Ligacao } from "@/components/base/Ligacao";
import { PULSOS, type Pulseira, type Slug } from "@/lib/catalogo/catalogo";
import { cancelarPedido, fraseDe, outroPix, Recusa, SEM_RESPOSTA, simularPix, verPedido, type Acesso, type Pedido } from "@/lib/compra/api";
import { esquecer, useCompra } from "@/lib/compra/guarda";
import { qrSvg } from "@/lib/compra/qr";
import { quandoFoi } from "@/lib/compra/quando";
import { SemLoja } from "./Campo";
import { useLoja } from "./Loja";
import { AbrirPedido, FeitosAqui } from "./Procurar";
import { Conta, Fotinhas } from "./Resumo";

type Status = Pedido["status"];
/** O pedido e a hora em que ele chegou aqui: o tempo do Pix conta a partir dela, não do relógio do aparelho. */
type Lido = Pedido & { lido: number };

const TITULO: Record<Status, string> = { aguardando_pagamento: "Falta só o Pix", recebido: "Pedido confirmado", em_producao: "Seu pedido está na montagem", enviado: "Seu pedido está a caminho", entregue: "Seu pedido chegou", cancelado: "Pedido cancelado" };
const MOTIVO = { pix_vencido: "O Pix não caiu a tempo.", cliente: "Cancelamos, como você pediu.", loja: "Não conseguimos atender este pedido, e pedimos desculpas.", cartao_recusado: "O banco não aprovou o cartão." };
const apoio = (p: Pedido) => ({
  aguardando_pagamento: p.pagamento.tipo === "pix" ? "O seu pedido está guardado. Assim que o Pix cair, ele vai para a montagem." : "Estamos esperando a resposta do banco. Esta página se atualiza sozinha.",
  recebido: `Obrigado, ${p.nome.split(" ")[0]}. Guarde o código: com ele e o seu e-mail você abre esta página em qualquer aparelho.`,
  em_producao: "A loja está colocando a pulseira e testando o relógio.",
  enviado: p.entrega.local ? "Deixe o celular por perto: quem entrega toca a campainha." : "A transportadora já está com ele.",
  entregue: "Se o tamanho da pulseira não servir, a troca é livre nos primeiros trinta dias.",
  cancelado: p.motivo ? MOTIVO[p.motivo] : "Este pedido foi cancelado.",
})[p.status];
const PAGAMENTO: Record<Pedido["pagamento"]["situacao"], string> = { pendente: "Esperando o pagamento", pago: "Pago", na_entrega: "A pagar na entrega", devolvido: "Devolvido para você", cancelado: "Nada foi cobrado" };

const PASSOS: Status[] = ["recebido", "em_producao", "enviado", "entregue"];
/** Quando cada passo deve acontecer e o que ele é. O que já aconteceu troca a previsão pela hora de verdade. */
function planoDe({ entrega: e }: Pedido): [string, string][] {
  const manha = e.metodo === "manha";
  return [["Agora", "Recebemos o seu pedido"], [e.local ? "Na véspera" : "Em 1 dia útil", "A loja coloca a pulseira e testa o relógio"],
    e.local ? [`No dia, às ${manha ? "9h" : "18h"}`, "O entregador sai com o seu pedido"] : ["No caminho", "A transportadora leva o seu pedido"], [e.chega, "O seu pedido chega"]];
}
function Caminho({ p }: { p: Pedido }) {
  const agora = PASSOS.indexOf(p.status);
  return (
    <section aria-labelledby="t-caminho">
      <h2 id="t-caminho">{agora < 0 ? "Depois do pagamento" : "O caminho do seu pedido"}</h2>
      <ol className="caminho">{planoDe(p).map(([previsao, oque], i) => { const foi = p.historico.find((h) => h.status === PASSOS[i]); return <li key={oque} className={foi ? "sim" : ""} aria-current={i === agora ? "step" : undefined}><strong>{foi ? quandoFoi(foi.em) : previsao}</strong>{oque}</li>; })}</ol>
      {p.entrega.rastreio && <p>Código de rastreio: <strong>{p.entrega.rastreio}</strong></p>}
    </section>
  );
}

type Fazer = (acao: (a: Acesso) => Promise<Pedido>) => Promise<void>;
/** O código e o QR do Pix, com o tempo que falta. */
function Pix({ p, pix, fazer, ocupado }: { p: Lido; pix: { codigo: string; segundos: number }; fazer: Fazer; ocupado: boolean }) {
  const [agora, setAgora] = useState(() => performance.now()), [copiou, setCopiou] = useState("");
  useEffect(() => { const id = setInterval(() => setAgora(performance.now()), 1000); return () => clearInterval(id); }, []);
  const figura = useMemo(() => qrSvg(pix.codigo), [pix.codigo]), falta = Math.max(0, Math.ceil(pix.segundos - Math.max(0, agora - p.lido) / 1000));
  const copiar = async () => {
    try { await navigator.clipboard.writeText(pix.codigo); setCopiou("Código copiado."); }
    catch { const el = document.getElementById("c-pix") as HTMLInputElement | null; el?.focus(); el?.select(); setCopiou("Não deu para copiar sozinho. O código já está marcado: copie por ele."); }
  };
  if (!falta) return <div className="pix vencido"><p><strong className="grande">O código venceu</strong>Nada foi cobrado, e o seu pedido ainda está guardado.</p><button type="button" className="botao cheio" disabled={ocupado} onClick={() => void fazer(outroPix)}>Gerar outro código</button></div>;
  return (
    <div className="pix">
      <svg viewBox={`0 0 ${figura.lado} ${figura.lado}`} role="img" aria-label="QR code do Pix" shapeRendering="crispEdges"><path d={figura.d} fill="currentColor" /></svg>
      <div>
        <p><strong className="grande">{reais(p.contas.total)}</strong>Leia o QR code no app do seu banco ou copie o código. Vale por <span className="tempo">{Math.floor(falta / 60)}:{String(falta % 60).padStart(2, "0")}</span>.</p>
        <div className="campo"><label htmlFor="c-pix">Pix copia e cola</label><div className="campo-caixa"><input id="c-pix" readOnly value={pix.codigo} onFocus={(e) => e.currentTarget.select()} /><button type="button" className="campo-botao" onClick={() => void copiar()}>Copiar</button></div><p className="campo-nota" role="status">{copiou}</p></div>
        {p.teste && <p className="aviso"><span>Este código é de demonstração e não cobra nada.</span><button type="button" className="risco" disabled={ocupado} onClick={() => void fazer(simularPix)}>Simular o pagamento</button></p>}
      </div>
    </div>
  );
}

/** Cancelar pede confirmação ali mesmo, sem janela por cima. */
function Cancelar({ p, fazer, ocupado }: { p: Pedido; fazer: Fazer; ocupado: boolean }) {
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <button type="button" className="risco" onClick={() => setCerteza(true)}>Cancelar o pedido</button>;
  return (
    <div className="certeza" role="group" aria-labelledby="t-certeza">
      <p id="t-certeza"><strong>Cancelar mesmo?</strong> {p.pagamento.situacao === "pago" ? "O dinheiro volta pela mesma forma de pagamento." : "Nada será cobrado."}</p>
      <div className="lado-a-lado"><button type="button" className="botao" autoFocus disabled={ocupado} onClick={() => void fazer(cancelarPedido)}>Cancelar o pedido</button><button type="button" className="liga" onClick={() => setCerteza(false)}>Ficar com ele</button></div>
    </div>
  );
}

const ENCERRADO = new Set<Status>(["entregue", "cancelado"]);
/** O pedido no servidor, sempre atualizado: a cada 4 segundos enquanto espera o pagamento, depois a cada 20. Com a aba escondida, para. */
function usePedido({ codigo, chave }: Partial<Acesso>) {
  const [p, setP] = useState<Lido | null>(null), [erro, setErro] = useState<"fora" | "chave" | null>(null), [volta, setVolta] = useState(0), status = p?.status;
  const receber = useCallback((x: Pedido) => setP({ ...x, lido: performance.now() }), []);
  useEffect(() => {
    if (!codigo || !chave) return;
    const c = new AbortController(), passo = status === "aguardando_pagamento" ? 4000 : 20_000;
    let id = 0;
    const olhar = async () => {
      if (!document.hidden) try { receber(await verPedido({ codigo, chave }, c.signal)); setErro(null); }
      catch (e) { if (c.signal.aborted) return; setErro(e instanceof Recusa && [401, 404].includes(e.status) ? "chave" : "fora"); }
      if (!c.signal.aborted && !(status && ENCERRADO.has(status))) id = window.setTimeout(olhar, passo);
    };
    // quem acabou de receber o pedido espera uma volta; quem chega agora busca já
    if (!status) void olhar(); else if (!ENCERRADO.has(status)) id = window.setTimeout(olhar, passo);
    const voltou = () => { if (!document.hidden) { clearTimeout(id); void olhar(); } };
    document.addEventListener("visibilitychange", voltou);
    return () => { c.abort(); clearTimeout(id); document.removeEventListener("visibilitychange", voltou); };
  }, [codigo, chave, status, volta, receber]);
  return { p, receber, erro, refazer: useCallback(() => { setErro(null); setVolta((v) => v + 1); }, []) };
}

function Aberto({ p, fazer, ocupado, falha }: { p: Lido; fazer: Fazer; ocupado: boolean; falha: string }) {
  const { itens, contas: c, endereco: e, entrega, pagamento: g } = p, fim = p.status === "cancelado", { por, abrir } = useLoja(), router = useRouter();
  const deNovo = () => { itens.forEach((i) => por({ modelo: i.slug as Slug, cor: i.cor, pulseira: i.material as Pulseira, quantidade: i.quantidade })); abrir(null); router.push("/pedido"); };
  return (
    <div className="compra-corpo">
      <div className="compra-etapa form">
        <div role="alert">{falha && <p className="aviso ruim">{falha}</p>}</div>
        {g.pix && <Pix key={g.pix.codigo + p.historico.length} p={p} pix={g.pix} fazer={fazer} ocupado={ocupado} />}
        {fim ? <div className="pix vencido"><p><strong className="grande">{g.situacao === "devolvido" ? `${reais(c.total)} voltam para você` : "Nada foi cobrado"}</strong>{g.situacao === "devolvido" ? "Pela mesma forma de pagamento. No cartão, o estorno pode aparecer só na próxima fatura." : "Se ainda quiser o relógio, é só pedir de novo."}</p></div> : <Caminho p={p} />}
        <dl className="confere">
          <div><dt>{fim ? "Iria para" : "Vai para"}</dt><dd>{p.nome}{linhasDoEndereco(e).map((l) => <span key={l}>{l}</span>)}{e.referencia && <span>Referência: {e.referencia}</span>}</dd></div>
          <div><dt>Entrega</dt><dd>{entrega.nome}<span>{entrega.chega}</span>{p.recado && <span>Recado: {p.recado}</span>}</dd></div>
          <div><dt>Pagamento</dt><dd>{g.texto}<span>{PAGAMENTO[g.situacao]}</span></dd></div>
          <div><dt>Pulseira</dt><dd>{PULSOS[p.pulso as keyof typeof PULSOS]}</dd></div>
        </dl>
      </div>
      <aside className="resumo" aria-labelledby="t-codigo">
        <h2 id="t-codigo">Pedido<span>{p.codigo}</span></h2>
        <Fotinhas itens={itens} />
        <Conta quantos={itens.reduce((s, i) => s + i.quantidade, 0)} c={c} entrega={entrega.nome} />
        <div className="resumo-acao"><button type="button" className="botao" onClick={deNovo}>Pedir de novo</button>
          {p.pode_cancelar && <Cancelar p={p} fazer={fazer} ocupado={ocupado} />}
          {p.teste && <p className="nota">Loja de demonstração: nada é cobrado nem enviado.</p>}</div>
      </aside>
    </div>
  );
}

/** /pedido/P-XXXXX-XXXXX. Abre com a chave que ficou neste navegador ou, sem ela, com o e-mail da compra. */
export function VerPedido({ codigo }: { codigo: string }) {
  const acesso = useCompra().pedidos.find((p) => p.codigo === codigo), { p, receber, erro, refazer } = usePedido(acesso ?? {}), [ocupado, setOcupado] = useState(false), [falha, setFalha] = useState(""), { pronto } = useLoja();
  useEffect(() => { if (erro === "chave") esquecer(codigo); }, [erro, codigo]);
  const fazer: Fazer = async (acao) => {
    if (!acesso || ocupado) return;
    setOcupado(true); setFalha("");
    try { receber(await acao(acesso)); scrollTo(0, 0); } catch (e) { setFalha(fraseDe(e)); refazer(); } finally { setOcupado(false); }
  };
  if (!pronto) return <><h1>Pedido</h1><p className="carregando">Buscando o pedido</p></>;
  if (!acesso) return <><h1>Ver o pedido</h1><p className="apoio">Este código mostra só o andamento. Para abrir o pedido inteiro, escreva o e-mail que você usou na compra.</p><div className="procurar"><AbrirPedido codigo={codigo} /><FeitosAqui menos={codigo} /></div><p><Ligacao className="risco" href={`/protocolo?c=${codigo}`}>Ver só o andamento</Ligacao></p></>;
  if (!p) return <><h1>{erro === "fora" ? "Sem resposta da loja" : "Pedido"}</h1>{erro === "fora" ? <SemLoja tentar={refazer} /> : <p className="carregando">Buscando o pedido</p>}</>;
  return (
    <>
      <div className="ver-topo" aria-live="polite"><h1 key={p.status} className="assenta">{TITULO[p.status]}</h1><p className="apoio">{erro === "fora" ? SEM_RESPOSTA : apoio(p)}</p></div>
      <Aberto p={p} fazer={fazer} ocupado={ocupado} falha={falha} />
    </>
  );
}
