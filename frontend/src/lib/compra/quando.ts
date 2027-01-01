const FUSO = "America/Sao_Paulo", dia = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: FUSO });
/** "Hoje, 14:32", "Ontem, 9:05" ou "3 de jan, 14:32", no horário de São Paulo. */
export function quandoFoi(em: string | Date) {
  const d = new Date(em), hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO }), q = dia(d);
  return `${q === dia(new Date()) ? "Hoje" : q === dia(new Date(Date.now() - 864e5)) ? "Ontem" : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: FUSO }).replace(".", "")}, ${hora}`;
}
