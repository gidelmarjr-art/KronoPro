// Testa a API de ponta a ponta num banco descartável. Precisa do banco no ar e de `npm run build`.
import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createHmac, randomBytes, randomUUID, scryptSync } from "node:crypto";
import path from "node:path";
import pg from "pg";
import { errosDosDados, errosDoEndereco } from "../seguranca/campos.ts";
import { contas, parcelas } from "../servicos/contas.ts";
import { cotar, diasDeEntrega, diaUtilDepois, escolher } from "../servicos/entrega.ts";

const RAIZ = path.resolve(import.meta.dirname, "../.."), SQL = path.join(RAIZ, "backend/banco/migracoes");
process.loadEnvFile(path.join(RAIZ, ".env.local"));
const nome = "kp_teste_" + randomBytes(4).toString("hex"), PORTA = 3199, base = `http://localhost:${PORTA}`;
const url = new URL(process.env.DATABASE_URL); url.pathname = "/" + nome;
const mestre = new pg.Client({ connectionString: process.env.DATABASE_URL }); await mestre.connect();
await mestre.query(`CREATE DATABASE ${nome}`);
const db = new pg.Client({ connectionString: url.href }); await db.connect();
for (const f of readdirSync(SQL).filter((f) => f.endsWith(".sql")).sort()) {
  // um pedido feito antes de existir endereço e pagamento: as tabelas novas não podem estragar o que já estava lá
  if (f.startsWith("004")) await db.query(`INSERT INTO pedidos (protocolo,chave_envio,cliente_nome,cliente_contato,cidade,pulso,total_centavos) VALUES ('P-22222-33333',gen_random_uuid(),'Pedido Antigo','antigo@exemplo.test','Recife','medir',489000);
    INSERT INTO itens_pedido (pedido_id,modelo_id,cor,pulseira_slug,quantidade,preco_unitario_centavos) SELECT id,1,'titanio','silicone',1,489000 FROM pedidos`);
  await db.query(readFileSync(path.join(SQL, f), "utf8"));
}

const senha = randomBytes(12).toString("hex"), sal = randomBytes(16);
const srv = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "frontend", "-p", String(PORTA)], {
  cwd: RAIZ,
  env: { ...process.env, DATABASE_URL: url.href, PROXIES_CONFIAVEIS: "1", PAINEL_SENHA_HASH: `${sal.toString("hex")}:${scryptSync(senha, sal, 32).toString("hex")}` }, stdio: ["ignore", "pipe", "pipe"],
});
let saida = ""; srv.stdout.on("data", (d) => (saida += d)); srv.stderr.on("data", (d) => (saida += d));

let ok = 0; const falhas = [];
const e = (t, c, x = "") => { if (c) { ok++; console.log("  ok   ", t); } else { falhas.push(t); console.log("  FALHA", t, x); } };
let n = 0; const ipNovo = () => `10.1.${n >> 8}.${n++ & 255}`;
const manda = async (rota, corpo, { metodo = "POST", ip = ipNovo(), cab = {}, cru } = {}) => {
  const r = await fetch(base + rota, { method: metodo, headers: { "content-type": "application/json", origin: base, "x-forwarded-for": ip, ...cab }, body: cru ?? JSON.stringify(corpo) });
  return { s: r.status, h: r.headers, c: await r.json().catch(() => null) };
};
const pega = async (rota, cab = {}) => { const r = await fetch(base + rota, { headers: { "x-forwarded-for": ipNovo(), ...cab }, redirect: "manual" }); return { s: r.status, h: r.headers, c: r.headers.get("content-type")?.includes("json") ? await r.json() : await r.text() }; };
const contato = () => `t${n++}@exemplo.test`;

