#!/usr/bin/env python3
"""Generate three wheat growth-stage GLB assets for My Land.

Run from the repository root: python tools/assets/generate_wheat.py
No Blender or third-party Python packages are required.
"""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/assets/crops/wheat"
TAU = math.tau
MATERIALS = [
    # Darker, earthier colors tuned for the game's bright outdoor lighting.
    ("stem_green", (0.13, 0.25, 0.07, 1), 0.96),
    ("leaf_green", (0.19, 0.32, 0.09, 1), 0.94),
    ("leaf_light", (0.29, 0.40, 0.12, 1), 0.94),
    ("grain_gold", (0.62, 0.39, 0.11, 1), 0.93),
    ("grain_light", (0.74, 0.53, 0.19, 1), 0.92),
]

class Mesh:
    def __init__(self):
        self.groups = [[] for _ in MATERIALS]

    def tri(self, mat, a, b, c):
        ab = tuple(b[i]-a[i] for i in range(3))
        ac = tuple(c[i]-a[i] for i in range(3))
        n = (ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0])
        length = math.sqrt(sum(v*v for v in n)) or 1
        self.groups[mat].append((a, b, c, tuple(v/length for v in n)))

    def quad(self, mat, a, b, c, d):
        self.tri(mat, a, b, c)
        self.tri(mat, a, c, d)

    def tube(self, mat, start, end, ra, rb, sides=7):
        axis = tuple(end[i]-start[i] for i in range(3))
        length = math.sqrt(sum(v*v for v in axis)) or 1
        direction = tuple(v/length for v in axis)
        helper = (0, 0, 1) if abs(direction[1]) > 0.9 else (0, 1, 0)
        u = (direction[1]*helper[2]-direction[2]*helper[1], direction[2]*helper[0]-direction[0]*helper[2], direction[0]*helper[1]-direction[1]*helper[0])
        ul = math.sqrt(sum(v*v for v in u)) or 1
        u = tuple(v/ul for v in u)
        v = (direction[1]*u[2]-direction[2]*u[1], direction[2]*u[0]-direction[0]*u[2], direction[0]*u[1]-direction[1]*u[0])
        rings = []
        for center, radius in ((start, ra), (end, rb)):
            rings.append([tuple(center[k]+radius*(u[k]*math.cos(TAU*i/sides)+v[k]*math.sin(TAU*i/sides)) for k in range(3)) for i in range(sides)])
        for i in range(sides):
            j = (i+1) % sides
            self.quad(mat, rings[0][i], rings[0][j], rings[1][j], rings[1][i])

    def leaf(self, mat, base, tip, width, bend=0):
        mid = ((base[0]+tip[0])*0.5+bend, (base[1]+tip[1])*0.5, (base[2]+tip[2])*0.5-bend*0.35)
        dx, dz = tip[0]-base[0], tip[2]-base[2]
        length = math.sqrt(dx*dx+dz*dz) or 1
        sx, sz = -dz/length, dx/length
        def edge(p, amount):
            return (p[0]+sx*amount, p[1], p[2]+sz*amount)
        a,b = edge(base,width*.22),edge(base,-width*.22)
        c,d = edge(mid,width*.5),edge(mid,-width*.5)
        e,f = edge(tip,width*.025),edge(tip,-width*.025)
        self.quad(mat,a,c,e,b)
        self.quad(mat,b,f,d,a)
        self.quad(mat,c,d,f,e)

    def ellipsoid(self, mat, center, scale, rings=5, segments=7):
        cx,cy,cz=center
        sx,sy,sz=scale
        rows=[]
        for r in range(rings+1):
            phi=-math.pi/2+math.pi*r/rings
            rows.append([(cx+sx*math.cos(phi)*math.cos(TAU*s/segments), cy+sy*math.sin(phi), cz+sz*math.cos(phi)*math.sin(TAU*s/segments)) for s in range(segments)])
        for r in range(rings):
            for s in range(segments):
                j=(s+1)%segments
                self.quad(mat,rows[r][s],rows[r][j],rows[r+1][j],rows[r+1][s])

def build_stage(stage):
    m=Mesh()
    if stage==1:
        stems=[((0,0,0),(.012,.19,.005),.010)]
        leaves=[
            ((.004,.065,0),(-.105,.155,.025),.034,-.008),
            ((.006,.085,0),(.095,.205,-.018),.032,.006),
            ((.008,.11,0),(.015,.255,.012),.028,0),
        ]
    else:
        stems=[]
        leaves=[]
        positions=((-0.055,-.035),(.045,-.02),(-.015,.05),(.06,.045))
        for i,(x,z) in enumerate(positions):
            top=(x*.55,.49+(i%2)*.045,z*.55) if stage==2 else (x*.5,.48+(i%2)*.035,z*.5)
            stems.append(((x,0,z),top,.009 if stage==2 else .008))
            leaves.extend([
                ((x*.8,.14,z),(x-.15,.31+(i%2)*.025,z+.035),.043 if stage==2 else .036,-.012),
                ((x*.7,.22,z),(x+.13,.40,z-.035),.039 if stage==2 else .034,.01),
            ])
            if stage==3:
                base=(top[0],top[1]-.015,top[2])
                tip=(top[0]+.015,top[1]+.19,top[2])
                m.tube(0,base,tip,.005,.002,5)
                for k in range(7):
                    t=(k+.5)/7
                    y=base[1]+(tip[1]-base[1])*t
                    cx=base[0]+.015*t
                    for side in (-1,1):
                        off=side*(.018*(1-.25*t))
                        m.ellipsoid(3 if k%2 else 4,(cx+off*.65,y,base[2]+off*.45),(.013,.025,.012),3,6)  # low-poly grain for mobile rendering
                m.ellipsoid(4,tip,(.008,.016,.008),4,6)
    for start,end,radius in stems:
        m.tube(0,start,end,radius,radius*.58,7)
    for base,tip,width,bend in leaves:
        m.leaf(2 if stage==1 else 1,base,tip,width,bend)
    return m

