# A API

Cuida do que não pode errar: preço, entrega, pagamento, horário, situação e acesso da equipe. Volte ao [arquivo principal](../README.md) para ver o site.

## O que ela faz

| Endereço | O que faz |
| --- | --- |
| `GET /api/modelos` | Modelos, cores, pulseiras e preços |
| `GET /api/especialistas` | Especialistas e serviços da loja |
| `GET /api/especialistas/[id]/horarios` | Horários de um dia, livres e ocupados |
| `POST /api/agendamentos` | Reserva uma visita |
| `GET /api/cep/[cep]` | Rua, bairro, cidade e estado de um CEP |
| `POST /api/entrega` | Opções de entrega de um CEP, com preço e dia |
| `POST /api/cupons` | Confere um cupom |
| `POST /api/pedidos` | Registra um pedido e começa o pagamento |
| `GET /api/pedidos/[codigo]` | O pedido inteiro, só para quem tem a chave dele |
| `POST /api/pedidos/consulta` | Devolve a chave a quem sabe o código e o e-mail da compra |
| `POST /api/pedidos/[codigo]/pix` | Gera outro código Pix |
| `POST /api/pedidos/[codigo]/pix/simular` | Faz o papel do banco e confirma o Pix de demonstração |
| `POST /api/pedidos/[codigo]/cancelar` | Cancela, a pedido de quem comprou |
| `POST /api/pagamentos/aviso` | Recebe do meio de pagamento o resultado de uma cobrança |
| `GET /api/protocolo/[codigo]` | Andamento de um pedido ou de uma visita |
| `POST /api/painel/entrar` e `/sair` | Abre e fecha a sessão da equipe |
| `PATCH /api/pedidos/[id]/status` | Muda a etapa de um pedido, só com sessão aberta |
| `PATCH /api/agendamentos/[id]/status` | Muda a etapa de uma visita, só com sessão aberta |

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `rotas/` | Um arquivo por endereço: recebe, confere e responde |
| `servicos/` | Grade de horários, catálogo, preços, entrega, cupons, pagamento, pedidos e as consultas do painel |
| `seguranca/` | Formato aceito em cada envio, sessão, limite de tentativas, códigos e registro |
| `banco/` | Conexão, tabelas e dados iniciais |
| `testes/` | A verificação da API de ponta a ponta |

## As regras do negócio

**Pedido**

- O total é calculado com os preços do banco. O envio leva só o total que a pessoa viu: se ele não bate com a conta do servidor, o pedido não entra e o site mostra o valor novo.
- Campo a mais é recusado. CPF, DDD, nome com sobrenome e CEP do estado certo são conferidos.
- Cabem até dez itens, com até cinco unidades de cada. A cor precisa existir naquele modelo.
- Cada envio tem uma chave própria. Repetir o envio devolve o mesmo pedido.
- O preço de cada item fica gravado no pedido, então mudar a tabela depois não altera o que já foi vendido.
- O banco recusa um pedido em que soma, desconto, entrega e total não fecham.

**Entrega**

- Na Grande São Paulo, a loja entrega de manhã ou à noite, em três dias à escolha. Não há entrega aos domingos, no Natal e no Ano-Novo.
- Pedido feito antes das 14h pode sair na manhã seguinte. O relógio que vale é o de São Paulo.
- No resto do Brasil, a transportadora leva em duas velocidades. O prazo conta só dias úteis, sem os feriados nacionais.

**Pagamento**

- O meio de pagamento é de mentira e mora em um arquivo só, `servicos/meio-pagamento.ts`. Ele aprova cartões de teste, recusa um deles de propósito e gera um Pix que não cobra.
- O código Pix vale trinta minutos, e a pessoa pode gerar outro. O pedido fica guardado por duas horas e depois é cancelado.
- O aviso de pagamento chega assinado e perde a validade em cinco minutos. Repetir o mesmo aviso não muda nada.
- Cartão em até dez vezes, com parcela mínima de R$ 100.
- Pagar na entrega só existe onde a própria loja entrega. O troco não pode ser menor que o pedido.
- Cancelar um pedido pago registra a devolução. Um Pix que cai em pedido já cancelado também é devolvido.

**Visita**

- A loja atende de segunda a sábado, das 9h às 18h, com pausa das 12h às 13h, no horário de São Paulo.
- Os horários saem de meia em meia hora, até sessenta dias à frente, com pelo menos trinta minutos de antecedência.
- Um serviço de uma hora só aparece onde cabe uma hora inteira.
- O mesmo especialista nunca tem duas visitas que se cruzem. A API confere, e o banco recusa se algo escapar.

**Situações**

| De | Para |
| --- | --- |
| Pedido esperando pagamento | Recebido, quando o pagamento cai, ou cancelado |
| Pedido recebido | Em montagem ou cancelado |
| Pedido em montagem | Enviado ou cancelado |
| Pedido enviado | Entregue |
| Visita pendente | Confirmada ou cancelada |
| Visita confirmada | Concluída ou cancelada |

Entregue, concluída e cancelado são finais. Qualquer outro caminho é recusado.

**Limites e privacidade**

- Pedidos, reservas, consultas e entradas no painel têm limite de tentativas. Quem passa dele recebe um aviso com o tempo de espera.
- Seis cartões recusados em quinze minutos travam novas tentativas com cartão. O Pix continua.
- Quem erra o código ou o e-mail ao abrir um pedido recebe sempre a mesma resposta, sem saber qual dos dois errou.
- Os dados pessoais saem dos pedidos cancelados depois de 90 dias e dos entregues depois de cinco anos.
- O registro guarda o que houve e quando, com um código derivado do endereço de rede. Não guarda o endereço, o nome nem o contato.
- Quando algo falha por dentro, a pessoa vê uma mensagem simples, e o detalhe técnico fica só no servidor.
- As tabelas são fechadas para qualquer outra conta do banco. Só o servidor do site lê e grava.

## O que os testes cobrem

São 120 verificações. Elas criam um banco só para o teste, usam a API como um navegador usaria e apagam tudo no fim.

| Grupo | Verificações | Exemplos |
| --- | --- | --- |
| Catálogo e cabeçalhos | 4 | Preços presentes, proteção contra scripts de fora |
| Agenda | 10 | Vinte reservas simultâneas e só uma aceita, domingo fechado, serviço de uma hora |
| Validação | 12 | Horário fora da grade, contato inválido, envio grande demais, outra origem |
| Limite de tentativas | 2 | Nona tentativa recusada, endereço forjado não escapa |
| Entrega | 8 | Corte das 14h, domingo, feriados, prazo em dias úteis |
| Campos do pedido | 7 | CPF, DDD, CEP de outro estado, endereço sem número |
| Pedido | 18 | Total calculado no banco, clique duplo, preço que mudou, campo a mais |
| Cupom | 6 | Três compras disputando o último uso, valor mínimo, uso devolvido ao cancelar |
| Cartão | 7 | Aprovado em dez vezes, recusado, limite de recusas, número de cartão barrado |
| Pagar na entrega | 3 | Maquininha, troco, só onde a loja entrega |
| Quem abre o pedido | 3 | Chave de outro pedido, código com e-mail, limite de chutes |
| Pix | 10 | Aviso falso, velho ou repetido, prazo vencido, devolução |
| Protocolo | 4 | Andamento sem nome nem endereço, pedidos antigos, código inexistente |
| Painel | 23 | Sessão adulterada, etapa que não pode ser pulada, rastreio, dados apagados no prazo |
| Banco | 1 | Nenhuma tabela aberta para outra conta |
| Registro | 2 | Ações gravadas, sem dado pessoal |
