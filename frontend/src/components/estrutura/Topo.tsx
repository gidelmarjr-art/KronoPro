"use client";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { Ligacao } from "@/components/base/Ligacao";
import { Mais, Marca, Silhueta } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { MODELOS } from "@/lib/catalogo/catalogo";

export function Topo() {
  const { painel, abrir, itens, provar, pronto } = useLoja();
  const rota = usePathname(), home = rota === "/", claro = home || rota === "/por-dentro", aberto = painel === "menu";
  // sobre a abertura e o desmonte (data-topo="claro") a barra é transparente e clara; depois deles, ganha o fundo da página
  const [passou, setPassou] = useState(!claro), [nome, setNome] = useState(!home), [some, setSome] = useState(false);
  const n = pronto ? itens.reduce((s, i) => s + i.quantidade, 0) : 0;

  useEffect(() => {
    let y0 = scrollY;
    const f = () => {
      const a = claro ? document.querySelector<HTMLElement>("[data-topo=claro]") : null, y = scrollY;
      setPassou(!a || a.getBoundingClientRect().bottom < 70); setNome(!home || y > innerHeight * .75);
      if (Math.abs(y - y0) > 6) { setSome(y > y0 && y > innerHeight && (!a || a.getBoundingClientRect().bottom < innerHeight - 40)); y0 = y; }
    };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, [home, claro]);
  // fecha no instante da troca de página, junto com a dissolução
  useLayoutEffect(() => { abrir(null); }, [rota, abrir]);
  useEffect(() => {
    if (!aberto) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && abrir(null);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [aberto, abrir]);

  return (
    <>
      <div className={`veu ${painel ? "sim" : ""} ${painel && !aberto ? "alto" : ""}`} onClick={() => abrir(null)} />
      <header className={`topo ${nome ? "nome" : ""} ${passou ? "passou" : ""} ${some && !aberto ? "some" : ""} ${aberto ? "aberto" : ""}`}>
        <div className="topo-esq">
          <button className="botao-menu" aria-expanded={aberto} aria-controls="navegacao" onClick={() => abrir(aberto ? null : "menu")}><Mais /><span>{aberto ? "Fechar" : "Menu"}</span></button>
          <Ligacao href="/colecao" className="so-largo">Relógios</Ligacao><Ligacao href="/por-dentro" className="so-largo">Por dentro</Ligacao>
        </div>
        <Ligacao href="/" className="topo-marca" aria-label="KronoPro, início" tabIndex={nome || aberto ? 0 : -1}><Marca id="t" rotulo={null} /></Ligacao>
        <div className="topo-dir">
          <button className="so-largo" onClick={() => provar(null)}>Provar no pulso</button>
          <button onClick={() => abrir("carrinho")}>Carrinho{n ? ` (${n})` : ""}</button>
        </div>
      </header>
      <nav id="navegacao" className={`menu ${aberto ? "sim" : ""}`} aria-label="Principal" inert={!aberto} aria-hidden={!aberto}>
        <div className="menu-dentro" onClick={(e) => { if ((e.target as Element).closest("a")?.pathname === rota) abrir(null); }}>
          <ul className="menu-links">
            <li><Ligacao href="/colecao">Todos os relógios</Ligacao></li>
            <li><Ligacao href="/#montar">Montar o meu</Ligacao></li>
            <li><Ligacao href="/por-dentro">Por dentro</Ligacao></li>
            <li><button onClick={() => provar(null)}>Provar no pulso</button></li>
          </ul>
          <ul className="menu-modelos">{MODELOS.map((m) => <li key={m.slug}><Ligacao href={`/modelo/${m.slug}`}><Silhueta d={m.silhueta} />{m.nome}</Ligacao></li>)}</ul>
          <Ligacao href="/modelo/kairo" className="menu-foto" tabIndex={-1} aria-hidden><Image src="/fotos/recurso-treino.jpg" alt="" width={620} height={720} sizes="340px" loading="eager" fetchPriority="low" /></Ligacao>
          <ul className="menu-mais"><li><button onClick={() => abrir("medir")}>Medir o pulso em casa</button></li><li><Ligacao href="/protocolo">Consultar protocolo</Ligacao></li><li><Ligacao href="/privacidade">Privacidade</Ligacao></li></ul>
        </div>
      </nav>
    </>
  );
}
