# KronoPro

Site de um relógio inteligente, da vitrine ao painel da loja. A pessoa conhece os seis modelos, monta o dela em 3D, faz o pedido ou marca uma prova na loja e acompanha tudo por um código. A equipe responde do outro lado, num painel próprio. O diferencial está na página que abre o relógio: **ele se desmonta em 3D conforme você desce, e cada uma das quinze peças de dentro para na tela e conta para que serve.**

![Abertura do site: o nome KRONOPRO em letras brancas gigantes, o relógio de pulseira laranja marcando 17:09 no centro e um quadro com o relógio desmontado no canto](docs/fotos/abertura.webp)

**Veja no ar:** [krono-pro.vercel.app](https://krono-pro.vercel.app/)

Projeto de portfólio. O relógio que aparece nas imagens é um modelo 3D. Preços, ficha técnica, especialistas e os clientes das fotos são de amostra. O site registra o pedido, mas não cobra nada.

**Neste arquivo:** [O que o site faz](#o-que-o-site-faz) · [As páginas](#as-páginas) · [Como um pedido anda](#como-um-pedido-anda) · [Como o projeto é organizado](#como-o-projeto-é-organizado) · [Como funciona por dentro](#como-funciona-por-dentro) · [Uso do código](#uso-do-código)

## O que o site faz

- **Desmonte em 3D:** a rolagem abre o relógio peça por peça. No fim, as quinze ficam juntas na tela: dá para girar o conjunto com o mouse ou o dedo e escolher uma para ver de perto.
- **Configurador:** a pessoa troca a caixa, a cor, a pulseira e o mostrador, e gira o relógio em 3D. O preço muda junto.
- **Tamanho certo:** com a volta do pulso, o site mostra quais dos seis relógios assentam e qual pulseira pedir. Quem não sabe a medida aprende a tirar em casa com uma tira de papel.
- **Pedido sem cadastro:** nome, contato e cidade bastam. No fim aparece um código para acompanhar.
- **Prova na loja:** a pessoa escolhe o serviço, o especialista, o dia e um horário livre.
- **Hora de quem visita:** o relógio marca a hora real, e a luz da abertura muda de manhã, de dia, à tarde e à noite.
- **Painel da equipe:** agenda do dia, pedidos e um registro do que aconteceu, atrás de uma senha.

![Animação: a abertura do site se acende, o relógio recua e as letras do nome se abrem ao lado dele; depois ele se desmonta e mostra o chip, a placa, a bateria e, por fim, todas as peças juntas](docs/fotos/animacao-principal.webp)

## As páginas

### Início (`/`)

A página inicial responde na ordem em que as dúvidas aparecem: o que ele é, como é um dia com ele, como fica o meu, que tamanho serve e o que há embaixo do vidro.

![Configurador da página inicial: o relógio Kairo de pulseira laranja à esquerda e, à direita, as opções de caixa, cor e pulseira, o preço e o botão Pôr no carrinho](docs/fotos/inicio-montar.webp)

| A mesma abertura em quatro horários | Um dia com ele |
| --- | --- |
| ![Quatro versões da abertura: verde às 8h, azul às 12h, laranja às 17h e azul-escura às 21h](docs/fotos/quatro-horarios.webp) | ![Relógio azul mostrando que faltam 20 minutos para uma reunião, com a pergunta Quanto falta para a reunião? e os horários do dia embaixo](docs/fotos/inicio-dia.webp) |
| **O que cada luz quer dizer** | **Qual tamanho assenta** |
| ![Relógio com um arco de pontos acesos em volta da tela e uma lista de recados, como Faltam vinte minutos e Vire à direita](docs/fotos/inicio-luzes.webp) | ![Os seis relógios desenhados na mesma escala sobre um pulso de 15,5 cm; cinco assentam e o Cume fica grande](docs/fotos/inicio-tamanho.webp) |
| **Uma lente que atravessa o vidro** | **Os detalhes de perto** |
| ![Relógio com um círculo que deixa ver a placa eletrônica embaixo do mostrador, ao lado do título Tem uma cidade embaixo do vidro](docs/fotos/inicio-raio-x.webp) | ![Fotos aproximadas do aro de luz e do encaixe da pulseira, sob o título De perto, tudo tem um motivo](docs/fotos/inicio-detalhes.webp) |

### Por dentro (`/por-dentro`)

O Kairo se abre conforme a página desce. Cada peça tem uma parada própria, com o que ela faz e três dados, e a cor do fundo muda com ela.

![O relógio aberto no ar, com cristal, aro, tela, placa, bateria, caixa, fundo e pulseira em sequência, e os nomes das quinze peças em botões embaixo](docs/fotos/por-dentro.webp)

| Chip | Placa |
| --- | --- |
| ![Chip KP1 saindo da placa eletrônica dentro da caixa do relógio, com o texto A IA mora aqui, dentro do relógio](docs/fotos/por-dentro-chip.webp) | ![Placa eletrônica redonda, cheia de componentes, erguida acima da caixa do relógio](docs/fotos/por-dentro-placa.webp) |
| **Bateria** | **Sensores** |
| ![Bateria de 412 mAh com etiqueta impressa, saindo da caixa aberta do relógio](docs/fotos/por-dentro-bateria.webp) | ![Fundo do relógio com a bobina de cobre e o módulo de sensores com cinco luzes verdes](docs/fotos/por-dentro-sensores.webp) |
| **Todas as peças na mesa** | **A oficina** |
| ![As quinze peças vistas de cima sobre uma mesa clara, cada uma com o seu nome](docs/fotos/por-dentro-mesa.webp) | ![Relógio aberto sobre uma bancada azul, com a bateria e os parafusos ao lado, e o texto Trinta minutos na bancada](docs/fotos/por-dentro-oficina.webp) |

### Coleção (`/colecao`)

Os seis relógios lado a lado. Ao escolher um, a foto dele cresce até virar a página do modelo.

![Página da coleção com o título Seis relógios, um só cérebro e as fotos do Kairo, de pulseira laranja, e do Alba, de pulseira de couro](docs/fotos/colecao.webp)

### Modelo (`/modelo/[slug]`)

Cada relógio tem a sua página, com o configurador 3D já aberto nele, as medidas em escala e a ficha.

![Página do Kairo: o relógio em 3D à esquerda e o nome, a descrição, as cores, as pulseiras e o preço à direita](docs/fotos/modelo.webp)

| Medidas em escala | Ficha do modelo |
| --- | --- |
| ![Contorno do Kairo sobre fundo laranja com as medidas de 43 mm de largura e 51 mm de ponta a ponta](docs/fotos/modelo-medidas.webp) | ![Foto do Kairo de perfil ao lado da lista de caixa, cristal, tela, bateria e sensores](docs/fotos/modelo-ficha.webp) |

### Pedido (`/pedido`)

O carrinho abre ao lado de qualquer página. No fechamento, a pessoa confere o tamanho da pulseira, preenche três campos e recebe o código na hora. O agendamento de uma prova na loja também abre na lateral, em qualquer página.

![Página Fechar pedido com o tamanho da pulseira, nome, contato e cidade à esquerda e dois relógios no carrinho à direita, somando R$ 8.970](docs/fotos/pedido.webp)

| Carrinho | Pedido recebido |
| --- | --- |
| ![Carrinho aberto na lateral com o Kairo e o Alba, as quantidades, o total e o botão Fechar pedido](docs/fotos/carrinho.webp) | ![Confirmação do pedido com o código P-WPQ5U-A2LQN em destaque e o botão Acompanhar](docs/fotos/pedido-recebido.webp) |
| **Prova: serviço, especialista e dia** | **Prova: horário e modelo** |
| ![Painel lateral de agendamento com três serviços, três especialistas e os próximos dias](docs/fotos/agendar-servico.webp) | ![Grade de horários da manhã e da tarde com 10:30 escolhido, 15:30 riscado por já estar ocupado e os seis modelos para provar](docs/fotos/agendar-horario.webp) |

### Protocolo (`/protocolo`)

Um campo só, para o pedido ou para a visita. A resposta traz o andamento e os itens, sem nome nem contato, porque o código pode ser repassado.

![Consulta de um pedido com as etapas Recebido, Em montagem, Enviado e Entregue, parado em Enviado, e o resumo do que foi comprado](docs/fotos/protocolo.webp)

| Consulta de uma visita | Privacidade (`/privacidade`) |
| --- | --- |
| ![Consulta de um agendamento confirmado, com dia, serviço, especialista e modelo para provar](docs/fotos/protocolo-agendamento.webp) | ![Página O que guardamos, com textos curtos sobre pedido, protocolo, navegador e relógio](docs/fotos/privacidade.webp) |

### Painel da equipe (`/painel`)

A loja trabalha em três telas. Cada linha mostra só os botões que fazem sentido para a situação dela, e cancelar pede um segundo clique.

![Agenda do painel em uma segunda-feira, com sete visitas, os especialistas, a situação de cada uma e os botões Confirmar, Concluir e Cancelar](docs/fotos/painel-agenda.webp)

| Tela | O que dá para fazer |
| --- | --- |
| Entrar | Abrir o painel com a senha da equipe. A sessão vale por oito horas. |
| Agenda | Ver as visitas de um dia, mudar de dia, confirmar, concluir ou cancelar. |
| Pedidos | Ver os últimos pedidos, com itens, tamanho, total e contato, e passar cada um para a próxima etapa. |
| Registro | Ver o que aconteceu e quando: entradas, pedidos, visitas e mudanças de situação. |

| Pedidos | Registro |
| --- | --- |
| ![Lista de sete pedidos no painel, com cliente, itens, total, situação e o botão da próxima etapa](docs/fotos/painel-pedidos.webp) | ![Registro de atividade com data, o que houve, um código de origem e a mudança de situação](docs/fotos/painel-registro.webp) |

### No celular

O desenho é refeito para a tela em pé: o nome da abertura quebra em duas linhas, o relógio fica acima do texto e o desmonte usa imagens mais leves. Nele, o cliente passa de peça em peça pelas setas ou arrastando a página.

![Quatro telas de celular lado a lado: a abertura, o configurador, a etapa da bateria no desmonte e a consulta de protocolo](docs/fotos/celular.webp)

## Como um pedido anda

O cliente envia o pedido e recebe um código. A equipe avança a etapa no painel, e na próxima consulta o cliente já vê a nova situação.

![Animação em duas telas: à esquerda a equipe clica em Iniciar produção, Marcar enviado e Marcar entregue; à direita o cliente consulta o código e vê a etapa avançar](docs/fotos/animacao-pedido.webp)

| Situação do pedido | O que o cliente vê | Próximo passo |
| --- | --- | --- |
| Recebido | "Recebido" em destaque, com os itens e o total | A equipe inicia a produção ou cancela |
| Em montagem | "Em montagem" em destaque | A equipe marca como enviado ou cancela |
| Enviado | "Enviado" em destaque | A equipe marca como entregue. Já não dá para cancelar |
| Entregue | Todas as etapas completas | Fim |
| Cancelado | O aviso "Este pedido foi cancelado." | Fim |

A visita à loja segue a mesma lógica, com menos etapas:

| Situação da visita | O que o cliente vê | Próximo passo |
| --- | --- | --- |
| Pendente | "Reservado", com dia, serviço e especialista | A equipe confirma ou cancela |
| Confirmada | "Confirmado" em destaque | A equipe conclui ou cancela |
| Concluída | "Atendido" | Fim |
| Cancelada | O aviso "Este agendamento foi cancelado." | Fim. O horário volta a ficar livre |

## Como o projeto é organizado

```
KronoPro/
├── frontend/            o site e o painel
│   ├── public/          fotos, filmes e modelos 3D
│   └── src/
│       ├── app/         as páginas e os endereços da API
│       ├── components/  as partes de cada página
│       └── lib/         catálogo, peças do relógio e motor 3D
├── backend/             a API
│   ├── rotas/           o que cada endereço responde
│   ├── servicos/        agenda, catálogo, preços e consultas do painel
│   ├── seguranca/       validação, sessão, limites e registro
│   ├── banco/           conexão e estrutura das tabelas
│   └── testes/          a API testada de ponta a ponta
├── estudio/             o relógio modelado e fotografado por código
└── docs/fotos/          as imagens deste arquivo
```

Cada parte tem o seu arquivo: [o site](frontend/README.md), [a API](backend/README.md) e [o estúdio 3D](estudio/README.md).

| Tecnologia | Para que serve aqui |
| --- | --- |
| Next.js 16 e React 19 | Páginas, API e as passagens animadas entre uma página e outra |
| TypeScript | O site e a API, com os tipos conferidos |
| Three.js | O desmonte e o configurador em 3D |
| GSAP e Lenis | O que se move junto com a rolagem, e a rolagem suave |
| CSS sem biblioteca | Todo o visual e as animações de entrada |
| PostgreSQL | Preços, pedidos, agenda, limites e registro |
| Zod | Conferência de tudo o que chega à API |
| Blender com Python | Forma, materiais e fotos do relógio |
| Vercel e Supabase | Hospedagem do site, em São Paulo, e do banco de dados |

## Como funciona por dentro

- **O preço nunca vem do navegador:** quem compra manda só o que escolheu. O servidor busca os valores no banco e soma. Um pedido que tente informar o próprio preço é recusado.
- **Um horário, uma pessoa:** duas pessoas podem clicar no mesmo horário ao mesmo tempo. A API atende uma de cada vez por especialista, e o próprio banco recusa horários que se cruzem, mesmo que a aplicação erre. O teste dispara vinte reservas juntas e confere que só uma entra.
- **Clique duplo não vira dois pedidos:** cada envio leva uma chave única. Se a internet falha e o pedido é reenviado, a resposta traz o que já existia.
- **Código que não entrega ninguém:** o protocolo é sorteado, com letras e números que não se confundem, e a consulta não mostra nome nem contato. Quem tenta adivinhar esbarra no limite de tentativas.
- **Painel protegido:** a senha é guardada só como um resumo que não volta ao original, a sessão é assinada e vence em oito horas, e as tentativas de entrada têm limite. A API confere cada mudança de etapa, então um pedido não pula nem volta situações.
- **Limites que valem para todos os servidores:** a contagem de tentativas fica no banco, não na memória de uma máquina. O endereço de rede de quem visita nunca é gravado, só um código derivado dele.
- **Código de fora não roda:** cada página sai com uma senha descartável, e o navegador só executa os scripts que a carregam. Envios vindos de outro site são barrados antes de chegar à API.
- **3D que não trava a página:** o configurador desenha fora da linha principal do navegador, então rolagem e cliques continuam soltos. O arquivo do relógio aberto vai compactado, o celular recebe imagens com metade do tamanho, e a cena descansa quando sai da tela.
- **O site abre mesmo com algo fora do ar:** sem banco, as páginas continuam no lugar, e só o preço e a compra ficam indisponíveis. Sem suporte a 3D, entram fotos no lugar.
- **O relógio é código:** forma, placa, bateria e textura são descritas em Python, em milímetros. As fotos e o 3D do site saem da mesma origem, por isso combinam. Mudar uma peça é mudar uma medida e gerar de novo.
- **Para todo mundo:** quem pede menos movimento ao aparelho recebe o desmonte parado, com todos os textos à vista. Há atalho para pular direto ao conteúdo, foco visível no teclado, e os painéis laterais fecham com Esc.
- **Testes de ponta a ponta:** 52 verificações usam a API como um navegador usaria, em um banco criado só para isso e apagado no fim. Elas cobrem agenda, pedido, painel, limites, sessão e registro.

## Uso do código

Este código está aqui só para ser visto, como parte de um portfólio. Todos os direitos são reservados. Ele não pode ser copiado, modificado nem publicado sem autorização do autor.
