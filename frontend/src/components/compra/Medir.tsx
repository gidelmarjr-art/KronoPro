"use client";
import { useLoja } from "./Loja";
import { Gaveta } from "@/components/base/Gaveta";
import { irPara } from "@/components/base/Rolagem";

const PASSOS = [
  ["Pegue uma tira de papel", "Um dedo de largura basta. Fita métrica de costura também serve."],
  ["Dê a volta no pulso", "Logo acima do osso, onde o relógio costuma ficar. Encoste sem apertar."],
  ["Marque onde as pontas se encontram", "Faça um risco de caneta nas duas partes do papel."],
  ["Meça de um risco ao outro", "Esse número, em centímetros, é a volta do seu pulso."],
];
export function Medir() {
  const { painel, abrir, provar } = useLoja();
  const usar = () => { abrir(null); const e = document.getElementById("pulso"); if (e) setTimeout(() => irPara("#pulso"), 60); else location.href = "/#pulso"; };
  return (
    <Gaveta nome="medir" aberta={painel === "medir"} fechar={() => abrir(null)} titulo="Medir o pulso em casa">
      <ol className="passos">{PASSOS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      <div className="lado-a-lado"><button className="botao cheio" onClick={usar}>Já tenho a medida</button><button className="liga" onClick={() => provar(null)}>Prefiro medir na loja</button></div>
    </Gaveta>
  );
}
