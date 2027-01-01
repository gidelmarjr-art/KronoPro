"""Fotografa a coleção. Uso, na pasta estudio: python fotografar.py grupo[:nome,nome] ... [esc=.4]
Grupos: hero, produto, dia, recurso, detalhe, faixa, novos, aberto, janela, raiox, mesa, frente, oficina, uso. `esc` reduz tamanho e amostras para provas, que saem em estudio/provas."""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Vector
import relogio
from malha import ret, super_, torno, bloco
from cena import *
from cena import _novo, _grao, _imagem

ESC = 1.0
FOTOS = os.path.join(PUB, "fotos")
TELAS = os.path.join(AQUI, "telas")
tela = lambda n: os.path.join(TELAS, n + ".png") if n else None
R = math.radians


def quadro(w, h, amostras=110, **k): return zera(int(w * ESC), int(h * ESC), max(16, int(amostras * (ESC if ESC < 1 else 1))), **k)
def salva(nome, q=88): rende(os.path.join(FOTOS if ESC == 1 else os.path.join(AQUI, "provas"), nome), q)
def tinta(cor, rug=.7, spec=.25, grao=None):
    m, nt, b = _novo("tinta", Base_Color=hexa(cor), Roughness=rug, Specular_IOR_Level=spec)
    if grao: _grao(nt, b, *grao)
    return m
def solido(nome, VF, mat, escala=1.0, pos=(0, 0, 0), rot=(0, 0, 0)):
    o = malha(nome, np.asarray(VF[0]) * escala, VF[1], None, mat); o.location = pos; o.rotation_euler = rot; return o
def caixa(w, d, h, mat, pos=(0, 0, 0), rot=(0, 0, 0), q=.12): return solido("caixa", bloco(w, d, h, .25, q), mat, 1, pos, rot)
def pousa(raiz, chao=0.0):
    """Desce o relógio até encostar no chão."""
    bpy.context.view_layer.update(); z = min((o.matrix_world @ v.co).z for o in raiz.children_recursive if o.type == "MESH" for v in o.data.vertices); raiz.location.z += chao - z


def enquadra(r, px, py, zoom=1.0):
    """Leva o centro do mostrador ao ponto (px, py) da foto deslocando a lente, sem mudar a perspectiva, e crava o foco nele."""
    bpy.context.view_layer.update(); sc = bpy.context.scene; cam = sc.camera; cam.data.lens *= zoom; bpy.context.view_layer.update(); c = r.matrix_world @ Vector((0, 0, 3)); p = world_to_camera_view(sc, cam, c); prop = sc.render.resolution_y / sc.render.resolution_x
    cam.data.shift_x += p.x - px; cam.data.shift_y += (p.y - (1 - py)) * prop
    cam.data.dof.focus_distance = (c - cam.location).dot(cam.matrix_world.to_quaternion() @ Vector((0, 0, -1)))


# ---------- hero ----------
HORAS = {   # cor do túnel, sol (direção, cor, força), céu (cor, força), fundo
    "manha": ("#9db5ab", (.72, .5, -.34), "#ffdfb4", 6.0, "#d5e4e2", 1.9, "#f1f6f0"),
    "dia":   ("#86a9c4", (.42, .42, -.72), "#fff4e4", 6.4, "#c2d9ec", 1.9, "#e6f1f9"),
    "tarde": ("#d98763", (-.8, .5, -.30), "#ffd09a", 6.4, "#f0c4ad", 1.35, "#ffe0bd"),
    "noite": ("#52638a", (-.45, .5, -.62), "#a9c2ff", 7.0, "#7484a8", 1.5, "#7f9cd0"),
}


def tunel(cor, fundo):
    """Anéis em fila com doze marcas cada um: por dentro, um mostrador. A luz entra pelos vãos."""
    m = tinta(cor, .62, .3, (3, .05, .02)); V, F = torno(super_(26, 26, 2, 240), [(0, .5), (.5, 0), (16, 0), (16, 6.4), (.5, 6.4), (0, 5.9)])
    for i in range(11):
        y = -16 + i * 15.5; solido("anel", (V, F), m, 1, (0, y, 0), (R(-90), 0, 0))
        for h in range(12):
            a = h / 12 * math.tau; o = solido("marca", bloco(1.7 if h % 3 else 3.0, 4.6, 5.2, .3, .2), m, 1, (math.sin(a) * 25.2, y + .6, math.cos(a) * 25.2))
            o.rotation_euler = (Euler((0, a, 0)).to_matrix() @ Euler((R(-90), 0, 0)).to_matrix()).to_euler()
    solido("fim", bloco(260, 260, 1, 1, .1), _novo("fim", Base_Color=(0, 0, 0, 1), Emission_Color=hexa(fundo), Emission_Strength=1.0)[0], 1, (0, 175, 0), (R(90), 0, 0))


