/** A luz do site acompanha a hora de quem visita. Roda antes da primeira pintura (layout.tsx), então só a foto daquela hora é baixada.
 *  Na primeira chegada ao início ela também prepara a entrada da abertura: adianta as duas fotos e só solta o movimento (data-entrada="vai")
 *  quando a do relógio chega e a aba está à vista, ou depois de 1,2 s. A do túnel não segura nada: ele começa escuro e tem esse tempo para chegar.
 *  O início cuida da própria posição de rolagem: recarregado, ele nasce no topo. Quem volta por dentro do site é com Rolagem.tsx. */
export const ANTES_DE_PINTAR = `(function(){var h=new Date().getHours(),d=document.documentElement;d.dataset.luz=h>=5&&h<10?"manha":h>=10&&h<16?"dia":h>=16&&h<19?"tarde":"noite";if(location.pathname==="/"){history.scrollRestoration="manual";if(location.hash&&(performance.getEntriesByType("navigation")[0]||{}).type==="reload")history.replaceState(history.state,"","/"+location.search);if(!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.entrada="espera";var vai=function(){if(d.dataset.entrada!=="espera")return;if(document.hidden)document.addEventListener("visibilitychange",vai,{once:true});else d.dataset.entrada="vai"};["relogio.webp","fundo.jpg"].forEach(function(f,k){var i=new Image();i.fetchPriority="high";if(!k)i.onload=i.onerror=vai;i.src="/fotos/hero/"+d.dataset.luz+"-"+f});setTimeout(vai,1200)}}})()`;

/** Nome da fonte do site para usar em canvas, depois de carregada nos cortes que as telas usam. */
export async function fonteDasTelas() {
  const f = getComputedStyle(document.documentElement).getPropertyValue("--fonte").trim() || "system-ui";
  await Promise.race([Promise.all([document.fonts.load(`500 40px ${f}`), document.fonts.load(`600 20px ${f}`)]), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => {});
  return f;
}
