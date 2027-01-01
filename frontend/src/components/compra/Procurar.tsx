"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MAXIMO } from "@backend/seguranca/campos";
import { Ligacao } from "@/components/base/Ligacao";
import { chamar, fraseDe, type Pedido } from "@/lib/compra/api";
import { lembrar, useCompra } from "@/lib/compra/guarda";
import { Campo } from "./Campo";

/** Deixa o código no formato P-XXXXX-XXXXX enquanto a pessoa escreve. */
export const arrumaCodigo = (v: string) => { const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11); return [s.slice(0, 1), s.slice(1, 6), s.slice(6)].filter(Boolean).join("-"); };

/** O pedido inteiro pede o código e o e-mail da compra, juntos. */
export function AbrirPedido({ codigo: fixo }: { codigo?: string }) {
  const { dados } = useCompra(), router = useRouter(), [codigo, setCodigo] = useState(fixo ?? ""), [digitado, setEmail] = useState<string | null>(null), email = digitado ?? dados.email, [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  const achar = async (e: FormEvent) => {
    e.preventDefault();
    if (!codigo.trim() || !email.trim()) return setErro("Escreva o código do pedido e o e-mail da compra.");
    setIndo(true); setErro("");
    try { const p = await chamar<Pedido>("/api/pedidos/consulta", { corpo: { codigo, email: email.trim() } }); lembrar(p); router.push(`/pedido/${p.codigo}`); } catch (x) { setErro(fraseDe(x)); } finally { setIndo(false); }
  };
  return (
    <form onSubmit={achar} noValidate className="abrir-pedido">
      {!fixo && <Campo nome="codigo-pedido" rotulo="Código do pedido" valor={codigo} mudar={(v) => { setCodigo(arrumaCodigo(v)); setErro(""); }} placeholder="P-XXXXX-XXXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} />}
      <Campo nome="email-pedido" rotulo="E-mail da compra" valor={email} mudar={(v) => { setEmail(v); setErro(""); }} type="email" inputMode="email" autoComplete="email" maxLength={MAXIMO.email} />
      <p className="erro" role="alert">{erro}</p>
      <button type="submit" className="botao cheio" disabled={indo}>{indo ? "Procurando" : "Ver o pedido inteiro"}</button>
    </form>
  );
}

export function FeitosAqui({ menos }: { menos?: string }) {
  const pedidos = useCompra().pedidos.filter((p) => p.codigo !== menos);
  if (!pedidos.length) return null;
  return <section className="feitos-aqui" aria-labelledby="t-daqui"><h2 id="t-daqui">Feitos neste aparelho</h2><ul>{pedidos.map((p) => <li key={p.codigo}><Ligacao href={`/pedido/${p.codigo}`}>{p.codigo}</Ligacao></li>)}</ul></section>;
}
