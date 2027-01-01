import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { so } from "@backend/seguranca/campos";
import { posicao } from "@/lib/compra/formulario";

type Base = { nome: string; rotulo: string; erro?: string; dica?: ReactNode; opcional?: boolean; className?: string };
const Moldura = ({ nome, rotulo, erro, dica, opcional, className = "", children }: Base & { children: ReactNode }) => (
  <div className={`campo ${className}`}>
    <label htmlFor={`c-${nome}`}>{rotulo}{opcional && <small> (opcional)</small>}</label>
    <div className="campo-caixa">{children}</div>
    {(erro || dica) && <p id={`c-${nome}-nota`} className={erro ? "campo-nota erro" : "campo-nota"}>{erro ?? dica}</p>}
  </div>
);
const ligar = ({ nome, erro, dica }: Base) => ({ id: `c-${nome}`, name: nome, "aria-invalid": !!erro || undefined, "aria-describedby": erro || dica ? `c-${nome}-nota` : undefined });

type Props = Base & { valor: string; mudar: (v: string) => void; mascara?: (v: string) => string; /** O que fica dentro da caixa, à direita. */ fim?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">;
/** Um campo de texto com nome, dica e aviso de erro. Com máscara, o cursor fica depois do mesmo número em que estava. */
export function Campo({ valor, mudar, mascara, fim, nome, rotulo, erro, dica, opcional, className, ...resto }: Props) {
  const base = { nome, rotulo, erro, dica, opcional, className };
  return (
    <Moldura {...base}>
      <input type="text" required={!opcional} {...resto} {...ligar(base)} value={valor} onChange={(e) => {
        const el = e.currentTarget, v = el.value;
        if (!mascara) return mudar(v);
        const p = el.selectionStart ?? v.length, novo = mascara(v), onde = p === v.length ? novo.length : posicao(novo, so(v.slice(0, p)).length);
        mudar(novo); requestAnimationFrame(() => { if (document.activeElement === el) el.setSelectionRange(onde, onde); });
      }} />
      {fim}
    </Moldura>
  );
}
export function Lista({ valor, mudar, children, nome, rotulo, erro, dica, opcional, className, ...resto }: Base & { valor: string; mudar: (v: string) => void } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value">) {
  const base = { nome, rotulo, erro, dica, opcional, className };
  return (
    <Moldura {...base}>
      <select required={!opcional} {...resto} {...ligar(base)} value={valor} onChange={(e) => mudar(e.target.value)}>{children}</select>
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9.5l6 6 6-6" /></svg>
    </Moldura>
  );
}
/** Leva o foco ao primeiro campo com erro, depois que os avisos aparecem. */
export const focarErro = (form: HTMLElement | null) => requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());

/** O servidor não respondeu: diz isso e deixa tentar de novo, sem perder o que a pessoa já escreveu. */
export const SemLoja = ({ tentar }: { tentar: () => void }) => (
  <p className="aviso ruim" role="alert"><span><strong>A loja não respondeu.</strong> Confira a sua internet e tente de novo. O que você escreveu continua aqui.</span><button type="button" className="risco" onClick={tentar}>Tentar de novo</button></p>
);
