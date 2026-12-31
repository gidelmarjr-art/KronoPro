import { precos } from "@backend/servicos/precos";
import { Abertura } from "@/components/inicio/Abertura";
import { Essencial } from "@/components/inicio/Essencial";
import { Frase } from "@/components/inicio/Frase";
import { Dia } from "@/components/inicio/Dia";
import { Montar } from "@/components/inicio/Montar";
import { Colecao } from "@/components/modelo/Vitrine";
import { Recursos } from "@/components/inicio/Recursos";
import { RaioX } from "@/components/inicio/RaioX";
import { Pulso } from "@/components/inicio/Pulso";
import { Luzes } from "@/components/inicio/Luzes";
import { Detalhes } from "@/components/inicio/Detalhes";
import { Perguntas } from "@/components/inicio/Perguntas";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export default async function Inicio() {
  const p = await precos(), menor = p ? Math.min(...Object.values(p.modelos)) : null;
  return (
    <Passagem>
      <main id="conteudo">
        <Abertura aPartir={menor} /><Essencial /><Frase /><Dia /><Montar /><Colecao /><Recursos /><RaioX /><Pulso /><Luzes /><Detalhes /><Perguntas />
      </main>
      <Rodape />
    </Passagem>
  );
}
