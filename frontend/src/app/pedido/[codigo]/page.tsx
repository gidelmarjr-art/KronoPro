import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CODIGO_PEDIDO } from "@backend/seguranca/esquemas";
import { Passagem } from "@/components/base/Passagem";
import { VerPedido } from "@/components/compra/VerPedido";
export const metadata: Metadata = { title: "Pedido", robots: { index: false }, referrer: "no-referrer" };
export default async function Pagina({ params }: { params: Promise<{ codigo: string }> }) {
  const codigo = (await params).codigo.toUpperCase();
  if (!CODIGO_PEDIDO.test(codigo)) notFound();
  return <Passagem><main id="conteudo" className="pagina estreita compra"><VerPedido key={codigo} codigo={codigo} /></main></Passagem>;
}