def hero(qual):
    pose = Euler((R(74), 0, R(-25)), "XYZ")
    for hora in (qual or HORAS):
        cor, dir_, csol, fsol, ceu, fceu, fundo = HORAS[hora]
        for camada in ("fundo", "relogio"):
            quadro(2400, 1500, 90 if camada == "fundo" else 140, transp=camada == "relogio"); mundo(fceu, ceu); tunel(cor, fundo); sol(dir_, fsol, csol, 1.2).visible_glossy = False
            cam = camera((0, -58, 0), (0, 0, 0), 42)
            if camada == "fundo":
                cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = .05; cam.data.dof.focus_distance = 58
            else:
                for o in bpy.context.scene.objects:
                    if o.type == "MESH": o.visible_camera = False
                r, _ = monta("kairo", "titanio", "silicone", tela=None, luz="luz", brilho=0.0); r.scale = (.27,) * 3; r.rotation_euler = pose; r.location = (.6, 0, -1.5)
                area((-16, -26, 22), (0, 0, 0), 12, 2700 if hora != "noite" else 1700, "#f2f6ff" if hora != "noite" else "#b4c8ff", 6).visible_glossy = False; area((22, -10, 6), (0, 0, 0), 4, 1500 if hora != "noite" else 1300, csol, 22).visible_glossy = False; area((0, -40, -16), (0, 0, 0), 18, 700, ceu, 6)
                bpy.context.view_layer.update(); L = 19.2; sc = bpy.context.scene
                q = [world_to_camera_view(sc, cam, r.matrix_world @ Vector((x * L, y * L, 3.15))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
                json.dump([[round(p.x, 5), round(1 - p.y, 5)] for p in q], open(os.path.join(AQUI, "..", "frontend", "src", "lib", "relogio", "hero.json"), "w"))
            salva(f"hero/{hora}-{camada}.{'webp' if camada == 'relogio' else 'jpg'}", 86)


# ---------- produto ----------
CORES_DE = json.load(open(os.path.join(AQUI, "..", "frontend", "src", "lib", "catalogo", "cores-de.json"), encoding="utf-8"))
PAREDE = dict(titanio="#c3ced3", grafite="#b2b9be", aco="#b3cbdc", noite="#8fa8cd", champanhe="#d6c2b1")


def estudio(cor, chao=0):
    """Parede curva da cor do acabamento, com uma sombra longa de janela."""
    n = 40; pts = [(-120, 0), (0, 0)] + [(14 * math.sin(t), 14 - 14 * math.cos(t)) for t in np.linspace(0, math.pi / 2, n)] + [(14, 120)]
    V, F = [], []
    for y, z in pts: V += [(-160, y + 16, z + chao), (160, y + 16, z + chao)]
    for i in range(len(pts) - 1): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    return solido("parede", (np.array(V, float), F), tinta(cor, .8, .15))


def luz_produto():
    area((-9, -12, 15), (0, 0, 2.5), 6, 1500, "#f4f8ff", 6); area((13, -2, 8), (0, 0, 2.5), 2.2, 620, "#ffe9d2", 12); area((0, 9, 14), (0, 0, 2), 10, 520, "#ffffff", 3); mundo(.68, "#eaf0f4")


def produto(qual):
    for s, dados in CORES_DE.items():
        if qual and s not in qual: continue
        for i, (cor, pul, t) in enumerate(dados):
            quadro(1200, 1200, 90); estudio(PAREDE[cor]); luz_produto()
            r, _ = monta(s, cor, pul, tela=tela(t), luz="luz", brilho=1); r.rotation_euler = Euler((R(72), 0, R(-24)), "XYZ"); pousa(r); camera((0, -40, 7.2), (.55, 0, 3.05), 136); salva(f"{s}-{cor}-frente.jpg")
            if i == 0:
                quadro(1200, 1200, 90); estudio(PAREDE[cor]); luz_produto()
                r, _ = monta(s, cor, pul, tela=tela(t), luz="luz", brilho=1); r.rotation_euler = Euler((R(64), 0, R(-68)), "XYZ"); pousa(r); camera((0, -40, 8.5), (0, 0, 2.65), 138); salva(f"{s}-{cor}-perfil.jpg")


# ---------- um dia ----------
def lencol(cor):
    n = 220; x = np.linspace(-26, 26, n); X, Y = np.meshgrid(x, x); rng = np.random.default_rng(5); Z = np.zeros_like(X)
    for _ in range(26):
        a, f, p = rng.uniform(-.5, .9), rng.uniform(.12, .75), rng.uniform(0, 7); u = X * math.cos(a) + Y * math.sin(a); Z += np.abs(np.sin(u * f + p + .5 * np.sin(Y * .21 + p))) ** 1.8 * .5 / (f * 3.6)
    Z -= Z.max() * np.exp(-((X - .3) ** 2 + Y ** 2) / 26) * .55; V = np.stack([X, Y, Z], -1).reshape(-1, 3); F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]
    return solido("pano", (V, F), tinta(cor, .9, .1, (60, .12, .01)))


def persiana(dir_, n=9, passo=2.6, larg=1.5, centro=(0, 0, 14)):
    m = tinta("#222222"); d = Vector(dir_).normalized()
    for i in range(n): o = caixa(46, larg, .15, m, Vector(centro) + Vector((0, (i - n / 2) * passo, 0))); o.visible_camera = False


def dia(qual):
    def c1():      # 06:40, lençol e luz de persiana
        mundo(.32, "#a9c4d8"); lencol("#b9ccd8"); d = (.62, .34, -.5); sol(d, 5.2, "#ffdcae", .8); persiana(d, 10, 2.7, 1.45, (-15, -8, 13))
        r, _ = monta("alba", "champanhe", "couro", tela=tela("sono"), luz="luz-seis", brilho=1.1); r.rotation_euler = Euler((R(30), R(-6), R(-16)), "XYZ"); r.location = (.2, 0, 3.6); camera((2, -34, 25), (0, -.6, 3.4), 100, 5); return r
    def c2():      # 09:15, folhas empilhadas
        mundo(.5, "#dfe6ea"); m = tinta("#d5dbdd", .85, .1); solido("mesa", bloco(90, 90, 1, 1, .1), tinta("#4f6a78", .6), 1, (0, 0, -1)); rng = np.random.default_rng(2)
        for i in range(11): caixa(21, 29.7, .16, m, (rng.uniform(-.5, .5) - 1, 1 + rng.uniform(-.5, .5), i * .16), (0, 0, R(rng.uniform(-3, 3) + 12)), .02)
        caixa(.75, 18, .75, tinta(SINAL, .4), (-6.4, -1, 1.78), (0, 0, R(-31)), .2); area((-16, 6, 20), (0, 0, 2), 9, 2600, "#fffaf2", 9); sol((.5, -.45, -.6), 2.4, "#fff3df", 2)
        r, _ = monta("vesper", "noite", "trama", tela=tela("reuniao"), luz="luz-arco", brilho=1.1); r.rotation_euler = Euler((R(38), 0, R(14)), "XYZ"); pousa(r, 1.76); camera((-2, -36, 24), (.4, -.4, 4), 100, 5.5); return r
    def c3():      # 12:30, degraus ao sol
        mundo(.55, "#bcd7ea"); m = tinta("#d99a3c", .8, .15, (9, .1, .02)); solido("chao", bloco(120, 120, 1, 1, .1), m, 1, (0, 0, -1))
        for i in range(6): caixa(60, 9, 3.0 * (i + 1), m, (0, 6 + i * 7, 0), q=.18)
        caixa(6, 6, 30, m, (-17, 1, 0), q=.18); sol((.62, .36, -.62), 7.5, "#fff2da", .5)
        r, _ = monta("mare", "aco", "silicone", tela=tela("rota"), luz="luz-direita", brilho=1.6); r.rotation_euler = Euler((R(66), 0, R(-20)), "XYZ"); r.location = (1, -2.6, 0); pousa(r); camera((-3, -40, 12), (.8, 0, 4.2), 92, 6); return r
    def c4():      # 15:20, copos
        mundo(.5, "#dcebe6"); solido("mesa", bloco(120, 120, 1, 1, .1), tinta("#6f9385", .45, .4), 1, (0, 0, -1)); v = vidro("copo", "#f4fffb", 1.45); a = vidro("agua", "#eefaff", 1.33)
        for x, y, e in ((-8.2, 4.5, 1), (8.6, 6, 1.12), (13, -1, .86)):
            solido("copo", torno(super_(3.4, 3.4, 2, 96), [(-.35, 0), (0, .3), (.45, 9), (.4, 9.2), (.25, 9.1), (-.2, .9), (-.5, .7)], False, (True, True)), v, e, (x, y, 0)); solido("agua", torno(super_(3.15, 3.15, 2, 96), [(-.1, .95), (.2, 5.6)], False, (True, True)), a, e, (x, y, .02))
        sol((-.62, .1, -.5), 5.5, "#fff0d2", .8); area((-12, -10, 16), (0, 0, 3), 7, 1100, "#ffffff", 7)
        r, _ = monta("norte", "aco", "metal", tela=tela("traducao"), luz="luz", brilho=1.2); r.rotation_euler = Euler((R(68), 0, R(-14)), "XYZ"); pousa(r); camera((1, -42, 10.5), (.4, 0, 3.9), 94, 5); return r
    def c5():      # 18:10, pista de corrida
        mundo(.38, "#e3a88b"); solido("pista", bloco(400, 400, 1, 1, .1), tinta("#a8371f", .95, .15, (16, .9, .05)), 1, (0, 0, -1)); b = tinta("#f1ece6", .9, .1, (16, .7, .04))
        for x in (-13, 3.5, 20): solido("raia", bloco(1.7, 400, .06, .1, .01), b, 1, (x, 60, 0), (0, 0, R(9)))
        sol((-.8, .42, -.27), 6.8, "#ffb067", .7); area((-14, -14, 14), (0, 0, 3), 8, 900, "#ffd9c4", 8)
        r, _ = monta("cume", "grafite", "trama", tela=tela("corrida"), luz="luz-seis", brilho=1.6); r.rotation_euler = Euler((R(62), 0, R(-30)), "XYZ"); r.location = (-1.5, 0, 0); pousa(r); camera((0, -40, 9.5), (-.2, 0, 4), 92, 4.5); return r
    def c6():      # 22:30, cabeceira
        mundo(.5, "#3a5488"); solido("mesa", bloco(90, 60, 1.6, 1, .2), tinta("#1a2540", .5, .4), 1, (0, 0, -1.6)); caixa(15, 21, 1.7, tinta("#27457a", .7), (-1, 1.5, 0), (0, 0, R(18))); caixa(14.4, 20.4, 1.3, tinta("#c9d0da", .9), (-1, 1.45, .2), (0, 0, R(18)), .02)
        caixa(13.6, 19.6, 1.8, tinta("#c8492a", .7), (-.6, 1.8, 1.72), (0, 0, R(10))); m, *_ = _novo("lua", Base_Color=(0, 0, 0, 1), Emission_Color=hexa("#ffcf9b"), Emission_Strength=5.5)
        solido("abajur", torno(super_(4.2, 4.2, 2, 128), [(4.2 * (math.sin(t) - 1), 4.2 - 4.2 * math.cos(t)) for t in np.linspace(.02, math.pi - .02, 40)], False, (True, True)), m, 1, (15, 13, 0)); area((-14, -4, 18), (0, 0, 3), 6, 1100, "#9db9ff", 10)
        r, _ = monta("kairo", "grafite", "silicone", tela=tela("alarme"), luz="luz-seis", brilho=.8); r.rotation_euler = Euler((R(40), 0, R(-12)), "XYZ"); r.location = (.2, -.5, 0); pousa(r, 3.52); camera((1, -36, 20), (.8, 0, 5.4), 92, 4.5); return r
    for i, f in enumerate((c1, c2, c3, c4, c5, c6)):
        if qual and str(i + 1) not in qual: continue
        quadro(2200, 1240, 110); enquadra(f(), .69, .52, 1.42); salva(f"dia-{i + 1}.jpg")


# ---------- recursos, detalhes e faixa ----------
def recurso(qual):
    def aro():     # o aro de luz, de cima, no escuro
        mundo(.5, "#2b3f66"); solido("chao", bloco(120, 120, 1, 1, .1), tinta("#0e1524", .35, .5), 1, (0, 0, -1)); area((-10, 8, 12), (0, 0, 3), 5, 1500, "#9db6ff", 9); area((12, -6, 5), (0, 0, 3), 2, 700, "#ffd2b0", 9)
        r, _ = monta("kairo", "grafite", "silicone", tela=tela("escuta"), luz="luz", brilho=1.7); r.rotation_euler = Euler((R(52), 0, R(-18)), "XYZ"); pousa(r); camera((0, -30, 21), (.2, 0, 3.7), 118, 5); return r
    def pulso():   # os sensores do fundo
        mundo(.4, "#d6e0e0"); estudio("#7c998f"); luz_produto(); r, _ = monta("kairo", "aco", None, True, tela=None, luz="luz", brilho=1.0); r.rotation_euler = Euler((R(-64), R(8), R(28)), "XYZ"); r.location = (0, 0, 4.4); camera((0, -30, 6), (.1, 0, 4.3), 128); return r
    def treino():  # três relógios em fila
        frente = None
        mundo(.5, "#e9b79f"); estudio("#d5663c"); sol((-.7, .4, -.42), 5, "#ffd6a0", .7); area((-9, -14, 14), (0, 0, 3), 7, 1300, "#ffffff", 7)
        for i, (s, c, p, t) in enumerate((("cume", "titanio", "silicone", "corrida"), ("mare", "noite", "trama", "pulso"), ("alba", "aco", "silicone", "ponteiros"))):
            r, _ = monta(s, c, p, tela=tela(t), luz="luz", brilho=1.2); r.rotation_euler = Euler((R(70), 0, R(-38)), "XYZ"); r.location = (-4.4 + i * 4.6, -3.6 + i * 4.2, 0); pousa(r); frente = r if i == 0 else frente
        camera((-1, -44, 11), (.3, 0, 3), 96, 5); return frente
    def carga():   # pousado no carregador
        mundo(.45, "#cfdbe4"); solido("mesa", bloco(120, 120, 1, 1, .1), tinta("#5d83a5", .5, .4), 1, (0, 0, -1)); solido("base", torno(super_(4.6, 4.6, 2, 160), [(-.4, 0), (0, .3), (0, 1.1), (-.4, 1.45), (-1.9, 1.45), (-2.1, 1.2)], False, (True, True)), material("metal", "titanio"), 1, (0, 0, 0))
        area((-12, 2, 18), (0, 0, 2), 7, 1800, "#ffffff", 7); sol((.6, -.2, -.55), 3, "#fff0dc", 1)
        r, _ = monta("kairo", "titanio", "silicone", tela=tela("carga"), luz="luz-seis", brilho=1.1); r.rotation_euler = Euler((R(8), R(4), R(-20)), "XYZ"); r.location = (0, 0, 1.9); [setattr(o, "hide_render", True) for o in r.children_recursive if "pulseira" in o.name]; camera((3, -26, 25), (0, 0, 1.6), 100, 6); return r
    for n, f in dict(aro=aro, pulso=pulso, treino=treino, carga=carga).items():
        if qual and n not in qual: continue
        quadro(1240, 1440, 110); r = f(); enquadra(r, .36 if n == "treino" else .5, .55 if n == "treino" else .5); salva(f"recurso-{n}.jpg")


def detalhe(qual):
    def perto(s, c, p, rot, alvo, pos, mm, parede, t="mostrador", f=7):
        mundo(.4, "#e6edf1"); estudio(parede); luz_produto(); r, _ = monta(s, c, p, tela=tela(t), luz="luz", brilho=1.1); r.rotation_euler = Euler([R(v) for v in rot], "XYZ"); r.location = (0, 0, 4.5); camera(pos, alvo, mm, f)
    cenas = dict(
        coroa=lambda: perto("kairo", "titanio", "silicone", (70, 0, -52), (1.0, -1.5, 5.4), (9, -26, 8), 190, "#9fb0b8"),
        aro=lambda: perto("mare", "champanhe", "couro", (56, 0, -20), (-1.2, -.6, 5.8), (-8, -24, 13), 190, "#a98f7f", "ponteiros"),
        ponte=lambda: perto("vesper", "noite", "couro", (30, 0, -34), (-.6, -1.9, 3.6), (-10, -26, 12), 170, "#7d95b8", "ponteiros"),
        elos=lambda: perto("norte", "aco", "metal", (62, 0, -72), (.9, -.4, 3.0), (4, -28, 8), 150, "#93a4ad", "ponteiros"))
    for n, f in cenas.items():
        if qual and n not in qual: continue
        quadro(1500, 1100, 110); f(); salva(f"detalhe-{n}.jpg")


def faixa(qual):
    """Os dez em duas fileiras, vistos de cima. O texto do site entra embaixo."""
    quadro(*((1000, 1900) if qual and "pe" in qual else (2400, 1350)), 110); mundo(.42, "#c3d3df"); solido("chao", bloco(300, 300, 1, 1, .1), tinta("#46698c", .7, .25), 1, (0, 0, -1)); sol((.62, .3, -.5), 5.6, "#ffe8c9", .6); area((-20, 10, 26), (0, 0, 0), 12, 2600, "#ffffff", 12)
    tras = (("alba", "champanhe", "couro", "ponteiros"), ("norte", "aco", "metal", "aviso"), ("kairo", "titanio", "silicone", "mostrador"), ("cume", "grafite", "trama", "corrida"), ("vesper", "noite", "couro", "pulso"))
    perto = (("mare", "aco", "silicone", "ponteiros"), ("nivel", "titanio", "couro", "mostrador"), ("prumo", "champanhe", "metal", "mostrador"), ("basalto", "grafite", "metal", "mostrador"), ("seixo", "champanhe", "silicone", "mostrador"))
    em_pe = qual and "pe" in qual; dez = [*tras, *perto]                # para o celular: a mesma cena em três fileiras, com o texto embaixo
    if em_pe: filas = (([dez[k] for k in (0, 2, 6)], 17.5, 9.6, 0), ([dez[k] for k in (5, 7, 8, 1)], 5.4, 8.5, 0), ([dez[k] for k in (4, 9, 3)], -6.8, 9.6, 0))
    else: filas = ((tras, 7.6, 9.4, .0085), (perto, -2.6, 8.9, .0085))
    for fila, y0, passo, arco in filas:
        for i, (s, c, p, t) in enumerate(fila):
            x = (i - (len(fila) - 1) / 2) * passo; r, _ = monta(s, c, p, tela=tela(t), luz="luz", brilho=1.2); r.rotation_euler = Euler((R(24), 0, R(-x * .9)), "XYZ"); r.location = (x, y0 - x * x * arco, 0); pousa(r)
    camera((0, -44, 50), (0, -7.5, 0) if em_pe else (0, -3.5, 2.2), 38 if em_pe else 49, 6); salva("dez-pe.jpg" if em_pe else "dez.jpg")


# ---------- as quatro formas novas ----------
def novos(qual):
    """Cada foto tem a proporção do relógio que mostra: em pé, deitada e duas quase quadradas."""
    for s, c, p, parede, w, h, giro, alvo, mm in (("prumo", "champanhe", "metal", "#7c3f2a", 1000, 1900, -20, (.35, 0, 3.2), 232), ("nivel", "titanio", "couro", "#5f7f93", 2000, 950, -16, (-.6, 0, 3.35), 205),
                                                  ("seixo", "champanhe", "silicone", "#b9a58c", 1100, 1000, -24, (.4, 0, 3.2), 176), ("basalto", "grafite", "metal", "#c3cacd", 1100, 1000, -24, (.4, 0, 3.2), 176)):
        if qual and s not in qual: continue
        quadro(w, h, 90); estudio(parede); luz_produto(); r, _ = monta(s, c, p, tela=tela("mostrador"), luz="luz", brilho=1); r.rotation_euler = Euler((R(74), 0, R(giro)), "XYZ"); pousa(r)
        camera((0, -40, 6.4), alvo, mm); salva(f"novo-{s}.jpg")


def aberto(qual):
    """O Kairo desmontado, parado: a imagem de quem não tem 3D ou prefere menos movimento."""
    quadro(2000, 1250, 120); mundo(.34, "#c9d3dc"); area((-9, -11, 9), (0, 0, 0), 9, 1500, "#eef4ff", 5); area((10, 3, 9), (0, 0, 0), 3, 420, "#fff1e0", 12); area((0, 12, 3), (0, 0, 0), 14, 420, "#ffffff", 3); area((-12, 2, -2), (0, 0, 0), 3, 300, "#dfe9ff", 10)
    r, P = monta("kairo", "titanio", "silicone", True, tela=tela("mostrador"), luz="luz", brilho=1.2)
    for k, z in dict(cristal=56, aro=48, luz=42, tela=33, vedacao=23, parafusos=18, chip=15, placa=8, bateria=-5, motor=-5, som=-5, chassi=-17, caixa=-28, coroa=-28, botao=-28, bobina=-42, sensores=-52, fundo=-61).items(): P[k].location.z = z
    P["coroa"].location.x = 9
    for k in ("pulseiraA", "pulseiraB"): [setattr(o, "hide_render", True) for o in (P[k], *P[k].children_recursive)]
    r.rotation_euler = Euler((R(75), 0, R(-52)), "XYZ"); camera((0, -46, 5), (0, 0, -.2), 98)
    solido("fim", bloco(400, 400, 1, 1, .1), _novo("fim", Base_Color=(0, 0, 0, 1), Emission_Color=hexa("#12151a"), Emission_Strength=1.0)[0], 1, (0, 60, 0), (R(90), 0, 0)); salva("aberto.jpg")


# ---------- por dentro: janela, raio X, mesa e o relógio de frente ----------
ABERTO = dict(cristal=56, aro=48, luz=42, tela=33, vedacao=23, parafusos=18, chip=15, placa=8, bateria=-5, motor=-5, som=-5, chassi=-17, caixa=-28, coroa=-28, botao=-28, bobina=-42, sensores=-52, fundo=-61)
def some(P, *n): [setattr(o, "hide_render", True) for k in n for o in (P[k], *P[k].children_recursive)]
def fim(cor="#12151a"): return solido("fim", bloco(400, 400, 1, 1, .1), _novo("fim", Base_Color=(0, 0, 0, 1), Emission_Color=hexa(cor), Emission_Strength=1.0)[0], 1, (0, 60, 0), (R(90), 0, 0))
def luz_aberto():
    mundo(.34, "#c9d3dc"); area((-9, -11, 9), (0, 0, 0), 9, 1500, "#eef4ff", 5); area((10, 3, 9), (0, 0, 0), 3, 420, "#fff1e0", 12); area((0, 12, 3), (0, 0, 0), 14, 420, "#ffffff", 3); area((-12, 2, -2), (0, 0, 0), 3, 300, "#dfe9ff", 10)


def filme(pasta, nome, n, fps=24):
    """Junta os quadros de uma pasta num mp4 que vai e volta, sem som."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; q = sorted(f for f in os.listdir(pasta) if f.endswith(".png")); q = q + q[-2:0:-1]; im = bpy.data.images.load(os.path.join(pasta, q[0])); w, h = im.size
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage, sc.render.fps = w, h, 100, fps; sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.frame_start, sc.frame_end = 1, len(q)
    ed = sc.sequence_editor_create(); st = ed.strips.new_image("q", os.path.join(pasta, q[0]), 1, 1); [st.elements.append(f) for f in q[1:]]; st.frame_final_duration = len(q)
    r = sc.render; r.image_settings.media_type = "VIDEO"; r.image_settings.file_format = "FFMPEG"; r.ffmpeg.format = "MPEG4"; r.ffmpeg.codec = "H264"; r.ffmpeg.constant_rate_factor = "MEDIUM"; r.ffmpeg.ffmpeg_preset = "BEST"; r.ffmpeg.gopsize = 24; r.ffmpeg.audio_codec = "NONE"
    arq = os.path.join(FOTOS if ESC == 1 else os.path.join(AQUI, "provas"), nome); r.use_file_extension = False; r.filepath = os.path.abspath(arq); bpy.ops.render.render(animation=True); print("ok", nome, os.path.getsize(arq) // 1024, "KB", flush=True)


def janela(qual):
    """O quadro no canto da abertura: o Kairo se abre e se fecha, em silêncio. Uma versão deitada e uma em pé."""
    import shutil, tempfile
    n = 60 if ESC == 1 else 5
    for nome, w, h, rot, fecha, mm, sobe in (("janela", 800, 500, (75, 0, -52), .15, 98, 0), ("janela-p", 480, 600, (38, 0, -34), .15, 84, 0)):
        if qual and nome not in qual: continue
        pasta = os.path.join(tempfile.gettempdir(), "krono-" + nome); shutil.rmtree(pasta, True); os.makedirs(pasta)
        quadro(w, h, 72); luz_aberto(); r, P = monta("kairo", "titanio", "silicone", True, tela=tela("mostrador"), luz="luz", brilho=1.2); some(P, "pulseiraA", "pulseiraB"); fim(); cam = camera((0, -46, 5), (0, 0, -.2), mm)
        for i in range(n):
            t = .5 - .5 * math.cos(math.pi * i / (n - 1)); k = fecha * (1 - t) + t
            for g, z in ABERTO.items(): P[g].location.z = z * (k - fecha) / (1 - fecha)
            P["coroa"].location.x = 9 * t; r.rotation_euler = Euler((R(rot[0]), 0, R(rot[2] + 10 * (1 - t))), "XYZ"); cam.data.lens = mm * (1.32 - .32 * t)
            sc = bpy.context.scene; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = os.path.join(pasta, f"{i:03d}.png"); bpy.ops.render.render(write_still=True)
        filme(pasta, nome + ".mp4", n)
        from PIL import Image
        Image.open(os.path.join(pasta, f"{n - 1:03d}.png")).convert("RGB").save(os.path.join(FOTOS if ESC == 1 else os.path.join(AQUI, "provas"), nome + ".jpg"), quality=86)


def raiox(qual):
    """A mesma foto duas vezes: o Kairo fechado, no claro, e sem cristal nem tela, no escuro. A lente do site mostra a segunda por cima da primeira."""
    for nome, w, h, px, py, mm in (("raiox", 2200, 1300, .675, .5, 118), ("raiox-p", 1000, 1640, .5, .40, 128)):
        for lado in ("fora", "dentro"):
            if qual and f"{nome}-{lado}" not in qual: continue
            quadro(w, h, 260); bpy.context.scene.cycles.adaptive_threshold = .012; r, P = monta("kairo", "titanio", "silicone", True, tela=tela("mostrador"), luz="luz", brilho=1.1); r.rotation_euler = Euler((R(74), 0, R(-24)), "XYZ"); pousa(r); camera((0, -40, 8), (0, 0, 3.1), mm); enquadra(r, px, py)
            if lado == "fora": estudio(PAREDE["titanio"]); luz_produto()
            else:
                some(P, "cristal", "luz", "tela", "vedacao"); estudio("#0d1219"); mundo(.42, "#aebfd4"); area((-9, -13, 14), (0, 0, 3), 7, 2100, "#eaf2ff", 5); area((12, -7, 5), (0, 0, 3), 3, 900, "#ffd9b0", 10); area((0, 11, 12), (0, 0, 3), 12, 900, "#9cc0ff", 3)
            salva(f"{nome}-{lado}.jpg", 86)


def mesa(qual):
    """Todas as peças deitadas, vistas de cima. Grava também onde fica o nome de cada uma."""
    vira = ("bobina", "sensores", "fundo")
    # x, y em milímetros; as duas pulseiras abraçam o conjunto
    larga = dict(cristal=(-71, 53), aro=(-24, 53), luz=(24, 53), tela=(71, 53), placa=(-72, 0), chip=(-38, 0), caixa=(0, 0), bateria=(42, 0), motor=(72, 0), bobina=(-72, -53), sensores=(-27, -53), fundo=(18, -53), som=(52, -53), coroa=(76, -53), pulseiraA=(-116, 0), pulseiraB=(116, 0))
    alta = dict(cristal=(-45, 118), aro=(0, 118), luz=(45, 118), tela=(-46, 65), placa=(-3, 65), caixa=(43, 65), chip=(-52, 10), bateria=(-23, 10), motor=(6, 10), som=(28, 10), coroa=(52, 10), bobina=(-43, -42), sensores=(1, -42), fundo=(45, -42), pulseiraA=(-20, -104), pulseiraB=(20, -104))
    from PIL import Image
    nomes = {}
    for nome, w, h, mm_larg, desce, sitio in (("mesa", 2400, 1860, 286, 24, larga), ("mesa-p", 1100, 2900, 140, 36, alta)):   # `desce` abre espaço em cima para o título
        if qual and nome not in qual: continue
        quadro(w, h, 120); r, P = monta("kairo", "titanio", "silicone", True, tela=tela("mostrador"), luz="luz", brilho=1.0); mundo(.5, "#e8eef2"); saf = vidro("safira solta", "#eaf6fb", 1.77); [setattr(o.material_slots[0], "material", saf) for o in P["cristal"].children_recursive]; chao = solido("mesa", bloco(200, 200, 1, 1, .1), tinta("#e3e9ec", .75, .2, (22, .06, .004)), 1, (0, 0, -1))
        area((-17, 14, 24), (0, 0, 0), 5, 9500, "#ffffff", 5); area((22, -16, 20), (0, 0, 0), 16, 1500, "#dfeaff", 16); area((-9, 9, 90), (0, 0, 0), 7, 3200, "#ffffff", 13).rotation_euler = (0, 0, R(14))   # a última é a janela que se vê refletida no cristal
        cam = camera((0, -.01, 160), (0, 0, 0), 36 / (mm_larg / 10) * 160 if w > h else 36 / (mm_larg / 10 * h / w) * 160); bpy.context.view_layer.update()
        def cerca(k): V = [o.matrix_world @ v.co for e in k for o in P[e].children_recursive if o.type == "MESH" for v in o.data.vertices]; a = np.array([tuple(v) for v in V]); return a.min(0), a.max(0)
        junto = dict(caixa=("caixa", "botao", "chassi", "vedacao"))
        for k, (x, y) in sitio.items():
            g = junto.get(k, (k,))
            for e in g:
                if k in vira: P[e].rotation_euler = (0, math.pi, 0)
                if k.startswith("pulseira"): P[e].rotation_euler = (0, R(90), R(45 if k.endswith("A") else 135))
                if k == "coroa": P[e].rotation_euler = (0, 0, R(-24 - 90))
            bpy.context.view_layer.update(); a, b = cerca(g); d = Vector((x / 10 - (a[0] + b[0]) / 2, (y - desce) / 10 - (a[1] + b[1]) / 2, .012 - a[2])) * 10
            for e in g: P[e].location = P[e].location + d
        for i, o in enumerate(o for o in P["parafusos"].children_recursive): o.hide_render = True
        bpy.context.view_layer.update(); sc = bpy.context.scene; L = {}
        for k in sitio:
            a, b = cerca(junto.get(k, (k,))); p = world_to_camera_view(sc, cam, Vector(((a[0] + b[0]) / 2, a[1], 0))); q = world_to_camera_view(sc, cam, Vector((a[0], b[1], 0))); L[k] = [round(p.x, 4), round(1 - p.y, 4), round((p.x - q.x) * 2, 4), round(q.y - p.y, 4)]
        nomes[nome] = L; salva(f"{nome}.jpg", 86)
    arq = os.path.join(AQUI, "..", "frontend", "src", "lib", "relogio", "mesa.json"); antes = json.load(open(arq)) if os.path.exists(arq) else {}; json.dump({**antes, **nomes}, open(arq, "w"))


def frente(qual):
    """O Kairo visto de frente, com a tela apagada: no site, a tela e o aro são desenhados ao vivo por cima."""
    quadro(1500, 1500, 140, transp=True); mundo(.55, "#dfe8f2"); r, _ = monta("kairo", "titanio", "silicone", tela=None, luz="luz", brilho=0.0); r.rotation_euler = Euler((R(90), 0, 0), "XYZ"); cam = camera((0, -90, 0), (0, 0, 0), 36 / 7.0 * 90)
    area((-13, -16, 15), (0, 0, 0), 9, 2300, "#f4f8ff", 6); area((16, -8, -4), (0, 0, 0), 4, 1100, "#ffe2c4", 16); area((0, -6, -18), (0, 0, 0), 14, 500, "#bcd2ff", 5)
    bpy.context.view_layer.update(); sc = bpy.context.scene; q = [world_to_camera_view(sc, cam, r.matrix_world @ Vector((x * 19.2, y * 19.2, 3.15))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    json.dump([[round(p.x, 5), round(1 - p.y, 5)] for p in q], open(os.path.join(AQUI, "..", "frontend", "src", "lib", "relogio", "frente.json"), "w")); salva("frente.webp", 88)


def oficina(qual):
    """O Kairo aberto na bancada: a bateria encostada na caixa, os parafusos e o aro ao lado."""
    quadro(1440, 1500, 140); mundo(.42, "#c7d6e4"); solido("tapete", bloco(200, 200, 1, 1, .1), tinta("#35607a", .8, .2, (30, .12, .006)), 1, (0, 0, -1))
    r, P = monta("kairo", "titanio", "silicone", True, tela=None, luz="luz", brilho=.2); some(P, "tela", "placa", "chip", "luz", "vedacao", "pulseiraA", "pulseiraB"); r.location.z = .53
    P["bateria"].location = (-31, -9, 9.5); P["bateria"].rotation_euler = (0, R(-28), R(16)); P["aro"].location = (35, 27, -8.05); P["cristal"].location = (35, 27, -7.2); bpy.context.view_layer.update()
    me = P["parafusos"].children_recursive[0]; from mathutils import kdtree   # os quatro parafusos são uma malha só: separa por posição e deita cada um
    V = np.array([v.co for v in me.data.vertices]); ang = np.array([R(a) for a in relogio.miolo.PARAFUSOS]); cen = np.stack([16 * np.cos(ang), 16 * np.sin(ang)], 1); dono = np.argmin(((V[:, None, :2] - cen[None]) ** 2).sum(-1), 1)
    for i, (x, y, g) in enumerate(((20, -30, 20), (27, -25.5, 75), (30, -33, -40), (37, -27.5, 130))):
        m = dono == i; q = V[m] - np.array([*cen[i], 1.15]); q = np.asarray([(Euler((0, 0, R(g))).to_matrix() @ Euler((R(90), 0, 0)).to_matrix()) @ Vector(v) for v in q]); V[m] = q + np.array([x, y, -5.3 + .96])
    for v, c in zip(me.data.vertices, V): v.co = c
    me.data.update()
    area((-11, 9, 15), (0, 0, 0), 4, 4400, "#ffffff", 4); area((12, -4, 9), (0, 0, 0), 6, 700, "#ffd9b5", 6); area((0, 14, 9), (0, 0, 0), 12, 500, "#bfe0ff", 3); camera((1.5, -22, 27), (.35, .2, .4), 118, 7, (-.6, -.6, .9)); salva("oficina.jpg", 86)


# ---------- o que ele aguenta ----------
def _gobo(altura, escala, dir_, fator, tam=60, forma="F1"):
    """Chapa entre o sol e a cena que deixa a luz passar só pelo desenho dela."""
    m = bpy.data.materials.new("gobo"); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"]); co, ru, vo, rp, tr, df, mx = (nt.nodes.new("ShaderNode" + x) for x in ("TexCoord", "TexNoise", "TexVoronoi", "ValToRGB", "BsdfTransparent", "BsdfDiffuse", "MixShader"))
    vo.feature = "SMOOTH_F1" if forma == "F1" else "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = escala; ru.inputs["Scale"].default_value = escala * .6; so = nt.nodes.new("ShaderNodeVectorMath"); so.operation = "MULTIPLY_ADD"; so.inputs[1].default_value = (.9 / escala,) * 3
    nt.links.new(co.outputs["Object"], ru.inputs["Vector"]); nt.links.new(ru.outputs[1], so.inputs[0]); nt.links.new(co.outputs["Object"], so.inputs[2]); nt.links.new(so.outputs[0], vo.inputs["Vector"]); nt.links.new(vo.outputs[0], rp.inputs[0])
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = fator; rp.color_ramp.elements[0].color = (1, 1, 1, 1); rp.color_ramp.elements[1].color = (.18, .18, .18, 1); df.inputs[0].default_value = (0, 0, 0, 1)
    nt.links.new(rp.outputs[0], tr.inputs[0]); nt.links.new(tr.outputs[0], nt.nodes["Material Output"].inputs["Surface"]); d = Vector(dir_).normalized()
    o = solido("gobo", ([(-tam, -tam, 0), (tam, -tam, 0), (tam, tam, 0), (-tam, tam, 0)], [(0, 1, 2, 3)]), m, 1, -d * (altura / -d.z)); o.visible_camera = o.visible_glossy = o.visible_diffuse = False; return o


def uso(qual):
    def agua():    # no fundo da piscina
        quadro(1800, 1200, 130); mundo(.75, "#5fc4d6"); az = tinta("#4fb3c4", .35, .4, (4, .05, .02)); solido("rejunte", bloco(200, 200, 1, 1, .1), tinta("#9fdbe2", .8), 1, (0, 0, -1.12))
        for i in range(-9, 10):
            for j in range(-6, 12): caixa(5.0, 5.0, .5, az, (i * 5.25, j * 5.25, -.5), (0, 0, 0), .14)
        d = (.35, .3, -.85); sol(d, 11, "#f3ffe9", .35); _gobo(16, .42, d, (0.0, .062), forma="borda"); area((-12, -14, 16), (0, 0, 2), 9, 900, "#c9f6ff", 9)
        r, _ = monta("mare", "aco", "silicone", tela=tela("ponteiros"), luz="luz", brilho=1.5); r.rotation_euler = Euler((R(44), 0, R(-22)), "XYZ"); pousa(r); camera((0, -34, 26), (0, 0, 2.6), 88, 5); enquadra(r, .56, .5, 1.12)
        rng = np.random.default_rng(8); b = vidro("bolha", "#ffffff", .78); dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene
        for _ in range(170):                                          # bolhas presas no relógio e soltas em volta
            x, y = rng.uniform(-3.4, 3.4), rng.uniform(-3, 3.6); ok, p, n, *_r = sc.ray_cast(dg, Vector((x, y, 12)), Vector((0, 0, -1)));
            if not ok: continue
            q = rng.uniform(.025, .085) * (1.5 if rng.random() < .1 else 1); solido("bolha", torno(super_(q, q, 2, 20), [(q * (math.sin(t) - 1), -q * math.cos(t)) for t in np.linspace(.02, math.pi - .02, 14)], False, (True, True)), b, 1, p + n * q * .8)
        for _ in range(26): q = rng.uniform(.04, .16); solido("bolha", torno(super_(q, q, 2, 24), [(q * (math.sin(t) - 1), -q * math.cos(t)) for t in np.linspace(.02, math.pi - .02, 16)], False, (True, True)), b, 1, (rng.uniform(2.4, 6.5), rng.uniform(-1, 5), rng.uniform(2, 11)))
    def sol_():    # areia ao meio-dia
        quadro(1200, 1500, 120); mundo(.8, "#cfe6f5"); n = 260; x = np.linspace(-20, 20, n); X, Y = np.meshgrid(x, x); Z = .28 * np.sin(X * .9 + .7 * np.sin(Y * .35)) + .22 * np.sin(X * .43 + Y * .5) + .05 * np.sin(X * 3.1 + Y * .6); Z -= .5 * np.exp(-(X ** 2 + Y ** 2) / 14)
        m, nt, b = _novo("areia", Base_Color=hexa("#dcb884"), Roughness=.95, Specular_IOR_Level=.15); _grao(nt, b, 70, .9, .05); solido("areia", (np.stack([X, Y, Z], -1).reshape(-1, 3), [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]), m)
        d = (.5, .5, -.62); sol(d, 9.5, "#fff4de", .5).visible_glossy = False; v = Vector(d).normalized(); f = tinta("#0d120c")
        for i in range(13): o = caixa(.62, 15 - abs(i - 6) * .7, .06, f, -v * 13 + Vector((-6.4 + i * .42, 2.0 + i * .5, 0)), (0, 0, R(-58 + i * 9.5)), .02); o.visible_camera = o.visible_glossy = False
        area((-10, -14, 14), (0, 0, 2), 9, 800, "#ffffff", 9); r, _ = monta("norte", "champanhe", "silicone", tela=tela("aviso"), luz="luz-arco", brilho=2.1); r.rotation_euler = Euler((R(52), 0, R(-16)), "XYZ"); pousa(r, -.75); camera((0, -30, 27), (0, 0, 2.6), 100, 5); enquadra(r, .52, .52, 1.42)
    def chip():    # o KP1 na placa, de muito perto
        quadro(1800, 1200, 150); mundo(.6, "#8fb0e0"); r, P = monta("kairo", "titanio", None, True, tela=None, luz="luz", brilho=0); some(P, *[k for k in P if k not in ("placa", "chip")]); r.rotation_euler = Euler((R(18), 0, R(-34)), "XYZ"); bpy.context.view_layer.update(); c = r.matrix_world @ Vector((-1.4, 2.0, 2.1))
        area((-7, 3, 5), c, 3, 950, "#c4d9ff", 5); area((6, 4, 2.4), c, 1.2, 760, "#ff9a5c", 5); area((0, -5, 7), c, 5, 330, "#ffffff", 2); solido("fundo", bloco(200, 200, 1, 1, .1), tinta("#0a0f18", .6, .2), 1, (0, 0, -4)); camera((.6, -9.2, 5.2), c, 105, 9, c)
    for n, f in dict(agua=agua, sol=sol_, chip=chip).items():
        if qual and n not in qual: continue
        f(); salva(f"uso-{n}.jpg", 86)


if __name__ == "__main__":
    for a in sys.argv[1:]:
        if a.startswith("esc="): ESC = float(a[4:])
    for a in sys.argv[1:]:
        if a.startswith("esc="): continue
        g, _, n = a.partition(":"); globals()[g](n.split(",") if n else None)
