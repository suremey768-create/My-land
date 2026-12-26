#!/usr/bin/env python3
"""Generate the iron-mine mountain shell as a standalone GLB asset.

Run from repository root:
    python tools/assets/generate_iron_mine_rock.py

Pure Python / standard library only. The output is Y-up and uses the same local
coordinates as createIronOreMine() in src/world/Environment.ts.
"""
from __future__ import annotations
import json, math, struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/assets/mines/iron_mine_rock_mass.glb"
INNER_CONTROL = [(-1.02,0),(-1.02,1.36),(-.94,1.78),(-.72,2.12),(-.39,2.34),(0,2.41),(.39,2.34),(.72,2.12),(.94,1.78),(1.02,1.36),(1.02,0)]
OUTER_CONTROL = [(-1.86,0),(-1.78,.57),(-1.56,1.48),(-1.48,2.06),(-.98,2.43),(-.42,2.66),(.25,2.48),(.96,2.39),(1.39,1.73),(1.73,.94),(1.72,0)]
SLICES = [(0.12,.96,.98),(-.34,1.02,1.00),(-.92,.98,.97),(-1.48,1.03,.95),(-1.88,1.05,1.04),(-2.22,1.08,1.10),(-2.52,1.02,1.04),(-2.76,.86,.88),(-2.94,.62,.66)]
RELIEF = [
[0,.04,-.05,.06,-.03,.02,-.05,.04,-.02,.05,0],[0,-.06,.09,-.04,.08,-.03,.04,-.07,.08,-.03,0],[0,.08,-.06,.10,-.07,.06,-.04,.09,-.08,.04,0],[0,-.03,.07,-.08,.04,-.06,.10,-.03,.06,-.07,0],[0,.08,-.06,.11,-.08,.05,-.09,.10,-.05,.07,0],[0,-.07,.12,-.04,.10,-.08,.06,-.11,.09,-.05,0],[0,.06,-.09,.07,-.04,.08,-.06,.09,-.07,.04,0],[0,-.04,.07,-.05,.08,-.06,.05,-.08,.06,-.03,0],[0,.03,-.08,.06,-.04,.09,-.07,.05,-.06,.03,0]]

def catmull_rom(points, steps=4):
    out=[]
    n=len(points)
    for i in range(n-1):
        p0=points[max(0,i-1)]; p1=points[i]; p2=points[i+1]; p3=points[min(n-1,i+2)]
        for j in range(steps):
            t=j/steps; t2=t*t; t3=t2*t
            vals=[]
            for k in range(2):
                vals.append(.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3))
            out.append(tuple(vals))
    out.append(points[-1]); return out

def lerp_rows(row):
    out=[]
    for i in range(len(row)-1):
        for j in range(4):
            t=j/4; out.append(row[i]*(1-t)+row[i+1]*t)
    out.append(row[-1]); return out

def norm(a,b,c):
    u=[b[i]-a[i] for i in range(3)]; v=[c[i]-a[i] for i in range(3)]
    n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    l=math.sqrt(sum(x*x for x in n)) or 1
    return [x/l for x in n]

class Mesh:
    def __init__(self): self.positions=[]; self.indices=[]; self.colors=[]
    def vertex(self,p,color): self.positions.extend(p); self.colors.extend(color); return len(self.positions)//3-1
    def tri(self,a,b,c): self.indices.extend((a,b,c))
    def quad(self,a,b,c,d): self.tri(a,b,c); self.tri(a,c,d)

