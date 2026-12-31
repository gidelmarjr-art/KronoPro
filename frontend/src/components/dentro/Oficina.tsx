"use client";
import { Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";
import { useLoja } from "@/components/compra/Loja";

const PASSOS = [
  ["Abre por cima", "O cristal e o aro saem com a ferramenta da loja, sem aquecer e sem forçar."],
  ["Troca só o que gastou", "Bateria, coroa e alto-falante saem inteiros. O resto do relógio continua o mesmo."],
  ["Fecha com junta nova", "A junta laranja é trocada toda vez que o relógio abre."],
  ["Volta testado", "Antes de voltar para o seu pulso, ele passa pelo teste de pressão de 50 metros."],
];

export function Oficina() {
  const { provar } = useLoja();
  return (
    <section className="oficina">
      <div className="ofi-foto"><Foto src="/fotos/oficina.jpg" alt="Kairo aberto na bancada, com a bateria para fora e os quatro parafusos ao lado" fill sizes="(max-width: 900px) 100vw, 56vw" /></div>
      <div className="ofi-texto">
        <Revela><h2><Palavras t="Trinta minutos na bancada" /></h2><p className="sobe">É o tempo de trocar a bateria enquanto você toma um café na loja.</p></Revela>
        <ol>{PASSOS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
        <button className="botao claro" onClick={() => provar(null)}>Agendar uma visita</button>
      </div>
    </section>
  );
}
