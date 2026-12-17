"""
Cadeira gamer demonstrativa + figura humana sentada, gerados por script no Blender (sem modelos de terceiros).

Uso (gera public/models/chair.glb com compressão Draco):
  blender -b --factory-startup --python blender/build_chair.py

Unidades: 1 unidade = 1 cm. A cadeira olha para -Y no Blender (vira +Z no glTF/three.js).
Hierarquia exportada (nomes usados pelo site):
  chair › base (arms, hub) · casters (caster_0..4) · upper › gaslift · mechanism · seat · seat_panel
        · back_pivot › backrest · back_panel · headrest · lumbar · back_bracket
        · armrest_L/R › arm_post_* · arm_pad_*
  person › skin · hoodie · pants · shoes · hair
"""
import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Quaternion, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models', 'chair.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'NONE'


# ───────────────────────────── materiais ─────────────────────────────

def srgb(c):
    c = c.lstrip('#')
    out = []
    for i in (0, 2, 4):
        v = int(c[i:i + 2], 16) / 255
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return out


def material(name, color, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


M = {
    'fabric': material('fabric', '#2b2f34', 0.85),
    'panel': material('panel', '#1b1e22', 0.75),
    'stitch': material('stitch', '#d77b35', 0.6),
    'frame': material('frame', '#3a4047', 0.32, 1.0),
    'plastic': material('plastic', '#15171a', 0.45),
    'chrome': material('chrome', '#c9ced3', 0.18, 1.0),
    'wheel': material('wheel', '#101113', 0.5),
    'skin': material('skin', '#b48468', 0.55),
    'hoodie': material('hoodie', '#4a4f56', 0.9),
    'pants': material('pants', '#1d1f23', 0.85),
    'shoe': material('shoe', '#dcd8d0', 0.6),
    'sole': material('sole', '#9a958c', 0.7),
    'hair': material('hair', '#1c1714', 0.75),
}


# ───────────────────────────── utilidades ─────────────────────────────

def link(ob, parent=None):
    bpy.context.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    return link(e, parent)


def cube_uv(me, size=20.0):
    """Projeção cúbica (escala constante: 1 UV = `size` cm) para tecidos com textura repetida."""
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            co = l.vert.co
            if ax == 0:
                l[uv].uv = (co.y / size, co.z / size)
            elif ax == 1:
                l[uv].uv = (co.x / size, co.z / size)
            else:
                l[uv].uv = (co.x / size, co.y / size)
    bm.to_mesh(me)
    bm.free()


def finalize(ob, smooth=True):
    """Aplica modificadores, suaviza e projeta UV."""
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    if smooth:
        bpy.ops.object.shade_smooth()
    cube_uv(ob.data)
    return ob


def surface(name, nu, nv, fn, thickness, mat, parent=None, subsurf=2, want_normal=None):
    """Superfície em grade (u, v ∈ [0,1]) com espessura e cantos arredondados por subdivisão."""
    bm = bmesh.new()
    grid = [[bm.verts.new(fn(i / (nu - 1), j / (nv - 1))) for i in range(nu)] for j in range(nv)]
    for j in range(nv - 1):
        for i in range(nu - 1):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bm.normal_update()
    if want_normal is not None:
        avg = Vector()
        for f in bm.faces:
            avg += f.normal
        if avg.dot(Vector(want_normal)) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    sol = ob.modifiers.new('sol', 'SOLIDIFY')
    sol.thickness = thickness
    sol.offset = -1
    sol.use_even_offset = True
    sub = ob.modifiers.new('sub', 'SUBSURF')
    sub.levels = subsurf
    sub.render_levels = subsurf
    me.materials.append(mat)
    return finalize(ob)


def box(name, size, loc, mat, parent=None, bevel=0.6, segments=3, subsurf=0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc
    ob.rotation_euler = rot
    if bevel > 0:
        b = ob.modifiers.new('bev', 'BEVEL')
        b.width = bevel
        b.segments = segments
        b.limit_method = 'NONE'
    if subsurf:
        s = ob.modifiers.new('sub', 'SUBSURF')
        s.levels = subsurf
        s.render_levels = subsurf
    me.materials.append(mat)
    return finalize(ob)


def cylinder(name, r, depth, loc, mat, parent=None, axis='Z', verts=40, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc
    if axis == 'X':
        ob.rotation_euler = (0, math.pi / 2, 0)
    elif axis == 'Y':
        ob.rotation_euler = (math.pi / 2, 0, 0)
    if bevel > 0:
        b = ob.modifiers.new('bev', 'BEVEL')
        b.width = bevel
        b.segments = 3
        b.limit_method = 'ANGLE'
    me.materials.append(mat)
    return finalize(ob)


def tube(name, pts, r, mat, parent=None):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    ob = link(bpy.data.objects.new(name, cu), parent)
    cu.materials.append(mat)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.shade_smooth()
    return ob


def lerp(a, b, t):
    return a + (b - a) * t


def spline(xs, ys, t):
    """Interpolação suave por partes (Catmull-Rom simplificado)."""
    if t <= xs[0]:
        return ys[0]
    for i in range(len(xs) - 1):
        if xs[i] <= t <= xs[i + 1]:
            k = (t - xs[i]) / (xs[i + 1] - xs[i])
            k = k * k * (3 - 2 * k)
            return lerp(ys[i], ys[i + 1], k)
    return ys[-1]


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ───────────────────────────── cadeira ─────────────────────────────

chair = empty('chair')
SEAT_Z = 50.0
BACK_TILT = math.radians(10)
BACK_Y0 = 21.0  # borda de trás do assento

# Base de 5 hastes em alumínio
base = empty('base', parent=chair)
hub = cylinder('hub', 6.2, 7.0, (0, 0, 13.5), M['frame'], base, verts=48, bevel=0.6)
for k in range(5):
    a = math.radians(90 + k * 72)
    bm = bmesh.new()
    segs = 8
    L0, L1 = 4.0, 33.0
    for i in range(segs + 1):
        t = i / segs
        r = lerp(L0, L1, t)
        w = lerp(3.4, 1.9, t)
        h = lerp(3.0, 1.9, t)
        z = 13.5 - 4.0 * t * t + h * 0.1
        c = (r, 0, z)
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            bm.verts.new((c[0], sx * w, c[2] + sz * h))
    bm.verts.ensure_lookup_table()
    for i in range(segs):
        for q in range(4):
            a0 = i * 4 + q
            a1 = i * 4 + (q + 1) % 4
            bm.faces.new((bm.verts[a0], bm.verts[a1], bm.verts[a1 + 4], bm.verts[a0 + 4]))
    bm.faces.new([bm.verts[i] for i in range(4)][::-1])
    bm.faces.new([bm.verts[segs * 4 + i] for i in range(4)])
    bm.normal_update()
    me = bpy.data.meshes.new(f'arm_{k}')
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(f'base_arm_{k}', me), base)
    ob.rotation_euler = (0, 0, a)
    bv = ob.modifiers.new('bev', 'BEVEL')
    bv.width = 0.9
    bv.segments = 4
    bv.limit_method = 'ANGLE'
    me.materials.append(M['frame'])
    finalize(ob)

# Rodízios duplos (5)
casters = empty('casters', parent=chair)
for k in range(5):
    a = math.radians(90 + k * 72)
    cx, cy = math.cos(a) * 33.0, math.sin(a) * 33.0
    c = empty(f'caster_{k}', (cx, cy, 0), casters)
    c.rotation_euler = (0, 0, a + math.pi / 2)
    box(f'caster_housing_{k}', (2.6, 5.4, 3.2), (0, -1.0, 6.2), M['plastic'], c, bevel=1.0, segments=4)
    cylinder(f'caster_stem_{k}', 0.55, 3.0, (0, 0, 8.6), M['chrome'], c, verts=16)
    for s in (-1, 1):
        cylinder(f'caster_wheel_{k}_{s}', 3.1, 1.4, (s * 1.9, -1.4, 3.1), M['wheel'], c, axis='X', verts=40, bevel=0.35)

# Parte superior (sobe e desce com o pistão)
upper = empty('upper', parent=chair)
gas = empty('gaslift', parent=upper)
cylinder('gas_sleeve', 2.9, 16.0, (0, 0, 24.0), M['plastic'], gas, verts=40, bevel=0.3)
cylinder('gas_piston', 1.45, 12.0, (0, 0, 36.0), M['chrome'], gas, verts=32)

mech = empty('mechanism', parent=upper)
box('mech_plate', (24.0, 20.0, 4.2), (0, 2.0, 43.0), M['frame'], mech, bevel=0.8)
tube('mech_lever', [(11, -2, 42.5), (18, -4, 42.0), (22, -10, 41.5)], 0.55, M['plastic'], mech)

# Assento: grade com abas laterais (bolsters) e borda frontal em cascata
def seat_fn(u, v):
    x = (u - 0.5) * 54.0
    y = lerp(-29.0, BACK_Y0, v)
    side = abs(2 * u - 1)
    z = SEAT_Z + 3.2 * smoothstep(0.62, 1.0, side) - 1.2 * (1 - side) * math.sin(v * math.pi) * 0.6
    front = smoothstep(0.16, 0.0, v)
    z -= 4.5 * front * front
    y += 1.5 * front
    return (x, y, z)


seat = surface('seat', 11, 11, seat_fn, 9.0, M['fabric'], upper, want_normal=(0, 0, 1))


def seat_panel_fn(u, v):
    x, y, z = seat_fn(lerp(0.24, 0.76, u), lerp(0.1, 0.9, v))
    return (x, y, z + 0.9)


surface('seat_panel', 7, 9, seat_panel_fn, 1.4, M['panel'], upper, want_normal=(0, 0, 1))

# Encosto: pivô na borda de trás do assento (reclinação)
back_pivot = empty('back_pivot', (0, BACK_Y0, SEAT_Z + 2), upper)
BACK_V = [0, 0.22, 0.5, 0.74, 0.9, 1]
BACK_W = [46, 43, 49, 56, 50, 36]


def back_fn(u, v):
    z = 2.0 + 80.0 * v
    w = spline(BACK_V, BACK_W, v)
    x = (u - 0.5) * w
    wing = spline([0, 0.4, 0.74, 1], [3.0, 4.0, 7.5, 3.0], v)
    y = -wing * (2 * u - 1) ** 2 + 1.2 * math.sin(v * math.pi)
    # inclinação para trás
    return (x, y + z * math.tan(BACK_TILT), z)


surface('backrest', 11, 15, back_fn, 9.0, M['fabric'], back_pivot, want_normal=(0, -1, 0))


def back_panel_fn(u, v):
    x, y, z = back_fn(lerp(0.27, 0.73, u), lerp(0.06, 0.86, v))
    return (x, y - 0.9, z)


surface('back_panel', 7, 11, back_panel_fn, 1.4, M['panel'], back_pivot, want_normal=(0, -1, 0))

# Costuras de acabamento (cor de destaque) contornando os painéis
for side in (-1, 1):
    pts = []
    for i in range(16):
        v = lerp(0.06, 0.86, i / 15)
        x, y, z = back_fn(0.5 + side * 0.24, v)
        pts.append((x, y - 1.05, z))
    tube(f'back_stitch_{side}', pts, 0.22, M['stitch'], back_pivot)
    pts = []
    for i in range(12):
        v = lerp(0.1, 0.9, i / 11)
        x, y, z = seat_fn(0.5 + side * 0.255, v)
        pts.append((x, y, z + 1.05))
    tube(f'seat_stitch_{side}', pts, 0.22, M['stitch'], upper)

# Almofadas de cabeça e lombar
hz = 70.0
hx, hy, _ = back_fn(0.5, (hz - 2) / 80)
box('headrest', (25.0, 7.5, 13.0), (0, hy - 5.2, hz), M['panel'], back_pivot, bevel=2.4, segments=4, subsurf=1, rot=(-BACK_TILT, 0, 0))
lz = 20.0
lx, ly, _ = back_fn(0.5, (lz - 2) / 80)
box('lumbar', (28.0, 6.0, 15.0), (0, ly - 4.4, lz), M['panel'], back_pivot, bevel=2.6, segments=4, subsurf=1, rot=(-BACK_TILT, 0, 0))

# Suporte do encosto (atrás), preso ao mecanismo
for s in (-1, 1):
    tube(f'back_bracket_{s}', [(s * 10, -16, -8.5), (s * 15, -4, -8.0), (s * 17, 8, 2.0), (s * 17, 13, 14.0)], 1.3, M['frame'], back_pivot)

# Braços 4D
for s, tag in ((-1, 'R'), (1, 'L')):
    arm = empty(f'armrest_{tag}', (s * 29.5, 0, 0), upper)
    box(f'arm_bracket_{tag}', (14.0, 4.0, 2.2), (-s * 7.0, 2.0, 41.5), M['frame'], arm, bevel=0.6)
    box(f'arm_post_{tag}', (3.2, 4.6, 22.0), (0, 2.0, 53.0), M['plastic'], arm, bevel=0.9, segments=4)
    pad = empty(f'arm_pad_{tag}', (0, -2.0, 66.0), arm)
    box(f'arm_pad_mesh_{tag}', (8.6, 27.0, 3.2), (0, 0, 0), M['panel'], pad, bevel=1.3, segments=4)


# ───────────────────────────── pessoa (SDF + surface nets) ─────────────────────────────

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from human_sdf import Body, rot_x  # noqa: E402

V = Vector


def mesh_from_body(name, body, mat, parent, h=0.6, smooth=4, decimate=0.6):
    verts, faces = body.mesh(h)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts.tolist()], [], [tuple(f) for f in faces.tolist()])
    me.update()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    me.materials.append(mat)
    if smooth:
        sm = ob.modifiers.new('sm', 'SMOOTH')
        sm.factor = 0.5
        sm.iterations = smooth
    if decimate < 1:
        dc = ob.modifiers.new('dc', 'DECIMATE')
        dc.ratio = decimate
    return finalize(ob)


