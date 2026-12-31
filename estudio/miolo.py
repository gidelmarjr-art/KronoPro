"""O miolo do Kairo, componente por componente, em milímetros. A planta da placa e o atlas daqui também guiam as imagens de mapas.py:
mudou a posição de um componente aqui, rode mapas.py e exportar.py de novo."""
import math
import numpy as np
from malha import TAU, arred, curva, fita, gira, ret, super_, torno, tubo

ATLAS = 36.0          # lado do atlas de peças, em mm
PARAFUSOS = (70, 140, 250, 320)
rad = math.radians


# ---------- atlas: cada região guarda a face de uma peça em tamanho real ----------
_REG = dict(kp1=(9.4, 9.4), sensores=(20.4, 20.4), motor=(4.3, 13.6), som=(4.3, 13.6), blindado1=(7.7, 5.9), blindado2=(8.5, 5.3), memoria=(6.2, 5.0), energia=(4.2, 6.2),
            pcm=(19.6, 2.5), fotodiodo=(3.4, 3.4), led=(2.6, 2.6), ledc=(3.6, 3.6), radio=(2.6, 2.2), logica=(2.0, 2.0), driver=(5.0, 1.4), mic=(3.0, 2.2), cristal=(2.0, 1.6), indutor=(2.0, 1.6), plugue=(5.0, 1.8),
            cer0=(1.0, .5), cer1=(1.0, .5), cer2=(1.0, .5), cer3=(1.0, .5), res0=(1.0, .5), res1=(1.0, .5), res2=(1.0, .5),
            estanho=(1, 1), solda=(1, 1), ouro=(1, 1), plastico=(1, 1), aluminaa=(1, 1), silicio=(1, 1), camadas=(1, 1), mascara=(1, 1), latao=(1, 1), inox=(1, 1), espuma=(1, 1), interposer=(1, 1), ceramicab=(1, 1), preto=(1, 1), trava=(1, 1))


def _empacota():
    """Encaixa cada região no canto livre mais alto e mais à esquerda, numa grade de 0,1 mm."""
    N, R = int(ATLAS * 10), {}; cheio = np.zeros((N, N), bool)
    for n, (w, h) in sorted(_REG.items(), key=lambda t: (-t[1][0] * t[1][1], t[0])):
        W, H = int(math.ceil((w + .3) * 10)), int(math.ceil((h + .3) * 10)); c = np.pad(np.cumsum(np.cumsum(cheio, 0), 1), ((1, 0), (1, 0)))
        ok = np.argwhere(c[H:, W:] - c[:-H, W:] - c[H:, :-W] + c[:-H, :-W] == 0); assert len(ok), ("atlas cheio", n)
        y, x = ok[0]; cheio[y:y + H, x:x + W] = True; R[n] = (x / 10 + W / 20, y / 10 + H / 20, w, h)
    return R


REG = _empacota()


def uv(reg, x, y):
    """Milímetros a partir do centro da região -> coordenada no atlas. Fora da região, encosta na borda."""
    cx, cy, w, h = REG[reg]; x, y = np.clip(x, -w / 2 + .04, w / 2 - .04), np.clip(y, -h / 2 + .04, h / 2 - .04)
    return np.stack([(cx + x) / ATLAS, 1 - (cy - y) / ATLAS], -1)


# ---------- monte: junta retalhos com UV próprio ----------
class Monte:
    def __init__(s): s.V, s.F, s.U, s.n = [], [], [], 0

    def poe(s, V, F, U, em=(0, 0, 0), rot=0):
        V = np.asarray(V, float)
        if rot: V = gira(V, "z", rot)
        s.V.append(V + np.asarray(em, float)); s.F += [tuple(int(i) + s.n for i in f) for f in F]; s.U.append(np.asarray(U, float)); s.n += len(V); return s

    def soma(s, o, em=(0, 0, 0), rot=0):
        V, F, U = o.fim(); return s.poe(V, F, U, em, rot)

    def quad(s, P, reg, q):
        """Quatro pontos em sentido anti-horário visto de fora; q: os cantos na região, de 0 a 1."""
        _, _, w, h = REG[reg]; q = np.asarray(q, float); return s.poe(P, [tuple(range(len(P)))], uv(reg, (q[:, 0] - .5) * w, (q[:, 1] - .5) * h))

    def fim(s): return np.concatenate(s.V), s.F, np.concatenate(s.U)


Q = [(.05, .05), (.95, .05), (.95, .95), (.05, .95)]


def pilha(cont, perfil, uvf, tampa=(False, True)):
    """torno() com UV por posição e faces sempre para fora (a tampa de baixo olha para baixo)."""
    V, F = torno(cont, perfil, False, tampa); N = len(cont())
    if tampa[0]:
        k = len(F) - N * (2 if tampa[1] else 1); F = F[:k] + [f[::-1] for f in F[k:k + N]] + F[k + N:]
    return V, F, uvf(V)


def plana(reg, dx=0.0, dy=0.0, ex=1.0): return lambda V: uv(reg, (V[:, 0] - dx) * ex, (V[:, 1] - dy) * ex)
def tom(reg): return lambda V: uv(reg, ((V[:, 0] * .37 + V[:, 2] * .21) % .8) - .4, ((V[:, 1] * .37 + V[:, 2] * .33) % .8) - .4)
def ponto(reg): return lambda V: uv(reg, np.zeros(len(V)), np.zeros(len(V)))


def caixa(w, h, t, r, q, topo, lado, k=4, z=0.0, fundo=False):
    """Bloco com o topo tirado de uma região e os lados de outra."""
    M = Monte(); c = ret(w, h, r, k)
    M.poe(*pilha(c, [(0, z), (0, z + t - q)], ponto(lado) if isinstance(lado, str) else lado, (fundo, False)))
    M.poe(*pilha(c, [(0, z + t - q), (-q * .3, z + t - q * .3), (-q, z + t)], plana(topo) if isinstance(topo, str) else topo)); return M


