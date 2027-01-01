"""Materiais, montagem e luz do estúdio (Blender/Cycles pelo módulo bpy). O relógio nasce em milímetros e entra na cena em centímetros."""
import json, math, os
import bpy, bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector
import relogio

AQUI = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(AQUI, "..", "frontend", "public")
CORES = json.load(open(os.path.join(AQUI, "..", "frontend", "src", "lib", "catalogo", "cores.json"), encoding="utf-8"))
SINAL = "#ff5324"


def hexa(h, a=1.0):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (a,)


def zera_motor():
    """Liga o Cycles na placa de vídeo, na cena que já estiver aberta."""
    sc = bpy.context.scene; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "OPTIX"
    sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; sc.cycles.samples = 96; mundo(1.0); return sc


def zera(w, h, amostras=64, transp=False, exposicao=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = zera_motor(); c = sc.cycles
    c.samples = amostras; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = "OPTIX"; c.max_bounces = 10; c.transparent_max_bounces = 16; c.transmission_bounces = 8; c.glossy_bounces = 5; c.diffuse_bounces = 3
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.film_transparent = transp
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = exposicao
    sc.render.use_persistent_data = True; _MAT.clear(); mundo(.3)
    return sc


def mundo(f=.3, cor="#ffffff"):
    w = bpy.data.worlds.get("W") or bpy.data.worlds.new("W"); bpy.context.scene.world = w; w.use_nodes = True
    b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = hexa(cor); b.inputs[1].default_value = f


# ---------- materiais ----------
_MAT = {}
def _novo(nome, **k):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for a, v in k.items(): b.inputs[a.replace("_", " ")].default_value = v
    return m, m.node_tree, b


def _imagem(nt, arq, cor=True):
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.abspath(arq), check_existing=True)
    if not cor: t.image.colorspace_settings.name = "Non-Color"
    return t


def _grao(nt, b, escala, forca, dist=.002, estica=None):
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = escala; n.inputs["Detail"].default_value = 3
    c = nt.nodes.new("ShaderNodeTexCoord"); s = c.outputs["Object"]
    if estica:
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = estica; nt.links.new(s, mp.inputs[0]); s = mp.outputs[0]
    nt.links.new(s, n.inputs["Vector"]); p = nt.nodes.new("ShaderNodeBump"); p.inputs["Strength"].default_value = forca; p.inputs["Distance"].default_value = dist
    nt.links.new(n.outputs[0], p.inputs["Height"]); nt.links.new(p.outputs[0], b.inputs["Normal"])


def vidro(nome, cor="#ffffff", ior=1.6):
    """Vidro que deixa a luz direta passar: sem isto o Cycles, sem cáusticas, escureceria tudo o que está embaixo."""
    m, nt, b = _novo(nome, Base_Color=hexa(cor), Roughness=0.0, IOR=ior, Transmission_Weight=1.0)
    tr, mx, lp = nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeLightPath")
    nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"]); return m


