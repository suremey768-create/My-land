#!/usr/bin/env python3
"""Generate stylized semi-realistic wheat growth stages for My Land.

Run from repository root: python tools/assets/generate_wheat.py
Uses only the Python standard library.
"""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/assets/crops/wheat"
TAU = math.tau

# Warm, restrained crop colors. Kept deliberately separate by plant part.
MATERIALS = [
    ("stem", (0.25, 0.34, 0.12, 1), 0.94),
    ("leaf_mid", (0.24, 0.39, 0.12, 1), 0.96),
    ("leaf_light", (0.36, 0.49, 0.17, 1), 0.96),
    ("leaf_shadow", (0.15, 0.27, 0.08, 1), 0.98),
    ("ear_husk", (0.58, 0.39, 0.15, 1), 0.92),
    ("grain", (0.72, 0.51, 0.23, 1), 0.88),
    ("grain_light", (0.83, 0.64, 0.32, 1), 0.9),
    ("awn", (0.63, 0.48, 0.23, 1), 0.98),
]

def add(a, b):
    return tuple(a[i] + b[i] for i in range(3))

def sub(a, b):
    return tuple(a[i] - b[i] for i in range(3))

def mul(a, s):
    return tuple(v * s for v in a)

def length(v):
    return math.sqrt(sum(x*x for x in v))

def normalize(v):
    n = length(v) or 1.0
    return tuple(x/n for x in v)

class Mesh:
    def __init__(self):
        self.groups = [[] for _ in MATERIALS]

    def tri(self, mat, a, b, c):
        ab, ac = sub(b, a), sub(c, a)
        n = normalize((ab[1]*ac[2]-ab[2]*ac[1],
                       ab[2]*ac[0]-ab[0]*ac[2],
                       ab[0]*ac[1]-ab[1]*ac[0]))
        self.groups[mat].append((a, b, c, n))

    def quad(self, mat, a, b, c, d, double_sided=False):
        self.tri(mat, a, b, c)
        self.tri(mat, a, c, d)
        if double_sided:
            self.tri(mat, c, b, a)
            self.tri(mat, d, c, a)

    def tube_between(self, mat, start, end, r0, r1, sides=7):
        axis = normalize(sub(end, start))
        helper = (0, 0, 1) if abs(axis[1]) > 0.9 else (0, 1, 0)
        u = normalize((axis[1]*helper[2]-axis[2]*helper[1],
                       axis[2]*helper[0]-axis[0]*helper[2],
                       axis[0]*helper[1]-axis[1]*helper[0]))
        v = (axis[1]*u[2]-axis[2]*u[1],
             axis[2]*u[0]-axis[0]*u[2],
             axis[0]*u[1]-axis[1]*u[0])
        rings = []
        for center, radius in ((start, r0), (end, r1)):
            rings.append([
                add(center, add(mul(u, radius*math.cos(TAU*i/sides)),
                                mul(v, radius*math.sin(TAU*i/sides))))
                for i in range(sides)
            ])
        for i in range(sides):
            j = (i+1) % sides
            self.quad(mat, rings[0][i], rings[0][j], rings[1][j], rings[1][i])

    def curved_stem(self, mat, points, radius, sides=7):
        for i in range(len(points)-1):
            t = i/(len(points)-1)
            self.tube_between(mat, points[i], points[i+1],
                              radius*(1-0.42*t), radius*(1-0.42*(t+1/(len(points)-1))), sides)

    def leaf(self, base, tip, width, bend=0.0, lift=0.0, mat=1):
        # A gently arched, tapered blade with a raised center ridge.
        rows = 7
        cols = 2
        dx, dz = tip[0]-base[0], tip[2]-base[2]
        side = normalize((-dz, 0, dx))
        grid = []
        for i in range(rows+1):
            t = i/rows
            center = (
                base[0] + dx*t + bend*math.sin(math.pi*t),
                base[1] + (tip[1]-base[1])*t + lift*math.sin(math.pi*t),
                base[2] + dz*t - bend*0.28*math.sin(math.pi*t),
            )
            w = width * (math.sin(math.pi*(0.08+0.84*t))**0.72) * (1-0.72*t)
            row = []
            for j in range(cols+1):
                across = j-1
                p = add(center, mul(side, w*across))
                p = (p[0], p[1] + (1-abs(across))*0.009*math.sin(math.pi*t), p[2])
                row.append(p)
            grid.append(row)
        for i in range(rows):
            for j in range(cols):
                self.quad(mat, grid[i][j], grid[i+1][j],
                          grid[i+1][j+1], grid[i][j+1], True)

    def ellipsoid(self, mat, center, scale, rings=4, segments=6, tilt=0.0):
        cx, cy, cz = center
        sx, sy, sz = scale
        rows = []
        for r in range(rings+1):
            phi = -math.pi/2 + math.pi*r/rings
            row = []
            for s in range(segments):
                theta = TAU*s/segments
                x = sx*math.cos(phi)*math.cos(theta)
                y = sy*math.sin(phi)
                z = sz*math.cos(phi)*math.sin(theta)
                row.append((cx+x*math.cos(tilt)-y*math.sin(tilt),
                            cy+x*math.sin(tilt)+y*math.cos(tilt), cz+z))
            rows.append(row)
        for r in range(rings):
            for s in range(segments):
                j = (s+1) % segments
                self.quad(mat, rows[r][s], rows[r][j],
                          rows[r+1][j], rows[r+1][s])

