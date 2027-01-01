/** Verdadeiro enquanto o meio de pagamento é o de mentira (`meio-pagamento.ts`): o site avisa, oferece dados de exemplo e deixa simular o Pix. */
export const TESTE = true;

/** As contas da compra, em centavos. O site usa para mostrar e o servidor refaz tudo com os preços do banco. */
export const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: c % 100 ? 2 : 0 });

export type Cupom = { codigo: string; texto: string; porcento: number; frete_gratis: boolean; /** Quanto precisa ter em relógios. */ minimo_centavos: number };
/** Os dois que já vêm no banco, para quem quer testar a compra. */
export const CUPONS_DE_TESTE = ["KRONO10", "FRETE0"];

/** O desconto vale sobre os relógios, não sobre a entrega. O meio centavo arredonda para cima. */
export function contas(sub: number, frete: number | null, cupom?: Cupom | null) {
  const vale = cupom && sub >= cupom.minimo_centavos ? cupom : null;
  const desconto = Math.floor((sub * (vale?.porcento ?? 0) + 50) / 100), entrega = frete === null ? null : vale?.frete_gratis ? 0 : frete;
  return { sub, desconto, frete: entrega, total: sub - desconto + (entrega ?? 0), cupom: vale?.codigo ?? null };
}
export type Contas = ReturnType<typeof contas>;

/** Sem juros, com parcela de pelo menos R$ 100. */
export const PARCELAS = { ate: 10, minima: 10_000 };
export const parcelas = (total: number) => Array.from({ length: PARCELAS.ate }, (_, i) => i + 1).filter((n) => n === 1 || total / n >= PARCELAS.minima).map((n) => ({ n, valor: Math.round(total / n) }));

/** Por quanto tempo o código do Pix vale, e por quanto tempo o pedido espera o pagamento. */
export const PIX_MINUTOS = 30, RESERVA_MINUTOS = 120;