# material do relógio -> conjunto de imagens de mapas.py
CONJUNTO = dict(placa="placa", pecas="pecas", bateria="bateria", chassi="chassi", ferrite="bobina", ceramica="fundo", flex="flex", laminado="laminado")
def _conjunto(nome, arq, tex):
    m, nt, b = _novo(nome); i = lambda s, c: _imagem(nt, os.path.join(tex, f"{arq}-{s}.webp"), c); c, r, k = i("cor", True), i("rel", False), i("mat", False)
    se, mx, nm = nt.nodes.new("ShaderNodeSeparateColor"), nt.nodes.new("ShaderNodeMix"), nt.nodes.new("ShaderNodeNormalMap"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = .6
    nt.links.new(k.outputs[0], se.inputs[0]); nt.links.new(c.outputs[0], mx.inputs[6]); nt.links.new(se.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs["Base Color"]); nt.links.new(se.outputs[1], b.inputs["Roughness"]); nt.links.new(se.outputs[2], b.inputs["Metallic"]); nt.links.new(r.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"]); return m


def material(nome, cor="titanio", tela=None, luz=None, brilho=1.0):
    ch = (nome, cor, tela, luz, brilho)
    if ch in _MAT: return _MAT[ch]
    C, tex = CORES[cor], os.path.join(PUB, "modelos", "tex")
    if nome == "metal":
        m, nt, b = _novo(nome, Base_Color=hexa(C["hex"]), Metallic=1.0, Roughness=C["rug"])
        if C["rug"] > .2: _grao(nt, b, 55, .1)
    elif nome == "safira":                                         # safira com antirreflexo: transparente, com um reflexo suave e pouco intenso
        m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"]); tr, gl, fr, mx = (nt.nodes.new("ShaderNode" + x) for x in ("BsdfTransparent", "BsdfAnisotropic", "Fresnel", "MixShader"))
        gl.inputs["Roughness"].default_value = .09; fr.inputs["IOR"].default_value = 1.2; nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    elif nome == "imagem":
        m, nt, b = _novo(nome, Base_Color=(0, 0, 0, 1), Roughness=.12, Specular_IOR_Level=.12, Emission_Strength=1.15 * brilho)
        if tela: t = _imagem(nt, tela); t.extension = "EXTEND"; nt.links.new(t.outputs[0], b.inputs["Emission Color"])
        else: b.inputs["Emission Strength"].default_value = 0
    elif nome == "luz":
        m, nt, b = _novo(nome, Base_Color=(.004, .004, .005, 1), Roughness=.3, Emission_Strength=2.4 * brilho)
        nt.links.new(_imagem(nt, os.path.join(AQUI, "telas", (luz or "luz") + ".png")).outputs[0], b.inputs["Emission Color"])
    elif nome == "vidro": m, *_ = _novo(nome, Base_Color=(.003, .003, .004, 1), Roughness=.08, Coat_Weight=.4)
    elif nome == "sinal": m, *_ = _novo(nome, Base_Color=hexa(SINAL), Roughness=.42)
    elif nome == "aco": m, *_ = _novo(nome, Base_Color=hexa("#c4c8cb"), Metallic=1.0, Roughness=.2)
    elif nome == "ouro": m, *_ = _novo(nome, Base_Color=hexa("#d9a850"), Metallic=1.0, Roughness=.24)
    elif nome == "cobre": m, *_ = _novo(nome, Base_Color=hexa("#c8693a"), Metallic=1.0, Roughness=.22, Coat_Weight=.6)
    elif nome == "ceramica" and not os.path.exists(os.path.join(tex, "fundo-mat.webp")): m, *_ = _novo(nome, Base_Color=hexa("#101216"), Roughness=.16)
    elif nome in CONJUNTO: m = _conjunto(nome, CONJUNTO[nome], tex)
    elif nome == "led": m, *_ = _novo(nome, Base_Color=hexa("#0c3a22"), Roughness=.1, Emission_Color=hexa("#27ff8b"), Emission_Strength=2.2 * brilho, Coat_Weight=1.0)
    elif nome == "fotodiodo": m, *_ = _novo(nome, Base_Color=hexa("#0b1226"), Roughness=.08, Coat_Weight=1.0)
    elif nome == "lente": m = vidro(nome, ior=1.45)
    elif nome == "borracha": m, *_ = _novo(nome, Base_Color=hexa("#141517"), Roughness=.6)
    elif nome == "poliimida": m, nt, b = _novo(nome, Base_Color=hexa("#c9801c"), Roughness=.16, Alpha=.6, Coat_Weight=.4)
    elif nome == "halo":                                            # brilho em volta da luz: soma, sem tampar
        m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"]); uv, g, mp, e, t, ad = (nt.nodes.new("ShaderNode" + x) for x in ("UVMap", "TexGradient", "Mapping", "Emission", "BsdfTransparent", "AddShader")); g.gradient_type = "QUADRATIC_SPHERE"
        mp.inputs["Location"].default_value = (-1, -1, 0); mp.inputs["Scale"].default_value = (2, 2, 1); e.inputs[0].default_value = hexa("#2cff92"); pr = nt.nodes.new("ShaderNodeMath"); pr.operation = "MULTIPLY"; pr.inputs[1].default_value = .8 * brilho
        nt.links.new(uv.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], g.inputs[0]); nt.links.new(g.outputs[1], pr.inputs[0]); nt.links.new(pr.outputs[0], e.inputs[1]); nt.links.new(e.outputs[0], ad.inputs[0]); nt.links.new(t.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    elif nome == "silicone":
        m, nt, b = _novo(nome, Base_Color=hexa(C["silicone"][1]), Roughness=.5, Specular_IOR_Level=.4); _grao(nt, b, 90, .06)
    elif nome == "couro":
        m, nt, b = _novo(nome, Base_Color=hexa(C["couro"][1]), Roughness=.5); _grao(nt, b, 26, .5, .012)
    elif nome == "trama":
        m, nt, b = _novo(nome, Base_Color=hexa(C["trama"][1]), Roughness=.85, Sheen_Weight=.3); uv = nt.nodes.new("ShaderNodeUVMap")
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (17, 17, 1); nt.links.new(uv.outputs[0], mp.inputs[0])
        ck = nt.nodes.new("ShaderNodeTexBrick"); ck.inputs["Scale"].default_value = 1; ck.inputs["Mortar Size"].default_value = .07; ck.inputs["Mortar Smooth"].default_value = 1; ck.inputs["Brick Width"].default_value = .9; ck.inputs["Row Height"].default_value = .42
        ck.inputs["Color1"].default_value = ck.inputs["Color2"].default_value = (1, 1, 1, 1); ck.inputs["Mortar"].default_value = (0, 0, 0, 1); nt.links.new(mp.outputs[0], ck.inputs["Vector"])
        p = nt.nodes.new("ShaderNodeBump"); p.inputs["Strength"].default_value = .8; p.inputs["Distance"].default_value = .02; nt.links.new(ck.outputs[0], p.inputs["Height"]); nt.links.new(p.outputs[0], b.inputs["Normal"])
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(ck.outputs[0], mx.inputs[0]); c = hexa(C["trama"][1]); mx.inputs[6].default_value = (c[0] * .35, c[1] * .35, c[2] * .35, 1); mx.inputs[7].default_value = c; nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    elif nome == "linha": m, *_ = _novo(nome, Base_Color=hexa("#e6dccb"), Roughness=.8)
    elif nome == "furo": m, *_ = _novo(nome, Base_Color=(.002, .002, .002, 1), Roughness=.9)
    else: m, *_ = _novo(nome, Base_Color=hexa("#222427"), Roughness=.45)
    _MAT[ch] = m; return m


# ---------- montagem ----------
MIOLO = ("__pecas", "__placa", "__bateria", "__chassi", "__halo", "__led")          # retalhos abertos, que já saem virados de miolo.py
def malha(nome, V, F, UV=None, mat=None, angulo=32):
    miolo = nome.split(".")[0].endswith(MIOLO)
    me = bpy.data.meshes.new(nome); me.from_pydata(np.asarray(V).tolist(), [], [tuple(f) for f in F]); me.update()
    if UV is not None:
        uv = me.uv_layers.new(name="UVMap"); idx = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", idx); q = np.asarray(UV)[idx].copy()
        volta = next((v for k, v in dict(luz=1, caixa=17, bateria__laminado=10).items() if nome.startswith(k)), 0)
        if volta:                                                    # o contorno dá a volta: a face que fecha o anel não pode atravessar a imagem inteira
            for p in me.polygons:
                li = list(p.loop_indices); u = q[li, 0]
                if u.max() - u.min() > volta / 2: q[li, 0] = np.where(u < volta / 2, u + volta, u)
        uv.data.foreach_set("uv", q.ravel())
    bm = bmesh.new(); bm.from_mesh(me)
    if nome.startswith(("tela__imagem", "luz")):                     # folhas abertas: precisam olhar para a frente
        bm.normal_update()
        for f in bm.faces:
            if f.normal.z < 0: f.normal_flip()
    elif not miolo: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(angulo))
    if mat: me.materials.append(mat)
    o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o)
    if miolo: w = o.modifiers.new("peso", "WEIGHTED_NORMAL"); w.mode = "FACE_AREA"; w.weight = 60; w.keep_sharp = True     # a face grande manda na normal: tampa reta fica reta, e só o chanfro brilha
    return o


