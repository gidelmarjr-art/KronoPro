import type { Metadata } from "next";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";
export const metadata: Metadata = { title: "Privacidade" };
export default function Pagina() {
  return (
    <Passagem>
      <main id="conteudo" className="pagina estreita prosa">
        <h1>O que guardamos</h1>
        <p>Pedimos só o necessário para montar, provar e entregar o seu relógio.</p>
        <h2>No pedido e no agendamento</h2>
        <p>Nome, um contato e, no pedido, a cidade. Servem para confirmar o tamanho, combinar o pagamento e confirmar o horário. A equipe vê esses dados num painel fechado por senha.</p>
        <h2>No protocolo</h2>
        <p>Quem tem o código vê o andamento, os itens e o horário. Nome e contato não aparecem ali.</p>
        <h2>No seu navegador</h2>
        <p>O carrinho e a medida do seu pulso ficam salvos só no seu aparelho, até você apagar. Não usamos cookies de anúncio nem de medição de audiência.</p>
        <h2>No relógio</h2>
        <p>O microfone só abre quando você aperta a coroa. O que você pergunta é entendido no próprio relógio, e nada é gravado sem o seu pedido.</p>
        <h2>Para proteger o site</h2>
        <p>Registramos tentativas de reserva, de pedido e de acesso ao painel com um código derivado do endereço de rede, sem guardar o endereço em si.</p>
        <h2>Corrigir ou apagar</h2>
        <p>Informe seu protocolo à equipe para corrigir ou apagar seus dados.</p>
      </main>
      <Rodape />
    </Passagem>
  );
}
