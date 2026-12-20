#!/usr/bin/env python3
"""Dependency-free GLB farming plot generator for My Land.
Uses Python standard library only. Run: python tools/generate_farming_plot.py
Writes my-land-farming-plot.glb beside this script.
"""
import json, math, random, struct, zlib
from pathlib import Path

OUT = Path(__file__).parent
TILE, GAP, RAIL = 0.8, 0.16, 0.12
W = D = 2*TILE-GAP
INNER_W = INNER_D = W - 2*RAIL - 0.045

def png_rgb(w,h,pixels):
    raw=b''.join(b'\x00'+bytes(pixels[y*w*3:(y+1)*w*3]) for y in range(h))
    def chunk(t,d):
        return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')

def make_texture(kind,seed,size=256):
    rng=random.Random(seed); pix=[]
    for y in range(size):
        for x in range(size):
            if kind=='wood':
                wave=math.sin(y*.19+math.sin(x*.025)*2.5)*5+math.sin(y*.53+x*.012)*2
                knot=0
                for kx,ky in [(54,68),(184,177)]:
                    r=math.sqrt(((x-kx)/1.8)**2+((y-ky)*1.8)**2)
                    knot+=11*math.exp(-((r-5)/2)**2)+5*math.exp(-((r-11)/2.8)**2)
                n=rng.uniform(-3.2,3.2)+wave-knot
                pix += [max(0,min(255,int(174+n))),max(0,min(255,int(126+n*.8))),max(0,min(255,int(82+n*.55)))]
            else:
                broad=math.sin(x*.035)*3+math.sin(y*.041+1.4)*3; fine=rng.uniform(-8,8)
                pix += [max(0,min(255,int(151+broad+fine))),max(0,min(255,int(108+broad*.8+fine*.72))),max(0,min(255,int(69+broad*.55+fine*.5)))]
    return png_rgb(size,size,pix)

