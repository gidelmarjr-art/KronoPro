"use client";
import { useLoja } from "@/components/compra/Loja";

const P = [
  ["Funciona com iPhone e com Android?", "Com os dois. O aplicativo KronoPro existe para iPhone e para Android, e a troca de um para o outro mantém seu histórico."],
  ["A IA precisa de internet?", "Para quase tudo, não. Tempo, treino, sono, alarmes e tradução de sete línguas saem do próprio relógio. Só buscas na web usam a rede do celular."],
  ["O relógio fica me ouvindo?", "Não. O microfone abre quando você aperta a coroa, e o aro inteiro acende enquanto ele escuta. Se o aro está apagado, ninguém ouve."],
  ["Posso nadar com ele?", "Pode. Todos resistem a 50 metros de água, doce ou salgada. A pulseira de couro é a única que precisa ficar fora."],
  ["E se a bateria envelhecer?", "Trocamos a bateria na loja em trinta minutos. O relógio abre por cima e fecha com uma junta nova, sem cola."],
  ["Como eu pago e quando chega?", "Com Pix, cartão de crédito ou, na Grande São Paulo, na entrega. Com o seu CEP, o carrinho mostra o preço e o dia antes de você pagar."],
  ["Quanto tempo de garantia?", "Dois anos para o relógio e um para a pulseira. A troca por tamanho é livre nos primeiros trinta dias."],
];

export function Perguntas() {
  const { provar } = useLoja();
  return (
    <section className="perguntas">
      <header><h2>Antes de escolher</h2><p>Se a sua dúvida não está aqui, tire na loja, com o relógio no pulso.</p><button className="botao" onClick={() => provar(null)}>Agendar uma visita</button></header>
      <div>{P.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </section>
  );
}