person = empty('person')

# Esqueleto sentado (cm, adulto de ~1,75 m): quadril sobre o assento, tronco apoiado no encosto,
# antebraços sobre os braços da cadeira, pés apoiados no chão.
J = {
    'hipL': np.array((9.0, 6.0, 58.0)), 'hipR': np.array((-9.0, 6.0, 58.0)),
    'kneeL': np.array((11.0, -36.0, 55.5)), 'kneeR': np.array((-10.5, -35.0, 55.5)),
    'ankleL': np.array((12.5, -45.0, 9.0)), 'ankleR': np.array((-12.0, -43.5, 9.0)),
    'toeL': np.array((14.0, -61.0, 3.2)), 'toeR': np.array((-13.5, -59.5, 3.2)),
    'shoulderL': np.array((17.0, 19.5, 104.5)), 'shoulderR': np.array((-17.0, 19.5, 104.5)),
    'neck': np.array((0.0, 17.5, 110.5)),
    'head': np.array((0.0, 14.5, 125.5)),
    'elbowL': np.array((27.0, 10.5, 72.5)), 'elbowR': np.array((-27.0, 10.5, 72.5)),
    'wristL': np.array((29.0, -14.0, 70.8)), 'wristR': np.array((-29.0, -14.0, 70.8)),
}
H = J['head']
TILT = rot_x(-10)  # tronco inclinado acompanhando o encosto