def monta(slug="kairo", cor="titanio", pulseira="silicone", interno=False, tela=None, luz=None, brilho=1.0, escala=.1):
    """Devolve (raiz, {peça: vazio}). Mover o vazio de uma peça desloca tudo o que faz parte dela, em milímetros."""
    m = relogio.modelo(slug)
    if tela and m.get("inteira"): tela = tela.replace(".png", f"-{slug}.png")      # telas compridas têm desenho próprio
    raiz = bpy.data.objects.new(slug, None); bpy.context.collection.objects.link(raiz); raiz.scale = (escala,) * 3; peca = {}
    for nome, partes in relogio.pecas(m, interno, (pulseira,) if pulseira else ()).items():
        p, mat = nome.split("__"); p = p.split("_")[0]
        if p not in peca:
            e = bpy.data.objects.new(p, None); bpy.context.collection.objects.link(e); e.parent = raiz; peca[p] = e
        V, F, UV = relogio.solida(partes); o = malha(nome, V, F, UV, material(mat, cor, tela, luz, brilho)); o.parent = peca[p]
    return raiz, peca


# ---------- luz e câmera ----------
def area(pos, alvo, tam, forca, cor="#ffffff", tam2=None, visivel=False):
    l = bpy.data.lights.new("L", "AREA"); l.shape = "RECTANGLE"; l.size = tam; l.size_y = tam2 or tam; l.energy = forca; l.color = hexa(cor)[:3]
    o = bpy.data.objects.new("L", l); bpy.context.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = visivel; return o


