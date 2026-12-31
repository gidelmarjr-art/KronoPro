"""Os relógios KronoPro, peça por peça. Cada parte sai como 'peca__material': o site e o estúdio separam por peça e pintam por material."""
import math
import numpy as np
from malha import TAU, arred, bloco, curva, disco, fita, gira, junta, ret, super_, torno, tubo

# a, b: meia largura e meia altura da caixa; n: forma do contorno; alt: espessura relativa; aro: acabamento do anel; pul: largura da pulseira no encaixe
MODELOS = [
    dict(slug="kairo", nome="Kairo", a=21.5, b=21.5, n=2.0, alt=1.0, aro="minutos", pul=22),
    dict(slug="alba", nome="Alba", a=19.0, b=19.0, n=2.0, alt=.84, aro="liso", pul=20),
    dict(slug="vesper", nome="Vésper", a=20.0, b=20.0, n=3.1, alt=.95, aro="liso", pul=22),
    dict(slug="norte", nome="Norte", a=18.0, b=21.5, n=4.6, alt=.92, aro="liso", pul=22),
    dict(slug="cume", nome="Cume", a=23.5, b=23.5, n=2.0, alt=1.18, aro="recartilha", pul=24),
    dict(slug="mare", nome="Maré", a=22.0, b=22.0, n=2.0, alt=1.1, aro="moeda", pul=22),
]
modelo = lambda s: next(m for m in MODELOS if m["slug"] == s)

# relevo do aro em função do ângulo
def _minutos(f):
    k = np.abs(((f / TAU * 60) + .5) % 1 - .5)      # distância ao minuto mais próximo
    h = np.abs(((f / TAU * 12) + .5) % 1 - .5) * 5
    return -np.clip((.13 - k) / .05, 0, 1) * np.where(h < .3, 1.8, 1)
_recartilha = lambda f: -np.clip(np.abs(np.sin(f * 14)) ** .5 * -1 + 1, 0, 1) * 2.4
_moeda = lambda f: -(.5 + .5 * np.cos(f * 120))
RELEVO = dict(minutos=(_minutos, .2, 960), recartilha=(_recartilha, .42, 720), moeda=(_moeda, .28, 960), liso=(None, 0, 240))


def planta(V, m):
    """UV visto de frente: 0..1 na largura total da caixa."""
    return np.stack([V[:, 0] / (2 * m["a"]) + .5, V[:, 1] / (2 * m["b"]) + .5], 1)