# Pele: cabeça, pescoço e mãos
skin = Body()
skin.ell(H, (7.3, 9.2, 10.4))
skin.ell(H + (0, -3.0, -5.6), (6.0, 6.2, 5.7), k=3.0)
skin.ell(H + (0, -6.3, -9.6), (3.2, 2.6, 2.4), k=2.0)
# Rosto estilizado (manequim): sobrancelha e nariz suaves, sem traços finos
skin.ell(H + (0, -8.2, 1.0), (4.8, 1.6, 1.4), k=2.4)
for s in (-1, 1):
    skin.ell(H + (s * 7.15, 0.6, -1.4), (1.0, 2.0, 3.0), k=1.0)
skin.cone(H + (0, -9.0, -0.6), H + (0, -10.4, -3.6), 0.9, 1.3, k=1.6)
skin.cone(J['neck'], H + (0, 0.5, -7.0), 5.3, 4.9, k=2.5)
for s, tag in ((1, 'L'), (-1, 'R')):
    w = J[f'wrist{tag}']
    skin.cone(w + (0, 2.0, 0), w, 2.6, 2.4, k=1.5)
    skin.ell(w + (s * 0.3, -4.3, -0.6), (3.9, 4.6, 1.45), k=1.6, R=rot_x(-8))
    skin.ell(w + (s * 0.4, -8.6, -3.4), (3.6, 3.2, 1.3), k=1.4, R=rot_x(-55))
    skin.cone(w + (-s * 2.8, -2.0, -0.3), w + (-s * 3.5, -6.6, -1.8), 1.15, 0.95, k=1.0)

