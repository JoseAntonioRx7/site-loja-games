"""
Figura humana por campo de distância (SDF): cones arredondados afunilados e elipsoides unidos com
união suave (smin), superfície extraída por "surface nets" (numpy). Membros lisos, junções naturais.
"""
import numpy as np


def ellipsoid(P, c, r, R=None):
    p = P - np.asarray(c, dtype=np.float32)
    if R is not None:
        p = p @ np.asarray(R, dtype=np.float32)  # R: matriz 3x3 (colunas = eixos locais)
    r = np.asarray(r, dtype=np.float32)
    k0 = np.linalg.norm(p / r, axis=-1)
    k1 = np.linalg.norm(p / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)


def sphere(P, c, r):
    return np.linalg.norm(P - np.asarray(c, dtype=np.float32), axis=-1) - r


def round_cone(P, a, b, r1, r2):
    a = np.asarray(a, dtype=np.float32)
    b = np.asarray(b, dtype=np.float32)
    ba = b - a
    l2 = float(ba @ ba)
    rr = r1 - r2
    a2 = l2 - rr * rr
    il2 = 1.0 / l2
    pa = P - a
    y = pa @ ba
    z = y - l2
    q = pa * l2 - y[..., None] * ba
    x2 = np.sum(q * q, axis=-1)
    y2 = y * y * l2
    z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d3 = (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - r1
    d1 = np.sqrt(x2 + z2) * il2 - r2
    d2 = np.sqrt(x2 + y2) * il2 - r1
    out = np.where(np.sign(z) * a2 * z2 > k, d1, np.where(np.sign(y) * a2 * y2 < k, d2, d3))
    return out


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def rot_x(deg):
    t = np.radians(deg)
    c, s = np.cos(t), np.sin(t)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)


class Body:
    """Lista de operações: ('add', fn, k) une suavemente, ('sub', fn, k) subtrai suavemente."""

    def __init__(self):
        self.ops = []
        self.bounds = []

    def add(self, fn, bounds, k=3.0):
        self.ops.append(('add', fn, k))
        self.bounds.append(bounds)

    def sub(self, fn, k=1.0):
        self.ops.append(('sub', fn, k))

    def ell(self, c, r, k=3.0, R=None):
        c = np.asarray(c, dtype=np.float32)
        m = max(r)
        self.add(lambda P: ellipsoid(P, c, r, R), (c - m, c + m), k)

    def cone(self, a, b, r1, r2, k=3.0):
        a = np.asarray(a, dtype=np.float32)
        b = np.asarray(b, dtype=np.float32)
        m = max(r1, r2)
        self.add(lambda P: round_cone(P, a, b, r1, r2), (np.minimum(a, b) - m, np.maximum(a, b) + m), k)

    def ball(self, c, r, k=3.0):
        c = np.asarray(c, dtype=np.float32)
        self.add(lambda P: sphere(P, c, r), (c - r, c + r), k)

    def field(self, P):
        d = None
        for kind, fn, k in self.ops:
            v = fn(P)
            if kind == 'add':
                d = v if d is None else smin(d, v, k)
            else:
                d = smax(d, -v, k)
        return d

    def mesh(self, h=0.6):
        lo = np.min([b[0] for b in self.bounds], axis=0) - 3 * h - 4
        hi = np.max([b[1] for b in self.bounds], axis=0) + 3 * h + 4
        n = np.ceil((hi - lo) / h).astype(int) + 1
        xs = lo[0] + np.arange(n[0]) * h
        ys = lo[1] + np.arange(n[1]) * h
        zs = lo[2] + np.arange(n[2]) * h
        F = np.empty(n, dtype=np.float32)
        # Avalia em fatias (memória)
        Y, Z = np.meshgrid(ys, zs, indexing='ij')
        for i, x in enumerate(xs):
            P = np.stack([np.full_like(Y, x), Y, Z], axis=-1).astype(np.float32)
            F[i] = self.field(P)
        return surface_nets(F, lo, h)


CORNERS = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]])
EDGES = [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)]


def surface_nets(F, origin, h):
    nx, ny, nz = F.shape
    cs = (nx - 1, ny - 1, nz - 1)
    acc = np.zeros(cs + (3,), dtype=np.float32)
    cnt = np.zeros(cs, dtype=np.float32)

    def corner(ci):
        o = CORNERS[ci]
        return F[o[0]:o[0] + nx - 1, o[1]:o[1] + ny - 1, o[2]:o[2] + nz - 1]

    for a, b in EDGES:
        fa = corner(a)
        fb = corner(b)
        m = (fa < 0) != (fb < 0)
        t = np.where(m, fa / np.where(m, fa - fb, 1.0), 0.0)
        pa = CORNERS[a].astype(np.float32)
        pb = CORNERS[b].astype(np.float32)
        acc += (pa + t[..., None] * (pb - pa)) * m[..., None]
        cnt += m
    active = cnt > 0
    idx = np.full(cs, -1, dtype=np.int64)
    idx[active] = np.arange(int(active.sum()))
    cells = np.argwhere(active)
    verts = (cells + acc[active] / cnt[active][..., None]) * h + origin
    faces = []
    inside = F < 0
    # Arestas em X: células (i, j-1..j, k-1..k)
    m = inside[:-1, 1:-1, 1:-1] != inside[1:, 1:-1, 1:-1]
    i, j, k = np.nonzero(m)
    j += 1
    k += 1
    q = np.stack([idx[i, j - 1, k - 1], idx[i, j, k - 1], idx[i, j, k], idx[i, j - 1, k]], axis=-1)
    flip = inside[i, j, k]
    q[flip] = q[flip][:, ::-1]
    faces.append(q)
    m = inside[1:-1, :-1, 1:-1] != inside[1:-1, 1:, 1:-1]
    i, j, k = np.nonzero(m)
    i += 1
    k += 1
    q = np.stack([idx[i - 1, j, k - 1], idx[i - 1, j, k], idx[i, j, k], idx[i, j, k - 1]], axis=-1)
    flip = inside[i, j, k]
    q[flip] = q[flip][:, ::-1]
    faces.append(q)
    m = inside[1:-1, 1:-1, :-1] != inside[1:-1, 1:-1, 1:]
    i, j, k = np.nonzero(m)
    i += 1
    j += 1
    q = np.stack([idx[i - 1, j - 1, k], idx[i, j - 1, k], idx[i, j, k], idx[i - 1, j, k]], axis=-1)
    flip = inside[i, j, k]
    q[flip] = q[flip][:, ::-1]
    faces.append(q)
    faces = np.concatenate(faces)
    faces = faces[np.all(faces >= 0, axis=1)]
    return verts, faces