# ---------- componentes de superfície ----------
def _ponta(M, L, w, t, e, mat):
    c, x0, x1, y = min(.05, .16 * t), L / 2 - e, L / 2, w / 2
    q = lambda *P: M.quad(P, mat, Q)
    q((x0, -y + c, t), (x1 - c, -y + c, t), (x1 - c, y - c, t), (x0, y - c, t)); q((x1, -y + c, 0), (x1, y - c, 0), (x1, y - c, t - c), (x1, -y + c, t - c)); q((x1 - c, -y + c, t), (x1, -y + c, t - c), (x1, y - c, t - c), (x1 - c, y - c, t))
    q((x1 - c, y, 0), (x0, y, 0), (x0, y, t - c), (x1 - c, y, t - c)); q((x0, -y, 0), (x1 - c, -y, 0), (x1 - c, -y, t - c), (x0, -y, t - c))
    q((x0, y - c, t), (x1 - c, y - c, t), (x1 - c, y, t - c), (x0, y, t - c)); q((x0, -y, t - c), (x1 - c, -y, t - c), (x1 - c, -y + c, t), (x0, -y + c, t))
    q((x1, y - c, 0), (x1 - c, y, 0), (x1 - c, y, t - c), (x1, y - c, t - c)); q((x1 - c, -y, 0), (x1, -y + c, 0), (x1, -y + c, t - c), (x1 - c, -y, t - c))
    # filete de solda: sobe pela ponta e morre na ilha
    f = min(.32, .1 + .45 * t); p = [(x1 - .01, .62 * t), (x1 + f * .22, .24 * t), (x1 + f, .015)]; V = [(x, s * y * (.9 + .1 * i), z) for i, (x, z) in enumerate(p) for s in (-1, 1)] + [(x1 - .02, -y * .9, 0), (x1 - .02, y * .9, 0)]
    M.poe(V, [(0, 2, 3, 1), (2, 4, 5, 3), (0, 6, 2), (6, 4, 2), (1, 3, 7), (7, 3, 5)], uv("solda", np.array([v[0] - x1 for v in V]), np.array([v[1] for v in V])))


def smd(L, w, t, corpo, lado=None, ponta="estanho", e=None):
    """Capacitor ou resistor: corpo cerâmico, duas pontas estanhadas e a solda de cada lado."""
    e = e or L * .24; M = Monte(); a, b, y, z, c = -L / 2 + e, L / 2 - e, w / 2 * .95, t * .965, min(.04, .12 * t); lado = lado or corpo
    M.quad([(a, -y + c, z), (b, -y + c, z), (b, y - c, z), (a, y - c, z)], corpo, [(.06, .1), (.94, .1), (.94, .9), (.06, .9)])
    M.quad([(a, -y, 0), (b, -y, 0), (b, -y, z - c), (a, -y, z - c)], lado, [(.06, .1), (.94, .1), (.94, .5), (.06, .5)]); M.quad([(b, y, 0), (a, y, 0), (a, y, z - c), (b, y, z - c)], lado, [(.06, .5), (.94, .5), (.94, .9), (.06, .9)])
    M.quad([(a, -y, z - c), (b, -y, z - c), (b, -y + c, z), (a, -y + c, z)], lado, [(.06, .1), (.94, .1), (.94, .2), (.06, .2)]); M.quad([(a, y - c, z), (b, y - c, z), (b, y, z - c), (a, y, z - c)], lado, [(.06, .8), (.94, .8), (.94, .9), (.06, .9)])
    P = Monte(); _ponta(P, L, w, t, e, ponta); return M.soma(P).soma(P, rot=180)


def barra(w, h, t, reg, z=0.0):
    """Tijolinho sem fundo, para contatos."""
    M, x, y = Monte(), w / 2, h / 2; T = z + t
    M.quad([(-x, -y, T), (x, -y, T), (x, y, T), (-x, y, T)], reg, Q); M.quad([(-x, -y, z), (x, -y, z), (x, -y, T), (-x, -y, T)], reg, Q); M.quad([(x, y, z), (-x, y, z), (-x, y, T), (x, y, T)], reg, Q)
    M.quad([(x, -y, z), (x, y, z), (x, y, T), (x, -y, T)], reg, Q); M.quad([(-x, y, z), (-x, -y, z), (-x, -y, T), (-x, y, T)], reg, Q); return M


def esferas(pts, r, reg="solda", n=8):
    M = Monte(); c = super_(r, r, 2, n)
    for x, y, z in pts: V, F, U = pilha(c, [(0, z - r * .85, .5), (0, z - r * .3, .95), (0, z + r * .3, .95), (0, z + r * .85, .5)], ponto(reg), (False, False)); M.poe(V + [x, y, 0], F, U)
    return M


def grade_bga(w, h, passo, voltas=2):
    nx, ny = int((w - passo) / passo), int((h - passo) / passo); out = []
    for i in range(nx + 1):
        for j in range(ny + 1):
            if min(i, nx - i, j, ny - j) < voltas: out.append(((i - nx / 2) * passo, (j - ny / 2) * passo))
    return out


def bga(w, h, t, reg, lado="plastico", sub="interposer", passo=.55, voltas=1, r=.13):
    """Encapsulado sobre esferas de solda: laminado fino embaixo, resina em cima."""
    M = Monte(); M.soma(esferas([(x, y, r * .8) for x, y in grade_bga(w - .3, h - .3, passo, voltas)], r)); z = r * 1.55; ts = min(.22, t * .3)
    M.soma(caixa(w, h, ts, .06, .02, sub, sub, 2, z, True)); return M.soma(caixa(w - .12, h - .12, t - z - ts, .12, .05, reg, lado, 3, z + ts))


