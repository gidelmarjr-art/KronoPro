import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { linhasDoEndereco } from "@backend/seguranca/campos";
import { TRANSICOES } from "@backend/seguranca/esquemas";
import { temSessao } from "@backend/seguranca/seguranca";
import { umPedido } from "@backend/servicos/painel";
import { Conta } from "@/components/compra/Resumo";
import { Acoes, Sair } from "@/components/painel/Acoes";
import { Imprimir } from "@/components/painel/Imprimir";
import { curto, DINHEIRO, MOTIVO, NOME } from "@/components/painel/nomes";
import { CORES, PULSOS } from "@/lib/catalogo/catalogo";
import { mascaraCpf, mascaraTelefone } from "@/lib/compra/formulario";

export const metadata: Metadata = { title: "Pedido no painel", robots: { index: false }, referrer: "no-referrer" };

/** Tudo o que a equipe precisa para montar, emitir a nota e entregar. É a única tela que mostra o CPF. */
export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  if (!(await temSessao())) redirect("/painel/entrar");
  const id = z.uuid().safeParse((await params).id);
  const p = id.success ? await umPedido(id.data) : null;
  if (!p) notFound();
  const itens = p.itens as { modelo: string; cor: string; pulseira: string; quantidade: number }[];
  return (
    <main id="conteudo" className="pagina painel">
      <header><h1>Painel</h1><nav aria-label="Áreas do painel"><Link href="/painel?aba=pedidos">Voltar aos pedidos</Link></nav><Sair /></header>
      <div className="ficha">
        <div className="ficha-topo"><h2>{p.protocolo}</h2><span className={`st ${p.status}`}>{NOME[p.status]}</span>
          <Acoes tipo="pedidos" id={p.id} rastreio={p.entrega_local === false} opcoes={TRANSICOES.pedido[p.status as keyof typeof TRANSICOES.pedido]} /></div>
        <div className="ficha-dados">
          <section><h3>Para montar</h3>{itens.map((i, k) => <p key={k}>{i.quantidade} × {i.modelo}, {CORES[i.cor]?.nome.toLowerCase()}, pulseira de {i.pulseira.toLowerCase()}</p>)}<p>{PULSOS[p.pulso as keyof typeof PULSOS]}</p></section>
          <section><h3>Quem recebe</h3><p>{p.cliente_nome}</p>{p.telefone ? <><p>{mascaraTelefone(p.telefone)}</p><p>{p.email}</p><p>CPF {mascaraCpf(p.cpf ?? "")}</p></> : <p>{p.cliente_contato}</p>}</section>
          <section><h3>Endereço</h3>{p.rua ? <>{linhasDoEndereco({ cep: p.cep, rua: p.rua, numero: p.numero ?? "", complemento: p.complemento ?? "", bairro: p.bairro, cidade: p.cidade, uf: p.uf }).map((l) => <p key={l}>{l}</p>)}{p.referencia && <p>Referência: {p.referencia}</p>}{p.recado && <p>Recado: {p.recado}</p>}</> : <p>{p.cidade}</p>}</section>
          <section><h3>Entrega</h3>{p.entrega_nome ? <><p>{p.entrega_nome}</p><p>{p.entrega_chega}</p></> : <p>A combinar</p>}{p.rastreio && <p>Rastreio {p.rastreio}</p>}</section>
          <section><h3>Pagamento</h3><p>{p.pagamento_texto || "A combinar"}</p>{p.pagamento_situacao && <p className={p.pagamento_situacao === "pago" ? "pago" : ""}>{DINHEIRO[p.pagamento_situacao]}</p>}{p.motivo && <p>{MOTIVO[p.motivo]}</p>}</section>
          <section><h3>Conta</h3><Conta quantos={itens.reduce((s, i) => s + i.quantidade, 0)} c={{ sub: p.sub_centavos, desconto: p.desconto_centavos, frete: p.frete_centavos, total: p.total_centavos, cupom: p.cupom }} /></section>
          <section><h3>O que já aconteceu</h3><dl>{(p.historico as { status: string; em: string }[]).map((h) => <div key={h.status}><dt>{NOME[h.status]}</dt><dd>{curto(new Date(h.em))}</dd></div>)}</dl></section>
        </div>
        <p className="nao-imprime"><Imprimir /></p>
      </div>
    </main>
  );
}
