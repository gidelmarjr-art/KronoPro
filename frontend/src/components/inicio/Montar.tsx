import { Montador } from "@/components/modelo/Montador";
import { Palavras, Revela } from "@/components/base/Revela";

export function Montar() {
  return (
    <section className="montar" id="montar">
      <Revela como="header" className="cabeca"><h2><Palavras t="Monte o seu" /></h2><p className="sobe">Seis caixas, cinco cores e quatro pulseiras. O mostrador já está marcando a sua hora.</p></Revela>
      <Montador />
    </section>
  );
}
