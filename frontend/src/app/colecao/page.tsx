import type { Metadata } from "next";
import { LadoALado } from "@/components/relogios/LadoALado";
import { Todos } from "@/components/relogios/Todos";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export const metadata: Metadata = { title: "Todos os relógios", description: "Os dez relógios KronoPro: redondos, retangulares, oval e de oito lados, com medidas e preço lado a lado." };

export default function Pagina() {
  return (
    <Passagem>
      <main id="conteudo" className="pagina relogios"><Todos /><LadoALado /></main>
      <Rodape />
    </Passagem>
  );
}
