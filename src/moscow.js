import {buildings,point,segments,nearestStreet} from './city-network.js'
import * as T from 'three'
import {common} from './light.js'
import {random,roadPoint,heading,LENGTH as end} from './route.js'
import {districts} from './prospect.js'

function texture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
// Use the very same light rig, shadow atlas, atmospheric and rain uniforms
// as the road and bodywork. The city owns no renderer or simulation.
export function city(scene,u){
  scene.plots=[]
  const station=(x,z)=>{
    let d=-z
    for(let i=0;i<4;i++){
      const q=roadPoint(d),a=heading(d)
      d+=(x-q.x)*Math.sin(a)-(z-q.z)*Math.cos(a)
    }
    return d
  }
  function material(map=null,glow=0){
    return new T.ShaderMaterial({
      uniforms:{...u,facade:{value:map},glow:{value:glow}},
      vertexShader:`
        varying vec3 P,N,tint;
        varying vec2 st;
        void main(){
          P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          N=normalize(mat3(instanceMatrix)*normal);
          tint=instanceColor; st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        }`,
      fragmentShader:common+`
        varying vec3 P,N,tint;
        varying vec2 st;
        uniform sampler2D facade;
        uniform float glow;
        void main(){
          vec3 albedo=sqrt(tint);
          ${map?'albedo*=sqrt(texture2D(facade,st).rgb);':''}
          vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
          float detail=texture2D(fields,vec2(P.x+P.z,P.y)*.083).g;
          vec3 light=ambientLight(n,P)+keyLight*max(dot(n,sun),0.)*surfaceLight(P,n);
          vec3 col=albedo*(light*(.91+.14*detail-.08*rainCloud)+glow);
          gl_FragColor=vec4(aerial(col,P),1.);
        }`
    })
  }
  const rng=random(911),cube=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,0)
  const stone=material(), batches=new Map(), dummy=new T.Object3D()
  const facades=[0,1,2].map(kind=>material(texture(512,512,c=>{
    c.fillStyle=['#e3ceaf','#bba093','#578198'][kind];c.fillRect(0,0,512,512)
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const x=i*32,y=j*32
      c.fillStyle=rng()<.13?'#ffde99':kind===2?'hsl(205 32% '+(27+j*1.6+rng()*9)+'%)':'#405066'
      c.fillRect(x+2,y+3,kind===2?29:19,kind===2?29:21)
      c.fillStyle='#eee1cb';c.fillRect(x+11,y+3,1,21)
      if(kind!==2)c.fillRect(x,y+24,23,2)
    }
  })))
  function box(x,d,y,w,h,l,color,mat=stone,geom=cube,rot=0){
    const key=[Math.floor(d/280),mat.id,geom.id].join('/')
    if(!batches.has(key))batches.set(key,{geom,mat,items:[]})
    roadPoint(d,x,y,dummy.position)
    dummy.rotation.set(0,-heading(d)+rot,0);dummy.scale.set(w,h,l);dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(),new T.Color(color)])
  }
  const lit=material(null,.6)
  function sign(d,label){
    const map=texture(1024,180,c=>{
      c.fillStyle='#12508b';c.fillRect(0,0,1024,180);c.strokeStyle='white';c.lineWidth=6;c.strokeRect(7,7,1010,166)
      c.fillStyle='white';c.font='bold 66px Arial';c.textAlign='center';c.fillText('↑   '+label+'   ↑',512,114,955)
    })
    box(8,d,7,14,2.45,.24,'white',material(map,.16))
    box(0,d+.4,6.6,34,.38,.35,0x596573)
    for(const x of [-16.9,16.9])box(x,d,3.55,.25,7.1,.25,0x636e7b)
  }
  for(const [d,label] of districts)sign(d+96,label.toUpperCase())
  sign(end,'МОЖАЙСКОЕ ШОССЕ')
  for(let d=-100;d<end+600;d+=10){
    if(d%40===0)box(0,d,-1.28,1450,1.5,54,0x73845b)
    for(const side of [-1,1]){
      const curb=roadPoint(d,side*17)
      if((nearestStreet(curb.x,curb.z)?.edge??99)<6)continue
      box(side*16.5,d,-.09,.5,.58,10.4,0xc3bdb3)
      if(d%40===0){
        box(side*17,d,5,.16,10,.16,0x4e565c)
        box(side*15.3,d,10,3.6,.15,.19,0x4e565c)
        box(side*13.8,d,9.91,1.3,.1,.38,0xffe6ae,lit)
      }
      const walk=roadPoint(d,side*23)
      if((nearestStreet(walk.x,walk.z)?.edge??99)>9)box(side*23,d,-.29,13,.76,10.5,0xb7af9f)
    }
  }
  // Combine walls by block, keeping the surveyed footprint, courtyards
  // on the outline, roof polygon and a consistent window scale.
  const blocks=new Map()
  for(const [h,ring] of buildings){
    const points=[]
    for(let i=0;i<ring.length;i+=2)points.push(new T.Vector2(...point(ring[i],ring[i+1])))
    const bounds=new T.Box2().setFromPoints(points),mid=bounds.getCenter(new T.Vector2())
    const d=station(mid.x,mid.y),ref=roadPoint(d)
    const l=(mid.x-ref.x)*Math.cos(heading(d))+(mid.y-ref.z)*Math.sin(heading(d))
    const size=bounds.getSize(new T.Vector2())
    if(Math.abs(l)<18)continue
    scene.plots.push({d,l:l-Math.sign(l)*size.x/2,width:size.y,depth:size.x})
    const kind=h>=75?2:(Math.floor(Math.abs(mid.x))%2)
    const key=Math.floor(d/280)*3+kind
    if(!blocks.has(key))blocks.set(key,{pos:[],uv:[],kind,d})
    const {pos,uv}=blocks.get(key)
    const vertex=(v,y,u,t)=>{pos.push(v.x,y,v.y);uv.push(u,t)}
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length]
      const w=a.distanceTo(b)/51.2,t=h/51.2
      vertex(a,61,0,0);vertex(b,61,w,0);vertex(b,62+h,w,t)
      vertex(a,61,0,0);vertex(b,62+h,w,t);vertex(a,62+h,0,t)
    }
    for(const tri of T.ShapeUtils.triangulateShape(points,[]))
      for(const i of tri)vertex(points[i],62+h,.001,.001)
  }
  for(const {pos,uv,kind,d} of blocks.values()){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    const facade=facades[kind]
    facade.uniforms.facade.value.wrapS=facade.uniforms.facade.value.wrapT=T.RepeatWrapping
    facade.side=T.DoubleSide
    const mesh=new T.InstancedMesh(geo,facade,1)
    mesh.setColorAt(0,new T.Color(0xffffff))
    mesh.userData.station=d
    scene.add(mesh)
  }
  // Decks and links are placed in world coordinates, not parallel to the avenue.
  segments(({x,z,a,b,r,len,level,link})=>{
    // All links share the driveable plane until elevation profiles are available.
    const mx=(x+a)/2,mz=(z+b)/2,d=station(mx,mz)
    const yaw=Math.atan2(x-a,b-z)
    const place=(offset,y,width,height,color,length=len+.55)=>{
      const key='street/'+Math.floor(d/240)
      if(!batches.has(key))batches.set(key,{geom:cube,mat:stone,items:[]})
      dummy.position.set(mx+offset*Math.cos(yaw),y,mz-offset*Math.sin(yaw))
      dummy.rotation.set(0,yaw,0);dummy.scale.set(width,height,length);dummy.updateMatrix()
      batches.get(key).items.push([dummy.matrix.clone(),new T.Color(color)])
    }
    const deck=61.986
    place(0,deck-.22,r*2,.44,0x44464a,len+Math.min(r,2))
    for(const side of [-1,1]){
      place(side*(r-.22),deck+.006,.12,.01,0xd4cfc5)
    }
    if(r>3.4&&len>7)for(let i=3;i<len-2;i+=9){
      const key='street/'+Math.floor(d/240)
      dummy.position.set(x+(a-x)*i/len,deck+.01,z+(b-z)*i/len)
      dummy.scale.set(.12,.012,3);dummy.updateMatrix()
      batches.get(key).items.push([dummy.matrix.clone(),new T.Color(0xece7da)])
    }
  })
  // Keep the decorative skyline clear of the expanded street network.
  function clear(d,l,r){
    const p=roadPoint(d,l)
    let open=true
    segments(({x,z,a,b,len,r:width})=>{
      const t=Math.max(0,Math.min(1,((p.x-x)*(a-x)+(p.z-z)*(b-z))/(len*len)))
      if(Math.hypot(p.x-x-t*(a-x),p.z-z-t*(b-z))<width+r)open=false
    })
    return open
  }
  // Hotel Ukraina, stepped wings and spire
  for(const side of [-1,1])for(let i=1;i<=3;i++)
    if(clear(185+side*i*39,244,34))box(244,185+side*i*39,24,57,48,39,0xffffff,facades[0])
  for(let i=0;i<5;i++)box(244,185,15+i*29,68-i*13,30,68-i*13,0xffffff,facades[0])
  box(244,185,161,1.2,45,1.2,0xecc675)
  box(244,185,185,3,3,3,0xffcf5a,lit,crown)
  // Glass towers on the opposite embankment
  for(let i=0;i<12;i++){
    const d=1100+i*70,x=155+rng()*145,h=105+rng()*190
    if(!clear(d,x,37))continue
    for(let j=0;j<10;j++)box(x,d,h*(j+.5)/10,51,h/10,48,i===3?0xffbb79:0xffffff,facades[2],cube,i===5?j*.15:0)
  }
  // Triumphal arch in the left plaza, clear of the driving lanes
  const arch=3460
  for(const dz of [-9,9]){
    box(-26,arch+dz,10,7,20,7,0xe5d6bd)
    for(const x of [-3.6,3.6])for(const offset of [-2,2])box(x-26,arch+dz+offset,10,1.1,18,1.1,0x363535)
  }
  const arc=new T.InstancedMesh(new T.TorusGeometry(6.6,1.25,8,36,Math.PI),stone,1)
  arc.setColorAt(0,new T.Color(0xefe0c6))
  arc.setMatrixAt(0,new T.Matrix4().makeRotationY(Math.PI/2-heading(arch)).setPosition(roadPoint(arch,-26,12)))
  scene.add(arc)
  box(-26,arch,21,9,5,27,0xd9c8ac)
  for(let i=-2;i<=2;i++)box(-26,arch+2*i,25,2,2,1,0x313739,stone,crown)
  box(-200,4700,70,3.8,140,3.8,0x4d4643)
  box(-200,4700,128,11,4,5,0xa38852,stone,crown)
  for(const {geom,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geom,mat,items.length)
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.userData.station=-items[0][0].elements[14]
    scene.add(mesh)
  }
}
