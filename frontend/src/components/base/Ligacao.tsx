"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getImageProps } from "next/image";
import { useState, type ComponentProps } from "react";
import { CAPA, foto, modeloDe } from "@/lib/catalogo/catalogo";
import { irPara } from "./Rolagem";

export const TAMANHO_PALCO = "(max-width:900px) 100vw, 62vw";
const vistas = new Set<string>();
/** Traz a foto do palco antes do clique: a troca de página espera por ela para não abrir com um buraco. */
function adianta(href: string) {
  if (href.startsWith("/por-dentro") && !vistas.has("por-dentro")) { vistas.add("por-dentro"); const { props } = getImageProps({ src: "/fotos/aberto.jpg", alt: "", fill: true, sizes: "100vw" }), i = new Image(); i.sizes = props.sizes ?? ""; i.srcset = props.srcSet ?? ""; i.src = props.src; return; }
  const m = modeloDe(href.match(/^\/modelo\/([a-z]+)/)?.[1] ?? "");
  if (!m || vistas.has(m.slug)) return; vistas.add(m.slug);
  const { props } = getImageProps({ src: foto(m.slug, CAPA[m.slug], "frente"), alt: "", fill: true, sizes: TAMANHO_PALCO });
  const i = new Image(); i.sizes = props.sizes ?? ""; i.srcset = props.srcSet ?? ""; i.src = props.src;
}

/** Link que busca a página inteira ao primeiro sinal de intenção (mouse em cima, foco ou toque) e desliza até a seção quando ela já está na tela. */
export function Ligacao({ href, onClick, ...p }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const [perto, set] = useState(false), rota = usePathname();
  const chega = () => { if (!perto) { set(true); adianta(href); } };
  return <Link href={href} prefetch={perto ? true : null} onPointerEnter={chega} onFocus={chega} onTouchStart={chega} {...p}
    onClick={(e) => { onClick?.(e); if (e.defaultPrevented) return; const h = href.split("#")[1]; if (h && rota === (href.split("#")[0] || rota) && !e.ctrlKey && !e.metaKey && document.getElementById(h)) { e.preventDefault(); requestAnimationFrame(() => irPara(`#${h}`)); } }} />;
}
