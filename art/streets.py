"""Run from project root with Python, Shapely 2 and NumPy. Derived OSM data, see MAP.md."""
import json
from pathlib import Path
import numpy as np
import shapely as sh

data=json.loads(Path('src/kutuzovsky.json').read_text())
scale=8300/8232
shapes=[]
for width,_,_,path,name in data['roads']:
    points=(np.array(path).reshape(-1,2)+[8,0])*[scale,-scale]
    shapes.append(sh.LineString(points).buffer(width/2,quad_segs=4))
# Round inside corners where streets meet. Never paint internal tile edges.
surface=sh.union_all(shapes,grid_size=.025).buffer(1.25,quad_segs=3).buffer(-1.25,quad_segs=3).simplify(.12)
angles=np.array(data['headings'])
a=np.interp(np.arange(8301),np.arange(831)*10,angles)
theta=(a[:-1]+a[1:])*.5
axis=sh.LineString(np.cumsum(np.vstack(([0.,0.],np.c_[np.sin(theta),-np.cos(theta)])),axis=0))
main=axis.buffer(16.9)
surface=surface.difference(axis.buffer(16.65,cap_style="flat")).simplify(.08)
def line(path):
    return np.rint(np.array(path.coords)*20).astype(int).flatten().tolist()
tiles=[]
for z in range(-8400,1,280):
    polys=[]
    for p in sh.get_parts(surface.intersection(sh.box(-1600,z,1600,z+280))):
        if p.geom_type=='Polygon' and p.area>.15:
            polys.append([line(p.exterior)]+[line(h) for h in p.interiors if sh.Polygon(h).area>.5])
    tiles.append([z,polys])
edges=[line(s) for s in sh.get_parts(surface.buffer(-.24,quad_segs=3).simplify(.16).boundary.difference(main)) if s.length>1]
Path('src/pavement.json').write_text(json.dumps([tiles,edges],separators=(',',':')))