def blindagem(w, h, t, reg):
    """Tampa estampada sobre a moldura soldada: o degrau entre as duas aparece de lado."""
    M = Monte(); M.poe(*pilha(ret(w - .12, h - .12, .45, 5), [(.05, 0), (0, .06), (0, t * .6)], ponto("inox"), (False, False)))
    c = ret(w, h, .5, 6); M.poe(*pilha(c, [(-.06, t * .3), (0, t * .32), (0, t - .16), (-.05, t - .05), (-.16, t)], plana(reg), (False, True)))
    for s in (-1, 1):                                                 # travas que prendem a tampa
        for x in np.arange(-w / 2 + 1.1, w / 2 - .8, 1.55): M.soma(barra(.5, .06, .14, "trava"), (x, s * (h / 2 + .01), t * .42))
        for y in np.arange(-h / 2 + 1.1, h / 2 - .8, 1.55): M.soma(barra(.06, .5, .14, "trava"), (s * (w / 2 + .01), y, t * .42))
    return M


def conector(w, h, t, n):
    """Conector placa a placa: moldura preta, ilha central e duas fileiras de contatos dourados."""
    M = Monte(); c = ret(w, h, .16, 2); M.poe(*pilha(c, [(0, 0), (0, t - .04), (-.04, t), (-.42, t), (-.46, t - .04), (-.46, .18)], tom("plastico")))
    M.soma(caixa(w - 1.7, h - 1.75, t * .78, .1, .04, tom("plastico"), "plastico", 2)); p = (w - 1.8) / (n - 1)
    for i in range(n):
        x = -(w - 1.8) / 2 + i * p
        for s in (-1, 1):
            M.soma(barra(p * .5, .46, .06, "ouro"), (x, s * (h / 2 + .16), 0)); M.soma(barra(p * .46, .34, .035, "ouro"), (x, s * (h / 2 - .24), t)); M.soma(barra(p * .46, .05, t * .7, "ouro"), (x, s * (h / 2 - .49), .16)); M.soma(barra(p * .46, .05, t * .55, "ouro"), (x, s * (h / 2 - .86), .16))
    for s in (-1, 1): M.soma(barra(.32, h * .62, .1, "estanho"), (s * (w / 2 + .1), 0, 0)); M.soma(barra(.3, h * .5, .04, "estanho"), (s * (w / 2 - .22), 0, t))
    return M


def coaxial():
    """Tomada de teste de rádio, dourada."""
    M = Monte(); c = super_(1, 1, 2, 24); M.soma(barra(2.0, 2.0, .12, "plastico")); [M.soma(barra(.3, .9, .14, "ouro"), (s * 1.0, 0, 0)) for s in (-1, 1)]
    M.poe(*pilha(c, [(0, .1, .82), (0, .52, .82), (0, .6, .78), (0, .6, .7), (0, .16, .68)], tom("ouro"), (False, False))); M.poe(*pilha(c, [(0, .125, .68), (0, .13, .2)], ponto("plastico"), (False, True))); M.poe(*pilha(c, [(0, .13, .16), (0, .46, .16), (0, .52, .1)], ponto("ouro"))); return M


def mola_contato():
    """Garra de antena: tira dourada dobrada em S."""
    M = Monte(); P, _ = curva([(-.8, .05), (.5, .05), (.95, .3), (.5, .55), (-.3, .62), (-.75, .82), (-1.0, .72)], 22); V, F, U = fita(P, lambda t: np.array([(-.32 * (1 - .3 * t), -.03), (.32 * (1 - .3 * t), -.03), (.32 * (1 - .3 * t), .03), (-.32 * (1 - .3 * t), .03)])); return M.poe(V, [f[::-1] for f in F], tom("ouro")(V))


# ---------- planta da placa ----------
RP = 17.1
def recorte(f):
    g = lambda alvo, larg: np.clip(1 - np.abs((f - alvo + math.pi) % TAU - math.pi) / larg, 0, 1)
    liso = lambda x: x * x * (3 - 2 * x)
    return -(liso(g(rad(24), .2)) * 3.4 + liso(g(rad(204), .34)) * 2.2)


# circuitos: nome, x, y, largura, altura, espessura
CIS = [("kp1", -2.2, 2.4, 9.4, 9.4, .85), ("memoria", 8.3, 6.6, 6.2, 5.0, .82), ("blindado1", 6.9, -5.6, 7.6, 5.8, .82), ("blindado2", -6.6, -8.4, 8.4, 5.2, .8), ("energia", -10.9, 3.6, 4.2, 6.2, .55),
       ("radio", 5.6, 1.0, 2.6, 2.2, .45), ("logica", -11.6, -3.2, 2.0, 2.0, .45), ("logica", 1.3, -8.1, 2.0, 2.0, .45), ("con_tela", 1.2, 11.9, 6.6, 2.7, .72), ("con_bat", 1.4, -13.3, 6.6, 2.4, .72), ("mic", -6.6, 10.6, 3.0, 2.2, .75), ("cristal", 13.2, 1.6, 2.0, 1.6, .42), ("cristal", 9.0, 11.2, 1.6, 2.0, .42)]
INDUTORES = [(-10.2, 8.9, 90), (9.4, 1.0, 0), (12.6, -2.0, 90), (-7.7, -4.3, 0), (-12.9, -6.4, 90)]
COAXIAIS = [(12.4, -9.6), (-12.4, 6.0 + 2.1)]
MOLAS = [(-3.0, 14.9, 95), (13.6, 8.6, 40), (6.9, -13.0, -60)]
TEXTOS = [(-2.2, -4.35, 6.6, 1.2), (5.4, -9.9, 4.6, 1.2)]                # onde vai serigrafia: nada por cima