class GLB:
    def __init__(self):
        self.bin=bytearray(); self.views=[]; self.accessors=[]; self.meshes=[]; self.nodes=[]
        self.materials=[]; self.images=[]; self.textures=[]; self.samplers=[]
    def blob(self,data,target=None):
        while len(self.bin)%4:self.bin.append(0)
        off=len(self.bin); self.bin.extend(data); v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
        if target:v['target']=target
        self.views.append(v); return len(self.views)-1
    def acc(self,vals,typ,component=5126,target=34962,minimum=None,maximum=None):
        fmt={5126:'f',5123:'H',5125:'I'}[component]; vi=self.blob(struct.pack('<'+fmt*len(vals),*vals),target)
        count=len(vals)//{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[typ]
        a={'bufferView':vi,'componentType':component,'count':count,'type':typ}
        if minimum is not None:a['min']=minimum
        if maximum is not None:a['max']=maximum
        self.accessors.append(a); return len(self.accessors)-1
    def image(self,png,name):
        vi=self.blob(png); self.images.append({'name':name,'bufferView':vi,'mimeType':'image/png'}); return len(self.images)-1
    def texture(self,img):
        self.samplers.append({'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497})
        self.textures.append({'sampler':len(self.samplers)-1,'source':img}); return len(self.textures)-1
    def material(self,name,color,rough=0.9,tex=None):
        m={'name':name,'pbrMetallicRoughness':{'baseColorFactor':color,'metallicFactor':0.0,'roughnessFactor':rough}}
        if tex is not None:m['pbrMetallicRoughness']['baseColorTexture']={'index':tex}
        self.materials.append(m); return len(self.materials)-1
    def mesh(self,name,positions,indices,material,uvs=None):
        normals=[[0.,0.,0.] for _ in positions]
        for i in range(0,len(indices),3):
            a,b,c=indices[i:i+3]; p,q,r=positions[a],positions[b],positions[c]
            ux,uy,uz=q[0]-p[0],q[1]-p[1],q[2]-p[2]; vx,vy,vz=r[0]-p[0],r[1]-p[1],r[2]-p[2]
            n=(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)
            for k in (a,b,c):
                for j in range(3):normals[k][j]+=n[j]
        flat=[]
        for n in normals:
            l=math.sqrt(sum(v*v for v in n)) or 1; flat.extend(v/l for v in n)
        pa=self.acc([v for p in positions for v in p],'VEC3',minimum=[min(p[i] for p in positions) for i in range(3)],maximum=[max(p[i] for p in positions) for i in range(3)])
        na=self.acc(flat,'VEC3'); ua=self.acc([v for uv in (uvs or [(0,0)]*len(positions)) for v in uv],'VEC2')
        ia=self.acc(indices,'SCALAR',5125,34963)
        self.meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':pa,'NORMAL':na,'TEXCOORD_0':ua},'indices':ia,'material':material}]})
        self.nodes.append({'name':name,'mesh':len(self.meshes)-1})
    def box(self,name,center,size,mat):
        x,y,z=center; sx,sy,sz=[v/2 for v in size]; p=[]; uv=[]; idx=[]
        faces=[
          [(sx,-sy,-sz),(sx,-sy,sz),(sx,sy,sz),(sx,sy,-sz)],
          [(-sx,-sy,sz),(-sx,-sy,-sz),(-sx,sy,-sz),(-sx,sy,sz)],
          [(-sx,sy,-sz),(sx,sy,-sz),(sx,sy,sz),(-sx,sy,sz)],
          [(-sx,-sy,sz),(sx,-sy,sz),(sx,-sy,-sz),(-sx,-sy,-sz)],
          [(sx,-sy,sz),(-sx,-sy,sz),(-sx,sy,sz),(sx,sy,sz)],
          [(-sx,-sy,-sz),(sx,-sy,-sz),(sx,sy,-sz),(-sx,sy,-sz)]]
        for face in faces:
            base=len(p); p.extend([(x+a,y+b,z+c) for a,b,c in face]); uv.extend([(0,0),(1,0),(1,1),(0,1)])
            idx.extend([base,base+2,base+1,base,base+3,base+2])
        self.mesh(name,p,idx,mat,uv)
    def export(self,path):
        root={'asset':{'version':'2.0','generator':'My Land dependency-free plot generator'},'scene':0,
          'scenes':[{'nodes':list(range(len(self.nodes)))}],'nodes':self.nodes,'meshes':self.meshes,
          'materials':self.materials,'textures':self.textures,'images':self.images,'samplers':self.samplers,
          'accessors':self.accessors,'bufferViews':self.views,'buffers':[{'byteLength':len(self.bin)}]}
        js=json.dumps(root,separators=(',',':')).encode()
        while len(js)%4:js+=b' '
        while len(self.bin)%4:self.bin.append(0)
        total=12+8+len(js)+8+len(self.bin)
        with open(path,'wb') as f:
            f.write(struct.pack('<III',0x46546C67,2,total)); f.write(struct.pack('<I4s',len(js),b'JSON')); f.write(js)
            f.write(struct.pack('<I4s',len(self.bin),b'BIN\x00')); f.write(self.bin)

def main():
    g=GLB(); wi=g.image(make_texture('wood',73129),'warm timber grain'); si=g.image(make_texture('soil',19471),'cultivated earth grain')
    wt,st=g.texture(wi),g.texture(si)
    wood=g.material('Timber - warm fibrous wood',[1,1,1,1],.88,wt); soil=g.material('Soil - cultivated earth',[1,1,1,1],.98,st)
    dark=g.material('Soil cut edge',[.42,.29,.18,1],1); iron=g.material('Dark iron pegs',[.19,.16,.12,1],.72)
    clod=g.material('Earth clods',[.68,.48,.30,1],1); shade=g.material('Dark earth clods',[.43,.30,.19,1],1)
    g.box('Soil body',(0,.078,0),(W-.025,.156,D-.025),dark)
    nx,nz=56,48; pos=[]; uv=[]; ind=[]
    for iz in range(nz+1):
        v=iz/nz
        for ix in range(nx+1):
            u=ix/nx; wave=v*math.pi*8+.28*math.sin(u*math.pi*2.2); ridge=.5+.5*math.cos(wave); ch=(1-ridge)**3
            edge=min(1,u*9,(1-u)*9,v*9,(1-v)*9); var=.0035*math.sin(u*17+v*9)+.0025*math.sin(u*31-v*13)
            pos.append(((u-.5)*INNER_W,.145+edge*(.018+.048*ridge+var-.022*ch),(v-.5)*INNER_D)); uv.append((u*2,v*2))
    for z in range(nz):
        for x in range(nx):
            a=z*(nx+1)+x; b=a+nx+1; ind += [a,b,a+1,b,b+1,a+1]
    g.mesh('Sculpted planting soil',pos,ind,soil,uv)
    hw,hd=W/2,D/2; ry,rh=.175,.16
    for z in (-hd+RAIL/2,hd-RAIL/2):
        g.box('Long timber rail',(0,ry,z),(W+.015,rh,RAIL),wood); g.box('Long rail cap',(0,ry+rh/2+.012,z),(W+.027,.024,RAIL+.018),wood)
    for x in (-hw+RAIL/2,hw-RAIL/2):
        g.box('End timber rail',(x,ry,0),(RAIL,rh,D-2*RAIL+.02),wood); g.box('End rail cap',(x,ry+rh/2+.012,0),(RAIL+.018,.024,D-2*RAIL+.032),wood)
    for x in (-hw+RAIL/2,hw-RAIL/2):
      for z in (-hd+RAIL/2,hd-RAIL/2):
        g.box('Corner joinery',(x,ry+.008,z),(.105,.19,.105),wood); g.box('Iron corner peg',(x,ry+rh/2+.028,z),(.026,.006,.026),iron)
    rng=random.Random(9127)
    for i in range(28):
        u=.06+rng.random()*.88; v=.06+rng.random()*.88; wave=v*math.pi*8+.28*math.sin(u*math.pi*2.2)
        ridge=.5+.5*math.cos(wave); ch=(1-ridge)**3; edge=min(1,u*9,(1-u)*9,v*9,(1-v)*9)
        y=.145+edge*(.018+.048*ridge-.022*ch); r=.006+rng.random()*.009; cx=(u-.5)*INNER_W; cz=(v-.5)*INNER_D
        pp=[(cx-r,y,cz),(cx+r,y,cz),(cx,y+r*.48,cz),(cx,y-r*.18,cz),(cx,y,cz-r*.72),(cx,y,cz+r*.72)]
        ii=[0,2,4,2,1,4,1,2,5,2,0,5,0,3,4,3,1,4,1,3,5,3,0,5]
        g.mesh('Soil clod %02d'%i,pp,ii,shade if i%5==0 else clod)
    path=OUT/'my-land-farming-plot.glb'; g.export(path)
    print(f'Created {path} ({path.stat().st_size} bytes), footprint {W:.2f} x {D:.2f}, Y-up, centered ground pivot.')
if __name__=='__main__': main()
