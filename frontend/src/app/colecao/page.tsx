import type { Metadata } from "next";
import { Vitrine } from "@/components/modelo/Vitrine";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export const metadata: Metadata = { title: "Coleção", description: "Os seis relógios KronoPro, de 38 a 47 milímetros, em titânio e safira." };

export default function Pagina() {
  return (
    <Passagem>
      <main id="conteudo" className="pagina"><Vitrine nivel={1} titulo="Seis relógios, um só cérebro" texto="A IA, a tela e os sensores são os mesmos em todos. Você escolhe a forma e o tamanho." /></main>
      <Rodape />
    </Passagem>
  );
}