def _planta():
    livre, out, rng = [], [], np.random.default_rng(7)
    def cabe(x, y, w, h, folga=.16):
        for sx in (-1, 1):
            for sy in (-1, 1):
                X, Y = x + sx * w / 2, y + sy * h / 2
                if math.hypot(X, Y) > RP + recorte(np.array([math.atan2(Y, X)]))[0] - .62: return False
        if any(math.hypot(x - 16 * math.cos(rad(a)), y - 16 * math.sin(rad(a))) < 1.75 + max(w, h) / 2 for a in PARAFUSOS): return False
        return not any(abs(x - X) < (W + w) / 2 + folga and abs(y - Y) < (H + h) / 2 + folga for X, Y, W, H in livre)
    for n, x, y, w, h, t in CIS: livre.append((x, y, w + (1.1 if n.startswith("con") else .3), h + (.9 if n.startswith("con") else .3)))
    for x, y, r in INDUTORES: livre.append((x, y, *((2.6, 1.8) if r == 0 else (1.8, 2.6))))
    for x, y in COAXIAIS: livre.append((x, y, 2.2, 2.2))
    for x, y, r in MOLAS: livre.append((x, y, 2.2, 2.2))
    livre += TEXTOS
    TAM = {"0201": (.62, .31, .3), "0402": (1.0, .5, .5), "0402r": (1.0, .5, .34), "0201r": (.62, .31, .23), "0603": (1.6, .8, .78)}
    def tenta(tp, x, y, rot, folga=.13):
        L, w, t = TAM[tp]; f = .5 if L > .8 else .34; W, H = (L + f, w) if rot % 180 == 0 else (w, L + f)
        if not cabe(x, y, W, H, folga): return False
        livre.append((x, y, W, H)); out.append(dict(tipo=tp, x=x, y=y, rot=rot, L=L, w=w, t=t, var=int(rng.integers(0, 4)))); return True
    # desacoplamento: fileiras encostadas em cada lado dos circuitos, todas com o mesmo passo
    for n, x, y, w, h, _ in CIS:
        if n in ("mic", "cristal"): continue
        tp, passo = ("0402", .74) if n in ("kp1", "energia", "blindado2") else ("0201", .52)
        for lado in range(4):
            comp = (w if lado % 2 == 0 else h) - .3; k = int(comp / passo); L = TAM[tp][0]; d = (h if lado % 2 == 0 else w) / 2 + L / 2 + .5
            for i in range(k + 1):
                s = (i - k / 2) * passo; X, Y, r = [(x + s, y + d, 90), (x + d, y + s, 0), (x + s, y - d, 90), (x - d, y + s, 0)][lado]
                if rng.random() < .94: tenta(tp if rng.random() < .82 else tp + "r", X, Y, r)
    # canteiros: blocos de componentes iguais, alinhados, como sai da máquina
    for x0, y0, x1, y1, tp, r in [(3.4, 2.6, 5, 11.2, "0201", 0), (4.6, 9.6, 8, 15, "0402", 90), (11.6, 2.4, 16.4, 10, "0201", 90), (10.8, -1.4, 16.6, 1, "0201", 0), (2.6, -2.2, 16, 0, "0402", 0), (-8.8, -5.4, 3, -2.8, "0402", 90), (-15.6, -2, -8, .6, "0201", 0), (-15.8, -6, -10, -3.6, "0201", 90),
                                 (-14.6, 6.6, -8, 12, "0402", 0), (-9.6, 7.6, 0, 9.6, "0201", 90), (-9, 11.8, -1, 16, "0402", 90), (4, 13, 8, 16, "0201", 0), (-2, -11.8, 6, -5.2, "0201", 0), (-13, -14, -2, -11.2, "0402", 90), (-3, -16.2, 6, -14.6, "0201", 90), (5, -15, 13, -8.6, "0402", 0), (10, -9, 16, -2, "0201", 90),
                                 (-16.4, -9, 16.4, 16.4, "0201", 0), (-16.4, -16.4, 16.4, 16.4, "0201", 90)]:
        L, w, _ = TAM[tp]; f = .5 if L > .8 else .34; a, b = L + f + .16, w + .2; px, py = (a, b) if r == 0 else (b, a); geral = x1 - x0 > 30
        for i in range(int((x1 - x0) / px) + 1):
            for j in range(int((y1 - y0) / py) + 1):
                X, Y = x0 + i * px, y0 + j * py
                if geral and (math.sin(X * .9 + 1) + math.cos(Y * .8) < .35): continue      # o resto da placa respira: cobre e trilhas à vista
                if rng.random() < .95: tenta(tp if rng.random() < .8 or L > 1.2 else tp + "r", X, Y, r)
    return out


SMD = _planta()


