import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";
import { precos } from "@backend/servicos/precos";
import { ANTES_DE_PINTAR } from "@/lib/relogio/hora";
import { Loja } from "@/components/compra/Loja";
import { Rolagem } from "@/components/base/Rolagem";
import { Topo } from "@/components/estrutura/Topo";
import { Carrinho } from "@/components/compra/Carrinho";
import { Medir } from "@/components/compra/Medir";
import { Agendar } from "@/components/agenda/Agendar";

const fonte = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--fonte" });

export const metadata: Metadata = {
  title: { default: "KronoPro, relógio inteligente com IA", template: "%s | KronoPro" },
  description: "Seis relógios inteligentes com IA própria, aro de luz e caixa de titânio. Veja como são por dentro e monte o seu.",
};
export const viewport: Viewport = { themeColor: "#0c0e12", width: "device-width", initialScale: 1 };

export default async function Raiz({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined; // renderização por requisição: o nonce da CSP muda a cada resposta
  return (
    <html lang="pt-BR" className={fonte.variable} data-luz="dia" suppressHydrationWarning>
      <body>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: ANTES_DE_PINTAR }} />
        <a className="pular" href="#conteudo">Pular para o conteúdo</a>
        <Loja precos={await precos()}>
          <Rolagem />
          <Topo />
          {children}
          <Carrinho /><Agendar /><Medir />
        </Loja>
      </body>
    </html>
  );
}