def externas(m, interno=False):
    """Caixa, aro, luz, tela, cristal, coroa e fundo: o que todo modelo tem."""
    k, P = m["alt"], {}
    c, a = super_(m["a"], m["b"], m["n"]), m["a"]

    # caixa em dois degraus, com uma fresta entre eles: o disco parece solto sobre a base
    per = arred([(-4.6, -3.7), (-1.9, -3.7, .5), (-.75, -1.55, .5), (-1.35, -1.15), (-1.35, -.75), (0, -.4, .35), (0, 1.75, .45), (-.75, 2.5, .25), (-1.6, 2.5), (-1.6, 1.9), (-2.7, 1.9), (-2.7, -2.7), (-4.6, -2.7)])
    P["caixa__metal"] = [torno(c, [(d, z * k) for d, z in per])]
    larg, lt = m["pul"] + 2.2, []
    # as pontes nascem na borda do degrau de baixo e descem para a pulseira
    for s in (1, -1):
        n = 16; xs = np.linspace(-larg / 2, larg / 2, 25)
        borda = lambda x, d: (m["b"] + d) * (1 - min(.999, abs(x) / (m["a"] + d)) ** m["n"]) ** (1 / m["n"])
        V, F = [], []
        for i in range(n):
            t = i / (n - 1); aperta = 1 - .09 * t ** 2
            z0 = (-1.0 - 2.5 * t ** 1.8) * k; esp = (2.0 - .55 * t) * k; ponta = math.sqrt(max(0, 1 - max(0, (t - .8) / .2) ** 2)) * .5 + .5
            cima, baixo = [], []
            for x in xs:
                q = min(1, (1 - abs(x) / (larg / 2)) / .09); q = .55 + .45 * math.sin(min(1, q) * math.pi / 2)
                y = borda(x, -2.6) * (1 - t) + (m["b"] + 4.0) * t
                cima.append((x * aperta, s * y, z0 + esp / 2 * q * ponta)); baixo.append((x * aperta, s * y, z0 - esp / 2 * q * ponta))
            V += cima + baixo[::-1]
        K = 2 * len(xs)
        for i in range(n - 1):
            for j in range(K):
                F.append((i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j))
        F += [tuple(range(K)), tuple(range((n - 1) * K, n * K))]
        lt.append((np.array(V), F))
    P["caixa__metal"] += lt

    # aro: anel fino com a marcação do modelo
    f, forca, N = RELEVO[m["aro"]]
    ca = super_(m["a"], m["b"], m["n"], N, f)
    per = arred([(-2.5, 2.5), (-.5, 2.5), (-.5, 3.2, .2), (-1.45, 4.25, .3), (-2.05, 4.25, .15), (-2.5, 3.6)], 3)
    P["aro__metal"] = [torno(ca, [(d, z * k, 1, forca if d > -1.7 and z > 2.6 else 0) for d, z in per])]

    # luz: o aro de 60 pontos, inclinado para dentro, entre o metal e a tela
    V, F = torno(c, [(-2.5, 3.55 * k), (-3.75, 2.95 * k)], False)
    ang = np.arctan2(V[:, 0], V[:, 1]) / TAU % 1    # 0 às 12 horas, sentido horário
    P["luz__luz"] = [(V, F, np.stack([ang, np.repeat([1, 0], len(V) // 2)], 1))]

    # tela: vidro preto com a imagem num disco logo à frente
    P["tela__vidro"] = [torno(c, [(-3.75, 2.05 * k), (-3.7, 2.15 * k), (-3.7, 2.9 * k), (-3.75, 2.95 * k)], False, (True, False))]
    V, F = torno(c, [(-3.75, 2.95 * k, 1), (-3.75, 2.95 * k, .5)], False, (False, True))
    lado = 2 * (min(m["a"], m["b"]) - 3.75)
    P["tela__imagem"] = [(V, F, np.stack([V[:, 0] / lado + .5, V[:, 1] / lado + .5], 1))]

    # cristal: domo raso, encostado no aro
    topo = [(-2.12, (3.85 + 1.05 * (1 - s * s)) * k, s) for s in (1, .985, .96, .92, .85, .75, .6, .4, .2, .04)]
    P["cristal__safira"] = [torno(c, [(-2.12, 3.3 * k), (-2.05, 3.4 * k), (-2.05, 3.75 * k)] + topo, False, (True, True))]

    # coroa às duas horas e botão às quatro
    dentes = super_(3.0, 3.0, 2, 288, lambda g: -(.5 + .5 * np.cos(g * 36)))
    V, F = torno(dentes, [(-.7, 0), (-.05, .25), (0, .5, 1, .16), (0, 2.0, 1, .16), (-.05, 2.2), (-.5, 2.55), (-.6, 2.5)], False, (True, True))
    Vs, Fs = torno(super_(2.35, 2.35, 2, 96), [(-.32, 2.5), (-.3, 2.62), (0, 2.62), (0, 2.5)], True)
    he, hf = disco(.9, 4.2, .1, (0, 0, -4.2), 24)
    ang_c = 24 if m["n"] < 2.5 else 0
    y0 = 0 if m["n"] < 2.5 else (m["b"] * .33)
    raio = m["a"] - .55
    def poe(V, ang, y=0, z=.55 * k):
        V = gira(np.asarray(V) * [.94 * k, .94 * k, 1], "y", 90); V[:, 0] += raio; return gira(V, "z", ang) + [0, y, z]
    P["coroa__metal"] = [(poe(V, ang_c, y0), F)]; P["coroa__sinal"] = [(poe(Vs, ang_c, y0), Fs)]; P["coroa__aco"] = [(poe(he, ang_c, y0), hf)]
    bV, bF = bloco(1.9, 7.2, 1.25, .95, .3)
    P["botao__metal"] = [(poe(bV, -24 if m["n"] < 2.5 else 0, 0 if m["n"] < 2.5 else -m["b"] * .3, .65 * k), bF)]

    # fundo: anel de cerâmica com janela de safira e os sensores atrás dela
    e = -4.7 if m["n"] < 2.5 else -4.9
    per = arred([(-3.0, -3.7), (-3.0, -4.0, .3), (e, -4.75, .5), (-a * .52, -4.95), (-a * .52, -4.2), (e, -3.7)])
    V, F = torno(c, [(d, z * k) for d, z in per]); P["fundo__ceramica"] = [(V, F, planta(V, m))]
    P["fundo__safira"] = [torno(super_(a * .48, a * .48), [(0, -4.2 * k), (0, -4.92 * k), (0, -5.12 * k, .8), (0, -5.2 * k, .5), (0, -5.22 * k, .1)], False, (True, True))]
    S, E, G = [], [], []
    S.append(disco(a * .46, .5, .05, (0, 0, -4.15 * k), 96))
    for i in range(8):
        g = i / 8 * TAU; x, y = math.cos(g) * a * .33, math.sin(g) * a * .33
        (E if i % 2 else G).append(disco(1.45 if i % 2 else 1.75, .22, .04, (x, y, -4.36 * k), 28, 2.0 if i % 2 else 4.0))
    E.append(disco(2.3, .22, .04, (0, 0, -4.36 * k), 40))
    P["sensores__placa"], P["sensores__led"], P["sensores__fotodiodo"] = S, E, G
    if interno:
        P.update(internas(m, c))
    return P


def internas(m, c):
    """O miolo do Kairo: vedação, antena, placa, bateria, motor, som, chassi e bobina."""
    P, rng = {}, np.random.default_rng(7)
    P["vedacao__sinal"] = [torno(super_(18.35, 18.35), [(.33 * math.cos(t), 2.0 + .3 * math.sin(t)) for t in np.arange(10) / 10 * TAU])]
    # cabo que liga a tela à placa
    cam, _ = curva([(-9, 2.02), (-13.5, 1.9), (-15.6, 1.5), (-14.6, .95), (-12, .95)], 40)
    P["tela__cabo"] = [fita(cam, lambda t: np.array([(-3.2, 0), (3.2, 0), (3.2, .12), (-3.2, .12)]))[:2]]

    # placa: disco com recortes para a coroa e os parafusos
    def recorte(f):
        g = lambda alvo, larg: np.clip(1 - np.abs((f - alvo + math.pi) % TAU - math.pi) / larg, 0, 1)
        liso = lambda x: x * x * (3 - 2 * x)
        return -(liso(g(math.radians(24), .2)) * 3.4 + liso(g(math.radians(204), .34)) * 2.2 + sum(liso(g(math.radians(w), .11)) * 1.4 for w in (70, 140, 250, 320)))
    cp = super_(17.1, 17.1, 2, 480, recorte)
    V, F = torno(cp, [(-.05, .55, 1, 1), (0, .6, 1, 1), (0, 1.1, 1, 1), (-.05, 1.15, 1, 1)], False, (True, True))
    P["placa__placa"] = [(V, F, np.stack([V[:, 0] / 34.2 + .5, V[:, 1] / 34.2 + .5], 1))]
    z = 1.15
    grandes = [(-2.2, 2.4, 9.4, 9.4), (8.3, 6.6, 6.2, 5.0), (6.6, -5.4, 7.6, 5.8), (-6.6, -8.4, 8.4, 5.2), (-10.8, 3.6, 4.2, 6.2), (1.0, 11.6, 5.4, 3.4), (1.6, -13.2, 7.4, 2.0)]
    V, F = bloco(9.4, 9.4, .5, .5, .05, (-2.2, 2.4, z)); P["placa__substrato"] = [(V, F)]
    V, F = bloco(7.4, 7.4, .5, .25, .08, (-2.2, 2.4, z + .5)); P["chip__chip"] = [(V, F, np.stack([(V[:, 0] + 2.2) / 7.4 + .5, (V[:, 1] - 2.4) / 7.4 + .5], 1))]
    P["placa__escudo"] = [bloco(7.6, 5.8, .8, .4, .14, (6.6, -5.4, z)), bloco(8.4, 5.2, .75, .4, .14, (-6.6, -8.4, z))]
    P["placa__resina"] = [bloco(6.2, 5.0, .7, .15, .06, (8.3, 6.6, z)), bloco(4.2, 6.2, .6, .15, .06, (-10.8, 3.6, z)), bloco(5.4, 3.4, .55, .15, .06, (1.0, 11.6, z)), bloco(7.4, 2.0, .6, .2, .08, (1.6, -13.2, z))]
    ouro, corpo, livre = [], [], [(x, y, w / 2 + .35, h / 2 + .35) for x, y, w, h in grandes]
    tent = 0
    while len(corpo) < 150 and tent < 6000:
        tent += 1
        g, r = rng.random() * TAU, 15.4 * math.sqrt(rng.random()); x, y = r * math.cos(g), r * math.sin(g)
        w, h = (1.0, .5) if rng.random() < .8 else (1.6, .8)
        if rng.random() < .5: w, h = h, w
        if (abs(x - 14) < 3.4 and abs(y - 6) < 3.4) or any(abs(x - X) < W + w / 2 and abs(y - Y) < H + h / 2 for X, Y, W, H in livre): continue
        livre.append((x, y, w / 2 + .22, h / 2 + .22)); a = .42 if max(w, h) < 1.2 else .6
        corpo.append(bloco(w * (.56 if w > h else 1), h * (.56 if h > w else 1), a, .04, .03, (x, y, z), 1))
        for s in (-1, 1):
            d = (s * w * .37, 0) if w > h else (0, s * h * .37)
            ouro.append(bloco(w * .26 if w > h else h if False else w, h if w > h else h * .26, a + .02, .04, .03, (x + d[0], y + d[1], z), 1))
    for i in range(14): ouro.append(bloco(.28, .9, .22, .05, .04, (-1.4 + i * .46, -14.1, z), 1))
    P["placa__capacitor"], P["placa__ouro"] = corpo, ouro

    # parafusos com fenda em estrela
    pf = []
    for w in (70, 140, 250, 320):
        x, y = 16.0 * math.cos(math.radians(w)), 16.0 * math.sin(math.radians(w))
        cab = torno(super_(.95, .95, 2, 36), [(-.55, -.0), (-.5, -2.4), (-.35, -2.6), (-.35, 0), (-.05, 0), (0, .08), (0, .42), (-.12, .52)], False, (True, False))
        fur = torno(super_(.5, .5, 2, 36, lambda f: -(.5 + .5 * np.cos(f * 6))), [(.33, .52, 1, 0), (0, .52, 1, .14), (0, .18, 1, .14)], False, (False, True))
        for V, F in (cab, fur): pf.append((V + [x, y, 1.15], F))
    P["parafusos__aco"] = pf

    # bateria, motor e alto-falante dividem o mesmo andar
    V, F = torno(ret(20.6, 24.6, 3.2, 8), [(-.35, -1.75), (0, -1.45), (0, .0), (-.35, .3)], False, (True, True))
    P["bateria__bateria"] = [(V, F, np.stack([V[:, 0] / 20.6 + .5, V[:, 1] / 24.6 + .5], 1))]
    V, F = bloco(7, 1.7, .5, .3, .1, (0, 11.6, .28)); P["bateria__fita"] = [(V, F)]
    P["motor__aco"] = [bloco(4.3, 13.6, 2.0, .9, .25, (13.2, -1.2, -1.75))]
    P["motor__ouro"] = [bloco(1.4, .7, .14, .1, .03, (13.2, s, .25)) for s in (3.4, 1.9)]
    P["som__resina"] = [bloco(4.3, 13.6, 2.0, .9, .25, (-13.2, 0, -1.75))]
    P["som__malha"] = [bloco(2.6, 9.6, .16, 1.2, .05, (-13.2, 0, .25))]

    # chassi: prato de polímero com parede baixa
    P["chassi__polimero"] = [torno(super_(18.3, 18.3), [(0, -2.35), (0, .3), (-.8, .3), (-.8, -2.0), (-9, -2.0), (-9, -2.35)])] + \
        [disco(1.25, 2.4, .1, (16.0 * math.cos(math.radians(w)), 16.0 * math.sin(math.radians(w)), -2.0), 28) for w in (70, 140, 250, 320)]
    P["chassi__sinal"] = [bloco(1.0, 5.4, .1, .4, .02, (16.6 * math.cos(math.radians(w)), 16.6 * math.sin(math.radians(w)), .28)) for w in (180,)]

    # bobina de carga: fio de cobre em espiral sobre ferrite
    voltas, pts = 9, []
    for i in range(voltas * 72 + 1):
        t = i / 72; r = 7.6 + t * .74; pts.append((r * math.cos(t * TAU), r * math.sin(t * TAU), -2.86))
    P["bobina__cobre"] = [tubo(pts, .3, 7)]
    P["bobina__ferrite"] = [torno(super_(15.1, 15.1), [(0, -2.42), (0, -2.56), (-8.2, -2.56), (-8.2, -2.42)])]
    return P


# ---------- pulseiras ----------
def caminho(m, n=120):
    """Meia volta no pulso, do encaixe até o fecho, no plano (y, z)."""
    y0, k = m["b"] + 3.3, m["alt"]
    P, _ = curva([(y0, -3.35 * k), (y0 + 4.2, -7.4), (y0 + 6.6, -15), (y0 + 5.6, -25.5), (y0 - 1, -36), (y0 - 12, -43.6), (0, -46.6)], n)
    return P


def pulseira(m, tipo):
    """Duas metades (A nas 12 horas, B nas 6), cada uma com suas partes por material."""
    L, out = m["pul"], {}
    for nome, s in (("A", 1), ("B", -1)):
        C = caminho(m)
        if nome == "B" and tipo != "metal": C = C[:119]                      # a ponta termina debaixo do fecho
        larg = lambda t: L * (1 - .2 * min(1, t * 1.25))
        esp = {"silicone": lambda t: 3.1 - 1.0 * min(1, t * 2.2), "couro": lambda t: 3.6 - 1.7 * min(1, t * 2.6), "trama": lambda t: 2.0}.get(tipo)
        P = {}
        if tipo != "metal":
            def secao(t):
                w, h = larg(t), esp(t); r = h * (.42 if tipo == "couro" else .48); base = ret(w, h, r, 4)()
                y = base[:, 1].copy()
                if tipo == "silicone": y += np.where(y > 0, -.42 * np.clip(1 - (np.abs(base[:, 0]) / (w * .2)) ** 6, 0, 1), 0)  # canal central
                return np.stack([base[:, 0], y], 1)
            if tipo == "silicone":                                                # mais pontos no topo, para o canal existir
                def secao(t, _=None):
                    w, h = larg(t), esp(t); xs = np.linspace(-w / 2 + h * .45, w / 2 - h * .45, 29)
                    canal = -.5 * np.clip((w * .17 - np.abs(xs)) / .9, 0, 1) ** .7
                    a = np.linspace(math.pi / 2, -math.pi / 2, 9)[1:-1]
                    dir_ = [(w / 2 - h * .45 + math.cos(q) * h * .45, math.sin(q) * h / 2) for q in a]
                    return np.array([(x, h / 2 + c) for x, c in zip(xs, canal)] + dir_ + [(w / 2 - h * .45, -h / 2), (-w / 2 + h * .45, -h / 2)] + [(-x, y) for x, y in dir_[::-1]])
            V, F, UV = fita(C, secao); P[tipo] = [(V, F, UV / L)]
            T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
            def em(t, x, alto, V):                                               # leva uma peça plana (x, comprimento, altura) até a pulseira
                i = min(len(C) - 1, int(t * (len(C) - 1))); u, nrm = T[i], np.array([-T[i][1], T[i][0]]); V = np.asarray(V)
                q = C[i][None] + V[:, 1:2] * u + (V[:, 2:3] + alto) * nrm
                return np.column_stack([V[:, 0] + x, q])
            if tipo == "couro":
                pts = [(em(t, x * (larg(t) / 2 - 1.35), esp(t) / 2 - .1, bloco(.42, 1.7, .26, .2, .1, k=2)[0]), bloco(.42, 1.7, .26, .2, .1, k=2)[1]) for t in np.linspace(.03, .93, 27) for x in (-1, 1)]
                P["linha"] = pts
            if nome == "A":
                w = larg(1); V, F = bloco(w + 3.4, 8.6, 1.3, 1.3, .4); P.setdefault("metal", []).append((em(.985, 0, 1.0, V), F))
                if tipo == "couro":
                    b = bloco(w + 1.6, 3.4, .9, .5, .3); P["couro"].append((*[(em(.86, 0, .9, b[0]))], b[1], np.zeros((len(b[0]), 2))))
            else:
                if tipo == "silicone":
                    P["furo"] = [(em(t, 0, esp(t) / 2 - .46, disco(1.0, .06, .01)[0]), disco(1.0, .06, .01)[1]) for t in np.linspace(.52, .93, 8)]
        else:
            comp = np.linalg.norm(np.diff(C, axis=0), axis=1).sum(); n = 13; passo = comp / n; elos = []
            i_de = lambda t: min(len(C) - 1, max(0, int(round(t * (len(C) - 1)))))
            T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
            for i in range(n):
                t = (i + .5) / n; j = i_de(t); u, nrm = T[j], np.array([-T[j][1], T[j][0]]); w = larg(t); h = 2.9 - .6 * min(1, t * 2)
                def leva(V, x, desl):
                    q = C[j][None] + (V[:, 1:2] + desl) * u + (V[:, 2:3] - h / 2) * nrm; return np.column_stack([V[:, 0] + x, q])
                cen = bloco(w * .46, passo * .93, h, .7, .32, k=3); lad = bloco(w * .25, passo * .93, h * .92, .7, .32, k=3)
                elos.append((leva(cen[0], 0, 0), cen[1]))
                for x in (-1, 1): elos.append((leva(lad[0], x * w * .372, passo * .5 if i < n - 1 else 0), lad[1]))
            P["metal"] = elos
        for mat, partes in P.items():
            out[f"pulseira{nome}_{tipo}__{mat}"] = [((np.asarray(p[0]) * [1, s, 1]) if s == 1 else np.asarray(p[0]) * [-1, -1, 1], *p[1:]) for p in partes]
    return out


PULSEIRAS = ("silicone", "couro", "trama", "metal")


def pecas(m, interno=False, pulseiras=PULSEIRAS, caixa=True):
    P = externas(m, interno) if caixa else {}
    for t in pulseiras: P.update(pulseira(m, t))
    return P


def solida(partes):
    """Junta as partes de um mesmo material numa malha só, com o UV de cada uma (ou zero)."""
    V, F = junta([(p[0], p[1]) for p in partes])
    UV = np.concatenate([p[2] if len(p) > 2 else np.zeros((len(p[0]), 2)) for p in partes])
    return V, F, UV


if __name__ == "__main__":
    for m in MODELOS:
        P = pecas(m, m["slug"] == "kairo"); t = {k: solida(v) for k, v in P.items()}
        ruins = [k for k, (V, F, UV) in t.items() if not np.isfinite(V).all() or max(max(f) for f in F) >= len(V)]
        print(m["slug"], len(t), "partes", sum(len(v[0]) for v in t.values()), "vértices", "RUINS:" + str(ruins) if ruins else "ok")