# ---------- as peças ----------
def placa():
    P, z = {}, 1.15; c = super_(RP, RP, 2, 480, recorte); f = lambda V: np.stack([V[:, 0] / 34.2 + .5, V[:, 1] / 34.2 + .5], 1)
    P["placa__placa"] = [pilha(c, [(-.03, z, 1, 1)], f)]
    M = Monte(); alt = lambda V: np.stack([np.full(len(V), 0.0), (V[:, 2] - .85) / .6 * .9], 1)
    M.poe(*pilha(c, [(0, .58, 1, 1), (0, 1.12, 1, 1), (-.03, z, 1, 1)], lambda V: uv("camadas", *alt(V).T), (False, False)))
    V, F, U = pilha(super_(RP, RP, 2, 480, lambda g: recorte(-g)), [(0, 0, 1, 1)], ponto("mascara")); M.poe(gira(V, "x", 180) + [0, 0, .58], F, U)
    for n, x, y, w, h, t in CIS:
        e = (x, y, z)
        if n == "kp1": continue
        elif n.startswith("blind"): M.soma(blindagem(w, h, t, n), e)
        elif n == "con_tela": M.soma(conector(w, h, t, 15), e)
        elif n == "con_bat": M.soma(conector(w, h, t, 13), e)
        elif n == "cristal": M.soma(caixa(2.0, 1.6, t, .14, .05, "cristal", "ceramicab", 3), e, 0 if w > h else 90)
        elif n == "mic": M.soma(caixa(w, h, t, .22, .1, "mic", "inox", 4), e)
        elif n in ("radio", "logica"): M.soma(esferas([(a, b, .08) for a, b in grade_bga(w - .1, h - .1, .4, 1)], .09)); M.V[-1] += e; M.soma(caixa(w, h, t - .12, .05, .03, n, "silicio", 2, .12, True), e)
        else: M.soma(bga(w, h, t, n), e)
    for x, y, r in INDUTORES: M.soma(smd(2.0, 1.6, .85, "indutor", e=.32), (x, y, z), r)
    for x, y in COAXIAIS: M.soma(coaxial(), (x, y, z))
    for x, y, r in MOLAS: M.soma(mola_contato(), (x, y, z), r)
    feitos = {}
    for s in SMD:
        k = (s["tipo"], s["var"])
        if k not in feitos: feitos[k] = smd(s["L"], s["w"], s["t"], f"res{s['var'] % 3}" if s["tipo"].endswith("r") else f"cer{s['var']}", "aluminaa" if s["tipo"].endswith("r") else None)
        M.soma(feitos[k], (s["x"], s["y"], z), s["rot"])
    P["placa__pecas"] = [M.fim()]
    # o processador sai da placa: encapsulado inteiro, com as esferas embaixo
    C = Monte(); C.soma(bga(9.4, 9.4, .85, "kp1", "plastico", "interposer", .62, 3, .13)); V, F, U = C.fim(); P["chip__pecas"] = [(V + [-2.2, 2.4, z], F, U)]
    return P


def parafusos():
    """Aço com fenda estrela, rosca de verdade e trava azul na ponta."""
    M = Monte(); c = super_(1, 1, 2, 36); lin = lambda n: (lambda V: uv(n, (np.arctan2(V[:, 1], V[:, 0]) / TAU * .8), V[:, 2] % .5 - .25))
    cab = [(0, -.02, .5), (0, 0, .95), (0, .1, 1), (0, .4, 1), (0, .5, .93), (0, .53, .84), (0, .53, .58)]
    est = super_(.54, .54, 2, 36, lambda f: -(.5 + .5 * np.cos(f * 6)))
    fuste = [(0, -.02, .5)]
    for i in range(9): fuste += [(0, -.16 - i * .25, .42), (0, -.285 - i * .25, .56)]
    fuste += [(0, -2.5, .42), (0, -2.62, .3)]
    corpo = Monte(); corpo.poe(*pilha(c, cab, lin("inox"), (False, False))); corpo.poe(*pilha(c, fuste[:0:-1][::1] + [fuste[0]], lin("inox"), (True, False)))
    corpo.poe(*pilha(est, [(.04, .53, 1, .06), (0, .5, 1, .15), (0, .16, 1, .15)], ponto("inox"), (False, True)))
    corpo.poe(*pilha(c, [(0, -2.2, .575), (0, -1.5, .575)], lambda V: uv("trava", V[:, 0] * .5, V[:, 1] * .5), (False, False)))
    for a in PARAFUSOS: M.soma(corpo, (16 * math.cos(rad(a)), 16 * math.sin(rad(a)), 1.15), a)
    return {"parafusos__pecas": [M.fim()]}


def _tira(P, larg, reg_uv, esp=.12):
    """Cabo flexível: uma fita com UV corrido, em milímetros sobre 6,4."""
    V, F, U = fita(P, lambda t: np.array([(-larg / 2, -esp / 2), (larg / 2, -esp / 2), (larg / 2, esp / 2), (-larg / 2, esp / 2)])); return V, F, U / reg_uv


def bateria():
    P = {}; w, h, cy = 20.4, 21.9, -1.35; c = ret(w, h, 1.7, 7)
    f = lambda V: np.stack([V[:, 0] / 20.6 + .5, (V[:, 1] + 1.35 - cy - 1.35) / 22.1 + .5], 1)
    V, F, U = pilha(c, [(-.12, .02), (-.35, .13), (-.8, .2), (-1.6, .26), (-3.2, .31), (-5.6, .34), (-8.6, .35)], lambda V: np.stack([V[:, 0] / 20.6 + .5, V[:, 1] / 22.1 + .5], 1)); P["bateria__bateria"] = [(V + [0, cy, 0], F, U)]
    # laterais de alumínio laminado e a aba de selagem dobrada
    per = 2 * (w + h - 3.4) + TAU * 1.7; n = len(c()); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c(), axis=0), axis=1))]) / 8
    pr = [(-.9, -1.74), (-.3, -1.68), (0, -1.4), (0, -.3), (-.04, -.1), (-.12, .02)]; V, F = torno(c, pr, False, (True, False)); F = F[:len(F) - n] + [q[::-1] for q in F[len(F) - n:]]
    U = np.concatenate([np.stack([s, np.full(n, z / 8)], 1) for _, z in pr] + [[[0, -.3]]]); lam = [(V + [0, cy, 0], F, U)]
    for x in (-1, 1):
        cc = ret(.26, 19.6, .12, 2); a, b, u = pilha(cc, [(0, -1.55), (0, -.32), (-.05, -.26)], lambda V: np.stack([V[:, 1] / 8, V[:, 2] / 8], 1)); lam.append((a + [x * (w / 2 + .1), cy, 0], b, u))
    P["bateria__laminado"] = lam
    # degrau de cima: circuito de proteção sob fita de poliimida
    M = Monte(); M.soma(caixa(19.6, 2.5, 1.25, .35, .22, "pcm", tom("preto"), 4, -1.6), (0, 10.85, 0)); M.soma(caixa(4.9, 1.7, .5, .2, .06, "plugue", "plastico", 3), (0, 16.0, -.02)); P["bateria__pecas"] = [M.fim()]
    cam, _ = curva([(10.6, -.36), (11.8, -.3), (12.9, .02), (14.0, .2), (15.4, .06), (16.6, 0)], 26); P["bateria__flex"] = [_tira(cam, 4.2, 6.4)]
    return P


