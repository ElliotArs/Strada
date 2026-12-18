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
          vec3 n=normalize(N);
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
  sign(end,'ФИНИШ')
  for(let d=-100;d<end+600;d+=10){
    if(d%40===0)box(0,d,-1.28,680,1.5,50,0x73845b)
    for(const side of [-1,1]){
      box(side*16.5,d,-.09,.5,.58,10.4,0xc3bdb3)
      if(d%40===0){
        box(side*17,d,5,.16,10,.16,0x4e565c)
        box(side*15.3,d,10,3.6,.15,.19,0x4e565c)
        box(side*13.8,d,9.91,1.3,.1,.38,0xffe6ae,lit)
      }
      const park=side<0&&d>4080&&d<6030
      if(d%20===0){
        box(side*23,d,-.39,13,.96,21,0xb7af9f)
      }
      if(!park&&d%60===0&&!(side>0&&(d<360||d>900&&d<2050))){
        const h=26+rng()*32
        scene.plots.push({d,l:side*32,depth:30,width:54})
        box(side*47,d,h/2,30,h,54,0xffffff,facades[Math.floor(rng()*2)])
        box(side*47,d,h,31,1.1,55,0xd7cfbe)
        box(side*47,d,2,31,4,55,0x65594f)
        for(let j=-2;j<=2;j++)box(side*31.25,d+j*10,3.8,.65,.85,7,j%2?0xa33825:0x214668)
      }
    }
  }
  // Hotel Ukraina, stepped wings and spire
  for(const side of [-1,1])for(let i=1;i<=3;i++)
    box(91,212+side*i*39,24,57,48,39,0xffffff,facades[0])
  for(let i=0;i<5;i++)box(91,212,15+i*29,68-i*13,30,68-i*13,0xffffff,facades[0])
  box(91,212,161,1.2,45,1.2,0xecc675)
  box(91,212,185,3,3,3,0xffcf5a,lit,crown)
  // Glass towers on the opposite embankment
  for(let i=0;i<12;i++){
    const d=1100+i*70,x=155+rng()*145,h=105+rng()*190
    for(let j=0;j<10;j++)box(x,d,h*(j+.5)/10,51,h/10,48,i===3?0xffbb79:0xffffff,facades[2],cube,i===5?j*.15:0)
  }
  for(const d of [2750,6040,8160]){
    box(0,d,7,186,1.5,19,0xa9a59e)
    for(const x of [-21,21])box(x,d,3,3,6,13,0x948f88)
  }
  // Triumphal arch in the left plaza, clear of the driving lanes
  const arch=3890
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