def quadratic(p0, p1, p2, t):
    u = 1-t
    return tuple(u*u*p0[i] + 2*u*t*p1[i] + t*t*p2[i] for i in range(3))

def stem_point(t, height, lean_x=0.0, lean_z=0.0):
    # Shared centerline: every growth stage is one individual plant.
    return (lean_x*t*t, height*t, lean_z*t*t)

def make_ear(mesh, stem_top):
    # One compact wheat ear: a slim rachis with alternating, readable kernels.
    x, y, z = stem_top
    ear_height = 0.235
    top = (x + 0.012, y + ear_height, z + 0.004)
    p1 = (x + 0.004, y + ear_height*0.48, z + 0.002)
    mesh.curved_stem(0, [stem_top, p1, top], 0.0075, 7)

    # Kernels alternate along the rachis rather than forming a round cluster.
    for k in range(9):
        t = (k + 0.55) / 9
        cy = y + ear_height*t
        cx = x + 0.004*t + 0.012*t*t
        cz = z + 0.004*t
        taper = 0.88 - 0.34*t
        for side in (-1, 1):
            center = (cx + side*0.0145*taper, cy, cz + side*0.002)
            mesh.ellipsoid(
                6 if k % 3 == 0 else 5,
                center,
                (0.0125*taper, 0.023*taper, 0.0105),
                4, 6, side*0.18
            )
            # Fine awns angle upward from selected kernels.
            if k in (1, 3, 5, 7):
                start = (center[0] + side*0.004, cy + 0.004, center[2])
                end = (start[0] + side*0.012, cy + 0.062*(1-0.25*t), start[2] + side*0.004)
                mesh.tube_between(7, start, end, 0.0020, 0.00075, 5)
    mesh.ellipsoid(4, top, (0.008, 0.016, 0.008), 3, 6)

def add_attached_leaf(mesh, attachment, angle, reach, rise, width, material,
                      bend=0.0, lift=0.018):
    # Leaves attach at distinct points along the single stem.
    dx = math.cos(angle)*reach
    dz = math.sin(angle)*reach
    tip = (attachment[0] + dx, attachment[1] + rise, attachment[2] + dz)
    mesh.leaf(attachment, tip, width, bend, lift, material)

def build_stage(stage):
    mesh = Mesh()

    if stage == 1:
        # A single short sprout, with three small blades from one base.
        height = 0.205
        lean_x, lean_z = 0.008, -0.004
        base = (0.0, 0.0, 0.0)
        mid = stem_point(0.52, height, lean_x, lean_z)
        top = stem_point(1.0, height, lean_x, lean_z)
        mesh.curved_stem(0, [base, mid, top], 0.0080, 7)
        for angle, reach, rise, width, mat in [
            (-2.45, 0.105, 0.085, 0.024, 2),
            (-0.25, 0.095, 0.105, 0.023, 1),
            (1.55, 0.082, 0.090, 0.022, 2),
        ]:
            add_attached_leaf(mesh, (0.0, 0.025, 0.0), angle,
                              reach, rise, width, mat, 0.012)
        return mesh

    if stage == 2:
        # One taller stem with five leaves attached at staggered heights.
        height = 0.505
        lean_x, lean_z = 0.018, -0.008
        base = (0.0, 0.0, 0.0)
        p1 = stem_point(0.42, height, lean_x, lean_z)
        p2 = stem_point(0.78, height, lean_x, lean_z)
        top = stem_point(1.0, height, lean_x, lean_z)
        mesh.curved_stem(0, [base, p1, p2, top], 0.0105, 8)

        leaves = [
            (0.12, -2.55, 0.205, 0.205, 0.033, 1, -0.025),
            (0.21, -0.35, 0.190, 0.190, 0.035, 2, 0.018),
            (0.30, 2.45, 0.165, 0.175, 0.033, 1, -0.018),
            (0.38, 0.05, 0.125, 0.145, 0.029, 2, 0.012),
            (0.445, -2.0, 0.095, 0.105, 0.026, 1, -0.012),
        ]
        for t, angle, reach, rise, width, mat, bend in leaves:
            attachment = stem_point(t, height, lean_x, lean_z)
            add_attached_leaf(mesh, attachment, angle, reach, rise,
                              width, mat, bend, 0.022)
        return mesh

    # Mature plant: same single-stem architecture, slightly shorter lower
    # foliage, and exactly one ear at the tip.
    height = 0.585
    lean_x, lean_z = 0.020, -0.010
    base = (0.0, 0.0, 0.0)
    p1 = stem_point(0.42, height, lean_x, lean_z)
    p2 = stem_point(0.78, height, lean_x, lean_z)
    top = stem_point(1.0, height, lean_x, lean_z)
    mesh.curved_stem(0, [base, p1, p2, top], 0.0110, 8)

    mature_leaves = [
        (0.13, -2.55, 0.190, 0.180, 0.032, 3, -0.022),
        (0.23, -0.35, 0.175, 0.165, 0.033, 1, 0.016),
        (0.34, 2.45, 0.145, 0.145, 0.030, 3, -0.016),
        (0.435, 0.05, 0.112, 0.112, 0.027, 1, 0.010),
    ]
    for t, angle, reach, rise, width, mat, bend in mature_leaves:
        attachment = stem_point(t, height, lean_x, lean_z)
        add_attached_leaf(mesh, attachment, angle, reach, rise,
                          width, mat, bend, 0.018)

    make_ear(mesh, top)
    return mesh