def motor():
    """Atuador: concha de aço em duas metades, abas de fixação e contatos."""
    M = Monte(); reg = plana("motor")
    M.poe(*pilha(ret(4.3, 11.0, .8, 6), [(-.2, 0), (0, .18), (0, 1.02)], tom("inox"), (True, False))); M.poe(*pilha(ret(4.22, 10.92, .76, 6), [(0, 1.02), (0, 1.1)], ponto("preto"), (False, False)))
    M.poe(*pilha(ret(4.3, 11.0, .8, 6), [(-.04, 1.1), (0, 1.14), (0, 1.78), (-.07, 1.93), (-.24, 2.0)], reg))
    for s in (-1, 1):                                                 # abas com furo
        A = Monte(); A.poe(*pilha(ret(2.9, 2.4, .7, 5), [(0, .35), (0, .72), (-.06, .78)], plana("motor", 0, -s * 5.6))); M.soma(A, (0, s * 5.6, 0))
        M.poe(*(lambda V, F, U: (V + [0, s * 6.05, 0], F, U))(*pilha(super_(.42, .42, 2, 20), [(.16, .78), (.1, .86), (0, .86), (0, .5)], ponto("inox"), (False, True))))
    V, F, U = M.fim(); P = {"motor__pecas": [(V + [13.2, -1.2, -1.75], F, U)]}
    cam, _ = curva([(4.2, .3), (5.2, .28), (6.0, .12), (6.6, -.3)], 16); V, F, U = _tira(cam, 2.3, 6.4); P["motor__flex"] = [(V + [13.2, -1.2, 0], F, U)]
    G = Monte(); [G.soma(barra(.7, .62, .05, "ouro"), (13.2 + x, 3.5, .36)) for x in (-.55, .55)]; P["motor__pecas"].append(G.fim()); return P


def som():
    """Alto-falante: moldura injetada, tela de aço rebaixada, espuma de vedação e molas de contato."""
    M = Monte(); c = ret(4.3, 13.6, .9, 7)
    M.poe(*pilha(c, [(-.18, 0), (0, .18), (0, 1.76)], tom("plastico"), (True, False))); M.poe(*pilha(c, [(0, 1.76), (-.06, 1.88), (-.16, 1.92), (-.5, 1.92), (-.56, 1.86), (-.58, 1.66)], plana("som"), (False, False)))
    M.poe(*pilha(ret(3.14, 12.44, .5, 6), [(0, 1.66), (-.4, 1.7), (-.9, 1.74)], plana("som")))
    e = ret(3.3, 10.6, 1.4, 8); M.poe(*pilha(e, [(0, 1.7), (.02, 2.0), (-.05, 2.08), (-.3, 2.08), (-.36, 2.0), (-.36, 1.72)], tom("espuma"), (False, False)))
    for y in (-1, 1):
        for x in (-.55, .55): M.soma(mola_contato(), (x, y * 6.0, 1.62), 90)
    V, F, U = M.fim(); V = V * [1, 1, .97] + [-13.2, 0, -1.75]; return {"som__pecas": [(V, F, U)]}


def chassi():
    """Prato usinado: piso com marca de fresa, berço da bateria, torres com inserto de latão e canaletas."""
    f = lambda V: np.stack([V[:, 0] / 36.8 + .5, (V[:, 1] / 36.8 + .5) / 2 + .5], 1); c = super_(18.3, 18.3, 2, 240); R = Monte()      # metade de cima da imagem: frente; de baixo: verso
    R.poe(*pilha(c, [(0, -2.35), (0, .22), (-.06, .3), (-.24, .3), (-.24, .12), (-.5, .12), (-.5, .3), (-.74, .3), (-.8, .24), (-.8, -1.7), (-1.05, -2.0), (-3, -2.0), (-5.5, -2.0), (-8.5, -2.0), (-12, -2.0), (-15.5, -2.0)], f))
    V, F, U = pilha(c, [(0, 0), (-3, 0), (-9, 0)], lambda V: f(V) - [0, .5]); R.poe(gira(V, "x", 180) + [0, 0, -2.35], F, U)
    for w, h, r, t, alt in ((21.9, 25.6, 2.0, .55, .75),):
        R.poe(*pilha(ret(w, h, r, 8), [(0, -2.0), (0, -2.0 + alt - .08), (-.08, -2.0 + alt), (-t + .08, -2.0 + alt), (-t, -2.0 + alt - .08), (-t, -2.0)], f, (False, False)))
    for s, y in ((1, -1.2), (-1, 0)):                                 # berços do motor e do alto-falante
        for k in (-1, 1): V, F, U = pilha(ret(3.0, .5, .1, 3), [(0, -2.0), (0, -1.5), (-.06, -1.44)], f); V = V + [s * 13.4, y + k * 7.35, 0]; R.poe(V, F, f(V))
    B = Monte()
    for a in PARAFUSOS:
        x, y = 16 * math.cos(rad(a)), 16 * math.sin(rad(a)); V, F, U = pilha(super_(1.36, 1.36, 2, 36), [(.35, -2.0), (.08, -1.8), (0, -1.5), (0, .3), (-.08, .38), (-.42, .38)], f, (False, False)); V = V + [x, y, 0]; R.poe(V, F, f(V))
        V, F, U = pilha(super_(.94, .94, 2, 36), [(0, .36), (0, .42), (-.05, .45), (-.34, .45), (-.4, .4), (-.4, -1.2)], tom("latao"), (False, True)); B.poe(V + [x, y, 0], F, U)
    return {"chassi__chassi": [R.fim()], "chassi__pecas": [B.fim()]}