def scale_mesh(mesh, sx, sy, sz):
    """Scale crop proportions while keeping ground contact at y=0."""
    for group in mesh.groups:
        scaled = []
        for a, b, c, _normal in group:
            points = [
                (p[0] * sx, p[1] * sy, p[2] * sz)
                for p in (a, b, c)
            ]
            a2, b2, c2 = points
            ab = tuple(b2[i] - a2[i] for i in range(3))
            ac = tuple(c2[i] - a2[i] for i in range(3))
            n = (
                ab[1] * ac[2] - ab[2] * ac[1],
                ab[2] * ac[0] - ab[0] * ac[2],
                ab[0] * ac[1] - ab[1] * ac[0],
            )
            length = math.sqrt(sum(v * v for v in n)) or 1
            normal = tuple(v / length for v in n)
            scaled.append((a2, b2, c2, normal))
        group[:] = scaled


def write_glb(mesh,path,label):
    binary=bytearray()
    views=[]
    accessors=[]
    primitives=[]
    def align():
        while len(binary)%4: binary.append(0)
    for mat,triangles in enumerate(mesh.groups):
        if not triangles: continue
        positions=[]
        normals=[]
        indices=[]
        for a,b,c,n in triangles:
            base=len(positions)//3
            for p in (a,b,c):
                positions.extend(p)
                normals.extend(n)
            indices.extend((base,base+1,base+2))
        align(); po=len(binary)
        for x in positions: binary.extend(struct.pack("<f",x))
        pl=len(binary)-po
        align(); no=len(binary)
        for x in normals: binary.extend(struct.pack("<f",x))
        nl=len(binary)-no
        align(); io=len(binary)
        for x in indices: binary.extend(struct.pack("<I",x))
        il=len(binary)-io
        def view(offset,size,target):
            views.append({"buffer":0,"byteOffset":offset,"byteLength":size,"target":target})
            return len(views)-1
        pv=view(po,pl,34962); nv=view(no,nl,34962); iv=view(io,il,34963)
        count=len(positions)//3
        mins=[min(positions[i::3]) for i in range(3)]
        maxs=[max(positions[i::3]) for i in range(3)]
        accessors.extend([
            {"bufferView":pv,"componentType":5126,"count":count,"type":"VEC3","min":mins,"max":maxs},
            {"bufferView":nv,"componentType":5126,"count":count,"type":"VEC3"},
            {"bufferView":iv,"componentType":5125,"count":len(indices),"type":"SCALAR"},
        ])
        ai=len(accessors)-3
        primitives.append({"attributes":{"POSITION":ai,"NORMAL":ai+1},"indices":ai+2,"material":mat,"mode":4})
    gltf={
        "asset":{"version":"2.0","generator":"My Land wheat asset generator"},
        "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":label,"mesh":0}],
        "meshes":[{"name":label,"primitives":primitives}],
        "materials":[{"name":name,"pbrMetallicRoughness":{"baseColorFactor":color,"metallicFactor":0,"roughnessFactor":rough}} for name,color,rough in MATERIALS],
        "buffers":[{"byteLength":len(binary)}],"bufferViews":views,"accessors":accessors,
    }
    chunk=json.dumps(gltf,separators=(",",":")).encode()
    while len(chunk)%4: chunk+=b" "
    align()
    total=12+8+len(chunk)+8+len(binary)
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("wb") as f:
        f.write(struct.pack("<4sII",b"glTF",2,total))
        f.write(struct.pack("<I4s",len(chunk),b"JSON")); f.write(chunk)
        f.write(struct.pack("<I4s",len(binary),b"BIN\0")); f.write(binary)

def main():
    stages=[
        (1,"wheat_stage_01_sprout.glb","Wheat — Sprout"),
        (2,"wheat_stage_02_growing.glb","Wheat — Growing"),
        (3,"wheat_stage_03_ready.glb","Wheat — Ready to harvest"),
    ]
    proportions = {
        1: (1.55, 1.30, 1.55),
        2: (1.55, 1.20, 1.55),
        3: (1.55, 1.10, 1.55),
    }
    for stage,name,label in stages:
        path=OUT/name
        mesh = build_stage(stage)
        scale_mesh(mesh, *proportions[stage])
        write_glb(mesh,path,label)
        print(f"Generated {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes)")

if __name__=="__main__":
    main()
