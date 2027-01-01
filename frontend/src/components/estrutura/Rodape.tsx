"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { Marca } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";

export function Rodape() {
  const { provar, abrir } = useLoja();
  return (
    <footer className="rodape">
      <div className="rod-topo">
        <form action="/protocolo"><label htmlFor="rod-c">Já comprou? Veja em que pé está</label><div><input id="rod-c" name="c" placeholder="P-XXXXX-XXXXX" autoComplete="off" autoCapitalize="characters" maxLength={13} required /><button className="botao claro">Consultar</button></div></form>
        <ul><li><Ligacao href="/colecao">Todos os relógios</Ligacao></li><li><Ligacao href="/#montar">Montar o meu</Ligacao></li><li><Ligacao href="/por-dentro">Por dentro</Ligacao></li></ul>
        <ul><li><button onClick={() => provar(null)}>Provar no pulso</button></li><li><button onClick={() => abrir("medir")}>Medir em casa</button></li><li><Ligacao href="/protocolo">Consultar protocolo</Ligacao></li></ul>
        <ul><li><Ligacao href="/privacidade">Privacidade</Ligacao></li><li><Ligacao href="/painel">Painel da equipe</Ligacao></li><li>© {new Date().getFullYear()} KronoPro</li></ul>
      </div>
      <Marca id="rod" className="rod-marca" />
    </footer>
  );
}