# Moletom: caixa torácica, cintura, quadril, linha dos ombros, deltoides, mangas e capuz caído
hood = Body()
hood.ell((0, 16.5, 92.5), (15.0, 10.2, 13.8), R=TILT)
hood.ell((0, 12.0, 77.0), (14.2, 9.4, 11.0), k=6.0)
hood.ell((0, 9.0, 66.0), (15.4, 10.6, 6.6), k=5.0)
hood.cone(J['shoulderR'] + (2.0, 0, 0), J['shoulderL'] - (2.0, 0, 0), 6.2, 6.2, k=4.0)
for s, tag in ((1, 'L'), (-1, 'R')):
    sh = J[f'shoulder{tag}']
    hood.ball(sh + (s * 0.8, 0, -0.8), 5.6, k=3.0)
    hood.cone(sh, J[f'elbow{tag}'], 5.0, 4.2, k=2.5)
    hood.ball(J[f'elbow{tag}'], 4.2, k=2.0)
    hood.cone(J[f'elbow{tag}'], J[f'wrist{tag}'] + (0, 2.6, 0), 4.2, 3.4, k=2.0)
    hood.cone(J[f'wrist{tag}'] + (0, 4.4, 0), J[f'wrist{tag}'] + (0, 2.2, 0), 3.55, 3.45, k=1.0)
