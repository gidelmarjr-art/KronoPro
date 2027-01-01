import type { ReactNode } from "react";
import { Passagem } from "@/components/base/Passagem";
import { Compra } from "@/components/compra/Compra";
export default function Moldura({ children }: { children: ReactNode }) { return <Passagem><main id="conteudo" className="pagina estreita compra"><Compra>{children}</Compra></main></Passagem>; }
