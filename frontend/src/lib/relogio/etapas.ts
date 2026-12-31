import type { Peca } from "./desmonte";

/** Texto de cada ato do desmonte, na mesma ordem de ATOS em desmonte.ts. */
export const ETAPAS: { t: string; d: string; f?: string }[] = [
  { t: "Por dentro do Kairo", d: "São quinze camadas em 10,1 milímetros. Ele se abre conforme você desce a página." },
  { t: "Primeiro sai a safira", d: "O cristal é curvo e só risca com diamante. O aro de titânio em volta segura as pancadas de lado.", f: "Safira de 1,6 mm com antirreflexo" },
  { t: "Sessenta pontos de luz", d: "O aro avisa sem som: mostra o caminho, conta o tempo e acende quando a IA está ouvindo.", f: "60 LEDs, um por minuto" },
  { t: "A tela some no preto", d: "Cada ponto tem luz própria. Onde a imagem é preta, a tela fica apagada e não gasta bateria.", f: "AMOLED de 1,4 polegada, 2.000 nits" },
  { t: "A IA mora neste chip", d: "O KP1 entende sua voz aqui dentro. Quase toda resposta sai sem passar pela internet.", f: "KP1, com núcleo próprio para IA" },
  { t: "Cinco dias sem tomada", d: "A bateria divide o espaço com o motor que toca o seu pulso e com o alto-falante.", f: "412 mAh, 80% em 45 minutos" },
  { t: "O pulso, lido por trás", d: "Cinco luzes verdes atravessam a pele e quatro sensores leem o que volta: batimento, sono e esforço.", f: "Uma leitura por segundo" },
  { t: "Tudo o que cabe nele", d: "São quinze peças, do cristal à pulseira." },
  { t: "E tudo volta ao lugar", d: "Fechado, ele aguenta 50 metros de água e um dia inteiro no seu pulso." },
];

export const PECAS: { p: Peca; nome: string; d: string }[] = [
  { p: "cristal", nome: "Cristal", d: "Safira curva de 1,6 mm, com antirreflexo dos dois lados." },
  { p: "aro", nome: "Aro", d: "Titânio fresado com sessenta riscos, um para cada minuto." },
  { p: "luz", nome: "Aro de luz", d: "Sessenta LEDs atrás de um difusor inclinado, visíveis de lado e no sol." },
  { p: "tela", nome: "Tela", d: "AMOLED redonda de 1,4 polegada, que chega a 2.000 nits." },
  { p: "chip", nome: "Chip KP1", d: "Oito núcleos, dois deles só para IA. Escuta, entende e responde sem internet." },
  { p: "placa", nome: "Placa", d: "Memória, rádio e energia numa placa recortada em volta da coroa." },
  { p: "bateria", nome: "Bateria", d: "412 mAh. Cinco dias de uso, ou dois com o GPS ligado." },
  { p: "motor", nome: "Motor", d: "Toca o pulso com força e ritmo diferentes para cada aviso." },
  { p: "som", nome: "Alto-falante", d: "Voz clara a um braço de distância. Depois de um mergulho, expulsa a água sozinho." },
  { p: "coroa", nome: "Coroa", d: "Gira para rolar a tela e aperta para falar com a IA." },
  { p: "caixa", nome: "Caixa", d: "Titânio em dois degraus. A fresta entre eles faz o disco parecer solto." },
  { p: "bobina", nome: "Bobina", d: "Recebe a carga sem fio pelo fundo, sem contato exposto ao suor." },
  { p: "sensores", nome: "Sensores", d: "Cinco luzes e quatro leitores para batimento, oxigênio e sono." },
  { p: "fundo", nome: "Fundo", d: "Cerâmica lisa com janela de safira, para não marcar a pele." },
  { p: "pulseiras", nome: "Pulseira", d: "Solta e prende com um clique. Serve em qualquer caixa da mesma largura." },
];
