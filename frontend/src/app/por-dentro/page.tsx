import type { Metadata } from "next";
import { Desmonte } from "@/components/dentro/Desmonte";
import { Escolha } from "@/components/dentro/Escolha";
import { Mesa } from "@/components/dentro/Mesa";
import { Oficina } from "@/components/dentro/Oficina";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export const metadata: Metadata = { title: "Por dentro do Kairo", description: "O relógio Kairo desmontado peça por peça: safira, titânio, aro de luz, tela, chip KP1, bateria e sensores. São quinze peças, e todas se trocam." };

export default function Pagina() {
  return (
    <Passagem>
      <main id="conteudo"><Desmonte /><Mesa /><Oficina /><Escolha /></main>
      <Rodape />
    </Passagem>
  );
}