def bobina():
    """Dois fios esmaltados enrolados juntos, manta de ferrite trincada, pontas soldadas e fita de poliimida. Fica voltada para trás."""
    P, rng = {}, np.random.default_rng(5); voltas, passo, seg = 15, .5, 64; fios = []
    ang = np.arange(voltas * seg + 1) / seg; bamb = np.convolve(rng.normal(0, 1, len(ang) + 40), np.ones(20) / 20, "same")[20:-20]; bam2 = np.convolve(rng.normal(0, 1, len(ang) + 40), np.ones(14) / 14, "same")[20:-20]
    r = 7.3 + ang * passo + bamb * .055; z = -2.79 + bam2 * .03; esp = np.column_stack([r * np.cos(ang * TAU), r * np.sin(ang * TAU), z])
    fios.append(tubo(esp, .235, 6))
    # pontas: a de dentro cruza por cima das voltas, a de fora encosta na ilha
    i0, i1 = esp[0], esp[-1]
    cruza, _ = curva([(i0[0], i0[1], i0[2]), (7.0, .8, -2.95), (8.2, 1.7, -3.2), (11, 1.9, -3.22), (14.4, 1.7, -3.2), (15.3, 1.4, -2.9), (16.2, 1.2, -2.72)], 46); fora, _ = curva([tuple(i1), (15.0, -.2 + .6, -2.78), (15.6, -.3, -2.76), (16.2, -.5, -2.72)], 14)
    fios += [tubo(cruza, .2, 6), tubo(fora, .2, 6)]; P["bobina__cobre"] = fios
    f = lambda V: np.stack([V[:, 0] / 34 + .5, V[:, 1] / 34 + .5], 1); g = super_(15.5, 15.5, 2, 160)
    V, F, U = pilha(g, [(0, 2.42), (0, 2.54), (-.02, 2.56), (-4, 2.56), (-9.0, 2.56)], f, (False, False)); V = gira(V, "x", 180); a = [(V, F, f(V))]
    V, F, U = pilha(super_(6.5, 6.5, 2, 90), [(-.4, 2.42), (0, 2.42)], f, (False, False)); V = gira(V, "x", 180); a.append((V, F, f(V))); P["bobina__ferrite"] = a
    M = Monte(); T = Monte(); T.soma(caixa(2.6, 3.6, .1, .4, .02, tom("mascara"), "mascara", 4)); [T.soma(barra(1.1, 1.0, .03, "ouro"), (0, y, .1)) for y in (-.85, .85)]
    for y in (-.85, .85): c = super_(.55, .42, 2, 20); T.poe(*(lambda V, F, U: (V + [0, y, 0], F, U))(*pilha(c, [(0, .12), (-.06, .3), (-.2, .4)], tom("solda"))))
    V, F, U = T.fim(); M.poe(gira(V, "x", 180) + [16.2, .35, -2.42], F, U); P["bobina__pecas"] = [M.fim()]
    # duas fitas âmbar segurando as voltas
    fitas = []
    for a in (118, 236):
        cam = np.array([(6.6, -2.58), (7.0, -3.02), (7.4, -3.06), (11, -3.07), (14.6, -3.06), (15.0, -3.0), (15.35, -2.6)]); cam, _ = curva(cam, 24)
        V, F, U = fita(cam, lambda t: np.array([(-1.3, -.015), (1.3, -.015), (1.3, .015), (-1.3, .015)])); fitas.append((gira(V, "z", a), F, U / 6.4))
    P["bobina__poliimida"] = fitas; return P


def sensores(a=21.5):
    """Módulo óptico, montado de frente e virado para trás: quatro leitores, cinco luzes, paredes que separam a luz e componentes na borda."""
    P, M, L, G, H = {}, Monte(), Monte(), [], []
    c = super_(9.9, 9.9, 2, 96); M.poe(*pilha(c, [(0, -.5), (0, -.02)], ponto("camadas"), (False, False)))
    # verso da placa, que se vê com o relógio aberto: conector, os dois circuitos que leem a luz e o que os alimenta
    B = Monte(); B.poe(*pilha(c, [(0, 0), (-3, 0), (-6, 0)], tom("mascara"))); B.soma(conector(6.6, 2.4, .5, 13), (0, -3.4, 0)); B.soma(bga(3.0, 2.6, .5, "radio"), (-2.1, 1.9, 0)); B.soma(bga(2.0, 2.0, .45, "logica", passo=.4, r=.09), (1.9, 2.0, 0)); B.poe(*pilha(super_(9.3, 9.3, 2, 96), [(0, .012), (-.5, .012)], ponto("ouro"), (False, False)))
    for i in range(9): B.soma(smd(.62, .31, .3, f"cer{i % 4}"), (-2.4 + i * .6, 4.3, 0), 90); B.soma(smd(.62, .31, .3, f"cer{(i + 1) % 4}"), (-2.4 + i * .6, -.6, 0), 90)
    V, F, U = B.fim(); M.poe(gira(V, "x", 180) + [0, 0, -.5], F, U); M.poe(*pilha(c, [(0, -.02), (-.02, 0), (-3, 0), (-6, 0)], plana("sensores")))
    anel = lambda ra, rb, h, n=80: pilha(super_(1, 1, 2, n), [(0, 0, ra), (0, h - .06, ra), (0, h, ra - .05), (0, h, rb + .05), (0, h - .06, rb), (0, 0, rb)], tom("plastico"), (False, False))
    M.poe(*anel(9.55, 9.0, .62)); M.poe(*anel(4.0, 3.55, .62, 56))
    for i in range(8): g = 22.5 + 45 * i; M.soma(caixa(5.2, .42, .6, .08, .05, tom("plastico"), "plastico", 2), (6.5 * math.cos(rad(g)), 6.5 * math.sin(rad(g)), 0), g)
    def led(x, y, lado, reg, dados, rot=0):
        k = Monte(); k.poe(*pilha(ret(lado, lado, .22, 3), [(0, 0), (0, .4), (-.03, .43), (-.24, .43), (-.42, .16)], plana(reg), (False, True))); M.soma(k, (x, y, 0), rot)
        for dx, dy, t in dados: q = gira([[dx, dy, 0]], "z", rot)[0]; L.soma(barra(t, t, .1, "ceramicab"), (x + q[0], y + q[1], .16), rot)
        V, F, U = pilha(super_(lado * .36, lado * .36, 2.6, 24), [(0, .41), (-.02, .5), (-lado * .06, .58), (-lado * .16, .64), (-lado * .27, .66)], ponto("ouro")); H.append((V + [x, y, 0], F))
    for i in range(4):
        g = 90 * i; x, y = 6.55 * math.cos(rad(g)), 6.55 * math.sin(rad(g)); M.soma(caixa(3.4, 3.4, .28, .08, .03, "fotodiodo", "silicio", 2), (x, y, 0), g)
        g += 45; led(6.5 * math.cos(rad(g)), 6.5 * math.sin(rad(g)), 2.6, "led", [(-.42, .38, .52), (.42, .38, .52), (0, -.42, .52)], g)
    led(0, 0, 3.6, "ledc", [(-.55, .55, .6), (.55, .55, .6), (-.55, -.55, .6), (.55, -.55, .6)])
    for g in (62, 71, 109, 118, 152, 161, 199, 208, 242, 251, 289, 298): x, y = 8.45 * math.cos(rad(g)), 8.45 * math.sin(rad(g)); M.soma(smd(.62, .31, .3, f"cer{g % 4}"), (x, y, 0), g + 90)
    vira = lambda V: gira(np.asarray(V, float), "y", 180) + [0, 0, -4.15]
    V, F, U = M.fim(); P["sensores__pecas"] = [(vira(V), F, U)]; V, F, U = L.fim(); P["sensores__led"] = [(vira(V), F, U)]; P["sensores__lente"] = [(vira(V), F) for V, F in H]
    # halo: um disco por luz, somado por cima
    for i in range(5):
        x, y = (0, 0) if i == 4 else (6.5 * math.cos(rad(45 + 90 * i)), 6.5 * math.sin(rad(45 + 90 * i))); t = 3.4 if i == 4 else 2.7; V = np.array([(-t, -t, .67), (t, -t, .67), (t, t, .67), (-t, t, .67)], float) + [x, y, 0]; G.append((vira(V), [(0, 1, 2, 3)], np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float)))
    P["sensores__halo"] = G; return P


