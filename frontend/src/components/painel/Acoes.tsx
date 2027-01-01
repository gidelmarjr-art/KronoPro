"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
const VERBO: Record<string, string> = { confirmado: "Confirmar", concluido: "Concluir", cancelado: "Cancelar", em_producao: "Iniciar produção", enviado: "Marcar enviado", entregue: "Marcar entregue" };

export function Acoes({ tipo, id, opcoes, rastreio = false }: { tipo: "agendamentos" | "pedidos"; id: string; opcoes: readonly string[]; /** Vai pela transportadora: ao enviar, pergunta o código. */ rastreio?: boolean }) {
  const rota = useRouter(), [indo, setIndo] = useState(""), [erro, setErro] = useState(""), [certeza, setCerteza] = useState(false), [codigo, setCodigo] = useState<string | null>(null);
  async function muda(status: string) {
    if (status === "cancelado" && !certeza) { setCerteza(true); return; }
    if (status === "enviado" && rastreio && codigo === null) { setCodigo(""); return; }
    setIndo(status); setErro("");
    try {
      const r = await fetch(`/api/${tipo}/${id}/status`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, ...(status === "enviado" && codigo?.trim() && { rastreio: codigo.trim() }) }) });
      if (r.status === 401) { rota.replace("/painel/entrar"); return; }
      if (r.ok) setCodigo(null); else setErro((await r.json()).erro);
      setCerteza(false); rota.refresh();
    } catch { setErro("Sem conexão."); }
    finally { setIndo(""); }
  }
  if (!opcoes.length) return null;
  return (
    <div className="acoes" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setCerteza(false)}>
      {codigo !== null && <input aria-label="Código de rastreio, se houver" placeholder="Código de rastreio" autoFocus value={codigo} maxLength={30} autoComplete="off" spellCheck={false} onChange={(e) => { setCodigo(e.target.value.toUpperCase()); setErro(""); }} onKeyDown={(e) => { if (e.key === "Enter") void muda("enviado"); }} />}
      {opcoes.map((o) => <button key={o} className={o === "cancelado" ? "perigo" : ""} disabled={!!indo} onClick={() => muda(o)}>{indo === o ? "Salvando" : o === "cancelado" && certeza ? "Confirmar cancelamento" : VERBO[o]}</button>)}
      {erro && <span className="erro" role="alert">{erro}</span>}
    </div>
  );
}
export function Sair() {
  const rota = useRouter();
  return <button className="risco" onClick={async () => { await fetch("/api/painel/sair", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }); rota.replace("/painel/entrar"); rota.refresh(); }}>Sair</button>;
}