def write_glb(mesh, path, label):
    binary = bytearray()
    views, accessors, primitives = [], [], []

    def align():
        while len(binary) % 4:
            binary.append(0)

    for mat, triangles in enumerate(mesh.groups):
        if not triangles:
            continue
        positions, normals, indices = [], [], []
        for a, b, c, n in triangles:
            base = len(positions)//3
            for p in (a, b, c):
                positions.extend(p)
                normals.extend(n)
            indices.extend((base, base+1, base+2))
        align(); po = len(binary)
        for value in positions:
            binary.extend(struct.pack("<f", value))
        pl = len(binary)-po
        align(); no = len(binary)
        for value in normals:
            binary.extend(struct.pack("<f", value))
        nl = len(binary)-no
        align(); io = len(binary)
        for value in indices:
            binary.extend(struct.pack("<I", value))
        il = len(binary)-io

        def add_view(offset, size, target):
            views.append({"buffer": 0, "byteOffset": offset,
                          "byteLength": size, "target": target})
            return len(views)-1

        pv = add_view(po, pl, 34962)
        nv = add_view(no, nl, 34962)
        iv = add_view(io, il, 34963)
        count = len(positions)//3
        mins = [min(positions[i::3]) for i in range(3)]
        maxs = [max(positions[i::3]) for i in range(3)]
        accessors.extend([
            {"bufferView": pv, "componentType": 5126, "count": count,
             "type": "VEC3", "min": mins, "max": maxs},
            {"bufferView": nv, "componentType": 5126, "count": count, "type": "VEC3"},
            {"bufferView": iv, "componentType": 5125, "count": len(indices), "type": "SCALAR"},
        ])
        ai = len(accessors)-3
        primitives.append({"attributes": {"POSITION": ai, "NORMAL": ai+1},
                           "indices": ai+2, "material": mat, "mode": 4})

    gltf = {
        "asset": {"version": "2.0", "generator": "My Land wheat asset generator"},
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"name": label, "mesh": 0}],
        "meshes": [{"name": label, "primitives": primitives}],
        "materials": [
            {"name": name, "pbrMetallicRoughness": {
                "baseColorFactor": color, "metallicFactor": 0,
                "roughnessFactor": rough}}
            for name, color, rough in MATERIALS
        ],
        "buffers": [{"byteLength": len(binary)}],
        "bufferViews": views, "accessors": accessors,
    }
    chunk = json.dumps(gltf, separators=(",", ":")).encode()
    while len(chunk) % 4:
        chunk += b" "
    align()
    total = 12+8+len(chunk)+8+len(binary)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as file:
        file.write(struct.pack("<4sII", b"glTF", 2, total))
        file.write(struct.pack("<I4s", len(chunk), b"JSON"))
        file.write(chunk)
        file.write(struct.pack("<I4s", len(binary), b"BIN\0"))
        file.write(binary)

def main():
    stages = [
        (1, "wheat_stage_01_sprout.glb", "Wheat — Sprout"),
        (2, "wheat_stage_02_growing.glb", "Wheat — Growing"),
        (3, "wheat_stage_03_ready.glb", "Wheat — Ready to harvest"),
    ]
    for stage, filename, label in stages:
        path = OUT/filename
        mesh = build_stage(stage)
        write_glb(mesh, path, label)
        triangles = sum(len(group) for group in mesh.groups)
        print(f"Generated {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes, {triangles:,} triangles)")

if __name__ == "__main__":
    main()