def tela_costas():
    """Atrás da tela: o cabo dobrado com o circuito que a comanda e o plugue."""
    P = {}; cam, _ = curva([(-7.2, 1.98), (-11.6, 1.94), (-13.6, 1.72), (-14.2, 1.3), (-13.3, .92), (-10.8, .86), (-8.6, .86)], 44); P["tela__flex"] = [_tira(cam, 7.4, 6.4)]
    M = Monte(); M.soma(caixa(5.0, 1.4, .34, .06, .03, "driver", "silicio", 2)); V, F, U = M.fim(); a = [(gira(V, "x", 180) + [0, -9.2, 1.93], F, U)]
    M = Monte(); M.soma(caixa(5.2, 1.8, .5, .2, .06, "plugue", "plastico", 3)); V, F, U = M.fim(); a.append((gira(V, "x", 180) + [0, -9.0, .82], F, U)); P["tela__pecas"] = a; return P


def haste(k=1.0):
    """O que a coroa leva para dentro da caixa, ao longo do próprio eixo: luva roscada, vedações e a roda do leitor óptico."""
    c, M = super_(1, 1, 2, 48), Monte(); per = [(0, -4.6, .5), (0, -4.5, .62), (0, -4.0, .62)]
    M.poe(*pilha(c, per + [(0, -3.96, .9), (0, -2.7, .9)], tom("inox"), (True, False)))
    ros = [(0, -2.7, 1.32)]
    for i in range(6): ros += [(0, -2.6 - 0 + i * .2, 1.5), (0, -2.5 + i * .2, 1.36)]
    M.poe(*pilha(c, [(0, -2.72, .9)] + ros + [(0, -1.36, 1.62), (0, -1.3, 1.7), (0, -.9, 1.7), (0, -.84, 1.6), (0, -.8, 1.1), (0, -.2, 1.1)], tom("latao"), (False, False)))
    roda = super_(1.75, 1.75, 2, 192, lambda f: -(np.cos(f * 24) > 0).astype(float)); M.poe(*pilha(roda, [(-.05, -3.86, 1, .32), (0, -3.82, 1, .32), (0, -3.52, 1, .32), (-.05, -3.48, 1, .32)], tom("preto"), (True, True)))
    O = [torno(super_(1.02, 1.02, 2, 40), [(.17 * math.cos(t), z + .17 * math.sin(t)) for t in np.arange(8) / 8 * TAU]) for z in (-.38, -.68)]
    return M.fim(), O


def montar():
    P = {}
    for f in (placa, parafusos, bateria, motor, som, chassi, bobina, tela_costas):
        for k, v in f().items(): P.setdefault(k, []).extend(v)
    P["vedacao__sinal"] = [torno(super_(18.35, 18.35), [(.33 * math.cos(t), 2.0 + .3 * math.sin(t)) for t in np.arange(10) / 10 * TAU])]
    return P


if __name__ == "__main__":
    from collections import Counter
    P = {**montar(), **sensores()}; tot = 0
    for k, v in P.items():
        t = sum(sum(len(f) - 2 for f in p[1]) for p in v); tot += t; print(k.ljust(22), t)
        for p in v: assert np.isfinite(p[0]).all() and max(max(f) for f in p[1]) < len(p[0]), k
    print("total", tot, "componentes", len(SMD), Counter(s["tipo"] for s in SMD)); print("atlas", max(y + h / 2 for _, y, _, h in REG.values()))
