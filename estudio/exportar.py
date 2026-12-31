"""Modelos 3D do site: um GLB por caixa e um por pulseira, com coordenadas de 16 bits, mais o miolo do Kairo, as medidas e as silhuetas.
Uso, na pasta estudio: python exportar.py [modelo ...] (sem nada, todos)."""
import gzip, json, os, struct, sys
import numpy as np
import bpy
import malha as formas, relogio
from cena import AQUI, CONJUNTO, PUB, malha, zera_motor

CAT = os.path.join(PUB, "..", "src", "lib", "catalogo")


SEM_AO = ("safira", "imagem", "luz", "vidro", "halo", "lente", "led", "sinal")
def assa(obs):
    """Oclusão de cada peça sozinha, assada no Cycles: por vértice em tudo, e numa imagem para a face da placa (mapas.py a usa)."""
    zera_motor(); sc = bpy.context.scene; mat = bpy.data.materials.new("ao"); mat.use_nodes = True
    for o in obs: o.data.materials.clear(); o.data.materials.append(mat)
    pecas_ = {}
    for o in obs: pecas_.setdefault(o.name.split("__")[0], []).append(o)
    for g, os_ in pecas_.items():
        for o in obs: o.hide_render = o not in os_ or o.name.split("__")[1].split(".")[0] in ("halo", "lente", "safira")
        sc.world.light_settings.distance = dict(caixa=7, chassi=7, placa=1.6, chip=1.2, sensores=2.2, bobina=1.2).get(g, 2.5)
        for o in os_:
            m = o.name.split("__")[1].split(".")[0]
            if m in SEM_AO: continue
            for x in obs: x.select_set(x is o)
            bpy.context.view_layer.objects.active = o
            if m == "placa":
                im = bpy.data.images.new("placa-ao", 1024, 1024); im.colorspace_settings.name = "Non-Color"; n = mat.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; mat.node_tree.nodes.active = n; sc.cycles.samples = 256
                bpy.ops.object.bake(type="AO", target="IMAGE_TEXTURES", margin=12); im.filepath_raw = os.path.join(AQUI, "telas", "placa-ao.png"); im.file_format = "PNG"; im.save(); mat.node_tree.nodes.remove(n); sc.cycles.samples = 96; continue
            a = o.data.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); o.data.color_attributes.active_color = a; bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")


def cantos(o):
    """Malha triangulada, com um vértice por combinação de posição, normal, UV e oclusão."""
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles(); L = len(me.loops)
    vi = np.empty(L, int); me.loops.foreach_get("vertex_index", vi); co = np.empty(len(me.vertices) * 3, "f"); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)[vi]
    no = np.empty(L * 3, "f"); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
    uv = np.zeros((L, 2), "f")
    if me.uv_layers: u = np.empty(L * 2, "f"); me.uv_layers[0].data.foreach_get("uv", u); uv = u.reshape(-1, 2)
    tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("loops", tri)
    ao = None
    if "ao" in me.color_attributes: c = np.empty(len(me.vertices) * 4, "f"); me.color_attributes["ao"].data.foreach_get("color", c); ao = .16 + .84 * np.clip(c.reshape(-1, 4)[vi, 0], 0, 1) ** .8
    ch = np.hstack([np.round(co, 4), np.round(no * 100), np.round(uv, 4)]); _, prim, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True)
    return co[prim], no[prim], uv[prim], inv.reshape(-1)[tri], None if ao is None else ao[prim]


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
        P, N, UV, T, AO = cantos(o); mi, ma = P.min(0), P.max(0); meio = (mi + ma) / 2; esc = float((ma - mi).max() / 2) or 1.0; tris += len(T) // 3
        q = np.zeros((len(P), 4), "<i2"); q[:, :3] = np.round((P - meio) / esc * 32767); n = np.zeros((len(P), 4), "i1"); n[:, :3] = np.round(N * 127)
        # min e max vão como estão no buffer (inteiros), como pede o glTF: normalizados, a caixa da peça fica minúscula e ela some da tela e do clique
        at = {"POSITION": poe(q, 34962, 5122, "VEC3", True, (q[:, :3].min(0).tolist(), q[:, :3].max(0).tolist())), "NORMAL": poe(n, 34962, 5120, "VEC3", True)}
        if o.name.split("__")[1].split(".")[0] in com_uv: at["TEXCOORD_0"] = poe(UV.astype("<f4"), 34962, 5126, "VEC2") if UV.min() < 0 or UV.max() > 1 else poe(np.round(UV * 65535).astype("<u2"), 34962, 5123, "VEC2", True)
        if AO is not None: x = np.full((len(P), 4), 255, "u1"); x[:, :3] = np.clip(AO * 255, 0, 255)[:, None]; at["COLOR_0"] = poe(x, 34962, 5121, "VEC4", True)
        idx = poe(T.astype("<u2" if len(P) < 65536 else "<u4"), 34963, 5123 if len(P) < 65536 else 5125, "SCALAR")
        malhas.append(dict(primitives=[dict(attributes=at, indices=idx)])); nos.append(dict(name=o.name, mesh=len(malhas) - 1, translation=[float(v) for v in meio], scale=[esc] * 3))
    dados += b"\0" * (-len(dados) % 4)
    j = json.dumps(dict(asset=dict(version="2.0"), extensionsUsed=["KHR_mesh_quantization"], extensionsRequired=["KHR_mesh_quantization"], scene=0, scenes=[dict(nodes=list(range(len(nos))))], nodes=nos, meshes=malhas, accessors=acess, bufferViews=vistas, buffers=[dict(byteLength=len(dados))]), separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    with open(arq, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(dados)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(dados), 0x004E4942) + dados)
    if len(dados) > 2e6:                                              # o miolo é pesado: vai também compactado, e pecas3d.ts abre no navegador
        with open(arq + ".gz", "wb") as f, gzip.GzipFile("", "wb", 9, f, 0) as g: g.write(open(arq, "rb").read())
    print(os.path.basename(arq), tris, "triângulos", os.path.getsize(arq) // 1024, "KB", flush=True)


def faz(arq, P, com_uv=("imagem", "luz", "ceramica", "trama", "couro"), ao=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obs = [malha(n, *relogio.solida(partes)) for n, partes in P.items()]
    if ao: assa(obs)
    glb(os.path.join(PUB, "modelos", arq), obs, com_uv)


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
        if so == ["aberto"]:                                         # só o Kairo desmontado
            if m["slug"] == "kairo": formas.QUALI = .8; faz("kairo-aberto.glb", relogio.pecas(m, True, ()), ("imagem", "luz", "metal", "halo", "poliimida", *CONJUNTO), True)
            continue
        if so and m["slug"] not in so: continue
        faz(m["slug"] + ".glb", relogio.pecas(m, False, ()))
        for p in relogio.PULSEIRAS: faz(f"{m['slug']}-{p}.glb", relogio.pecas(m, False, (p,), False))
        if m["slug"] == "kairo": formas.QUALI = .8; faz("kairo-aberto.glb", relogio.pecas(m, True, ()), ("imagem", "luz", "metal", "halo", "poliimida", *CONJUNTO), True); formas.QUALI = .62