def sol(direcao, forca, cor="#ffffff", ang=1.5):
    l = bpy.data.lights.new("S", "SUN"); l.energy = forca; l.color = hexa(cor)[:3]; l.angle = math.radians(ang)
    o = bpy.data.objects.new("S", l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(direcao).to_track_quat("-Z", "Y").to_euler(); return o


def camera(pos, alvo, mm=85, f=None, foco=None):
    c = bpy.data.cameras.new("C"); c.lens = mm; c.clip_end = 5000; c.clip_start = .1; o = bpy.data.objects.new("C", c); bpy.context.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f * .01; c.dof.focus_distance = (Vector(foco or alvo) - Vector(pos)).length
    return o


def plano(tam, pos=(0, 0, 0), rot=(0, 0, 0), cor="#ffffff", rug=.6, spec=.3):
    bpy.ops.mesh.primitive_plane_add(size=tam, location=pos, rotation=rot); o = bpy.context.active_object; m, *_ = _novo("fundo", Base_Color=hexa(cor), Roughness=rug, Specular_IOR_Level=spec); o.data.materials.append(m); return o


def rende(arq, q=92):
    sc = bpy.context.scene; arq = os.path.abspath(arq); os.makedirs(os.path.dirname(arq), exist_ok=True); ext = arq.rsplit(".", 1)[1]
    fm = sc.render.image_settings; fm.file_format = {"png": "PNG", "jpg": "JPEG", "webp": "WEBP"}[ext]; fm.quality = q
    if ext != "jpg": fm.color_mode = "RGBA" if sc.render.film_transparent else "RGB"
    sc.render.filepath = arq; bpy.ops.render.render(write_still=True); print("ok", os.path.basename(arq), os.path.getsize(arq) // 1024, "KB", flush=True)