def build():
    inner=catmull_rom(INNER_CONTROL); outer=catmull_rom(OUTER_CONTROL)
    relief=[lerp_rows(row) for row in RELIEF]
    m=Mesh(); count=len(inner); outer_ids=[]; inner_ids=[]
    for s,(z,height,width) in enumerate(SLICES):
        orow=[]; irow=[]
        for i,(x,y) in enumerate(outer):
            ground=i in (0,count-1); ripple=relief[s][i]
            shift=0 if ground else ripple*.8+(s-2)*.025
            noise=(.018*math.sin(i*1.7+s*1.13)+.008*math.sin(i*4.1-s*.8))*(.25 if ground else 1)
            rear=.10*math.sin(i*1.8) if s==len(SLICES)-1 else 0
            p=(x*width+shift, -.035 if ground else y*height+ripple+noise*.65, z+rear+noise)
            shade=.43+.045*math.sin(i*.62+s*.83)+.025*math.cos(i*1.4-s*.4)
            col=(shade*.94,shade*.92,shade*.86,1)
            orow.append(m.vertex(p,col))
        for x,y in inner:
            irow.append(m.vertex((x*width,y*height,z),(.30,.29,.26,1)))
        outer_ids.append(orow); inner_ids.append(irow)
    # Outer mountain surface and inner tunnel wall, with side returns along the floor line.
    for s in range(len(SLICES)-1):
        for i in range(count-1):
            m.quad(outer_ids[s][i],outer_ids[s+1][i],outer_ids[s+1][i+1],outer_ids[s][i+1])
            m.quad(inner_ids[s][i+1],inner_ids[s+1][i+1],inner_ids[s+1][i],inner_ids[s][i])
        for i in (0,count-1): m.quad(outer_ids[s][i],inner_ids[s][i],inner_ids[s+1][i],outer_ids[s+1][i])
    # Full rear mountain face: an irregular geological mass, not a shrinking tunnel plug.
    rear=outer_ids[-1]; center=m.vertex((-.16,1.10,-3.18),(.39,.37,.33,1))
    for i in range(count-1): m.tri(rear[i],center,rear[i+1])
    # Front transition is a narrow return behind the entrance masonry; the portal stays open.
    for i in range(count-1): m.quad(outer_ids[0][i],outer_ids[0][i+1],inner_ids[0][i+1],inner_ids[0][i])
    return m

def export_glb(mesh,path):
    # Keep shared vertices and indexed triangles: compact enough for mobile,
    # while vertex normals are averaged across the deliberately softened rock.
    normals=[[0.0,0.0,0.0] for _ in range(len(mesh.positions)//3)]
    for k in range(0,len(mesh.indices),3):
        ids=mesh.indices[k:k+3]
        a=mesh.positions[ids[0]*3:ids[0]*3+3]
        b=mesh.positions[ids[1]*3:ids[1]*3+3]
        c=mesh.positions[ids[2]*3:ids[2]*3+3]
        u=[b[i]-a[i] for i in range(3)]; v=[c[i]-a[i] for i in range(3)]
        n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
        for idx in ids:
            for axis in range(3): normals[idx][axis]+=n[axis]
    flat_normals=[]
    for n in normals:
        length=math.sqrt(sum(v*v for v in n)) or 1.0
        flat_normals.extend(v/length for v in n)
    pos=mesh.positions; col=mesh.colors; ind=mesh.indices
    binary=bytearray()
    def align():
        while len(binary)%4: binary.append(0)
    def pack_floats(values):
        align(); off=len(binary)
        for v in values: binary.extend(struct.pack('<f',v))
        return off,len(binary)-off
    def pack_uints(values):
        align(); off=len(binary)
        for v in values: binary.extend(struct.pack('<I',v))
        return off,len(binary)-off
    views=[]; accessors=[]
    for values,typ,target,component in [(pos,'VEC3',34962,5126),(flat_normals,'VEC3',34962,5126),(col,'VEC4',34962,5126),(ind,'SCALAR',34963,5125)]:
        off,size=(pack_uints(values) if component==5125 else pack_floats(values))
        views.append({'buffer':0,'byteOffset':off,'byteLength':size,'target':target})
        acc={'bufferView':len(views)-1,'componentType':component,'count':len(values)//(1 if typ=='SCALAR' else int(typ[-1])),'type':typ}
        if typ=='VEC3' and values is pos:
            acc['min']=[min(pos[i::3]) for i in range(3)]; acc['max']=[max(pos[i::3]) for i in range(3)]
        accessors.append(acc)
    gltf={'asset':{'version':'2.0','generator':'My Land Python Mine Asset Pipeline'},'scene':0,'scenes':[{'nodes':[0]}],
      'nodes':[{'name':'mine-rock-mass-unified','mesh':0}], 'meshes':[{'name':'mine-rock-mass-unified','primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'indices':3,'material':0}]}],
      'materials':[{'name':'natural-mountain-rock','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.96}}],
      'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
    chunk=json.dumps(gltf,separators=(',',':')).encode()
    while len(chunk)%4: chunk+=b' '
    total=12+8+len(chunk)+8+len(binary); path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('wb') as f:
        f.write(struct.pack('<4sII',b'glTF',2,total)); f.write(struct.pack('<I4s',len(chunk),b'JSON')); f.write(chunk); f.write(struct.pack('<I4s',len(binary),b'BIN\0')); f.write(binary)
    print(f'Generated {path.relative_to(ROOT)}: {path.stat().st_size:,} bytes, {len(ind)//3:,} triangles')

if __name__=='__main__': export_glb(build(),OUTPUT)
