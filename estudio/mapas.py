"""As superfícies do miolo, em milímetros: cor, relevo e brilho de cada peça. Cada conjunto sai em três imagens:
  -cor (sRGB), -rel (normais) e -mat (R oclusão, G rugosidade, B metal).
Uso, na pasta estudio: python mapas.py [placa pecas bateria chassi bobina fundo ladrilhos]"""
import math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import miolo
from malha import TAU

AQUI = os.path.dirname(os.path.abspath(__file__))
SAI = os.path.join(AQUI, "..", "frontend", "public", "modelos", "tex")
F = "C:/Windows/Fonts/"; DIN, MONO, ESTREITA, NEGRITO = F + "bahnschrift.ttf", F + "consolab.ttf", F + "ARIALN.TTF", F + "seguisb.ttf"
rad = math.radians
_fontes = {}


def cor(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], "f4")


_FILA = ThreadPoolExecutor(6)
def borra(a, s):
    """Desfoque gaussiano por três médias móveis; s em pixels. Em faixas paralelas: é a conta mais pesada daqui."""
    r = int(round(s * .95))
    if r < 1: return a
    n = 2 * r + 1
    def faixa(q):                                                    # três médias ao longo das linhas
        for _ in range(3): c = np.cumsum(np.pad(q, ((0, 0), (r + 1, r)), mode="edge"), 1, "f8"); q = ((c[:, n:] - c[:, :-n]) / n).astype("f4")
        return q
    for _ in range(2): a = np.concatenate(list(_FILA.map(faixa, [np.ascontiguousarray(q) for q in np.array_split(a, max(1, min(24, a.size // 250000 + 1)))])), 0).T
    return np.ascontiguousarray(a)


def ruido(H, W, esc, semente, oit=3, estica=(1, 1)):
    """Ruído suave, média 0 e desvio 1. esc: tamanho da mancha em pixels."""
    r, o = np.random.default_rng(semente), np.zeros((H, W), "f4")
    for k in range(oit):
        e = max(1.0, esc / 2 ** k); h, w = max(2, int(H / (e * estica[1])) + 2), max(2, int(W / (e * estica[0])) + 2)
        o += np.asarray(Image.fromarray(r.normal(0, 1, (h, w)).astype("f4"), "F").resize((W, H), Image.BICUBIC)) / 2 ** k
    return (o - o.mean()) / (o.std() + 1e-6)


def periodico(n, baixa, alta, semente, eixo=None):
    """Ruído que emenda nos quatro lados, com frequências entre `baixa` e `alta` ciclos por ladrilho."""
    r = np.random.default_rng(semente).normal(0, 1, (n, n)); f = np.fft.fftfreq(n) * n; fy, fx = np.meshgrid(f, f, indexing="ij"); m = np.hypot(fx * (eixo[0] if eixo else 1), fy * (eixo[1] if eixo else 1))
    o = np.fft.ifft2(np.fft.fft2(r) * np.exp(-(m / alta) ** 2) * (1 - np.exp(-(m / baixa) ** 2))).real; return (o / o.std()).astype("f4")


class Folha:
    """Uma chapa com origem no centro e y para cima. `janela` abre um pedaço dela com origem própria, sem copiar nada."""
    def __init__(s, w, h, px, c="#000000", rug=.5, met=0.0, ss=2):
        s.w, s.h, s.e, s.ss, s.larg = w, h, px / w * ss, ss, px; s.W, s.H = px * ss, int(round(px * h / w / 4)) * 4 * ss
        s.cor = np.empty((s.H, s.W, 3), "f4"); s.cor[:] = cor(c); s.rug = np.full((s.H, s.W), rug, "f4"); s.met = np.full((s.H, s.W), met, "f4"); s.alt = np.zeros((s.H, s.W), "f4"); s.oc = np.ones((s.H, s.W), "f4")

    def janela(s, x, y, w, h):
        """x, y: centro da janela nas coordenadas desta folha."""
        n = object.__new__(Folha); X0, Y0 = int(round((x - w / 2 + s.w / 2) * s.e)), int(round((s.h / 2 - y - h / 2) * s.e)); n.W, n.H = int(round(w * s.e)), int(round(h * s.e))
        n.w, n.h, n.e, n.ss = w, h, s.e, s.ss; c = np.s_[Y0:Y0 + n.H, X0:X0 + n.W]
        n.cor, n.rug, n.met, n.alt, n.oc = s.cor[c], s.rug[c], s.met[c], s.alt[c], s.oc[c]; n.H, n.W = n.rug.shape; return n

    def P(s, x, y): return ((x + s.w / 2) * s.e, (s.h / 2 - y) * s.e)
    def m(s, f, borda=0.0):
        im = Image.new("L", (s.W, s.H)); f(ImageDraw.Draw(im)); a = np.zeros((s.H, s.W), "f4"); b = im.getbbox()
        if not b: return a
        k = int(borda * s.e * 4) + 1 if borda else 0; b = (max(0, b[0] - k), max(0, b[1] - k), min(s.W, b[2] + k), min(s.H, b[3] + k)); q = np.asarray(im.crop(b), "f4") / 255; a[b[1]:b[3], b[0]:b[2]] = borra(q, borda * s.e) if borda else q; return a

    # máscaras, tudo em milímetros
    def ret(s, x, y, w, h, r=0.0, borda=0.0): return s.m(lambda d: s._ret(d, x, y, w, h, r), borda)
    def _ret(s, d, x, y, w, h, r=0.0, f=255):
        a, b = s.P(x - w / 2, y + h / 2), s.P(x + w / 2, y - h / 2); d.rounded_rectangle([*a, *b], r * s.e, fill=f)
    def _circ(s, d, x, y, r, f=255): X, Y = s.P(x, y); r *= s.e; d.ellipse([X - r, Y - r, X + r, Y + r], fill=f)
    def circ(s, x, y, r, borda=0.0): return s.m(lambda d: s._circ(d, x, y, r), borda)
    def anel(s, x, y, a, b, borda=0.0): return s.m(lambda d: (s._circ(d, x, y, a), s._circ(d, x, y, b, 0)), borda)
    def _linha(s, d, pts, l): d.line([s.P(*p) for p in pts], fill=255, width=max(1, int(round(l * s.e))), joint="curve"); [s._circ(d, *p, l / 2) for p in (pts[0], pts[-1])]
    def linhas(s, L, l, borda=0.0): return s.m(lambda d: [s._linha(d, p, l) for p in L], borda)
    def _txt(s, d, x, y, t, alto, fonte=DIN, anc="lm", esp=0.0):
        k = (fonte, max(4, int(alto * 1.39 * s.e))); ft = _fontes.get(k) or _fontes.setdefault(k, ImageFont.truetype(*k)); X, Y = s.P(x, y)
        if not esp: return d.text((X, Y), t, font=ft, fill=255, anchor=anc)
        for ch in t: d.text((X, Y), ch, font=ft, fill=255, anchor=anc); X += d.textlength(ch, font=ft) + esp * s.e
    def txt(s, x, y, t, alto, fonte=DIN, anc="lm", esp=0.0, borda=0.0): return s.m(lambda d: s._txt(d, x, y, t, alto, fonte, anc, esp), borda)
    def matriz(s, x, y, lado, n=14, semente=1):
        """Código de matriz: bordas cheias à esquerda e embaixo, alternadas nas outras duas."""
        g = np.random.default_rng(semente).random((n, n)) < .5; g[:, 0] = 1; g[-1] = 1; g[0] = np.arange(n) % 2 == 0; g[:, -1] = np.arange(n) % 2 == 1; q = lado / n
        return s.m(lambda d: [s._ret(d, x - lado / 2 + (j + .5) * q, y + lado / 2 - (i + .5) * q, q * 1.04, q * 1.04) for i in range(n) for j in range(n) if g[i, j]])

    def tinta(s, M, c=None, rug=None, met=None, alt=None, f=1.0):
        """Aplica pela máscara: cor, rugosidade e metal substituem; altura (mm) soma."""
        if M is None: z = np.s_[:, :]; M = np.full((s.H, s.W), f, "f4")
        else:
            l, k = np.flatnonzero(M.any(1)), np.flatnonzero(M.any(0))
            if not len(l): return s
            z = np.s_[l[0]:l[-1] + 1, k[0]:k[-1] + 1]; M = M[z] * f
        if c is not None: v = s.cor[z]; v += M[..., None] * (cor(c) - v)
        if rug is not None: v = s.rug[z]; v += M * (rug - v)
        if met is not None: v = s.met[z]; v += M * (met - v)
        if alt is not None: v = s.alt[z]; v += M * alt
        return s
    def n(s, mm, semente, oit=3, estica=(1, 1)): return ruido(s.H, s.W, mm * s.e, semente, oit, estica)
    def varia(s, mm, semente, c=0.0, rug=0.0, alt=0.0, oit=3, estica=(1, 1), M=1.0):
        """Irregularidade: mancha de tamanho `mm` mexendo na cor (fração), na rugosidade e na altura."""
        N = s.n(mm, semente, oit, estica) * M
        if c: s.cor *= (1 + N * c)[..., None]
        if rug: s.rug += N * rug
        if alt: s.alt += N * alt
        return s
    def riscos(s, qt, semente, comp=(.4, 2.5), larg=.012, rug=.1, alt=-.0008, clara=0.0):
        r = np.random.default_rng(semente); L = []
        for _ in range(qt): x, y, a, c = r.uniform(-s.w / 2, s.w / 2), r.uniform(-s.h / 2, s.h / 2), r.uniform(0, TAU), r.uniform(*comp); L.append([(x, y), (x + c / 2 * math.cos(a) + r.normal(0, .05), y + c / 2 * math.sin(a)), (x + c * math.cos(a), y + c * math.sin(a))])
        M = s.linhas(L, larg); s.rug += M * rug; s.alt += M * alt; s.cor *= (1 + M * clara)[..., None]; return s

    def salva(s, nome, forca=1.0, cav=.0, ao=None, q=(86, 88, 82), meia=False, so=("cor", "rel", "mat")):
        """cav: escurece os vãos do próprio relevo (mm de alcance). ao: oclusão assada no Cycles, se já existir."""
        d = lambda a: a.reshape(s.H // s.ss, s.ss, s.W // s.ss, s.ss, *a.shape[2:]).mean((1, 3))
        gx, gy = np.gradient(s.alt, axis=1) * s.e * forca, -np.gradient(s.alt, axis=0) * s.e * forca; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=2, keepdims=True); n = d(n); n /= np.linalg.norm(n, axis=2, keepdims=True)
        oc = s.oc.copy()
        if cav:
            for k in (1, 3): oc *= np.clip(1 - np.clip(borra(s.alt, cav * k * s.e) - s.alt, 0, None) / (cav * k) * 1.6, .25, 1)
        oc = d(oc); c, h, w = d(s.cor), s.H // s.ss, s.W // s.ss
        if ao is not None and os.path.exists(ao):
            A = np.asarray(Image.open(ao).convert("L").resize((w, h), Image.LANCZOS), "f4") / 255; oc = oc * A; c = c * (.45 + .55 * A)[..., None]
        sai = {"cor": c, "rel": n * .5 + .5, "mat": np.stack([oc, d(s.rug), d(s.met)], -1)}
        def grava(t):
            (k, a), ql = t; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1")); arq = os.path.join(SAI, f"{nome}-{k}.webp"); im.save(arq, quality=ql, method=6)
            if meia: im.resize((w // 2, h // 2), Image.LANCZOS).save(arq.replace(".webp", "-p.webp"), quality=ql, method=6)
            return os.path.getsize(arq)
        print(nome, (w, h), sum(_FILA.map(grava, [t for t in zip(sai.items(), q) if t[0][0] in so])) // 1024, "KB", flush=True)


# ---------- placa ----------
def placa(T=2048):
    """Cobre sob a máscara de solda: trilhas roteadas sem cruzar, plano de terra em volta, furos, ilhas e serigrafia."""
    S = Folha(34.2, 34.2, T, "#070b10", .4); r = np.random.default_rng(11)
    esc = 30; N = int(34.2 * esc); ocup = Image.new("L", (N, N)); o = ImageDraw.Draw(ocup); g = lambda x, y: ((x + 17.1) * esc, (17.1 - y) * esc)
    trilhas, furos, ilhas = [], [], []           # (pontos, largura), (x, y, raio, aberto), (x, y, w, h, tipo)
    beira = (miolo.RP + miolo.recorte(np.arange(3600) / 3600 * TAU)).tolist(); dentro = lambda x, y, f=.75: math.hypot(x, y) < beira[int(math.atan2(y, x) / TAU * 3600) % 3600] - f

    def ilha(x, y, w, h, tp="estanho"): ilhas.append((x, y, w, h, tp)); a, b = g(x - w / 2 - .1, y + h / 2 + .1), g(x + w / 2 + .1, y - h / 2 - .1); o.rectangle([*a, *b], fill=255)
    def gira(x, y, a): a = rad(a); return x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
    pads = []
    for c in miolo.SMD:
        e = c["L"] * .24
        for s in (-1, 1): dx, dy = gira(s * (c["L"] / 2 - e / 2 + .05), 0, c["rot"]); w, h = e + .2, c["w"] + .02; w, h = (w, h) if c["rot"] % 180 == 0 else (h, w); ilha(c["x"] + dx, c["y"] + dy, w, h); pads.append((c["x"] + dx, c["y"] + dy, *gira(s, 0, c["rot"]), max(w, h) / 2))
    for x, y, a in miolo.INDUTORES:
        for s in (-1, 1): dx, dy = gira(s * .96, 0, a); ilha(x + dx, y + dy, *((.75, 1.7) if a == 0 else (1.7, .75)))
    pinos = []
    for n, x, y, w, h, t in miolo.CIS:
        if n.startswith("con"):
            k = 15 if n == "con_tela" else 13; p = (w - 1.8) / (k - 1)
            for i in range(k):
                for s in (-1, 1): X = x - (w - 1.8) / 2 + i * p; ilha(X, y + s * (h / 2 + .2), p * .56, .62); pinos.append((X, y + s * (h / 2 + .55), 0, s))
            for s in (-1, 1): ilha(x + s * (w / 2 + .15), y, .55, h * .7)
        elif n.startswith("blind"): ilhas.append((x, y, w + .42, h + .42, "moldura")); a, b = g(x - w / 2 - .35, y + h / 2 + .35), g(x + w / 2 + .35, y - h / 2 - .35); o.rectangle([*a, *b], fill=255)
        elif n == "kp1":
            for a, b in miolo.grade_bga(9.1, 9.1, .62, 3): ilhas.append((x + a, y + b, .3, .3, "bola"))
            for i in range(5):
                for j in range(5): ilhas.append((x + (i - 2) * .92, y + (j - 2) * .92, .66, .66, "termica"))
            a, b = g(x - 4.75, y + 4.75), g(x + 4.75, y - 4.75); o.rectangle([*a, *b], fill=255)
        else: a, b = g(x - w / 2 - .1, y + h / 2 + .1), g(x + w / 2 + .1, y - h / 2 - .1); o.rectangle([*a, *b], fill=255)
        if n not in ("mic", "cristal") and not n.startswith("con"):
            q = .31 if n == "kp1" else .4
            for lado in range(4):
                comp = (w if lado % 2 == 0 else h) - .5; k = int(comp / q)
                for i in range(k + 1): t = (i - k / 2) * q; pinos.append([(x + t, y + h / 2 + .12, 0, 1), (x + w / 2 + .12, y + t, 1, 0), (x + t, y - h / 2 - .12, 0, -1), (x - w / 2 - .12, y + t, -1, 0)][lado])
    for x, y in miolo.COAXIAIS: ilha(x, y, 2.3, 1.2, "ouro"); ilha(x, y, 1.2, 2.3, "ouro")
    for x, y, a in miolo.MOLAS: ilha(x + gira(-.2, 0, a)[0], y + gira(-.2, 0, a)[1], 1.5, 1.5, "ouro")
    for a in miolo.PARAFUSOS: X, Y = g(16 * math.cos(rad(a)), 16 * math.sin(rad(a))); o.ellipse([X - 1.9 * esc, Y - 1.9 * esc, X + 1.9 * esc, Y + 1.9 * esc], fill=255)
    for x, y, w, h in miolo.TEXTOS: a, b = g(x - w / 2, y + h / 2), g(x + w / 2, y - h / 2); o.rectangle([*a, *b], fill=255)

    def livre(pts, l):
        """A trilha cabe se não encosta em cobre nenhum já posto, com 0,1 mm de folga."""
        if not all(dentro(*p) for p in pts): return False
        q = [g(*p) for p in pts]; x0, y0, x1, y1 = (int(min(p[0] for p in q)) - 9, int(min(p[1] for p in q)) - 9, int(max(p[0] for p in q)) + 10, int(max(p[1] for p in q)) + 10); im = Image.new("L", (x1 - x0, y1 - y0)); d = ImageDraw.Draw(im); lp = max(1, int((l + .2) * esc))
        d.line([(a - x0, b - y0) for a, b in q], fill=255, width=lp, joint="curve"); X, Y = q[-1][0] - x0, q[-1][1] - y0; R = .26 * esc; d.ellipse([X - R, Y - R, X + R, Y + R], fill=255)
        return not (np.asarray(im) & np.asarray(ocup.crop((x0, y0, x1, y1)))).any()
    def grava(pts, l, furo=True):
        trilhas.append((pts, l)); o.line([g(*p) for p in pts], fill=255, width=max(1, int((l + .06) * esc)), joint="curve")
        if furo: x, y = pts[-1]; furos.append((x, y, .15, False)); X, Y = g(x, y); R = .2 * esc; o.ellipse([X - R, Y - R, X + R, Y + R], fill=255)
    def rota(x, y, ux, uy, l, longo):
        """Sai reto, dobra 45 graus, segue e termina num furo."""
        for tenta in range(5):
            f = 1 - tenta * .17; a, b, c = r.uniform(.15, .5) * f, r.uniform(.3, longo * .6) * f, r.uniform(.3, longo) * f; s = r.choice((-1, 1)); d = (ux * .707 - uy * .707 * s, uy * .707 + ux * .707 * s); p0 = (x, y); p1 = (x + ux * a, y + uy * a); p2 = (p1[0] + d[0] * b, p1[1] + d[1] * b); p3 = (p2[0] + ux * c, p2[1] + uy * c); pts = [p0, p1, p2, p3]
            if r.random() < .35: e = r.uniform(.4, longo); w = (ux, uy) if r.random() < .3 else (d[0] * .707 - d[1] * .707 * s, d[1] * .707 + d[0] * .707 * s); pts.append((p3[0] + w[0] * e, p3[1] + w[1] * e))
            if livre([(x + ux * .12, y + uy * .12), *pts[1:]], l): grava(pts, l); return True
        return False
    r.shuffle(pinos)
    for x, y, ux, uy in pinos: rota(x, y, ux, uy, .1, 3.4)
    for x, y, ux, uy, m in pads:
        if r.random() < .8: rota(x + ux * (m * .4 + .14), y + uy * (m * .4 + .14), ux, uy, r.choice((.1, .12, .2)), 1.6)
    for vez in range(5200):                                            # trilhas soltas até a placa encher
        t, q = r.uniform(0, TAU), 16.4 * math.sqrt(r.random()); a = int(r.integers(0, 4)) * TAU / 4; rota(q * math.cos(t), q * math.sin(t), math.cos(a), math.sin(a), r.choice((.1, .1, .14, .24)), (4.2, 2.4, 1.3, .7)[vez % 4])
        if len(trilhas) > 1500: break
    for x in np.arange(-16.4, 16.5, .56):                             # costura do plano de terra
        for y in np.arange(-16.4, 16.5, .56):
            X, Y = g(x, y); q = int(.23 * esc)
            if dentro(x, y, .9) and not np.asarray(ocup.crop((int(X) - q, int(Y) - q, int(X) + q, int(Y) + q))).any(): furos.append((x, y, .15, r.random() < .06))
    borda = [(((miolo.RP + miolo.recorte(np.array([a]))[0] - .42) * math.cos(a)), (miolo.RP + miolo.recorte(np.array([a]))[0] - .42) * math.sin(a)) for a in np.linspace(0, TAU, 150, endpoint=False)]
    print("trilhas", len(trilhas), "furos", len(furos), flush=True)

    # do cobre para cima
    largs = sorted({l for _, l in trilhas}); tri = lambda ex: S.m(lambda d: [S._linha(d, p, l + ex) for p, l in trilhas] and [S._circ(d, x, y, R + .06 + ex / 2) for x, y, R, _ in furos if ex == 0 or True])
    ilh = lambda ex, tps: S.m(lambda d: [S._ret(d, x, y, w + ex, h + ex, .06 if tp not in ("bola",) else w) if tp != "moldura" else (S._ret(d, x, y, w + ex, h + ex, .6), S._ret(d, x, y, w - .8 - ex, h - .8 - ex, .4, 0)) for x, y, w, h, tp in ilhas if tp in tps])
    TODAS = ("estanho", "ouro", "bola", "termica", "moldura")
    t0, t1, i1 = tri(0), tri(.2), ilh(.22, TODAS); xs = np.stack(np.meshgrid(np.arange(S.W), np.arange(S.H)), 0).astype("f4"); X, Y = xs[0] / S.e - 17.1, 17.1 - xs[1] / S.e; del xs
    ang = np.arctan2(Y, X); fora = np.hypot(X, Y) - (miolo.RP + miolo.recorte(ang.ravel()).reshape(ang.shape)); terra = np.clip(1 - np.maximum(t1, i1), 0, 1) * (fora < -.22); cobre = np.maximum(terra, t0).astype("f4")
    S.tinta(cobre, "#111d2b", .34, 0, None); S.alt += borra(cobre, .018 * S.e) * .032
    S.varia(.09, 1, rug=.018, alt=.0006, oit=2).varia(3.2, 2, c=.05, rug=.03).varia(.5, 3, c=.015, rug=.02)
    fv = lambda R, q: S.m(lambda d: [S._circ(d, x, y, R) for x, y, _, ab in furos if q is None or ab == q])
    S.tinta(fv(.145, False), "#192a3d", .3, 0, .012); S.tinta(borra(fv(.075, False), .015 * S.e), "#080d14", .5, 0, -.05)
    S.tinta(fv(.19, True), "#e6c07c", .3, 1, -.008); S.tinta(fv(.085, True), "#07090c", .8, 0, -.12)
    # aberturas da máscara: a ilha fica mais baixa e brilha
    for tp, c, rg in (("estanho", "#c6c8c8", .33), ("moldura", "#c3c6c7", .3), ("ouro", "#ebc887", .27), ("bola", "#ebc887", .26), ("termica", "#ebc887", .28)):
        M0, M1 = ilh(.1, (tp,)), ilh(0, (tp,)); S.tinta(M0, "#1d1c16", .6, 0, -.028); S.tinta(M1, c, rg, 1, .012)
        if tp in ("estanho", "moldura"): S.alt += borra(M1, .06 * S.e) * M1 * .05; S.varia(.12, 21, rug=.05, alt=.004, M=M1)
    for a in miolo.PARAFUSOS:                                        # terra do parafuso, com a marca do aperto
        x, y = 16 * math.cos(rad(a)), 16 * math.sin(rad(a)); M = S.circ(x, y, 1.62); S.tinta(M, "#ebc887", .3, 1, -.02); d = np.hypot(X - x, Y - y); S.rug += M * np.clip(np.sin(d * 60) * .5 + .5, 0, 1) * (np.abs(d - 1.05) < .3) * .22
        for k in range(10): q = TAU * k / 10; S.tinta(S.circ(x + 1.36 * math.cos(q), y + 1.36 * math.sin(q), .1), "#0b0d10", .7, 0, -.1)
    # faixas de terra à vista na borda, onde a placa toca a caixa
    for a0, a1 in ((92, 126), (152, 188), (262, 306), (334, 356)):
        q = (ang % TAU >= rad(a0)) & (ang % TAU <= rad(a1)); M = borra((q & (fora < -.12) & (fora > -.6)).astype("f4"), .01 * S.e); S.tinta(M, "#ebc887", .3, 1, -.02)
    S.tinta(S.m(lambda d: [S._circ(d, x, y, .12) for x, y in borda[::2]]), "#0c1017", .6, 0, -.08)
    # serigrafia
    b = "#cfd4d6"; tx = lambda *a, **k: S.tinta(S.txt(*a, **k), b, .75, 0, .012, .92)
    tx(-5.4, -4.05, "KRONOPRO", .6, NEGRITO); tx(-5.4, -4.8, "KP-MLB-43 REV C  2649", .38)
    tx(3.2, -9.58, "KAIRO", .48, NEGRITO); tx(3.2, -10.2, "SN 0412-7731", .32, MONO); S.tinta(S.matriz(6.95, -9.9, .95, 14, 4), b, .75, 0, .01, .85)
    for t, x, y in (("J2", -3.3, 11.9), ("J4", -3.1, -13.3)): tx(x, y, t, .4)
    L = 4.95; x, y = -2.2, 2.4; S.tinta(S.linhas([[(x + sx * L, y + sy * (L - .8)), (x + sx * L, y + sy * L), (x + sx * (L - .8), y + sy * L)] for sx in (-1, 1) for sy in (-1, 1)], .09), b, .75, 0, .012, .9); S.tinta(S.circ(x - 5.25, y + 4.6, .15), b, .75, 0, .012)
    M = S.m(lambda d: [S._circ(d, *p, .42) for p in ((-14.6, -1.2), (10.9, -12.2), (3.6, 15.4))]); S.tinta(M, "#0d1622", .5, 0, -.02); S.tinta(S.m(lambda d: [S._circ(d, *p, .22) for p in ((-14.6, -1.2), (10.9, -12.2), (3.6, 15.4))]), "#ebc887", .28, 1)
    S.riscos(60, 5, rug=.06, alt=-.0006); S.rug += np.clip(S.n(1.4, 9), 0, 2) * .02
    S.salva("placa", 1.0, .05, os.path.join(AQUI, "telas", "placa-ao.png"), meia=True)


# ---------- atlas de peças ----------
def pecas(T=2048):
    A = miolo.ATLAS; S = Folha(A, A, T, "#17181a", .55)
    def J(n, sobra=.24): x, y, w, h = miolo.REG[n]; return S.janela(x - A / 2, A / 2 - y, w + sobra, h + sobra)
    LASER = "#8d9296"

    def resina(j, sem, tom_="#18191b"): j.tinta(None, tom_, .56, 0); j.varia(.035, sem, c=.05, rug=.03, alt=.0022, oit=2).varia(1.6, sem + 1, c=.03, rug=.02); return j
    def laser(j, M, c=LASER, f=.86): return j.tinta(M, c, .74, 0, -.006, f)

    # processador
    j = resina(J("kp1"), 31, "#141517"); laser(j, j.txt(-4.05, 2.35, "KP1", 2.35, NEGRITO), "#a4a9ad"); laser(j, j.txt(-3.98, 3.98, "KRONOPRO", .58, NEGRITO, esp=.06)); laser(j, j.txt(-3.98, .52, "NÚCLEO NEURAL", .48)); laser(j, j.txt(-3.98, -2.4, "KN26A8-412", .5, MONO)); laser(j, j.txt(-3.98, -3.1, "2649  1K7F03.2", .5, MONO)); laser(j, j.txt(-3.98, -3.8, "LOTE K1-0412", .38))
    laser(j, j.matriz(3.05, -3.05, 1.7, 18, 9)); j.tinta(j.circ(3.75, 3.75, .3, .03), "#101113", .3, 0, -.05)
    for i in range(3):                                               # os três ponteiros da marca, gravados
        x, y, a = -3.5 + i * 1.2, -.9, (-.9, .5, 2.4)[i]; laser(j, j.anel(x, y, .46, .37)); laser(j, j.linhas([[(x, y), (x + math.sin(a) * .34, y + math.cos(a) * .34)]], .1))
    j.tinta(j.anel(.6, -.2, 1.25, 1.19, .01), None, .5, None, -.004); j.riscos(16, 3, (.5, 2), rug=.08, clara=.1)
    j = resina(J("memoria"), 41); laser(j, j.txt(-2.7, 1.55, "KRONOPRO", .5, NEGRITO)); laser(j, j.txt(-2.7, .75, "KM4G08-A2", .46, MONO)); laser(j, j.txt(-2.7, .05, "2648 K1", .46, MONO)); laser(j, j.txt(-2.7, -1.75, "4 GB", .62, NEGRITO)); laser(j, j.matriz(2.1, -1.5, 1.1, 12, 7)); j.tinta(j.circ(2.55, 1.95, .2, .02), "#101113", .3, 0, -.04)
    # silício exposto: espelho escuro com linhas de corte
    def silicio(n, t, sem, c="#555a68", rot=False):
        j = J(n); j.tinta(None, c, .16, .92); j.varia(2.2, sem, c=.08, rug=.02); w, h = miolo.REG[n][2:]
        for i in range(4): j.tinta(j.ret((-.25 + .5 * (i % 2)) * w * .86, (-.25 + .5 * (i // 2)) * h * .86, w * .4, h * .4), None, .2, None, .0003, .5)
        for k, l in enumerate(t): j.tinta(j.txt(-w / 2 + .28, h / 2 - .5 - k * .52, l, .34, MONO), "#a9adb4", .6, .3, 0, .9)
        j.tinta(j.circ(w / 2 - .32, h / 2 - .32, .1), "#c9ccd2", .6, .3); j.riscos(8, sem, (.3, 1), rug=.12)
    silicio("energia", ["KP-PM3", "2647A", "S7 K1"], 51, "#4b5063"); silicio("radio", ["BT54", "26K"], 52); silicio("logica", ["L7", "K2"], 53, "#5c5a63"); silicio("driver", ["KD-OLED 466", ], 54, "#4d5262")
    # tampas de blindagem
    for n, sem in (("blindado1", 61), ("blindado2", 63)):
        j = J(n); w, h = miolo.REG[n][2:]; j.tinta(None, "#bdbeba", .36, 1); j.varia(.05, sem, rug=.03, alt=.00022, c=.025, estica=(30, 1)).varia(2.4, sem + 1, c=.03, rug=.03, alt=.0035, oit=2).varia(.16, sem + 2, rug=.015, alt=.0004); j.riscos(34, sem, (.6, 3), rug=.12, clara=.06)
        M = 1 - j.ret(0, 0, w - .7, h - .7, .3, .09); j.alt += M * -.02
        if n == "blindado1":
            for i in range(6): j.tinta(j.circ(-2.6 + i * .62, 1.95, .17, .01), "#08090a", .8, 0, -.12)
            for t, x, y, a, f in (("KP-RF43", -3.1, .9, .62, NEGRITO), ("BLUETOOTH  WI-FI  GPS", -3.1, .05, .36, DIN), ("26491177K", -3.1, -2.0, .42, MONO)): j.tinta(j.txt(x, y, t, a, f), "#4a4b4a", .7, .35, -.003, .95)
            j.tinta(j.matriz(2.35, -1.6, 1.35, 14, 12), "#4a4b4a", .7, .35, -.003, .95)
        else:                                                        # etiqueta de papel com código
            e = j.ret(-.7, .1, 5.7, 3.5, .12); j.tinta(j.ret(-.7, .1, 5.86, 3.66, .12, .05), None, None, None, .03); j.tinta(e, "#d9dad4", .72, 0, .03); j.varia(.06, 66, c=.012, alt=.0012, M=e)
            P = lambda M: j.tinta(M, "#1c1d1f", .6, 0, 0, .94); P(j.txt(-3.3, 1.42, "KAIRO  43", .46, NEGRITO)); P(j.txt(-3.3, .82, "SN KP43 2649 00127", .26, MONO)); P(j.txt(-3.3, -1.32, "LOTE 0412  BR", .32, MONO)); P(j.matriz(1.3, .72, 1.35, 16, 21)); q = np.random.default_rng(8); x, L = -3.3, []
            while x < 1.9: l = q.choice((.05, .05, .1, .15)); L.append((x + l / 2, l)); x += l + q.choice((.05, .1))
            P(j.m(lambda d: [j._ret(d, a, -.42, b, .92) for a, b in L]) * (1 - j.ret(1.3, .72, 1.6, 1.6)))
    # componentes pequenos
    for i, c in enumerate(("#a98a66", "#8f7355", "#b39a7a", "#7b6550")): j = J(f"cer{i}", .3); j.tinta(None, c, .5, 0); j.varia(.045, 70 + i, c=.07, rug=.05, alt=.0016).varia(.4, 75 + i, c=.05)
    for i, t in enumerate(("103", "472", "01C")): j = J(f"res{i}", .3); j.tinta(None, "#dcdad2", .5, 0); j.tinta(j.ret(0, 0, 1.0, .42, .03, .01), "#0f1012", .22, 0, .012); j.tinta(j.txt(0, 0, t, .25, DIN, "mm"), "#d5d6d4", .5, 0, .002)
    j = J("indutor"); j.tinta(None, "#343539", .5, .35); j.varia(.05, 81, c=.16, rug=.09, alt=.0045, oit=2); j.tinta(j.txt(0, 0, "1R0", .62, DIN, "mm"), "#a3a5a6", .7, 0, 0, .8)
    j = J("cristal"); j.tinta(None, "#d8ad60", .3, 1); j.tinta(j.ret(0, 0, 1.76, 1.36, .16, .012), "#c9c8c2", .24, 1, .03); j.varia(.05, 83, rug=.04, c=.02, estica=(1, 14)); [j.tinta(j.txt(-.72, .2 - k * .4, t, .28, MONO), "#7a7974", .6, .6, -.002) for k, t in enumerate(("T320K", "26C4"))]
    j = J("mic"); j.tinta(None, "#c9c3b2", .3, 1); j.varia(.05, 85, rug=.05, c=.03, alt=.0008, estica=(20, 1)).varia(1, 86, alt=.004, rug=.03); j.tinta(j.circ(.75, 0, .3, .012), "#060607", .9, 0, -.2); j.tinta(j.anel(.75, 0, .42, .33, .01), None, None, None, .012); [j.tinta(j.txt(-1.2, .42 - k * .55, t, .36, MONO), "#77746a", .62, .6, -.002) for k, t in enumerate(("KM15", "2646"))]
    # tons puros, com a irregularidade de cada material
    def tom(n, c, rug, met, *v): j = J(n, .28); j.tinta(None, c, rug, met); [j.varia(**k) for k in v]
    tom("estanho", "#c9cbcb", .42, 1, dict(mm=.12, semente=91, rug=.07, c=.04, alt=.006)); tom("solda", "#d2d4d4", .28, 1, dict(mm=.25, semente=92, rug=.05, c=.03, alt=.006)); tom("ouro", "#efcf8f", .27, 1, dict(mm=.1, semente=93, rug=.05, c=.03, alt=.0012))
    tom("plastico", "#17181a", .5, 0, dict(mm=.04, semente=94, rug=.05, c=.06, alt=.002)); tom("aluminaa", "#dedcd4", .55, 0, dict(mm=.05, semente=95, c=.03, alt=.0015)); tom("ceramicab", "#e9e7df", .4, 0, dict(mm=.05, semente=96, c=.015, alt=.001)); tom("silicio", "#33353d", .3, .8, dict(mm=.03, semente=97, rug=.06, c=.08, estica=(12, 1)))
    tom("mascara", "#101c2b", .36, 0, dict(mm=.3, semente=98, rug=.03, c=.04)); tom("latao", "#dcbd82", .3, 1, dict(mm=.05, semente=99, rug=.05, c=.03)); tom("inox", "#c0c3c4", .27, 1, dict(mm=.04, semente=100, rug=.05, c=.02, alt=.0006)); tom("espuma", "#1c1d1f", .95, 0, dict(mm=.05, semente=101, c=.25, alt=.012)); tom("interposer", "#1d2a22", .4, 0, dict(mm=.1, semente=102, c=.05)); tom("preto", "#0c0d0e", .55, 0, dict(mm=.1, semente=103, c=.05)); tom("trava", "#1f4fa8", .55, 0, dict(mm=.12, semente=104, c=.12, rug=.08, alt=.01))
    j = J("trava", .28); j.tinta(None, "#a9abaa", .35, 1)
    j = J("camadas", .28); v = (np.arange(j.H) / j.e) % 1                                   # borda da placa: fibra e cobre em camadas
    j.cor[:] = cor("#5d5637") * (1 + .1 * j.n(.05, 105, 2, (14, 1)))[..., None]; j.rug[:] = .7; j.tinta(j.m(lambda d: [j._ret(d, 0, y, 1.4, .035) for y in np.linspace(-.36, .36, 7)]), "#b9774a", .45, .8)
    # circuito de proteção da bateria, sob fita âmbar
    j = J("pcm"); j.tinta(None, "#0e1620", .4); j.tinta(j.m(lambda d: [j._ret(d, x, 0, w, 1.3, .1) for x, w in ((-7.6, 2.6), (7.4, 2.8))]), "#c5c3b8", .35, 1, .1); [j.tinta(j.circ(x, y, .13), "#8f8d84", .4, 1, -.05) for x in (-8.2, -7.6, -7.0, 6.8, 7.4, 8.0) for y in (-.3, .3)]
    j.tinta(j.m(lambda d: [j._ret(d, x, 0, w, 1.1, .05) for x, w in ((-3.8, 2.2), (-.8, 1.5), (4.0, 1.4))]), "#1a1b1d", .5, 0, .22); j.tinta(j.m(lambda d: [j._ret(d, x, y, .5, .3) for x in (-5.6, 1.0, 1.9, 2.7) for y in (-.5, .1, .6)]), "#a08261", .5, 0, .16); a = j.alt.copy(); j.alt[:] = borra(a, .17 * j.e) * .8   # a fita alisa o que cobre
    f = cor("#c98420"); j.cor[:] = j.cor * f * .85 + f * .46; j.met *= .35; j.rug[:] = .2; j.varia(.7, 111, alt=.007, rug=.03, estica=(5, 1)); j.tinta(j.ret(0, 0, 19.2, 2.1, .1, .015), None, None, None, .01); [j.tinta(j.circ(x, y, .1, .03), None, None, None, .02) for x, y in ((-5, .7), (2.6, -.8), (5.7, .5))]
    j = J("plugue"); resina(j, 113, "#1b1c1f"); j.tinta(j.m(lambda d: [j._ret(d, x, y, .16, .42, .04) for x in np.linspace(-1.9, 1.9, 11) for y in (-.45, .45)]), "#e0b465", .26, 1, .02); j.tinta(j.ret(0, 0, 4.3, .18, .05), "#0d0e10", .5, 0, -.05)
    motor_(J("motor")); som_(J("som")); sensores_(J("sensores"), J("fotodiodo"), J("led"), J("ledc"))
    S.salva("pecas", 1.0, .04, None, meia=True)


def motor_(j):
    """Inox estampado, com pontos de solda a laser em toda a volta e a oxidação que eles deixam."""
    j.tinta(None, "#bcbebe", .34, 1); j.varia(.045, 121, rug=.03, c=.03, alt=.00022, estica=(1, 40)).varia(1.8, 122, c=.03, rug=.025, alt=.002); corpo = j.ret(0, 0, 4.3, 11.0, .8); j.tinta(1 - corpo, "#a9abab", .32, 1)
    w, h = 4.3 - .62, 11.0 - .62; pts = [(-w / 2, y) for y in np.arange(-h / 2 + .5, h / 2 - .3, .92)] + [(w / 2, y) for y in np.arange(-h / 2 + .5, h / 2 - .3, .92)] + [(x, s * h / 2) for x in (-1.0, 0, 1.0) for s in (-1, 1)]
    for R, c, f in ((.36, "#8d7a5a", .35), (.27, "#5d6a86", .45), (.19, "#9a9c9c", 1)): j.tinta(j.m(lambda d: [j._circ(d, x, y, R) for x, y in pts], .03), c, None, None, None, f)
    M = j.m(lambda d: [j._circ(d, x, y, .16) for x, y in pts], .02); j.tinta(M, None, .2, 1, .012); j.tinta(j.m(lambda d: [j._circ(d, x, y, .06) for x, y in pts], .02), None, .4, None, -.02)
    g = lambda M: j.tinta(M, "#424343", .7, .35, -.003, .95)
    im = Image.new("L", (j.H, j.W)); k = object.__new__(Folha); k.w, k.h, k.e, k.W, k.H = j.h, j.w, j.e, j.H, j.W; vira = lambda M: np.rot90(M)[:j.H, :j.W]   # a gravação corre no comprimento
    for t, x, y, a, ft in (("KRONOPRO", -4.2, .72, .62, NEGRITO), ("KH-13 HÁPTICO", -4.2, -.1, .44, DIN), ("26490377 L2", -4.2, -.8, .4, MONO)): g(vira(k.m(lambda d: k._txt(d, x, y, t, a, ft))))
    g(vira(k.matriz(1.5, -.1, 1.5, 14, 33))); j.tinta(j.m(lambda d: [j._ret(d, x, 4.7, .95, 1.0, .1) for x in (-.55, .55)]), "#1c1712", .5, 0, .02); j.riscos(26, 6, (.5, 2.4), rug=.12, clara=.05)


def som_(j):
    """Moldura injetada com tela de aço trançada."""
    j.tinta(None, "#17181a", .5, 0); j.varia(.05, 131, c=.06, rug=.05, alt=.0035, oit=2); y, x = np.mgrid[0:j.H, 0:j.W].astype("f4") / j.e; p = .17; a, b = np.sin(x / p * math.pi), np.sin(y / p * math.pi)
    fx, fy = np.sqrt(np.clip(1 - (((x / p) % 1 - .5) / .33) ** 2, 0, 1)), np.sqrt(np.clip(1 - (((y / p) % 1 - .5) / .33) ** 2, 0, 1)); cx, cy = np.floor(x / p), np.floor(y / p); xad = np.where((cx + cy) % 2 == 0, 1, -1)
    ondx, ondy = fx * (.6 + .4 * np.cos((y / p % 1 - .5) * math.pi) * xad), fy * (.6 - .4 * np.cos((x / p % 1 - .5) * math.pi) * xad); T = np.maximum(ondx, ondy).astype("f4"); cheio = np.clip(T * 4, 0, 1); M = j.ret(0, 0, 2.7, 10.0, 1.2)
    j.tinta(M, "#050506", .9, 0, -.05); j.tinta(M * cheio, "#a2a6a9", .3, 1); j.alt += M * T * .06; j.cor *= (1 - M * (1 - np.clip(T, 0, 1)) * .75)[..., None]; j.tinta(j.m(lambda d: (j._ret(d, 0, 0, 3.0, 10.3, 1.35), j._ret(d, 0, 0, 2.66, 9.96, 1.18, 0)), .015), "#26282b", .42, 0, .03)
    b = lambda M: j.tinta(M, "#a9adb0", .7, 0, .003, .85); b(j.txt(0, 5.95, "KS-43", .34, MONO, "mm")); b(j.matriz(0, -6.0, .8, 12, 44))


def sensores_(j, fd, l1, l2):
    """A face que olha para o pulso: placa preta, leitores de silício e luzes em cavidades brancas."""
    j.tinta(None, "#0b1016", .42); r = np.random.default_rng(17); L = []
    for _ in range(230): a, q = r.uniform(0, TAU), r.uniform(4.2, 8.9); x, y = q * math.cos(a), q * math.sin(a); d, c = int(r.integers(0, 8)) * TAU / 8, r.uniform(.5, 2.0); L.append([(x, y), (x + math.cos(d) * c, y + math.sin(d) * c)])
    M = j.linhas(L, .11); j.tinta(M, "#142030", .34, 0, .012); j.tinta(j.m(lambda d: [j._circ(d, *p[1], .13) for p in L]), "#1a2a3c", .3, 0, .015); j.tinta(j.m(lambda d: [j._circ(d, *p[1], .06) for p in L[::3]]), "#d9ad62", .3, 1)
    for g in range(4): j.tinta(j.m(lambda d: [j._circ(d, 8.4 * math.cos(rad(90 * g + k)), 8.4 * math.sin(rad(90 * g + k)), .3) for k in (-7, 0, 7)]), "#deb266", .26, 1, .004)
    j.varia(.1, 141, rug=.03, alt=.0008); j.tinta(j.anel(0, 0, 10.2, 9.55), "#121418", .5, 0)
    # leitor: silício quase preto, anel de guarda e fios de ouro
    fd.tinta(None, "#0b0f1c", .1, .2); fd.varia(1.8, 145, c=.12, rug=.01); fd.tinta(fd.m(lambda d: (fd._ret(d, 0, 0, 3.2, 3.2, .1), fd._ret(d, 0, 0, 3.02, 3.02, .08, 0))), "#8f8468", .3, 1, .002); fd.tinta(fd.m(lambda d: (fd._ret(d, 0, 0, 2.86, 2.86, .1), fd._ret(d, 0, 0, 2.8, 2.8, .08, 0))), "#46506e", .3, .8)
    fd.tinta(fd.m(lambda d: [fd._ret(d, x, -1.28, .34, .26, .03) for x in (-1.1, 1.1)]), "#e4bb72", .24, 1, .004); fd.tinta(fd.linhas([[(-1.1, -1.28), (-1.25, -1.7)], [(1.1, -1.28), (1.25, -1.7)]], .05, .008), "#f0cb84", .2, 1, .03)
    # luz: cerâmica branca, cavidade espelhada e os diodos no fundo
    for k, lado in ((l1, 2.6), (l2, 3.6)):
        k.tinta(None, "#e8e6de", .42, 0); k.varia(.05, 151, c=.012, alt=.0012); M = k.ret(0, 0, lado - .84, lado - .84, .2, .012); k.tinta(M, "#d8c08a", .3, .9); k.tinta(k.m(lambda d: (k._ret(d, 0, 0, .1, lado - .9), k._ret(d, 0, 0, lado - .9, .1))), "#5a4f38", .6, 0, -.02)
        k.tinta(k.linhas([[(-.1, .1), (.35, .35)], [(.1, -.1), (-.4, -.3)], [(.05, .15), (-.35, .5)]], .04, .006), "#f0cb84", .2, 1, .02); k.tinta(k.circ(-lado / 2 + .3, lado / 2 - .3, .09), "#3f7a55", .5, 0)


# ---------- bateria ----------
def bateria(T=1024):
    """Bolsa de alumínio laminado com película preta colada por cima: borda prateada amassada, rótulo impresso e bolhas de cola."""
    S = Folha(20.6, 22.1, T, "#b9bcbe", .28, 1); S.varia(1.1, 161, alt=.012, rug=.05, c=.03, oit=4).varia(.12, 162, rug=.03, alt=.001)
    e = S.ret(0, .1, 18.5, 20.1, .5); S.tinta(S.ret(0, .1, 18.62, 20.22, .5, .05), None, None, None, .045); S.alt *= 1 - e * .8; S.tinta(e, "#131416", .44, 0)
    # a película acompanha o que está embaixo: ondulação larga, rugas perto das bordas e bolhas
    S.varia(5.0, 163, alt=.05, oit=2, M=e).varia(.03, 164, c=.05, rug=.03, alt=.0008, oit=1, M=e).varia(2.4, 165, rug=.035, c=.05, M=e); b = e * (1 - S.ret(0, .1, 15.5, 17, 1.5, 1.0)); S.varia(1.3, 166, alt=.022, oit=2, estica=(1, 2.2), M=b)
    r = np.random.default_rng(23); [S.tinta(S.circ(x, y, q, q * .45), None, None, None, .018) for x, y, q in [(r.uniform(-8, 8), r.uniform(-9, 9), r.uniform(.14, .4)) for _ in range(9)]]
    c = "#c6cacc"; t = lambda x, y, s, a, f=DIN, op=.93, anc="lm": S.tinta(S.txt(x, y, s, a, f, anc), c, .6, 0, .004, op)
    t(-8.3, 8.3, "KRONOPRO", 1.05, NEGRITO); t(-8.3, 6.95, "Bateria recarregável de íon de lítio polímero", .56); t(-8.3, 6.15, "Modelo KB-43412", .56)
    t(-8.45, 3.55, "412", 3.3, NEGRITO, .96); t(-1.55, 2.55, "mAh", 1.25, NEGRITO); t(3.4, 4.35, "3,87 V nominal", .5); t(3.4, 3.45, "4,45 V máximo", .5); t(3.4, 2.55, "1,59 Wh", .5)
    S.tinta(S.ret(0, .75, 16.6, .06), c, .6, 0, .004, .7)
    for i, s in enumerate(("ATENÇÃO: não perfure, amasse, aqueça acima de 60 °C", "nem jogue no fogo. Não abra o conjunto. Troca somente", "em assistência treinada. Descarte em posto de coleta.")): t(-8.3, -.1 - i * .76, s, .45)
    t(-8.3, -8.45, "SN KB43412-2649-0077315", .46, MONO); t(-8.3, -7.75, "2026-12   LOTE K1", .46, MONO)
    P = lambda M, f=.93: S.tinta(M, c, .6, 0, .004, f); P(S.matriz(6.75, -7.05, 3.0, 20, 55))
    # ícones: lixeira riscada, reciclagem e polaridade
    x, y = -7.4, -5.1; P(S.m(lambda d: (S._ret(d, x, y, 1.15, 1.35, .12), S._ret(d, x, y, .95, 1.15, .08, 0), S._ret(d, x, y + .86, 1.5, .14, .05), S._ret(d, x, y + 1.02, .5, .18, .05)))); P(S.linhas([[(x - .95, y - .95), (x + .95, y + 1.15)], [(x - .95, y + 1.15), (x + .95, y - .95)]], .11)); P(S.ret(x, y - 1.15, 1.4, .17))
    x = -4.3
    for k in range(3): a = rad(90 + 120 * k); q = [(x + .95 * math.cos(a + d) * f, y + .1 + .95 * math.sin(a + d) * f) for d, f in ((-.75, .98), (0, 1.0), (.42, .78))]; P(S.linhas([q], .17)); u = q[-1]; P(S.m(lambda d: d.polygon([S.P(u[0] + .32 * math.cos(a + 2.1 + z), u[1] + .32 * math.sin(a + 2.1 + z)) for z in (0, 2.1, 4.2)], fill=255)))
    t(x, y - 1.35, "Li-ion", .42, DIN, .93, "mm"); x = -1.2; P(S.linhas([[(x - .5, y + .4), (x + .5, y + .4)], [(x, y - .1), (x, y + .9)], [(x + 1.3, y + .4), (x + 2.3, y + .4)]], .15)); P(S.m(lambda d: (S._ret(d, x + .9, y + .4, 3.6, 1.9, .3), S._ret(d, x + .9, y + .4, 3.4, 1.7, .22, 0))))
    # aba de puxar e dobra do rótulo
    S.tinta(S.ret(0, -9.75, 5.2, 1.0, .2, .02), "#0e0f10", .34, 0, .05); S.tinta(S.txt(0, -9.75, "PUXE", .42, DIN, "mm"), "#e2622f", .5, 0, 0, .95); S.riscos(70, 24, (.6, 4), .02, .09, -.001, .12)
    S.salva("bateria", 1.0, .25, meia=True)


# ---------- chassi ----------
def chassi(T=1024):
    """Alumínio anodizado escuro. Metade de cima, a frente: marca de fresa, grafite e o adesivo que segura a bateria. Metade de baixo, o verso, onde a bobina se deita."""
    Z = Folha(36.8, 73.6, T, "#3a3d42", .4, .9); S, B = Z.janela(0, 18.4, 36.8, 36.8), Z.janela(0, -18.4, 36.8, 36.8); y, x = np.mgrid[0:S.H, 0:S.W].astype("f4"); x, y = x / S.e - 18.4, 18.4 - y / S.e; d, q = np.hypot(x, y), np.hypot(x + 2.0, y + 31)
    S.alt += np.where(d < 17.2, np.sin(q * 30) * .0012 + np.sin(q * 2.42) * .0016, np.sin(d * 34) * .0009); S.rug += np.sin(q * 30) * .03; B.alt += np.sin(d * 30) * .0011 + np.sin(d * 2.1) * .0014; B.rug += np.sin(d * 30) * .03
    Z.varia(.05, 171, rug=.03, c=.03, alt=.0008).varia(4, 172, c=.05, rug=.03)
    g = S.ret(0, 0, 19.4, 23.4, 1.2); S.tinta(S.ret(0, 0, 19.5, 23.5, 1.2, .04), None, None, None, .03); S.tinta(g, "#232528", .36, .35); S.varia(1.4, 173, alt=.007, rug=.05, c=.05, M=g)                                  # grafite
    for X in (-5.6, 5.6):                                             # adesivo de soltar puxando
        a = S.ret(X, -.4, 5.0, 19.0, .5); S.tinta(S.ret(X, -.4, 5.05, 19.05, .5, .03), None, None, None, .06); S.tinta(a, "#8f9290", .5, 0, 0, .85); S.varia(.8, 175, alt=.008, rug=.09, c=.04, estica=(1, 3), M=a); S.tinta(S.ret(X, -10.6, 2.6, 1.9, .5), "#141517", .4, 0, .04)
    k = lambda f, t, X, Y, a: f.tinta(f.txt(X, Y, t, a, MONO, "mm"), "#8b8f93", .6, .4, -.004, .9)
    k(S, "KP43-CH", 0, 4.4, .62); k(S, "AL 6061", 0, 3.4, .62); k(S, "2649", 0, 2.4, .62); S.tinta(S.matriz(0, -1.2, 2.2, 16, 71), "#8b8f93", .6, .4, -.004, .9)
    B.tinta(B.anel(0, 0, 15.9, 5.9, .02), "#2a2c30", .5, .5, -.05); k(B, "KP43-CH", 0, 1.3, .8); k(B, "2649  LOTE K1", 0, .1, .6); B.tinta(B.matriz(0, -2.4, 2.2, 16, 72), "#8b8f93", .6, .4, -.004, .9)
    Z.riscos(90, 7, (.8, 4), .02, .1, -.001, .1); Z.salva("chassi", 1.0, .1, meia=True)


def bobina(T=1024):
    """Manta de ferrite nanocristalina, trincada de propósito e coberta por filme."""
    S = Folha(34, 34, T, "#26272a", .3, .25); r = np.random.default_rng(31); p = r.uniform(-17, 17, (900, 2)); y, x = np.mgrid[0:S.H:4, 0:S.W:4].astype("f4"); x, y = x / S.e - 17, 17 - y / S.e; a = np.full(x.shape, 9e9, "f4"); b = a.copy(); quem = np.zeros(x.shape, int)
    for i, (X, Y) in enumerate(p): q = (x - X) ** 2 + (y - Y) ** 2; m = q < a; b = np.where(m, a, np.minimum(b, q)); quem = np.where(m, i, quem); a = np.where(m, q, a)
    gr = lambda a: np.asarray(Image.fromarray(a.astype("f4"), "F").resize((S.W, S.H), Image.BICUBIC)); t = gr(np.sqrt(b) - np.sqrt(a)); trinca = np.clip(1 - t / .07, 0, 1); inc = r.normal(0, .0045, (900, 2)); S.alt += gr(inc[quem, 0] * (x - p[quem, 0]) + inc[quem, 1] * (y - p[quem, 1])); S.cor *= gr(1 + r.normal(0, .07, 900)[quem])[..., None]
    S.tinta(trinca, "#141517", .5, .1, -.006); S.varia(.05, 181, rug=.03, c=.03).varia(3, 182, alt=.01, rug=.03); S.riscos(40, 9, (.6, 3), .02, .1)
    S.salva("bobina", 1.0, .1, meia=True)


# ---------- fundo ----------
def fundo(T=1536, nome="fundo", marca="KRONOPRO KAIRO", serie=" · SN KP43 2649 00127"):
    """Cerâmica polida com gravação a laser fosca. Lido por trás: o desenho sai espelhado."""
    S = Folha(43, 43, T, "#0c0d10", .1); y, x = np.mgrid[0:S.H, 0:S.W].astype("f4"); d = np.hypot(x / S.e - 21.5, 21.5 - y / S.e); S.varia(3, 191, rug=.012, c=.05); im = Image.new("L", (S.W, S.H))
    def arco(t, raio, meio, alto, fonte=DIN, esp=.12):
        ft = ImageFont.truetype(fonte, int(alto * 1.39 * S.e)); L = [ft.getlength(c) / S.e + esp for c in t]; a = meio - math.degrees(sum(L) / raio) / 2
        for ch, l in zip(t, L):
            a += math.degrees(l / raio) / 2; q = int(alto * 2.4 * S.e); g = Image.new("L", (q, q)); ImageDraw.Draw(g).text((q / 2, q / 2 + alto * .5 * S.e), ch, font=ft, fill=255, anchor="ms"); g = g.rotate(-a, resample=Image.BICUBIC); X, Y = S.W / 2 + math.sin(rad(a)) * raio * S.e, S.H / 2 - math.cos(rad(a)) * raio * S.e; im.paste(255, (int(X - q / 2), int(Y - q / 2)), g); a += math.degrees(l / raio) / 2
    arco(marca, 14.6, 0, 1.5, NEGRITO, .34); arco("TITÂNIO GRAU 5 · CERÂMICA · CRISTAL DE SAFIRA · 5 ATM · CARGA SEM FIO" + serie, 14.5, 180, .74, DIN, .1)
    M = np.asarray(im.transpose(Image.FLIP_LEFT_RIGHT), "f4") / 255; S.tinta(M, "#a7adb2", .62, 0, -.006, .95)
    S.tinta(((d > 11.25) & (d < 11.5)).astype("f4"), "#1a1c20", .3, 0); S.riscos(50, 11, (.6, 3), .01, .06, -.0004); S.salva(nome, 1.0, .0, meia=nome == "fundo", **({} if nome == "fundo" else dict(so=("cor",))))


def verso():
    """O mesmo fundo sem nome de modelo, para o configurador, que veste todas as caixas com ele."""
    fundo(nome="verso", marca="KRONOPRO", serie="")


# ---------- ladrilhos ----------
def ladrilhos(n=512):
    """Emendam nos quatro lados: metal jateado (8 mm), alumínio laminado (8 mm) e cabo flexível (6,4 mm)."""
    def sai(nome, w, c, rug, met, alt, forca=1.0, so=("cor", "rel", "mat"), q=(84, 90, 84)):
        S = Folha(w, w, n, "#ffffff", ss=1); S.cor[:] = c if np.ndim(c) == 3 else cor(c); S.rug[:] = rug; S.met[:] = met; S.alt[:] = alt; S.salva(nome, forca, 0, q=q, so=so)
    gr, fr = periodico(n, 40, 150, 201), periodico(n, 2, 200, 202, (6, .25)); sai("metal", 8, "#ffffff", np.clip(.5 + gr * .035 + fr * .015, 0, 1), 1, gr * .0005, so=("rel", "mat"))
    a, b = periodico(n, 2, 7, 203), periodico(n, 5, 26, 204); amass = np.abs(a) ** .7 * .016 + np.abs(b) * .005; sai("laminado", 8, np.repeat((np.clip(.76 + b * .02, 0, 1))[..., None], 3, 2) * np.array([.985, 1, 1.01]), np.clip(.33 + b * .03, .1, 1), 1, amass)
    x = np.tile((np.arange(n) + .5) / n * 6.4, (n, 1)); t = (np.abs((x % .4) - .2) < .11).astype("f4"); t = borra(np.tile(t, (1, 3)), 1.2)[:, n:2 * n]; r = periodico(n, 3, 40, 205); C = cor("#8a4d13")[None, None] * (1 - t[..., None]) + cor("#d08a34")[None, None] * t[..., None]; sai("flex", 6.4, C * (1 + r * .03)[..., None], np.clip(.26 + r * .03, .05, 1), t * .35, t * .02 + r * .0015)


# ---------- aro de luz, para as fotos ----------
def aro(W=1920, H=16):
    """60 pontos de luz ao longo do aro, para as fotos: arco aceso das 12 às 2 horas e o resto em brasa."""
    for nome, acesos in (("luz", range(0, 60)), ("luz-arco", list(range(0, 11))), ("luz-direita", list(range(12, 19))), ("luz-seis", range(0, 42))):
        a = np.zeros((H, W, 3), "float32"); x = np.arange(W) / W * 60; meio = np.abs(x % 1 - .5) * 2; forma = np.clip((.78 - meio) / .22, 0, 1)
        for i in range(60): f = (x.astype(int) == i) * forma; a[:] += (f[:, None] * np.array([1, .27, .07]) * (1 if i in acesos else .035))[None]
        Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).save(os.path.join(AQUI, "telas", nome + ".png"))


TUDO = dict(placa=placa, pecas=pecas, bateria=bateria, chassi=chassi, bobina=bobina, fundo=fundo, verso=verso, ladrilhos=ladrilhos, aro=aro)
if __name__ == "__main__":
    os.makedirs(SAI, exist_ok=True)
    for k in sys.argv[1:] or TUDO: t = time.time(); TUDO[k](); print("  ", k, round(time.time() - t, 1), "s", flush=True)
