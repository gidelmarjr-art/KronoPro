"""Desenha as imagens que vão sobre as peças: trilhas da placa, marcações do chip, da bateria e do fundo, e a luz do aro.
Uso, na pasta estudio: python texturas.py"""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SAI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "public", "modelos", "tex")
FONTE = "C:/Windows/Fonts/seguisb.ttf"
fonte = lambda t: ImageFont.truetype(FONTE, int(t))
rng = np.random.default_rng(11)


def salva(im, nome, q=88):
    im.save(os.path.join(SAI, nome + ".webp"), quality=q, method=6); print(nome, im.size, os.path.getsize(os.path.join(SAI, nome + ".webp")) // 1024, "KB")


def placa(T=2048):
    """34,2 mm de lado. Trilhas saem dos chips, dobram em 45 graus e terminam em furos dourados."""
    e = T / 34.2; px = lambda x, y: ((x + 17.1) * e, (17.1 - y) * e)
    im = Image.new("RGB", (T, T), "#0d1a2b"); d = ImageDraw.Draw(im)
    for _ in range(26):                                              # planos de terra, um tom acima
        x, y, w, h = rng.uniform(-16, 12), rng.uniform(-16, 12), rng.uniform(3, 9), rng.uniform(3, 9); a, b = px(x, y + h), px(x + w, y); d.rounded_rectangle([*a, *b], 22, fill="#10203a")
    chips = [(-2.2, 2.4, 9.4, 9.4, 15), (8.3, 6.6, 6.2, 5.0, 8), (6.6, -5.4, 7.6, 5.8, 9), (-6.6, -8.4, 8.4, 5.2, 9), (-10.8, 3.6, 4.2, 6.2, 8), (1.0, 11.6, 5.4, 3.4, 6)]
    trilha, furos = "#24446b", []
    for cx, cy, w, h, n in chips:
        for lado in range(4):
            for i in range(n):
                t = (i + .5) / n - .5
                p, u = [((cx + t * w, cy + h / 2), (0, 1)), ((cx + w / 2, cy + t * h), (1, 0)), ((cx + t * w, cy - h / 2), (0, -1)), ((cx - w / 2, cy + t * h), (-1, 0))][lado]
                a = .5 + abs(t) * 1.6 + rng.uniform(0, .4); q = (p[0] + u[0] * a, p[1] + u[1] * a); s = 1 if t > 0 else -1
                b = rng.uniform(.6, 2.6); v = (u[0] + (s if u[0] == 0 else 0), u[1] + (s if u[1] == 0 else 0)); r = (q[0] + v[0] * b, q[1] + v[1] * b)
                c = rng.uniform(.4, 4); z = (r[0] + u[0] * c, r[1] + u[1] * c)
                if math.hypot(*z) > 16.2: z = r
                d.line([px(*p), px(*q), px(*r), px(*z)], fill=trilha, width=int(.13 * e), joint="curve"); furos.append(z)
    for _ in range(240): g, r = rng.random() * math.tau, 16.2 * math.sqrt(rng.random()); furos.append((r * math.cos(g), r * math.sin(g)))
    for x, y in furos:
        X, Y = px(x, y); r = .17 * e; d.ellipse([X - r, Y - r, X + r, Y + r], fill="#c79a4b"); r *= .45; d.ellipse([X - r, Y - r, X + r, Y + r], fill="#0a1320")
    for w in (70, 140, 250, 320):                                    # ilha dourada de cada parafuso
        X, Y = px(16 * math.cos(math.radians(w)), 16 * math.sin(math.radians(w))); r = 1.5 * e; d.ellipse([X - r, Y - r, X + r, Y + r], fill="#c79a4b")
    d.text(px(-13.6, -1.0), "KRONOPRO", font=fonte(1.15 * e), fill="#c9d6e6"); d.text(px(-13.6, -2.5), "KAIRO REV C", font=fonte(.8 * e), fill="#8ea6c2")
    salva(im, "placa", 84)


def chip(T=768):
    im = Image.new("RGB", (T, T), "#16181b"); d = ImageDraw.Draw(im)
    r = np.random.default_rng(3).normal(0, 3, (T, T, 1)); im = Image.fromarray(np.clip(np.asarray(im) + r, 0, 255).astype("uint8")); d = ImageDraw.Draw(im)
    d.text((T * .1, T * .1), "KP1", font=fonte(T * .27), fill="#d9dde1"); d.text((T * .105, T * .44), "NÚCLEO NEURAL", font=fonte(T * .073), fill="#9aa1a8")
    d.text((T * .105, T * .8), "2649 BR", font=fonte(T * .06), fill="#6e757c"); d.ellipse([T * .84, T * .84, T * .9, T * .9], fill="#5b6168")
    for i in range(3):                                               # os três ponteiros da marca
        cx, cy, R = T * (.165 + i * .13), T * .635, T * .05; d.ellipse([cx - R, cy - R, cx + R, cy + R], outline="#ff5a28" if i == 2 else "#9aa1a8", width=int(T * .011))
        a = [-.9, .5, 2.4][i]; d.line([cx, cy, cx + math.sin(a) * R * .8, cy - math.cos(a) * R * .8], fill="#ff5a28" if i == 2 else "#9aa1a8", width=int(T * .011))
    salva(im, "chip", 90)


def bateria(W=1236, H=1476):
    im = Image.new("RGB", (W, H), "#1b1d20"); d = ImageDraw.Draw(im); m = W * .08
    d.rectangle([0, H * .9, W, H * .905], fill="#2c2f34")
    d.text((m, m), "412", font=fonte(W * .3), fill="#eef0f2"); d.text((m + W * .545, m + W * .195), "mAh", font=fonte(W * .1), fill="#eef0f2")
    for i, t in enumerate(["Íon de lítio, 3,87 V", "1,59 Wh", "Carga completa em 45 min"]): d.text((m, H * .36 + i * W * .078), t, font=fonte(W * .056), fill="#9da3aa")
    d.rounded_rectangle([m, H * .76, m + W * .3, H * .765 + W * .05], 8, fill="#ff5a28"); d.text((m, H * .665), "KRONOPRO", font=fonte(W * .062), fill="#c9ced3")
    d.text((W - m - W * .3, H * .765), "NÃO PERFURE", font=fonte(W * .044), fill="#9da3aa")
    salva(im, "bateria", 88)


def fundo(T=1536):
    """Gravação circular do fundo. O UV é o da caixa vista de frente; como o fundo é lido por trás, o desenho sai espelhado."""
    im = Image.new("L", (T, T), 0)
    def arco(txt, raio, ini, tam, passo):
        f = fonte(tam)
        for i, ch in enumerate(txt):
            g = Image.new("L", (int(tam * 2), int(tam * 2)), 0); ImageDraw.Draw(g).text((tam, tam), ch, font=f, fill=255, anchor="mm")
            a = ini + i * passo; g = g.rotate(-a, resample=Image.BICUBIC); x, y = T / 2 + math.sin(math.radians(a)) * raio, T / 2 - math.cos(math.radians(a)) * raio
            im.paste(255, (int(x - tam), int(y - tam)), g)
    arco("KRONOPRO KAIRO", T * .336, -52, T * .034, 8); arco("TITÂNIO GRAU 5   5 ATM   SAFIRA", T * .336, 82, T * .026, 6.4)
    im = im.transpose(Image.FLIP_LEFT_RIGHT); salva(im, "fundo", 90)
    cor = Image.composite(Image.new("RGB", (T, T), "#b4babf"), Image.new("RGB", (T, T), "#101216"), im); salva(cor.resize((1024, 1024), Image.LANCZOS), "fundo-cor", 88)


def luz(W=1920, H=16):
    """60 pontos de luz ao longo do aro, para as fotos: arco aceso das 12 às 2 horas e o resto em brasa."""
    for nome, acesos in (("luz", range(0, 60)), ("luz-arco", list(range(0, 11))), ("luz-direita", list(range(12, 19))), ("luz-seis", range(0, 42))):
        a = np.zeros((H, W, 3), "float32"); x = np.arange(W) / W * 60; meio = np.abs(x % 1 - .5) * 2; forma = np.clip((.78 - meio) / .22, 0, 1)
        for i in range(60): f = (x.astype(int) == i) * forma; a[:] += (f[:, None] * np.array([1, .27, .07]) * (1 if i in acesos else .035))[None]
        Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).save(os.path.join(SAI, "..", "..", "..", "..", "estudio", "telas", nome + ".png"))


if __name__ == "__main__":
    os.makedirs(SAI, exist_ok=True); os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "telas"), exist_ok=True)
    placa(); chip(); bateria(); fundo(); luz()
