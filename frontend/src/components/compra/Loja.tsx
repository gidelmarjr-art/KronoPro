"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { modeloDe, type Pulseira, type Slug } from "@/lib/catalogo/catalogo";

export type Item = { modelo: Slug; cor: string; pulseira: Pulseira; quantidade: number };
export type Painel = "menu" | "carrinho" | "agendar" | "medir" | null;
export type Precos = { modelos: Record<string, number>; pulseiras: Record<string, number> } | null;

type Ctx = {
  itens: Item[]; total: number | null; pronto: boolean;
  precos: Precos;
  preco: (m: string, l: string) => number | null;
  por: (i: Item) => void; mudar: (i: number, q: number) => void; esvaziar: () => void;
  /** O último relógio que saiu do carrinho, enquanto ainda dá para voltar atrás. */ saiu: Item | null; desfazer: () => void;
  painel: Painel; abrir: (p: Painel) => void;
  pulso: number | null; medir: (mm: number) => void;
  modeloProva: Slug | null; provar: (m: Slug | null) => void;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useLoja = () => useContext(C);
const CHAVE = "kronopro:carrinho:1", CHAVE_PULSO = "kronopro:pulso:1";

export function Loja({ precos, children }: { precos: Precos; children: ReactNode }) {
  const [itens, set] = useState<Item[]>([]);
  const [pronto, setPronto] = useState(false);
  const [painel, abrir] = useState<Painel>(null);
  const [pulso, setPulso] = useState<number | null>(null); // milímetros; só fica neste aparelho
  const [modeloProva, setModelo] = useState<Slug | null>(null);
  const [fora, setFora] = useState<{ item: Item; k: number } | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Item[];
      // sem preços (o banco não respondeu) o carrinho fica como estava: só sai o que se sabe que deixou de existir
      set(v.filter((i) => modeloDe(i.modelo) && i.quantidade > 0 && (!precos || precos.modelos[i.modelo] !== undefined && precos.pulseiras[i.pulseira] !== undefined)).slice(0, 10));
    } catch {}
    try { const p = Number(localStorage.getItem(CHAVE_PULSO)); if (p >= 130 && p <= 210) setPulso(p); } catch {}
    setPronto(true);
  }, [precos]);
  useEffect(() => { if (pronto) try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch {} }, [itens, pronto]);

  useEffect(() => { if (!fora) return; const t = setTimeout(() => setFora(null), 12_000); return () => clearTimeout(t); }, [fora]);

  const preco = useCallback((m: string, l: string) => {
    const a = precos?.modelos[m], b = precos?.pulseiras[l];
    return a === undefined || b === undefined ? null : a + b;
  }, [precos]);

  const v = useMemo<Ctx>(() => ({
    itens, pronto, precos, preco, painel, abrir, modeloProva, pulso,
    medir: (mm) => { setPulso(mm); try { localStorage.setItem(CHAVE_PULSO, String(mm)); } catch {} },
    total: itens.reduce<number | null>((s, i) => { const p = preco(i.modelo, i.pulseira); return s === null || p === null ? null : s + p * i.quantidade; }, 0),
    saiu: fora?.item ?? null,
    desfazer: () => { if (fora) set((a) => a.toSpliced(fora.k, 0, fora.item)); setFora(null); },
    por: (n) => {
      setFora(null);
      set((a) => {
        const k = a.findIndex((i) => i.modelo === n.modelo && i.cor === n.cor && i.pulseira === n.pulseira);
        if (k >= 0) return a.map((i, j) => (j === k ? { ...i, quantidade: Math.min(5, i.quantidade + n.quantidade) } : i));
        return [...a, n].slice(-10);
      });
      abrir("carrinho");
    },
    mudar: (k, q) => { if (q < 1 && itens[k]) setFora({ item: itens[k], k }); set((a) => (q < 1 ? a.filter((_, j) => j !== k) : a.map((i, j) => (j === k ? { ...i, quantidade: Math.min(5, q) } : i)))); },
    esvaziar: () => { setFora(null); set([]); },
    provar: (m) => { setModelo(m); abrir("agendar"); },
  }), [itens, pronto, precos, preco, painel, modeloProva, pulso, fora]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