hood.ell((0, 23.5, 108.0), (8.6, 4.4, 4.2), k=3.0)
hood.ell((0, 19.0, 110.5), (7.2, 5.6, 2.8), k=3.0)

# Calça jogger
pants = Body()
pants.ell((0, 8.5, 60.0), (15.6, 11.2, 7.6))
for tag in ('L', 'R'):
    pants.cone(J[f'hip{tag}'], J[f'knee{tag}'], 8.6, 6.0, k=4.0)
    pants.ball(J[f'knee{tag}'], 5.6, k=2.0)
    pants.cone(J[f'knee{tag}'], J[f'knee{tag}'] + (J[f'ankle{tag}'] + (0, 0, 3.0) - J[f'knee{tag}']) * 0.35, 5.3, 5.0, k=2.0)
    pants.cone(J[f'knee{tag}'] + (J[f'ankle{tag}'] + (0, 0, 3.0) - J[f'knee{tag}']) * 0.35, J[f'ankle{tag}'] + (0, 0, 3.0), 5.0, 3.8, k=3.0)
    pants.ell(J[f'ankle{tag}'] + (0, 0, 4.6), (4.1, 4.1, 2.4), k=1.2)

# Cabelo curto com linha frontal limpa
hair = Body()
hair.ell(H + (0, 1.6, 2.6), (7.7, 9.25, 9.55))
hair.ell(H + (0, 4.2, -1.8), (7.45, 7.1, 8.3), k=3.0)
hair.sub(lambda P, c=H + (0, -15.0, -4.5): np.linalg.norm(P - c.astype(np.float32), axis=-1) - 11.5, k=1.5)
hair.sub(lambda P, c=H + (0, 0, -16.0): np.linalg.norm(P - c.astype(np.float32), axis=-1) - 12.0, k=1.5)

# Tênis (cabedal); o solado é uma caixa
shoe = Body()
for tag in ('L', 'R'):
    a = J[f'ankle{tag}']
    t = J[f'toe{tag}']
    shoe.cone(a + (0, 3.4, -4.6), t + (0, 2.4, 0.4), 4.3, 3.3, k=2.0)
    shoe.ell(a + (0, 1.6, -2.6), (4.3, 5.0, 4.0), k=2.5)

mesh_from_body('skin', skin, M['skin'], person, h=0.45, smooth=3, decimate=0.7)
mesh_from_body('hoodie', hood, M['hoodie'], person, h=0.6, smooth=4, decimate=0.6)
mesh_from_body('pants', pants, M['pants'], person, h=0.6, smooth=4, decimate=0.6)
mesh_from_body('hair', hair, M['hair'], person, h=0.45, smooth=3, decimate=0.6)
shoes = empty('shoes', parent=person)
mesh_from_body('shoe_upper', shoe, M['shoe'], shoes, h=0.5, smooth=3, decimate=0.6)
for tag in ('L', 'R'):
    a = J[f'ankle{tag}']
    t = J[f'toe{tag}']
    mid = (a + t) / 2
    ang = math.atan2(t[0] - a[0], -(t[1] - a[1]))
    box(f'sole_{tag}', (9.4, 25.0, 2.4), (float(mid[0]), float(mid[1]) + 2.2, 1.2), M['sole'], shoes, bevel=1.0, segments=3, rot=(0, 0, ang))

# ───────────────────────────── exportação ─────────────────────────────

os.makedirs(os.path.dirname(OUT), exist_ok=True)
for o in bpy.data.objects:
    o.select_set(True)
tri = 0
for o in bpy.data.objects:
    if o.type == 'MESH':
        tri += sum(len(p.vertices) - 2 for p in o.data.polygons)
print('TRIANGLES', tri)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_materials='EXPORT',
    export_extras=False,
)
print('EXPORTED', OUT, os.path.getsize(OUT))
