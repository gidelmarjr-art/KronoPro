import { FUSO } from "@backend/servicos/agenda";
export const NOME: Record<string, string> = { pendente: "Pendente", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado", aguardando_pagamento: "Esperando pagamento", recebido: "Recebido", em_producao: "Em montagem", enviado: "Enviado", entregue: "Entregue" };
/** Em que pé está o dinheiro de um pedido. */
export const DINHEIRO: Record<string, string> = { pendente: "Esperando o pagamento", pago: "Pago", na_entrega: "A receber na entrega", devolvido: "Devolvido", cancelado: "Nada cobrado" };
export const MOTIVO: Record<string, string> = { pix_vencido: "O Pix não caiu a tempo", cliente: "Quem comprou cancelou", loja: "A loja cancelou", cartao_recusado: "Cartão recusado" };
export const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO });
export const curto = (d: Date) => d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: FUSO });
