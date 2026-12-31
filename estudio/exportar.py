"""Modelos 3D do site: um GLB por caixa e um por pulseira, com coordenadas de 16 bits, mais o miolo do Kairo, as medidas e as silhuetas.
Uso, na pasta estudio: python exportar.py [modelo ...] (sem nada, todos)."""
import json, os, struct, sys
import numpy as np
import bpy
import malha as formas, relogio
from cena import PUB, malha

CAT = os.path.join(PUB, "..", "src", "lib", "catalogo")


def cantos(o):
    """Malha triangulada, com um vértice por combinação de posição, normal e UV."""
    me = o.data; me.calc_loop_triangles(); L = len(me.loops)
    vi = np.empty(L, int); me.loops.foreach_get("vertex_index", vi); co = np.empty(len(me.vertices) * 3, "f"); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)[vi]
    no = np.empty(L * 3, "f"); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
    uv = np.zeros((L, 2), "f")
    if me.uv_layers: u = np.empty(L * 2, "f"); me.uv_layers[0].data.foreach_get("uv", u); uv = u.reshape(-1, 2)
    tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("loops", tri)
    ch = np.hstack([np.round(co, 4), np.round(no * 100), np.round(uv, 4)]); _, prim, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True)
    return co[prim], no[prim], uv[prim], inv.reshape(-1)[tri]


def glb(arq, objetos, com_uv):
    dados, vistas, acess, nos, malhas = b"", [], [], [], []
    def poe(a, alvo, comp, tipo, norm=False, mm=None):
        nonlocal dados
        dados += b"\0" * (-len(dados) % 4); passo = a.itemsize * (a.shape[1] if a.ndim > 1 else 1)
        vistas.append(dict(buffer=0, byteOffset=len(dados), byteLength=a.nbytes, target=alvo, **({"byteStride": passo} if alvo == 34962 else {})))
        ac = dict(bufferView=len(vistas) - 1, componentType=comp, count=len(a), type=tipo)
        if norm: ac["normalized"] = True
        if mm: ac["min"], ac["max"] = mm
        dados += a.tobytes(); acess.append(ac); return len(acess) - 1
    tris = 0
    for o in objetos:
        P, N, UV, T = cantos(o); mi, ma = P.min(0), P.max(0); meio = (mi + ma) / 2; esc = float((ma - mi).max() / 2) or 1.0; tris += len(T) // 3
        q = np.zeros((len(P), 4), "<i2"); q[:, :3] = np.round((P - meio) / esc * 32767); n = np.zeros((len(P), 4), "i1"); n[:, :3] = np.round(N * 127)
        # min e max vão como estão no buffer (inteiros), como pede o glTF: normalizados, a caixa da peça fica minúscula e ela some da tela e do clique
        at = {"POSITION": poe(q, 34962, 5122, "VEC3", True, (q[:, :3].min(0).tolist(), q[:, :3].max(0).tolist())), "NORMAL": poe(n, 34962, 5120, "VEC3", True)}
        if o.name.split("__")[1].split(".")[0] in com_uv: at["TEXCOORD_0"] = poe(UV.astype("<f4"), 34962, 5126, "VEC2")
        idx = poe(T.astype("<u2" if len(P) < 65536 else "<u4"), 34963, 5123 if len(P) < 65536 else 5125, "SCALAR")
        malhas.append(dict(primitives=[dict(attributes=at, indices=idx)])); nos.append(dict(name=o.name, mesh=len(malhas) - 1, translation=[float(v) for v in meio], scale=[esc] * 3))
    dados += b"\0" * (-len(dados) % 4)
    j = json.dumps(dict(asset=dict(version="2.0"), extensionsUsed=["KHR_mesh_quantization"], extensionsRequired=["KHR_mesh_quantization"], scene=0, scenes=[dict(nodes=list(range(len(nos))))], nodes=nos, meshes=malhas, accessors=acess, bufferViews=vistas, buffers=[dict(byteLength=len(dados))]), separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    with open(arq, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(dados)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(dados), 0x004E4942) + dados)
    print(os.path.basename(arq), tris, "triângulos", os.path.getsize(arq) // 1024, "KB", flush=True)


def faz(arq, P, com_uv=("imagem", "luz", "placa", "chip", "bateria", "ceramica", "trama", "couro")):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obs = [malha(n, *relogio.solida(partes)) for n, partes in P.items()]; glb(os.path.join(PUB, "modelos", arq), obs, com_uv)


def silhueta(m):
    """Contornos vistos de frente, em milímetros: caixa, tela, pontas da pulseira e coroa."""
    c = formas.super_(m["a"], m["b"], m["n"], 72); d = lambda p: "M" + "L".join(f"{x:.1f},{-y:.1f}" for x, y in p) + "Z"
    w, b = m["pul"] / 2, m["b"]; y0 = b * (1 - (w / m["a"]) ** m["n"]) ** (1 / m["n"]); s = d(c(0)) + d(c(-3.75))
    for k in (-1, 1): s += f"M{-w:.1f},{k * y0:.1f}L{-w * .94:.1f},{k * (b + 11):.1f}Q{-w * .94:.1f},{k * (b + 12.5):.1f} {-w * .8:.1f},{k * (b + 12.5):.1f}L{w * .8:.1f},{k * (b + 12.5):.1f}Q{w * .94:.1f},{k * (b + 12.5):.1f} {w * .94:.1f},{k * (b + 11):.1f}L{w:.1f},{k * y0:.1f}"
    if m["n"] < 2.5:
        g = np.radians(24); u, v = np.array([np.cos(g), np.sin(g)]), np.array([-np.sin(g), np.cos(g)]); a = m["a"]; p = [u * r + v * t for r, t in ((a, -2.6), (a + 2, -2.6), (a + 2, 2.6), (a, 2.6))]
    else: p = [np.array([m["a"] + r, b * .33 + t]) for r, t in ((0, -2.6), (2, -2.6), (2, 2.6), (0, 2.6))]
    return s + "M" + "L".join(f"{x:.1f},{-y:.1f}" for x, y in p)


if __name__ == "__main__":
    so = sys.argv[1:]; formas.QUALI = .62
    json.dump({m["slug"]: dict(largura=round(m["a"] * 2, 1), altura=round(m["b"] * 2, 1), espessura=round(10.1 * m["alt"], 1), pulseira=m["pul"], ponta=round(m["b"] * 2 + 8, 1), forma=m["n"]) for m in relogio.MODELOS}, open(os.path.join(CAT, "medidas.json"), "w"), indent=1)
    json.dump({m["slug"]: silhueta(m) for m in relogio.MODELOS}, open(os.path.join(CAT, "silhuetas.json"), "w"))
    for m in relogio.MODELOS:
        if so and m["slug"] not in so: continue
        faz(m["slug"] + ".glb", relogio.pecas(m, False, ()))
        for p in relogio.PULSEIRAS: faz(f"{m['slug']}-{p}.glb", relogio.pecas(m, False, (p,), False))
        if m["slug"] == "kairo": formas.QUALI = .8; faz("kairo-aberto.glb", relogio.pecas(m, True, ())); formas.QUALI = .62
