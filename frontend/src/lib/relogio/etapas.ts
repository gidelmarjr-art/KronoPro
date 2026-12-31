import type { Peca } from "./desmonte";

/** As quinze peças, na ordem em que saem do relógio. `frase` e `texto` aparecem na etapa de cada uma; `curto`, na vista de todas juntas. */
export const PECAS: { p: Peca; nome: string; frase: string; texto: string; dados: [string, string][]; curto: string }[] = [
  { p: "cristal", nome: "Cristal", frase: "Safira curva, que só risca com diamante.",
    texto: "Chave no bolso, parede de reboco e areia não deixam marca. O tratamento dos dois lados tira o reflexo, e a imagem parece estar na superfície.",
    dados: [["Material", "Safira sintética"], ["Espessura", "1,6 mm"], ["Tratamento", "Antirreflexo nos dois lados"]], curto: "Safira curva de 1,6 mm, com antirreflexo dos dois lados." },
  { p: "aro", nome: "Aro", frase: "Titânio que recebe a pancada antes do cristal.",
    texto: "Ele passa quatro décimos da borda da safira. Quando o relógio bate de lado, quem encosta primeiro é o metal. Os riscos marcam os minutos e dão firmeza a quem usa luva.",
    dados: [["Material", "Titânio grau 5"], ["Marcas", "60, uma por minuto"], ["Acabamento", "Jateado fino"]], curto: "Titânio fresado com sessenta riscos, um para cada minuto." },
  { p: "luz", nome: "Aro de luz", frase: "Sessenta pontos que avisam sem som.",
    texto: "Cada ponto acende sozinho. Assim o aro aponta uma direção, conta minutos ou pulsa enquanto a IA escuta. A luz sai inclinada: você percebe de relance e ela não ofusca de frente.",
    dados: [["LEDs", "60, acesos um a um"], ["Diâmetro", "38 mm"], ["Cor", "Laranja, visível no sol"]], curto: "Sessenta LEDs atrás de um difusor inclinado, visíveis de lado e no sol." },
  { p: "tela", nome: "Tela", frase: "Onde a imagem é preta, ela está apagada.",
    texto: "Cada ponto tem luz própria. Por isso o mostrador fica aceso o dia todo gastando pouco, e o brilho sobe sozinho quando você sai para o sol.",
    dados: [["Tipo", "AMOLED sempre ligada"], ["Tamanho", "1,4 polegada, 466 × 466 pontos"], ["Brilho", "Até 2.000 nits"]], curto: "AMOLED redonda de 1,4 polegada, que chega a 2.000 nits." },
  { p: "chip", nome: "Chip KP1", frase: "A IA mora aqui, dentro do relógio.",
    texto: "O KP1 escuta, entende e responde sem mandar a sua voz para um servidor. Dois dos oito núcleos trabalham só para a IA, e a resposta sai até no modo avião.",
    dados: [["Núcleos", "8, sendo 2 só para IA"], ["Tamanho", "9,4 × 9,4 mm"], ["Sem internet", "Voz, treino, sono e sete línguas"]], curto: "Oito núcleos, dois deles só para IA. Escuta, entende e responde sem internet." },
  { p: "placa", nome: "Placa", frase: "289 componentes num disco de 34 milímetros.",
    texto: "Memória, rádio e energia se encontram aqui. As duas tampas de metal isolam o rádio para ele não atrapalhar os sensores, e o recorte na borda abre passagem para a coroa.",
    dados: [["Componentes", "289, soldados um a um"], ["Memória", "4 GB"], ["Rádio", "Bluetooth, Wi-Fi e GPS"]], curto: "Memória, rádio e energia numa placa recortada em volta da coroa." },
  { p: "bateria", nome: "Bateria", frase: "Cinco dias de uso, trocada em meia hora.",
    texto: "Ela fica no centro da caixa, a parte mais protegida. Um circuito na borda corta a carga se esquentar. Quando envelhecer, sai puxando uma aba, sem calor nem solvente.",
    dados: [["Capacidade", "412 mAh"], ["Recarga", "80% em 45 minutos"], ["Com GPS ligado", "Dois dias"]], curto: "412 mAh. Cinco dias de uso, ou dois com o GPS ligado." },
  { p: "motor", nome: "Motor", frase: "O toque que só você sente.",
    texto: "Uma pequena massa corre dentro da cápsula de aço e bate no pulso como a ponta de um dedo. Ligação, mensagem e alarme têm ritmos diferentes: em poucos dias você reconhece sem olhar.",
    dados: [["Tipo", "Atuador linear"], ["Comprimento", "11 mm"], ["Ritmos", "Um para cada tipo de aviso"]], curto: "Toca o pulso com força e ritmo diferentes para cada aviso." },
  { p: "som", nome: "Alto-falante", frase: "Fala claro, mesmo depois do mergulho.",
    texto: "A voz sai por uma fresta na lateral e chega bem a um braço de distância. Quando você sai da água, ele toca um som grave que empurra para fora o que ficou preso na tela.",
    dados: [["Alcance", "Um braço de distância"], ["Proteção", "Tela de aço e espuma"], ["Comprimento", "13,6 mm"]], curto: "Voz clara a um braço de distância. Depois de um mergulho, expulsa a água sozinho." },
  { p: "coroa", nome: "Coroa", frase: "Gire para rolar, aperte para falar.",
    texto: "Um leitor de luz conta os dentes da roda interna sem encostar nela, então não há desgaste. Dois anéis de borracha seguram a água em volta do eixo.",
    dados: [["Leitura", "Óptica, sem atrito"], ["Vedação", "Dois anéis de borracha"], ["Posição", "Às duas horas"]], curto: "Gira para rolar a tela e aperta para falar com a IA." },
  { p: "caixa", nome: "Caixa", frase: "Dois degraus de titânio e uma fresta entre eles.",
    texto: "A fresta faz o disco parecer solto e esconde a saída de som. Por dentro, um chassi aparafusado segura a bateria e a placa, e uma junta laranja fecha tudo contra a água.",
    dados: [["Material", "Titânio grau 5"], ["Medidas", "43 mm de largura, 10,1 mm de altura"], ["Água", "Até 50 metros"]], curto: "Titânio em dois degraus. A fresta entre eles faz o disco parecer solto." },
  { p: "fundo", nome: "Fundo", frase: "Cerâmica lisa, porque encosta na pele o dia todo.",
    texto: "Ela não tem níquel, não marca e não guarda suor. No meio, uma janela de safira deixa passar a luz dos sensores que ficam logo atrás.",
    dados: [["Material", "Cerâmica e safira"], ["Contato", "Sem níquel"], ["Gravação", "Número de série a laser"]], curto: "Cerâmica lisa com janela de safira, para não marcar a pele." },
  { p: "sensores", nome: "Sensores", frase: "Cinco luzes perguntam, quatro leitores respondem.",
    texto: "A luz verde atravessa a pele e volta diferente a cada batida. As paredes pretas impedem que ela vá direto da lâmpada ao leitor, e é isso que mantém a leitura firme numa corrida.",
    dados: [["Módulo", "5 luzes e 4 leitores"], ["Leitura", "Uma por segundo"], ["Mede", "Batimento, oxigênio e sono"]], curto: "Cinco luzes e quatro leitores para batimento, oxigênio e sono." },
  { p: "bobina", nome: "Bobina", frase: "Carga sem fio e sem contato exposto.",
    texto: "Quinze voltas de cobre recebem a energia da base pelo fundo do relógio. A manta escura atrás delas é de ferrite: ela impede que o campo esquente a bateria.",
    dados: [["Fio", "15 voltas de cobre esmaltado"], ["Proteção", "Manta de ferrite"], ["Encaixe", "Pousa na base, sem posição certa"]], curto: "Recebe a carga sem fio pelo fundo, sem contato exposto ao suor." },
  { p: "pulseiras", nome: "Pulseira", frase: "Sai com um clique, sem ferramenta.",
    texto: "Ela nasce da base da caixa e prende por dentro, sem pino à vista. Silicone, trama, couro ou elos: qualquer uma serve em qualquer caixa da mesma largura.",
    dados: [["Largura", "22 mm"], ["Opções", "Silicone, trama, couro e elos"], ["Tamanhos", "Pulsos de 130 a 210 mm"]], curto: "Solta e prende com um clique. Serve em qualquer caixa da mesma largura." },
];

/** Etapas da página, na mesma ordem de ATOS em desmonte.ts: fechado, as quinze peças, todas juntas e fechado de novo. */
export const ABRE = { t: "Por dentro do Kairo", d: "São quinze peças em 10,1 milímetros de altura. Desça a página e ele se abre, uma de cada vez." };
export const TODAS = { t: "Tudo o que cabe nele", d: "São quinze peças, do cristal à pulseira." };
export const FECHA = { t: "E tudo volta ao lugar", d: "Fechado, ele aguenta 50 metros de água e um dia inteiro no seu pulso." };
export const ETAPAS = PECAS.length + 3;
