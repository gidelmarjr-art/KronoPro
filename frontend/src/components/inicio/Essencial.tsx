import { Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";

const FOTOS = [
  { f: "agua", w: 1800, h: 1200, s: "58vw", t: "50 metros de água", d: "Piscina, mar ou chuva, sem pensar duas vezes. Quando você sai da água, o alto-falante expulsa o que ficou nele.", alt: "Maré de aço no fundo de uma piscina, com bolhas de ar no cristal" },
  { f: "sol", w: 1200, h: 1500, s: "41vw", t: "2.000 nits de brilho", d: "A tela clareia sozinha quando você sai de casa. Dá para ler o recado inteiro sem fazer sombra com a mão.", alt: "Norte champanhe na areia, com o recado legível sob o sol" },
  { f: "chip", w: 1800, h: 1200, s: "58vw", t: "Sem sinal, a IA responde", d: "Voz, treino, sono e tradução rodam no chip do relógio. No avião ou na trilha, ele continua ajudando.", alt: "O chip KP1 soldado na placa do Kairo, visto de muito perto" },
];
const NUMEROS = [["10,1 mm", "de altura. Some debaixo da manga."], ["5 dias", "de uso com uma carga."], ["7 línguas", "traduzidas sem internet."], ["2 anos", "de garantia no relógio."]];

/** O que muda no dia a dia, logo depois da abertura: três provas em foto e quatro medidas. */
export function Essencial() {
  return (
    <section className="essencial" id="essencial">
      <Revela como="header" className="cabeca"><h2><Palavras t={"Cabe na manga.\nAguenta o mergulho."} /></h2><p className="sobe">Um relógio fino, de titânio e safira, com uma IA que funciona sozinha. O celular pode ficar na mochila, em casa ou sem bateria.</p></Revela>
      <div className="ess-grade">
        {FOTOS.map((x) => <Revela key={x.f} className={`ess-${x.f}`}><div className="ess-foto"><Foto src={`/fotos/uso-${x.f}.jpg`} alt={x.alt} width={x.w} height={x.h} sizes={`(max-width: 900px) 100vw, ${x.s}`} /></div><h3 className="sobe">{x.t}</h3><p className="sobe">{x.d}</p></Revela>)}
        <dl className="ess-numeros">{NUMEROS.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}</dl>
      </div>
    </section>
  );
}
