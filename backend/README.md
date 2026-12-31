# A API

Cuida do que não pode errar: preço, horário, pedido, situação e acesso da equipe. Volte ao [arquivo principal](../README.md) para ver o site.

## O que ela faz

| Endereço | O que faz |
| --- | --- |
| `GET /api/modelos` | Modelos, cores, pulseiras e preços |
| `GET /api/especialistas` | Especialistas e serviços da loja |
| `GET /api/especialistas/[id]/horarios` | Horários de um dia, livres e ocupados |
| `POST /api/agendamentos` | Reserva uma visita |
| `POST /api/pedidos` | Registra um pedido |
| `GET /api/protocolo/[codigo]` | Andamento de um pedido ou de uma visita |
| `POST /api/painel/entrar` e `/sair` | Abre e fecha a sessão da equipe |
| `PATCH /api/pedidos/[id]/status` | Muda a etapa de um pedido, só com sessão aberta |
| `PATCH /api/agendamentos/[id]/status` | Muda a etapa de uma visita, só com sessão aberta |

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `rotas/` | Um arquivo por endereço: recebe, confere e responde |
| `servicos/` | Grade de horários, catálogo, preços e as consultas do painel |
| `seguranca/` | Formato aceito em cada envio, sessão, limite de tentativas, códigos e registro |
| `banco/` | Conexão, tabelas e dados iniciais |
| `testes/` | A verificação da API de ponta a ponta |

## As regras do negócio

**Pedido**

- O total é calculado com os preços do banco. O envio não tem campo de preço, e campo a mais é recusado.
- Cabem até dez itens, com até cinco unidades de cada. A cor precisa existir naquele modelo.
- Cada envio tem uma chave própria. Repetir o envio devolve o mesmo pedido.
- O preço de cada item fica gravado no pedido, então mudar a tabela depois não altera o que já foi vendido.

**Visita**

- A loja atende de segunda a sábado, das 9h às 18h, com pausa das 12h às 13h, no horário de São Paulo.
- Os horários saem de meia em meia hora, até sessenta dias à frente, com pelo menos trinta minutos de antecedência.
- Um serviço de uma hora só aparece onde cabe uma hora inteira.
- O mesmo especialista nunca tem duas visitas que se cruzem. A API confere, e o banco recusa se algo escapar.

**Situações**

| De | Para |
| --- | --- |
| Pedido recebido | Em montagem ou cancelado |
| Pedido em montagem | Enviado ou cancelado |
| Pedido enviado | Entregue |
| Visita pendente | Confirmada ou cancelada |
| Visita confirmada | Concluída ou cancelada |

Entregue, concluída e cancelado são finais. Qualquer outro caminho é recusado.

**Limites e privacidade**

- Pedidos, reservas, consultas e entradas no painel têm limite de tentativas. Quem passa dele recebe um aviso com o tempo de espera.
- O registro guarda o que houve e quando, com um código derivado do endereço de rede. Não guarda o endereço, o nome nem o contato.
- Quando algo falha por dentro, a pessoa vê uma mensagem simples, e o detalhe técnico fica só no servidor.
- As tabelas são fechadas para qualquer outra conta do banco. Só o servidor do site lê e grava.

## O que os testes cobrem

São 52 verificações. Elas criam um banco só para o teste, usam a API como um navegador usaria e apagam tudo no fim.

| Grupo | Verificações | Exemplos |
| --- | --- | --- |
| Catálogo e cabeçalhos | 4 | Preços presentes, proteção contra scripts de fora |
| Agenda | 10 | Vinte reservas simultâneas e só uma aceita, domingo fechado, serviço de uma hora |
| Validação | 12 | Horário fora da grade, contato inválido, envio grande demais, outra origem |
| Limite de tentativas | 2 | Nona tentativa recusada, endereço forjado não escapa |
| Pedido | 6 | Total calculado no banco, clique duplo, preço enviado pelo cliente |
| Protocolo | 2 | Andamento sem nome nem contato, código inexistente |
| Painel | 13 | Sessão adulterada, etapa que não pode ser pulada, horário liberado ao cancelar |
| Banco | 1 | Nenhuma tabela aberta para outra conta |
| Registro | 2 | Ações gravadas, sem dado pessoal |
