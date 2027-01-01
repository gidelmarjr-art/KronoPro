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
        <h2>No agendamento</h2>
        <p>Nome e um contato, para confirmar o horário.</p>
        <h2>No pedido</h2>
        <p>Nome, e-mail, celular, CPF e endereço. O CPF é para a nota, o celular é para quem entrega, e o e-mail abre o seu pedido em outro aparelho. A equipe vê esses dados num painel fechado por senha.</p>
        <h2>No cartão</h2>
        <p>O número, a validade e o código do cartão não chegam ao nosso servidor nem ficam guardados. Ficam só a bandeira e os quatro últimos números.</p>
        <h2>No CEP</h2>
        <p>Para preencher a rua, o nosso servidor pergunta só o CEP ao ViaCEP, um serviço público. O seu nome e o número da casa não vão junto.</p>
        <h2>No protocolo</h2>
        <p>Quem tem o código vê o andamento, os itens e o horário. Nome, contato e endereço não aparecem ali. Para abrir o pedido inteiro é preciso também o e-mail da compra.</p>
        <h2>Por quanto tempo</h2>
        <p>Num pedido cancelado, apagamos os seus dados depois de 90 dias. Num pedido entregue, depois de cinco anos, o tempo de guarda da nota.</p>
        <h2>No seu navegador</h2>
        <p>O carrinho e a medida do seu pulso ficam salvos só no seu aparelho, até você apagar. O endereço e o contato somem quando você fecha a aba, a não ser que marque para guardar. O CPF nunca fica salvo ali. Não usamos cookies de anúncio nem de medição de audiência.</p>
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
