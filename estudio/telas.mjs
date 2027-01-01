// Tira as telas do relógio (frontend/src/lib/relogio/telas.ts) em PNG para as fotos, pelo Chrome sem janela. Uso, na raiz: node estudio/telas.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const aqui = import.meta.dirname, saida = path.join(aqui, "telas"), tmp = mkdtempSync(path.join(tmpdir(), "telas-"));
mkdirSync(saida, { recursive: true });
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const js = stripTypeScriptTypes(readFileSync(path.join(aqui, "../frontend/src/lib/relogio/telas.ts"), "utf8")).replaceAll("export ", "");
const LISTA = { mostrador: [10, 9, 36], ponteiros: [10, 9, 36], escuta: [9, 41, .5], sono: [6, 40, 0], reuniao: [9, 15, 0], rota: [12, 30, 0], traducao: [15, 20, 0], corrida: [18, 10, 0], alarme: [22, 30, 0], pulso: [7, 55, .3], aviso: [8, 5, 0], carga: [21, 0, 0] };
// telas compridas: as três do configurador, na proporção de cada modelo
const medidas = JSON.parse(readFileSync(path.join(aqui, "../frontend/src/lib/catalogo/medidas.json"), "utf8")), TELAS = Object.entries(LISTA).map(([n, h]) => [n, n, h, 1]);
for (const [slug, m] of Object.entries(medidas)) if (m.tela !== 1) for (const n of ["mostrador", "ponteiros", "pulso"]) TELAS.push([`${n}-${slug}`, n, LISTA[n], m.tela]);
writeFileSync(path.join(tmp, "t.html"), `<!doctype html><meta charset=utf-8><style>@import url("https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,400..700&display=block");</style><body style="font-family:'Mona Sans'">
<p style="font-weight:500">0</p><p style="font-weight:600">0</p><p style="font-weight:500;font-stretch:expanded">0</p><script>const Hoje = Date; Date = class extends Hoje { constructor(...a) { if (a.length) super(...a); else super(2026, 11, 31, 10, 9); } }; // as fotos marcam sempre o mesmo dia
${js}
(async () => { await Promise.all([document.fonts.load("500 40px 'Mona Sans'"), document.fonts.load("600 40px 'Mona Sans'")]); await document.fonts.ready;
for (const [id, n, [h, m, s], prop] of ${JSON.stringify(TELAS)}) { const c = document.createElement("canvas"); c.width = c.height = 1024; desenha(c.getContext("2d"), 1024, n, { h, m, s }, "'Mona Sans', sans-serif", prop); const p = document.createElement("pre"); p.className = "img"; p.id = id; p.textContent = c.toDataURL("image/png"); document.body.append(p); }
const p = document.createElement("pre"); p.id = "fonte"; p.textContent = [...document.fonts].filter((f) => f.status === "loaded").length; document.body.append(p); })();
</script>`);
const dom = execFileSync(chrome, ["--headless=new", "--disable-gpu", `--user-data-dir=${path.join(tmp, "perfil")}`, "--virtual-time-budget=9000", "--dump-dom", pathToFileURL(path.join(tmp, "t.html")).href], { maxBuffer: 1 << 28, timeout: 50000, stdio: ["ignore", "pipe", "ignore"] }).toString();
let n = 0; for (const [, id, b] of dom.matchAll(/<pre class="img" id="([\w-]+)">data:image\/png;base64,([^<]+)/g)) { writeFileSync(path.join(saida, id + ".png"), Buffer.from(b, "base64")); n++; }
console.log(n, "telas; fontes carregadas:", dom.match(/id="fonte">(\d+)/)?.[1]);
try { rmSync(tmp, { recursive: true, force: true }); } catch {} // só a pasta temporária criada acima
