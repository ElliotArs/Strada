// Derived from OpenStreetMap contributors, ODbL 1.0. See MAP.md.
import survey from './kutuzovsky.json' with {type:'json'}
export const {headings,buildings,roads}=survey
// Map the local east/north survey into Strada's forward (-Z) frame.
const scale=8300/8232
export function point(x,y){return [(x+8)*scale,-y*scale]}
const cells=new Map()
const cell=(x,z)=>Math.floor(x/24)*10000+Math.floor(z/24)
export function segments(visit){
  for(const [width,level,link,path,name] of roads){
    for(let i=2;i<path.length;i+=2){
      const [x,z]=point(path[i-2],path[i-1]),[a,b]=point(path[i],path[i+1])
      const len=Math.hypot(a-x,b-z)
      if(len<.1)continue
      visit({x,z,a,b,len,r:width/2,level,link,name})
    }
  }
}
function index(){
  segments(s=>{
    for(let i=Math.floor((Math.min(s.x,s.a)-s.r-4)/24);i<=Math.floor((Math.max(s.x,s.a)+s.r+4)/24);i++)
      for(let j=Math.floor((Math.min(s.z,s.b)-s.r-4)/24);j<=Math.floor((Math.max(s.z,s.b)+s.r+4)/24);j++){
        const key=i*10000+j
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(s)
      }
  })
}
export function nearestStreet(x,z){
  if(!cells.size)index()
  let best=null,edge=Infinity
  for(const s of cells.get(cell(x,z))??[]){
    const dx=s.a-s.x,dz=s.b-s.z
    const t=Math.max(0,Math.min(1,((x-s.x)*dx+(z-s.z)*dz)/(s.len*s.len)))
    const rx=x-s.x-t*dx,rz=z-s.z-t*dz
    const distance=Math.hypot(rx,rz)
    if(distance-s.r<edge){
      edge=distance-s.r
      best={name:s.name,edge,rx,rz,distance,angle:Math.atan2(dx,-dz)}
    }
  }
  return best
}