try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/api/modelos")).ok) break; } catch {} if (i > 80 || srv.exitCode !== null) throw new Error("servidor não subiu\n" + saida); await new Promise((r) => setTimeout(r, 250)); }

  console.log("catálogo e cabeçalhos");
  const cat = await pega("/api/modelos"); e("dez modelos com preço", cat.c.modelos?.length === 10 && cat.c.modelos.every((m) => m.preco > 0));
  const home = await pega("/"); const csp = home.h.get("content-security-policy") ?? "";
  e("CSP com nonce e sem unsafe-inline em script", /script-src [^;]*'nonce-/.test(csp) && !/script-src [^;]*unsafe/.test(csp), csp);
  e("cabeçalhos de segurança", home.h.get("x-frame-options") === "DENY" && home.h.get("x-content-type-options") === "nosniff" && !!home.h.get("strict-transport-security") && !home.h.get("x-powered-by"));
  e("nonce muda a cada resposta", csp !== (await pega("/")).h.get("content-security-policy"));

  console.log("agenda");
  let d = new Date(Date.now() + 3 * 864e5); while (d.getUTCDay() === 0) d = new Date(+d + 864e5); const dia = d.toISOString().slice(0, 10);
  const grade = (esp = 1, ser = 1, q = dia) => pega(`/api/especialistas/${esp}/horarios?data=${q}&servico_id=${ser}`);
  const g = (await grade()).c.horarios; e("grade de 30 min sem o almoço", g.length === 16 && g.every((h) => h.livre), g.length);
  let dom = new Date(d); while (dom.getUTCDay() !== 0) dom = new Date(+dom + 864e5); e("domingo fechado", (await grade(1, 1, dom.toISOString().slice(0, 10))).c.horarios.length === 0);
  e("data inválida recusada", (await grade(1, 1, "2026-02-31")).s === 400);
  const ag = (o = {}) => ({ especialista_id: 1, servico_id: 1, modelo: "kairo", cliente_nome: "Teste Um", cliente_contato: contato(), inicio_em: g[0].inicio, ...o });

  const dupla = await Promise.all([manda("/api/agendamentos", ag()), manda("/api/agendamentos", ag())]);
  e("dois pedidos simultâneos no mesmo horário: um 201 e um 409", dupla.map((r) => r.s).sort().join() === "201,409", dupla.map((r) => r.s));
  const vinte = await Promise.all(Array.from({ length: 20 }, () => manda("/api/agendamentos", ag({ inicio_em: g[2].inicio }))));
  e("vinte simultâneos: só um entra", vinte.filter((r) => r.s === 201).length === 1 && vinte.filter((r) => r.s === 409).length === 19, vinte.map((r) => r.s).join());
  e("no banco há uma linha por horário", (await db.query("SELECT count(*)::int n FROM agendamentos WHERE inicio_em = ANY($1)", [[g[0].inicio, g[2].inicio]])).rows[0].n === 2);
  e("serviço de 60 min não invade horário ocupado", (await manda("/api/agendamentos", ag({ servico_id: 2, inicio_em: g[1].inicio }))).s === 409);
  e("outro especialista continua livre", (await manda("/api/agendamentos", ag({ especialista_id: 2 }))).s === 201);
  const cru = await db.query("INSERT INTO agendamentos (protocolo,especialista_id,servico_id,cliente_nome,cliente_contato,inicio_em,fim_em) VALUES ('X',1,1,'Direto','direto@x.test',$1::timestamptz + interval '10 min',$1::timestamptz + interval '40 min')", [g[0].inicio]).catch((x) => x);
  e("o banco recusa sobreposição mesmo sem a aplicação", cru.code === "23P01", cru.code);
  e("a grade mostra o horário como ocupado", (await grade()).c.horarios[0].livre === false);

  console.log("validação");
  for (const [t, o] of [["horário fora da grade", { inicio_em: `${dia}T03:07:00Z` }], ["passado", { inicio_em: "2020-01-06T13:00:00Z" }]]) e(`${t} recusado`, (await manda("/api/agendamentos", ag(o))).s === 422);
  for (const [t, o] of [["contato inválido", { cliente_contato: "abc" }], ["nome vazio", { cliente_nome: "  " }], ["campo extra", { status: "confirmado" }], ["tipo errado", { especialista_id: "1" }]]) e(`${t} recusado`, (await manda("/api/agendamentos", ag(o))).s === 400);
  e("especialista inexistente", (await manda("/api/agendamentos", ag({ especialista_id: 99 }))).s === 404);
  e("JSON quebrado", (await manda("/api/agendamentos", 0, { cru: "{" })).s === 400);
  e("corpo grande demais", (await manda("/api/agendamentos", ag({ cliente_nome: "a".repeat(20000) }))).s === 413);
  e("outra origem bloqueada", (await manda("/api/agendamentos", ag(), { cab: { origin: "https://outro.test" } })).s === 403);
  e("só JSON", (await manda("/api/agendamentos", ag(), { cab: { "content-type": "text/plain" } })).s === 415);
  const inj = await manda("/api/agendamentos", ag({ cliente_nome: "Bob'); DROP TABLE pedidos;--", inicio_em: g[5].inicio })); e("aspas no nome viram texto", inj.s === 201 && (await db.query("SELECT 1 FROM pedidos LIMIT 1")).rows.length === 1);

  console.log("limite de tentativas");
  const mesmo = []; for (let i = 0; i < 10; i++) mesmo.push((await manda("/api/agendamentos", ag({ inicio_em: g[0].inicio }), { ip: "10.9.9.9" })).s);
  e("a nona tentativa em 10 min recebe 429", mesmo.slice(0, 8).every((s) => s === 409) && mesmo[8] === 429 && mesmo[9] === 429, mesmo.join());
  const forj = []; for (let i = 0; i < 10; i++) forj.push((await manda("/api/agendamentos", ag({ inicio_em: g[0].inicio }), { ip: `8.8.8.${i}, 10.9.9.8` })).s);
  e("forjar X-Forwarded-For não escapa do limite", forj[9] === 429, forj.join());

  console.log("entrega");
  const em = (q) => new Date(q + "-03:00"), datas = (q) => diasDeEntrega(em(q)).map((x) => x.iso).join();
  e("a entrega da manhã seguinte fecha às 14h", diasDeEntrega(em("2026-03-10T13:59"))[0].manha_aberta && !diasDeEntrega(em("2026-03-10T14:00"))[0].manha_aberta && diasDeEntrega(em("2026-03-10T14:00"))[1].manha_aberta);
  e("sem entrega no domingo, no Natal e no Ano-Novo", datas("2026-03-14T10:00") === "2026-03-16,2026-03-17,2026-03-18" && datas("2026-12-24T10:00") === "2026-12-26,2026-12-28,2026-12-29" && datas("2026-12-31T10:00") === "2027-01-02,2027-01-04,2027-01-05", datas("2026-12-24T10:00"));
  e("o dia é o de São Paulo, não o do servidor", diasDeEntrega(new Date("2026-03-11T02:30:00Z"))[0].iso === "2026-03-11");
  const util = (q, k) => new Date(diaUtilDepois(em(q), k)).toISOString().slice(0, 10);
  e("prazo em dias úteis pula fim de semana, feriado e Sexta-Feira Santa", util("2026-03-13T10:00", 1) === "2026-03-16" && util("2026-04-02T10:00", 1) === "2026-04-06" && util("2026-04-20T15:00", 1) === "2026-04-23" && util("2026-03-10T10:00", 3) === "2026-03-13", [util("2026-03-13T10:00", 1), util("2026-04-02T10:00", 1), util("2026-04-20T15:00", 1)].join());
  e("todo começo de CEP tem duas entregas", [..."0123456789"].every((x) => cotar(x + "1001000", new Date()).opcoes.length === 2));
  e("marcar o que já fechou explica o motivo", /fechou às 14h/.test(escolher("01001000", "manha", "2026-03-11", em("2026-03-10T15:00"))) && /já passou/.test(escolher("01001000", "noite", "2026-03-10", em("2026-03-10T15:00"))) && /não existe para o seu CEP/.test(escolher("80010000", "noite", "2026-03-11", em("2026-03-10T15:00"))));
  const sp = (await manda("/api/entrega", { cep: "01001-000" })).c, pr9 = (await manda("/api/entrega", { cep: "90010000" })).c;
  e("o CEP diz o preço e o prazo", sp.local && sp.dias.length === 3 && sp.opcoes[0].preco_centavos === 2900 && !pr9.local && /^até /.test(pr9.opcoes[0].quando), sp);
  e("CEP incompleto recusado", (await manda("/api/entrega", { cep: "0100" })).s === 400 && (await pega("/api/cep/123")).s === 400);

  console.log("campos do pedido");
  const DADOS = { nome: "Iara Lima", email: "iara@exemplo.test", telefone: "11900000000", cpf: "11144477735" }, CASA = { cep: "01001000", rua: "Praça da Sé", numero: "100", complemento: "Apto 52", bairro: "Sé", cidade: "São Paulo", uf: "SP", referencia: "" };
  const erra = (o) => Object.keys({ ...errosDosDados({ ...DADOS, ...o }), ...errosDoEndereco({ ...CASA, semNumero: false, ...o }) }).join();
  e("dados certos passam", erra({}) === "");
  e("nome sem sobrenome, e-mail e telefone incompletos", erra({ nome: "Iara" }) === "nome" && erra({ email: "iara@exemplo" }) === "email" && erra({ telefone: "1190" }) === "telefone");
  e("DDD que não existe e celular sem o 9", erra({ telefone: "20900000000" }) === "telefone" && erra({ telefone: "11800000000" }) === "telefone" && erra({ telefone: "1130000000" }) === "");
  e("CPF com número trocado ou todo igual", erra({ cpf: "11144477736" }) === "cpf" && erra({ cpf: "11111111111" }) === "cpf" && erra({ cpf: "111.444.777-35" }) === "");
  e("CEP de outro estado", erra({ uf: "RJ" }) === "cep" && erra({ cep: "20040002", uf: "RJ" }) === "");
  e("número só falta quando o endereço tem número", erra({ numero: "" }) === "numero" && erra({ numero: "", semNumero: true }) === "");
  e("meio centavo do desconto sobe, e a parcela tem mínimo", contas(1005, 0, { porcento: 10, minimo_centavos: 0 }).desconto === 101 && parcelas(528000).length === 10 && parcelas(35000).length === 3 && parcelas(9000).length === 1);

  console.log("pedido");
  const KAIRO = 489000 + 39000, NOITE = { metodo: "noite", dia: sp.dias[1].iso }, soma = (o) => (o.itens ?? [{ quantidade: 2 }]).reduce((x, i) => x + KAIRO * i.quantidade, 0);
  const pe = ({ cliente, endereco, ...o } = {}) => ({ chave_envio: randomUUID(), cliente: { ...DADOS, email: contato(), ...cliente }, endereco: { ...CASA, ...endereco }, recado: "Portaria B", pulso: "m", itens: [{ modelo: "kairo", cor: "titanio", pulseira: "couro", quantidade: 2 }], cupom: null, entrega: NOITE, pagamento: { tipo: "pix" }, total_visto_centavos: soma(o) + 3900, ...o });
  const compra = (o) => manda("/api/pedidos", pe(o)), dono = (p, fim = "", metodo = "POST") => manda(`/api/pedidos/${p.codigo}${fim}`, {}, { metodo, cab: { authorization: `Bearer ${p.chave}` } });
  const abre = async (p) => (await pega(`/api/pedidos/${p.codigo}`, { authorization: `Bearer ${p.chave}` })), linha = async (c) => (await db.query("SELECT * FROM pedidos WHERE protocolo=$1", [c])).rows[0];
  const corpo = pe(), p1 = await manda("/api/pedidos", corpo);
  e("total calculado pelo banco, com a entrega", p1.s === 201 && p1.c.contas.sub === 2 * KAIRO && p1.c.contas.frete === 3900 && p1.c.contas.total === 2 * KAIRO + 3900, p1.c);
  e("com Pix, espera o pagamento e traz o código", p1.c.status === "aguardando_pagamento" && p1.c.pagamento.pix.segundos > 1700 && p1.c.pagamento.pix.segundos <= 1800 && p1.c.pagamento.pix.codigo.includes(p1.c.codigo), p1.c.pagamento);
  e("a resposta não leva CPF nem telefone", !/11144477735|11900000000|cpf|telefone/.test(JSON.stringify(p1.c)));
  const p2 = await manda("/api/pedidos", corpo); e("reenvio devolve o mesmo pedido", p2.s === 200 && p2.c.codigo === p1.c.codigo);
  const junto = pe(), par = await Promise.all([manda("/api/pedidos", junto), manda("/api/pedidos", junto)]); e("clique duplo simultâneo cria um só", par[0].c.codigo === par[1].c.codigo && par.map((r) => r.s).sort().join() === "200,201", par.map((r) => r.s));
  const caro = await compra({ total_visto_centavos: 1 }); e("o navegador não manda no preço", caro.s === 409 && caro.c.motivo === "preco" && (await compra({ total_centavos: 1 })).s === 400, caro);
  e("cor que o modelo não tem", (await compra({ itens: [{ modelo: "kairo", cor: "aco", pulseira: "couro", quantidade: 1 }] })).s === 422);
  e("quantidade negativa", (await compra({ itens: [{ modelo: "kairo", cor: "titanio", pulseira: "couro", quantidade: -1 }] })).s === 400);
  for (const [t, o, campo] of [["CPF errado", { cliente: { cpf: "12345678900" } }, "cpf"], ["nome sem sobrenome", { cliente: { nome: "Iara" } }, "nome"], ["DDD que não existe", { cliente: { telefone: "20900000000" } }, "telefone"], ["CEP de outro estado", { endereco: { uf: "BA" } }, "cep"], ["rua em branco", { endereco: { rua: " " } }, "rua"], ["tamanho da pulseira sem escolher", { pulso: "" }, "pulso"], ["campo a mais no endereço", { endereco: { pais: "BR" } }, "endereco"]]) {
    const r = await compra(o); e(`o servidor recusa ${t}`, r.s === 400 && r.c.campo === campo, r.c);
  }
  const semN = await compra({ endereco: { numero: "", complemento: "" } }); e("endereço sem número é aceito", semN.s === 201 && semN.c.endereco.numero === "");
  const foraSp = { cep: "90010000", cidade: "Porto Alegre", uf: "RS" }, sul = await compra({ endereco: foraSp, entrega: { metodo: "comum", dia: null }, total_visto_centavos: 2 * KAIRO + 5500 });
  e("fora da Grande São Paulo vai a transportadora", sul.s === 201 && sul.c.entrega.local === false && /^Até /.test(sul.c.entrega.chega), sul.c);
  e("entrega da loja não chega lá", (await compra({ endereco: foraSp })).c.motivo === "entrega");

  console.log("cupom");
  const cup = async (codigo) => (await manda("/api/cupons", { codigo }));
  e("cupom se escreve de qualquer jeito, e o inventado não vale", (await cup("krono10")).c.porcento === 10 && (await cup("NADA")).s === 404);
  const dez = await compra({ cupom: "KRONO10", total_visto_centavos: 2 * KAIRO * .9 + 3900 }), gratis = await compra({ cupom: "FRETE0", total_visto_centavos: 2 * KAIRO });
  e("10% nos relógios, sem mexer na entrega", dez.s === 201 && dez.c.contas.desconto === 2 * KAIRO * .1 && dez.c.contas.frete === 3900, dez.c); e("entrega grátis", gratis.s === 201 && gratis.c.contas.frete === 0, gratis.c);
  await db.query("INSERT INTO cupons (codigo,texto,porcento,limite) VALUES ('UNICO','Um só',10,1)"); await db.query("INSERT INTO cupons (codigo,texto,porcento,minimo_centavos) VALUES ('ALTO','Só pedido alto',10,99999999)");
  const um = { cupom: "UNICO", total_visto_centavos: 2 * KAIRO * .9 + 3900 }, disputa = await Promise.all([compra(um), compra(um), compra(um)]), levou = disputa.find((r) => r.s === 201);
  e("cupom de um uso, três compras juntas: uma leva", disputa.map((r) => r.s).sort().join() === "201,404,404", disputa.map((r) => r.s).join());
  await dono(levou.c, "/cancelar"); e("cancelar devolve o uso do cupom", (await compra(um)).s === 201);
  e("cupom com valor mínimo", (await compra({ cupom: "ALTO" })).s === 409);

  console.log("cartão");
  const cartao = (token, n = 1) => ({ pagamento: { tipo: "cartao", token, parcelas: n } });
  const vezes10 = await compra(cartao("teste_visa_4242", 10)); e("cartão aprovado em 10 vezes", vezes10.s === 201 && vezes10.c.status === "recebido" && vezes10.c.pagamento.situacao === "pago" && /^Visa com final 4242, 10 vezes de/.test(vezes10.c.pagamento.texto), vezes10.c.pagamento);
  e("onze parcelas não existem", (await compra(cartao("teste_visa_4242", 11))).s === 409);
  const ruim = pe(cartao("teste_visa_0002")), nao = await manda("/api/pedidos", ruim); e("cartão recusado cancela o pedido", nao.s === 402 && nao.c.motivo === "cartao" && (await db.query("SELECT motivo, pagamento_situacao FROM pedidos WHERE chave_envio=$1", [ruim.chave_envio])).rows[0].motivo === "cartao_recusado");
  e("a mesma tentativa continua recusada", (await manda("/api/pedidos", ruim)).s === 402);
  e("cartão que não é de teste", (await compra(cartao("tok_de_verdade"))).s === 400);
  e("número de cartão não tem por onde entrar", (await compra({ pagamento: { tipo: "cartao", numero: "4242424242424242", parcelas: 1 } })).s === 400);
  const ladrao = []; for (let i = 0; i < 7; i++) ladrao.push((await manda("/api/pedidos", pe(cartao("teste_visa_0002")), { ip: "10.8.8.8" })).s); e("o sétimo cartão recusado recebe 429, e o Pix continua", ladrao.join() === "402,402,402,402,402,402,429" && (await manda("/api/pedidos", pe(), { ip: "10.8.8.8" })).s === 201, ladrao.join());

  console.log("pagar na entrega");
  const nota = (modo, troco_centavos = 0) => ({ pagamento: { tipo: "entrega", modo, troco_centavos } });
  const maq = await compra(nota("maquininha")); e("na maquininha, o pedido já entra", maq.s === 201 && maq.c.status === "recebido" && maq.c.pagamento.situacao === "na_entrega" && maq.c.pagamento.pix === null);
  e("troco menor que o pedido", (await compra(nota("dinheiro", 1000))).s === 409 && /troco para R\$/.test((await compra(nota("dinheiro", 2000000))).c.pagamento.texto));
  e("só existe onde a loja entrega", (await compra({ ...nota("maquininha"), endereco: foraSp, entrega: { metodo: "comum", dia: null }, total_visto_centavos: 2 * KAIRO + 5500 })).c.motivo === "entrega");

  console.log("quem abre o pedido");
  e("sem a chave, ou com a chave de outro, não abre", (await pega(`/api/pedidos/${p1.c.codigo}`)).s === 401 && (await abre({ codigo: p1.c.codigo, chave: sul.c.chave })).s === 401 && (await abre(p1.c)).s === 200);
  const acha = (codigo, email, ip) => manda("/api/pedidos/consulta", { codigo, email }, ip ? { ip } : {}), e1 = corpo.cliente.email;
  const errado = await acha(p1.c.codigo, "outro@exemplo.test"), some = await acha("P-22222-22222", e1); e("código e e-mail juntos abrem, e a recusa não diz qual errou", (await acha(p1.c.codigo.toLowerCase(), e1.toUpperCase())).c.chave === p1.c.chave && errado.s === 404 && some.s === 404 && errado.c.erro === some.c.erro);
  const chutes = []; for (let i = 0; i < 16; i++) chutes.push((await acha(p1.c.codigo, `chute${i}@exemplo.test`, "10.6.6.6")).s); e("chutar e-mail tem limite", chutes.slice(0, 15).every((x) => x === 404) && chutes[15] === 429, chutes.join());

  console.log("pix");
  const assina = (c, t = Math.floor(Date.now() / 1000), chave = process.env.SEGREDO_SESSAO) => `t=${t},v1=${createHmac("sha256", chave).update(`aviso\n${t}.${c}`).digest("base64url")}`;
  const aviso = (c, assinatura) => fetch(base + "/api/pagamentos/aviso", { method: "POST", headers: { "x-kronopro-assinatura": assinatura }, body: c }).then((r) => r.status);
  const cobranca = async (p) => (await db.query("SELECT c.* FROM cobrancas c JOIN pedidos p ON p.id=c.pedido_id WHERE p.protocolo=$1 ORDER BY c.criada_em DESC", [p.codigo])).rows;
  const cai = JSON.stringify({ cobranca: (await cobranca(p1.c))[0].id, situacao: "aprovada" });
  e("aviso sem assinatura, com a de outro ou velho não paga", (await aviso(cai, "")) === 401 && (await aviso(cai, assina(cai, undefined, "x"))) === 401 && (await aviso(cai, assina(cai, Math.floor(Date.now() / 1000) - 400))) === 401 && (await abre(p1.c)).c.status === "aguardando_pagamento");
  e("aviso assinado paga, e repetir não muda nada", (await aviso(cai, assina(cai))) === 204 && (await aviso(cai, assina(cai))) === 204 && (await abre(p1.c)).c.pagamento.situacao === "pago" && (await cobranca(p1.c))[0].situacao === "aprovada");
  const alheia = JSON.stringify({ cobranca: randomUUID(), situacao: "aprovada" }); e("aviso de cobrança que não é nossa", (await aviso(alheia, assina(alheia))) === 204);
  const sim = await dono(par[0].c, "/pix/simular"); e("o botão de teste paga pela mesma porta", sim.s === 200 && sim.c.status === "recebido" && sim.c.historico.map((h) => h.status).join() === "aguardando_pagamento,recebido", sim.c.historico);
  e("quem já pagou não gera outro código", (await dono(par[0].c, "/pix")).s === 409);
  const outro = await dono(semN.c, "/pix"), cs = await cobranca(semN.c); e("código novo derruba o anterior", outro.s === 200 && cs.length === 2 && cs[0].situacao === "pendente" && cs[1].situacao === "vencida");
  await db.query("UPDATE pedidos SET reserva_ate = now() - interval '1 second' WHERE protocolo=$1", [semN.c.codigo]);
  const venceu = (await abre(semN.c)).c; e("passou do tempo, o pedido é cancelado sem cobrar", venceu.status === "cancelado" && venceu.motivo === "pix_vencido" && venceu.pagamento.situacao === "cancelado", venceu.status);
  const tarde = JSON.stringify({ cobranca: cs[0].id, situacao: "aprovada" }); await aviso(tarde, assina(tarde)); e("Pix que cai depois disso volta para quem pagou", (await cobranca(semN.c))[0].situacao === "devolvida" && (await abre(semN.c)).c.status === "cancelado");
  const desiste = await dono(vezes10.c, "/cancelar"); e("cancelar um pedido pago devolve o dinheiro", desiste.c.status === "cancelado" && desiste.c.pagamento.situacao === "devolvido" && (await cobranca(vezes10.c))[0].situacao === "devolvida");
  e("o banco recusa uma conta que não fecha", (await db.query("UPDATE pedidos SET total_centavos = total_centavos - 1 WHERE protocolo=$1", [p1.c.codigo]).catch((x) => x)).constraint === "conta_fecha");

  console.log("protocolo");
  const feito = dupla.find((r) => r.s === 201).c, pr = await pega(`/api/protocolo/${feito.protocolo}`);
  e("mostra andamento sem nome nem contato", pr.s === 200 && pr.c.status === "pendente" && !/Teste Um|exemplo\.test|cliente/.test(JSON.stringify(pr.c)), pr.c);
  const aberto = (await pega(`/api/protocolo/${p1.c.codigo}`)).c; e("o do pedido não mostra nome, endereço nem dia da entrega", aberto.status === "recebido" && aberto.itens[0].modelo === "Kairo" && !/Iara|exemplo|Praça|01001|entrega|cpf/i.test(JSON.stringify(aberto)), aberto);
  const velho = (await pega("/api/protocolo/P-22222-33333")).c; e("pedido de antes do pagamento continua consultável", velho.status === "recebido" && velho.total_centavos === 489000 && !velho.abre, velho);
  e("inexistente e malformado", (await pega("/api/protocolo/A-22222-22222")).s === 404 && (await pega("/api/protocolo/xyz")).s === 400);

  console.log("painel");
  const id = (await db.query("SELECT id FROM agendamentos WHERE protocolo=$1", [feito.protocolo])).rows[0].id, st = (s, cab) => manda(`/api/agendamentos/${id}/status`, { status: s }, { metodo: "PATCH", cab });
  e("sem sessão não muda status", (await st("confirmado")).s === 401);
  e("cookie adulterado não entra", (await st("confirmado", { cookie: "__Host-painel=9999999999.aaaa.bbbb" })).s === 401);
  const fora = await pega("/painel"); e("página do painel redireciona sem sessão", fora.s === 307 && !/Teste Um/.test(fora.c));
  e("senha errada", (await manda("/api/painel/entrar", { senha: "errada" })).s === 401);
  const en = await manda("/api/painel/entrar", { senha }), sc = en.h.get("set-cookie") ?? ""; e("senha certa abre sessão HttpOnly, Secure e SameSite", en.s === 200 && /HttpOnly/i.test(sc) && /Secure/i.test(sc) && /SameSite=strict/i.test(sc), sc.replace(/=[^;]+/, "=…"));
  const ck = { cookie: sc.split(";")[0] }; const tela = await pega(`/painel?dia=${dia}`, ck); e("painel lista o dia", tela.s === 200 && /Teste Um/.test(tela.c)); e("nome com marcação sai escapado", !/DROP TABLE pedidos;--<\/script/.test(tela.c));
  e("pendente não pula para concluído", (await st("concluido", ck)).s === 409);
  e("pendente → confirmado → concluído", (await st("confirmado", ck)).s === 200 && (await st("concluido", ck)).s === 200);
  e("concluído é final", (await st("cancelado", ck)).s === 409);
  const v = vinte.find((r) => r.s === 201).c, id2 = (await db.query("SELECT id FROM agendamentos WHERE protocolo=$1", [v.protocolo])).rows[0].id;
  await manda(`/api/agendamentos/${id2}/status`, { status: "cancelado" }, { metodo: "PATCH", cab: ck }); e("cancelar libera o horário", (await manda("/api/agendamentos", ag({ inicio_em: g[2].inicio }))).s === 201);
  const muda = async (p, corpo) => manda(`/api/pedidos/${(await linha(p.codigo)).id}/status`, corpo, { metodo: "PATCH", cab: ck });
  const lista = await pega("/painel?aba=pedidos", ck), ficha = await pega(`/painel/pedidos/${(await linha(sul.c.codigo)).id}`, ck);
  e("a lista mostra os pedidos novos e os antigos", lista.s === 200 && lista.c.includes(p1.c.codigo) && /Pedido Antigo/.test(lista.c)); e("a ficha tem endereço, telefone e CPF para a nota", ficha.s === 200 && /Praça da Sé, 100/.test(ficha.c) && /\(11\) 90000-0000/.test(ficha.c) && /111\.444\.777-35/.test(ficha.c), ficha.s);
  e("a ficha não abre sem sessão", (await pega(`/painel/pedidos/${(await linha(sul.c.codigo)).id}`)).s === 307);
  e("quem espera pagamento não entra na montagem", (await muda(sul.c, { status: "em_producao" })).s === 409);
  await dono(sul.c, "/pix/simular"); await muda(sul.c, { status: "em_producao" });
  e("na montagem, quem comprou não cancela mais", (await dono(sul.c, "/cancelar")).s === 409 && (await abre(sul.c)).c.pode_cancelar === false);
  e("rastreio malformado recusado", (await muda(sul.c, { status: "enviado", rastreio: "a b" })).s === 400);
  e("o rastreio aparece para quem comprou", (await muda(sul.c, { status: "enviado", rastreio: "kp123456br" })).s === 200 && (await abre(sul.c)).c.entrega.rastreio === "KP123456BR");
  e("o que saiu da loja não é cancelado", (await muda(sul.c, { status: "cancelado" })).s === 409);
  for (const x of ["em_producao", "enviado", "entregue"]) await muda(maq.c, { status: x }); e("pago na entrega vira pago quando chega", (await abre(maq.c)).c.pagamento.situacao === "pago" && (await abre(maq.c)).c.historico.length === 4);
  await db.query("UPDATE pedidos SET atualizado_em = now() - interval '91 days' WHERE protocolo=$1", [semN.c.codigo]); await pega("/painel?aba=pedidos", ck);
  const limpo = await linha(semN.c.codigo); e("90 dias depois de cancelado, os dados pessoais somem e a venda fica", limpo.cliente_nome === "Cliente removido" && !limpo.cpf && !limpo.rua && !limpo.email && limpo.total_centavos > 0 && !!(await linha(vezes10.c.codigo)).cpf);
  const sai = await manda("/api/painel/sair", {}, { cab: ck }), sx = sai.h.get("set-cookie") ?? ""; e("sair apaga a sessão com os atributos que o navegador exige", sai.s === 200 && /__Host-painel=;/.test(sx) && /Secure/i.test(sx) && /Path=\/(;|$)/i.test(sx) && /Max-Age=0|1970/i.test(sx), sx);
  const senhas = []; for (let i = 0; i < 8; i++) senhas.push((await manda("/api/painel/entrar", { senha: "x" + i }, { ip: "10.7.7.7" })).s); e("tentativas de senha têm limite", senhas.at(-1) === 429, senhas.join());

  console.log("banco");
  const abertas = (await db.query("SELECT relname FROM pg_class WHERE relkind='r' AND relnamespace='public'::regnamespace AND NOT relrowsecurity")).rows.map((r) => r.relname);
  e("nenhuma tabela aberta para outra conta do banco", !abertas.length, abertas.join());

  console.log("auditoria");
  const ac = (await db.query("SELECT acao, count(*)::int n FROM audit_logs GROUP BY 1")).rows.map((r) => r.acao);
  e("ações registradas", ["agendamento_criado", "agendamento_conflito", "agendamento_status", "pedido_criado", "pedido_pago", "pedido_status", "cartao_recusado", "painel_entrou", "painel_senha_errada", "limite_excedido"].every((a) => ac.includes(a)), ac.join());
  const audita = JSON.stringify((await db.query("SELECT * FROM audit_logs")).rows); e("auditoria sem IP, nome ou contato", !/10\.\d+\.\d+\.\d+|Teste|Iara|Praça|11144477735|exemplo\.test/.test(audita));
} catch (x) { falhas.push(String(x)); console.error(x); }
finally {
  srv.kill(); await db.end(); await new Promise((r) => setTimeout(r, 300));
  await mestre.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`); await mestre.end();
}
const erros = saida.split("\n").filter((l) => /⨯|Error/.test(l)); if (erros.length) console.log("\nerros no servidor:\n" + erros.slice(0, 8).join("\n"));
console.log(`\n${ok} passaram, ${falhas.length} falharam`); process.exit(falhas.length ? 1 : 0);
