"""Formas básicas dos relógios, em milímetros e só com NumPy. Mostrador para +Z, 12 horas para +Y, coroa para +X."""
import math
import numpy as np

TAU = math.tau
QUALI = 1.0   # 1 nas fotos; o exportador do site baixa para deixar os arquivos leves


# ---------- contornos: funções (d, s) -> pontos (N, 2); d afasta a borda, s encolhe para o centro ----------
def super_(a, b, n=2.0, N=240, mod=None):
    """Superelipse: n=2 é redonda, perto de 3 é almofada, perto de 5 é retângulo macio. `mod(ang)` soma um relevo à borda."""
    N = max(16, int(round(N * QUALI / 12)) * 12) if N > 40 else N
    f = np.arange(N) / N * TAU
    c, s_ = np.abs(np.cos(f)), np.abs(np.sin(f))

    def g(d=0.0, s=1.0, relevo=0.0):
        A, B = max(a + d, 1e-3), max(b + d, 1e-3)
        r = ((c / A) ** n + (s_ / B) ** n) ** (-1 / n)
        if mod is not None and relevo:
            r = r + mod(f) * relevo
        return np.stack([np.cos(f), np.sin(f)], 1) * r[:, None] * s
    return g


def d_caixa(a, b, r):
    """Distância de um ponto à borda de um retângulo de cantos redondos (negativa do lado de dentro)."""
    def d(P):
        q = np.abs(P) - [a - r, b - r]
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return d


def d_poli(ap, lados, r):
    """O mesmo para um polígono regular, com um lado virado para cima. `ap` vai do centro ao meio do lado."""
    f = TAU / 4 + np.arange(lados) * TAU / lados; N = np.stack([np.cos(f), np.sin(f)], 1); T = np.stack([-N[:, 1], N[:, 0]], 1); meio = (ap - r) * math.tan(math.pi / lados)
    def d(P):
        fora = P @ N.T - (ap - r); ao_longo = np.maximum(np.abs(P @ T.T) - meio, 0); dentro = fora.max(1)
        return np.where(dentro <= 0, dentro, np.hypot(np.maximum(fora, 0), ao_longo)[np.arange(len(P)), fora.argmax(1)]) - r
    return d


def livre(dist, N=240, mod=None):
    """Contorno de qualquer forma dada pela distância à borda. Os pontos ficam a passos iguais, a partir das 3 horas."""
    N = max(24, int(round(N * QUALI / 12)) * 12)
    def raio(f, d):
        D = np.stack([np.cos(f), np.sin(f)], 1); a, b = np.zeros(len(f)), np.full(len(f), 80.0)
        for _ in range(44): m = (a + b) / 2; fora = dist(D * m[:, None]) > d; a, b = np.where(fora, a, m), np.where(fora, m, b)
        return D * a[:, None]
    fino = np.linspace(0, TAU, 2881); P = raio(fino, 0.0); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); f = np.interp(np.arange(N) / N * s[-1], s, fino)

    def g(d=0.0, s=1.0, relevo=0.0):
        p = raio(f, d)
        if mod is not None and relevo: p = p * (1 + mod(f) * relevo / np.linalg.norm(p, axis=1))[:, None]
        return p * s
    return g


def ret(w, h, r, k=5):
    """Retângulo de cantos redondos."""
    def g(d=0.0, s=1.0, relevo=0.0):
        W, H, R = w / 2 + d, h / 2 + d, max(min(r, w / 2 - 1e-3, h / 2 - 1e-3) + d, 1e-3)
        p = []
        for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
            for j in range(k + 1):
                t = (i + j / k) * TAU / 4
                p.append((sx * (W - R) + R * math.cos(t), sy * (H - R) + R * math.sin(t)))
        return np.array(p) * s
    return g


def arred(poli, seg=4):
    """Arredonda os cantos de um polígono fechado. Cada ponto é (x, y) ou (x, y, raio)."""
    out, n = [], len(poli)
    for i, p in enumerate(poli):
        r = p[2] if len(p) > 2 else 0
        P = np.array(p[:2], float)
        if not r:
            out.append(P); continue
        A, B = np.array(poli[i - 1][:2], float) - P, np.array(poli[(i + 1) % n][:2], float) - P
        la, lb = np.linalg.norm(A), np.linalg.norm(B)
        c = min(r, la * .49, lb * .49)
        a, b = P + A / la * c, P + B / lb * c
        for j in range(seg + 1):
            t = j / seg
            out.append((1 - t) ** 2 * a + 2 * t * (1 - t) * P + t * t * b)
    return [tuple(q) for q in out]


