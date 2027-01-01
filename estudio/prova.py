"""Provas rápidas, em baixa resolução, para olhar a forma antes de fotografar. Uso: python prova.py frente|aberto|verso|todos|novos|verso:modelo destino.png"""
import sys, time
import bpy
from cena import *

def luzes():
    area((-6, -9, 12), (0, 0, 0), 7, 900, "#eaf2ff", 5); area((10, 3, 9), (0, 0, 0), 3, 420, "#fff1e0", 12); area((0, 12, 3), (0, 0, 0), 14, 500, "#ffffff", 3); area((-12, 2, -2), (0, 0, 0), 3, 300, "#dfe9ff", 10)

qual, arq = sys.argv[1], sys.argv[2]; t = time.time()
TELA = os.path.join(AQUI, "telas", "mostrador.png")
NOVOS = [("prumo", "champanhe", "metal"), ("nivel", "titanio", "couro"), ("seixo", "aco", "trama"), ("basalto", "grafite", "metal")]
if qual == "novos":
    zera(1900, 1000, 32); mundo(.5, "#dfe5ea"); luzes(); area((0, -16, 14), (0, 0, 0), 9, 700, "#ffffff", 9)
    for i, (s, cor, p) in enumerate(NOVOS):
        for j, g in enumerate((-24, -62)): r, _ = monta(s, cor, p, tela=TELA, luz="luz"); r.location = ((i - 1.5) * 7.4, 0, (.5 - j) * 7.4); r.rotation_euler = Euler((math.radians(72), 0, math.radians(g)), "XYZ")
    camera((0, -70, 5), (0, 0, -.6), 84)
elif qual.startswith("verso:"):
    zera(1000, 900, 32); mundo(.5, "#dfe5ea"); luzes(); area((0, -16, 2), (0, 0, 0), 9, 900, "#ffffff", 9); s, cor, p = next(n for n in NOVOS if n[0] == qual[6:]); r, _ = monta(s, cor, None, tela=TELA, luz="luz"); r.rotation_euler = Euler((math.radians(-68), 0, math.radians(24)), "XYZ"); camera((0, -34, 4), (0, 0, 0), 100)
elif qual == "todos":
    zera(1500, 800, 24); mundo(.5, "#dfe5ea"); luzes()
    for i, (s, cor, p) in enumerate([("kairo", "titanio", "silicone"), ("alba", "champanhe", "couro"), ("vesper", "noite", "trama"), ("norte", "aco", "metal"), ("cume", "grafite", "trama"), ("mare", "aco", "silicone")]):
        r, _ = monta(s, cor, p); r.location = ((i % 3 - 1) * 8.2, 0, (.5 - i // 3) * 8.2); r.rotation_euler = Euler((math.radians(68), 0, math.radians(-26)), "XYZ")
    camera((0, -60, 6), (0, 0, 0), 85)
else:
    zera(1400, 900, 24); mundo(.35, "#c9d3dc"); luzes()
    r, P = monta("kairo", "titanio", "silicone", True)
    if qual == "aberto":
        for k, z in dict(cristal=44, aro=36, luz=30, tela=22, vedacao=15, parafusos=11, chip=9, placa=4, bateria=-6, motor=-6, som=-6, chassi=-16, bobina=-23, caixa=-34, coroa=-34, botao=-34, sensores=-45, fundo=-54).items(): P[k].location.z = z
        P["coroa"].location.x = 9; P["pulseiraA"].location = (0, 40, -34); P["pulseiraB"].location = (0, -40, -34)
        r.rotation_euler = Euler((math.radians(74), 0, math.radians(-56)), "XYZ"); camera((0, -46, 5), (0, 0, 0), 85)
    else:
        r.rotation_euler = Euler((math.radians(72 if qual == "frente" else -68), 0, math.radians(-24 if qual == "frente" else 24)), "XYZ"); camera((0, -34, 4), (0, 0, -1.2 if qual == "frente" else 0), 85)
rende(arq); print(round(time.time() - t), "s")
