import { precos } from "@backend/servicos/precos";
import { Abertura } from "@/components/inicio/Abertura";
import { Frase } from "@/components/inicio/Frase";
import { Dia } from "@/components/inicio/Dia";
import { Montar } from "@/components/inicio/Montar";
import { Colecao } from "@/components/modelo/Vitrine";
import { Recursos } from "@/components/inicio/Recursos";
import { Pulso } from "@/components/inicio/Pulso";
import { Detalhes } from "@/components/inicio/Detalhes";
import { Perguntas } from "@/components/inicio/Perguntas";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export default async function Inicio() {
  const p = await precos(), menor = p ? Math.min(...Object.values(p.modelos)) : null;
  return (
    <Passagem>
      <main id="conteudo">
        <Abertura aPartir={menor} /><Frase /><Dia /><Montar /><Colecao /><Recursos /><Pulso /><Detalhes /><Perguntas />
      </main>
      <Rodape />
    </Passagem>
  );
}