# ---------- sólidos: devolvem (V, F) ----------
def torno(cont, perfil, fecha=True, tampas=(False, False)):
    """Empilha o contorno seguindo o perfil [(d, z[, s[, relevo]])]. `fecha` liga o fim ao começo; `tampas` fecha as pontas."""
    aneis = []
    for p in perfil:
        d, z = p[0], p[1]
        xy = cont(d, p[2] if len(p) > 2 else 1.0, p[3] if len(p) > 3 else 0.0)
        aneis.append(np.column_stack([xy, np.full(len(xy), z)]))
    N, M = len(aneis[0]), len(aneis)
    V = np.concatenate(aneis); F = []
    for m in range(M if fecha else M - 1):
        a, b = m * N, ((m + 1) % M) * N
        for i in range(N):
            j = (i + 1) % N
            F.append((a + i, a + j, b + j, b + i))
    for qual, anel in ((0, 0), (1, M - 1)):
        if tampas[qual]:
            c = len(V); V = np.vstack([V, [0, 0, perfil[anel][1]]])
            o = anel * N
            F += [(o + i, o + (i + 1) % N, c) for i in range(N)]
    return V, F


def bloco(w, h, t, r=.3, q=.12, em=(0, 0, 0), k=4):
    """Caixa de cantos redondos e quinas quebradas, apoiada em z = em[2]."""
    q = min(q, t * .45, w * .3, h * .3)
    V, F = torno(ret(w, h, r, k), [(-q, 0), (0, q), (0, t - q), (-q, t)], False, (True, True))
    return V + np.array(em), F


def disco(raio, t, q=.1, em=(0, 0, 0), N=32, n=2.0):
    q = min(q, t * .45)
    V, F = torno(super_(raio, raio, n, N), [(-q, 0), (0, q), (0, t - q), (-q, t)], False, (True, True))
    return V + np.array(em), F


def gira(V, eixo, graus):
    t = math.radians(graus); c, s = math.cos(t), math.sin(t)
    R = {"x": [[1, 0, 0], [0, c, -s], [0, s, c]], "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]], "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[eixo]
    return np.asarray(V) @ np.array(R).T


def junta(partes):
    Vs, Fs, n = [], [], 0
    for V, F in partes:
        Vs.append(np.asarray(V, float)); Fs += [tuple(int(i) + n for i in f) for f in F]; n += len(V)
    return np.concatenate(Vs), Fs


def curva(pts, n):
    """Catmull-Rom pelos pontos, reamostrada em passos iguais."""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); fino = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, 40, endpoint=False):
            a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
            fino.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    fino.append(P[-2]); fino = np.array(fino)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(fino, axis=0), axis=1))])
    u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, fino[:, k]) for k in range(fino.shape[1])], 1), s[-1]


def tubo(P, raio, k=8, achata=1.0):
    """Fio ao longo de uma curva quase plana em XY."""
    P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    lado = np.stack([-T[:, 1], T[:, 0], np.zeros(len(T))], 1); lado /= np.linalg.norm(lado, axis=1)[:, None]
    cima = np.cross(T, lado); V, F = [], []
    for i in range(len(P)):
        for j in range(k):
            a = j / k * TAU; V.append(P[i] + lado[i] * math.cos(a) * raio + cima[i] * math.sin(a) * raio * achata)
    for i in range(len(P) - 1):
        for j in range(k):
            F.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    F += [tuple(range(k)), tuple(range((len(P) - 1) * k, len(P) * k))]
    return np.array(V), F


def fita(caminho, secao, tampas=True):
    """Varre uma seção (x, altura) por um caminho no plano YZ. secao(t) -> (K, 2). Devolve também o UV (largura, comprimento)."""
    P = np.asarray(caminho, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    Nn = np.stack([-T[:, 1], T[:, 0]], 1)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); V, F, UV = [], [], []
    M = len(P); K = 0
    for i in range(M):
        q = secao(i / (M - 1)); K = len(q)
        for x, h in q:
            V.append((x, P[i, 0] + Nn[i, 0] * h, P[i, 1] + Nn[i, 1] * h)); UV.append((x, s[i]))
    for i in range(M - 1):
        for j in range(K):
            F.append((i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j))
    if tampas:
        F += [tuple(range(K)), tuple(range((M - 1) * K, M * K))]
    return np.array(V), F, np.array(UV)
