# O site

As páginas do KronoPro, o painel da equipe e tudo o que aparece na tela. Volte ao [arquivo principal](../README.md) para ver as fotos.

## Rotas

| Rota | O que é |
| --- | --- |
| `/` | Página inicial: abertura, um dia com o relógio, configurador, apresentação da coleção, lente de raio X, tamanho, luzes, detalhes e perguntas |
| `/por-dentro` | O Kairo se desmonta com a rolagem, peça por peça; depois vêm a mesa, a oficina e a escolha do modelo |
| `/colecao` | Os dez relógios, com filtro por forma e por pulso, e a tabela de medidas e preço |
| `/modelo/[slug]` | Um modelo: configurador, medidas e ficha. Os nomes são `kairo`, `prumo`, `vesper`, `alba`, `nivel`, `cume`, `seixo`, `norte`, `basalto` e `mare` |
| `/pedido` | Primeiro passo da compra: itens, tamanho da pulseira, CEP e cupom |
| `/pedido/entrega` | Segundo passo: quem recebe, endereço, dia e tipo de entrega |
| `/pedido/pagamento` | Terceiro passo: Pix, cartão ou na entrega |
| `/pedido/[codigo]` | O pedido feito: Pix, caminho até a entrega, endereço e cancelamento |
| `/protocolo` | Consulta do andamento de um pedido ou de uma visita |
| `/privacidade` | O que o site guarda e por quê |
| `/painel` | Agenda, pedidos e registro de atividade, só para a equipe |
| `/painel/pedidos/[id]` | A ficha de um pedido, com endereço, CPF e contas |
| `/painel/entrar` | Entrada da equipe |

Menu, carrinho, agendamento e a aula de como medir o pulso não têm rota: abrem por cima de qualquer página.

## Onde fica cada coisa

| Pasta ou arquivo | O que tem |
| --- | --- |
| `src/app/` | Uma pasta por rota, a página de erro e a de endereço inexistente |
| `src/app/api/` | Os endereços da API. Cada arquivo só aponta para a regra, que mora em [`backend/`](../backend/README.md) |
| `src/app/globals.css` | Cores, medidas, letras e as animações em CSS |
| `src/proxy.ts` | Primeira conferência de cada visita: scripts permitidos e bloqueio de envio vindo de outro site |
| `src/components/inicio/` | As seções da página inicial, uma por arquivo |
| `src/components/dentro/` | O desmonte, a mesa de peças, a oficina e o fecho da página |
| `src/components/relogios/` | A página de todos os relógios: filtros, grade e tabela |
| `src/components/modelo/` | Configurador, medidas e o cartão de cada relógio |
| `src/components/compra/` | Carrinho, os três passos da compra, a página do pedido e a medida do pulso |
| `src/components/agenda/` | Agendamento e consulta do protocolo |
| `src/components/painel/` | Entrada e botões do painel |
| `src/components/base/` | Peças usadas em todo o site: rolagem, painel lateral, fotos, links e o logotipo com ponteiros |
| `src/lib/catalogo/` | Modelos, cores, medidas e contornos |
| `src/lib/compra/` | Máscaras dos campos, cartão de teste, cotação da entrega, QR code e o que fica guardado entre os passos |
| `src/lib/relogio/` | Textos das quinze peças, cena do desmonte e as telas do relógio, desenhadas ao vivo |
| `src/lib/visor3d/` | O motor 3D do configurador |

## Como a compra funciona

- **Uma regra, dois lugares:** o formulário e o servidor usam o mesmo arquivo para conferir CPF, celular, CEP e endereço. O aviso na tela e a recusa da API nunca discordam.
- **Passos que se protegem:** quem abre o pagamento sem ter preenchido a entrega volta para o que falta, com um aviso.
- **Chave por tentativa:** se a resposta se perde no caminho, tentar de novo usa a mesma chave, e o pedido não sai duas vezes.
- **CEP que não existe:** a busca avisa embaixo do campo. Se a busca estiver fora do ar, a pessoa escreve o endereço à mão.
- **Página do pedido:** pergunta a situação ao servidor a cada quatro segundos enquanto espera o Pix, e a cada vinte depois. Com a aba escondida, ela para.
- **QR code sem serviço de fora:** o desenho é feito no próprio navegador.
- **Loja de demonstração:** um aviso pede para não usar dados reais, e um botão preenche tudo com dados inventados. Só cartões de teste passam.

## Como as animações funcionam

- **Entrada da abertura:** o relógio acende e recua, e as letras do nome se abrem para os lados. É feita em CSS e só roda quando a pessoa chega ao site, não a cada volta à página inicial.
- **Tela do relógio:** é um desenho feito na hora, com a hora de quem visita, encaixado na perspectiva da foto.
- **Seções presas à rolagem:** GSAP liga a posição da página ao que aparece. É assim em "Um dia com ele" e no desmonte.
- **Desmonte:** cada etapa diz onde está cada peça, para onde a câmera olha e o que a tela mostra. Entre duas etapas, tudo é calculado no meio do caminho. No celular, a seta muda a página de lugar na hora e o relógio vai até a próxima peça no próprio ritmo: a que sai cruza a tela, e a seguinte sobe depois. Se o dedo solta a página entre duas peças, a mais perto termina de chegar.
- **Configurador:** a cena roda fora da linha principal do navegador. Se o aparelho não permite, roda na própria página; sem 3D, entra a foto do modelo. O mostrador é desenhado na proporção da tela de cada relógio e troca no mesmo quadro que a caixa.
- **Troca de página:** a foto da coleção cresce até virar a do modelo, e o quadro da abertura vira a página do relógio por dentro. São as transições nativas do navegador, usadas pelo React.
- **Menos movimento:** quando o aparelho pede isso, a rolagem volta ao normal e o desmonte vira uma página parada, com todos os textos.

## O que fica guardado no navegador

| O quê | Para quê |
| --- | --- |
| Itens do carrinho | Continuar a compra em outra visita. Guarda o que foi escolhido, nunca o preço |
| Dados de quem recebe, endereços e recado | Não perder o que foi escrito entre um passo e outro. Somem ao fechar a aba, a não ser que a pessoa marque para guardar |
| Códigos dos pedidos feitos ali, com a chave de cada um | Abrir o pedido sem pedir o e-mail. Seguem a mesma regra da linha de cima |
| Volta do pulso, em milímetros | Já abrir com o tamanho certo. A medida fica no aparelho: o pedido leva só o tamanho da pulseira |

O CPF e o cartão nunca são guardados. A equipe tem também o cookie da sessão do painel, que os scripts da página não conseguem ler. Não há cookies de anúncio nem de medição.

## De onde vêm as fotos

Todas as imagens do relógio, os filmes e os modelos 3D são feitos no [estúdio](../estudio/README.md) deste projeto. Não há foto de banco de imagens. A letra do site é a Mona Sans.
