"use client";
import Image from "next/image";
import { Ligacao } from "@/components/base/Ligacao";
import { useEffect, useRef } from "react";
import { CORES, foto, modeloDe, reais, tomDe } from "@/lib/catalogo/catalogo";
import { useLoja } from "./Loja";
import { Gaveta } from "@/components/base/Gaveta";
import { semMovimento } from "@/components/base/Rolagem";

/** Tirar sem querer não custa nada: por alguns segundos o relógio pode voltar. */
export function Desfazer() {
  const { saiu, desfazer } = useLoja(), r = useRef<HTMLButtonElement>(null);
  // o botão que tirou o relógio sumiu junto com ele: o foco vem para cá em vez de se perder
  useEffect(() => { if (saiu && document.activeElement === document.body) r.current?.focus({ preventScroll: true }); }, [saiu]);
  return <div role="status">{saiu && <p className="aviso"><span>{modeloDe(saiu.modelo)?.nome} saiu do carrinho.</span><button ref={r} type="button" className="risco" onClick={desfazer}>Desfazer</button></p>}</div>;
}

export function ListaItens() {
  const { itens, mudar, preco } = useLoja();
  const lista = useRef<HTMLUListElement>(null);
  const tirar = (k: number) => {
    const li = lista.current?.children[k] as HTMLElement | undefined;
    if (!li || semMovimento()) return mudar(k, 0);
    if (li.dataset.sai) return; li.dataset.sai = "1"; li.style.overflow = "hidden";
    li.animate([{ height: `${li.offsetHeight}px`, opacity: 1 }, { opacity: 0, offset: .45 }, { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.65,0,.35,1)" }).finished.then(() => mudar(k, 0), () => mudar(k, 0));
  };
  return (
    <ul className="itens" ref={lista}>
      {itens.map((i, k) => {
        const m = modeloDe(i.modelo)!, p = preco(i.modelo, i.pulseira);
        return (
          <li key={i.modelo + i.cor + i.pulseira}>
            <Image src={foto(i.modelo, i.cor, "frente")} alt="" width={200} height={200} sizes="96px" />
            <div>
              <strong>{m.nome}</strong>
              <span>{CORES[i.cor]?.nome}</span><span>Pulseira: {tomDe(i.pulseira, i.cor)[0].toLowerCase()}</span>
              <div className="qtd">
                <button aria-label={`Tirar um ${m.nome}`} onClick={() => (i.quantidade > 1 ? mudar(k, i.quantidade - 1) : tirar(k))}>−</button>
                <output aria-live="polite">{i.quantidade}</output>
                <button aria-label={`Mais um ${m.nome}`} disabled={i.quantidade >= 5} onClick={() => mudar(k, i.quantidade + 1)}>+</button>
                <button className="tirar" onClick={() => tirar(k)}>Remover</button>
              </div>
            </div>
            <span key={i.quantidade} className="valor vira">{p === null ? "Indisponível" : reais(p * i.quantidade)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Carrinho() {
  const { itens, total, painel, abrir } = useLoja();
  return (
    <Gaveta nome="carrinho" aberta={painel === "carrinho"} fechar={() => abrir(null)} titulo="Carrinho">
      <Desfazer />
      {itens.length === 0 ? (
        <div className="vazio">
          <p>Seu carrinho está vazio.</p>
          <Ligacao className="botao" href="/colecao" onClick={() => abrir(null)}>Ver todos os relógios</Ligacao>
        </div>
      ) : (
        <>
          <ListaItens />
          <footer className="soma">
            <p><span>Relógios</span><strong key={total} className="vira">{total === null ? "Indisponível agora" : reais(total)}</strong></p>
            <p className="nota">A entrega e o cupom entram na próxima página.</p>
            <Ligacao className="botao cheio" href="/pedido" onClick={() => abrir(null)}>Fechar pedido</Ligacao>
          </footer>
        </>
      )}
    </Gaveta>
  );
}
