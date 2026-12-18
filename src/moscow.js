import * as T from 'three'
import {vehicleData,colours} from './motor.js'
import {random} from './route.js'
import {centre,angle,advance,districts,end} from './prospect.js'

function texture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function city(scene){
  const rng=random(911),cube=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,0)
  const stone=new T.MeshLambertMaterial(), batches=new Map(), dummy=new T.Object3D()
  const facades=[0,1,2].map(kind=>new T.MeshLambertMaterial({map:texture(512,512,c=>{
    c.fillStyle=['#e3ceaf','#bba093','#578198'][kind];c.fillRect(0,0,512,512)
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const x=i*32,y=j*32
      c.fillStyle=rng()<.13?'#ffde99':kind===2?'hsl(205 32% '+(27+j*1.6+rng()*9)+'%)':'#405066'
      c.fillRect(x+2,y+3,kind===2?29:19,kind===2?29:21)
      c.fillStyle='#eee1cb';c.fillRect(x+11,y+3,1,21)
      if(kind!==2)c.fillRect(x,y+24,23,2)
    }
  })}))
  function box(x,d,y,w,h,l,color,mat=stone,geom=cube,rot=0){
    const key=[Math.floor(d/280),mat.id,geom.id].join('/')
    if(!batches.has(key))batches.set(key,{geom,mat,items:[]})
    dummy.position.set(centre(d)+x,y,-d)
    dummy.rotation.set(0,angle(d)+rot,0);dummy.scale.set(w,h,l);dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(),new T.Color(color)])
  }
  const asphalt=new T.MeshLambertMaterial({map:texture(256,256,c=>{
    for(let i=0;i<65536;i++){const a=53+Math.floor(rng()*20);c.fillStyle='rgb('+a+','+(a+2)+','+(a+6)+')';c.fillRect(i%256,i>>8,1,1)}
  })})
  const lit=new T.MeshBasicMaterial()
  function sign(d,label){
    const map=texture(1024,180,c=>{
      c.fillStyle='#12508b';c.fillRect(0,0,1024,180);c.strokeStyle='white';c.lineWidth=6;c.strokeRect(7,7,1010,166)
      c.fillStyle='white';c.font='bold 66px Arial';c.textAlign='center';c.fillText('↑   '+label+'   ↑',512,114,955)
    })
    box(8,d,7,14,2.45,.24,'white',new T.MeshBasicMaterial({map}))
    box(8,d+.4,6.6,18,.38,.35,0x596573)
    for(const x of [.3,16.9])box(x,d,3.55,.25,7.1,.25,0x636e7b)
  }
  for(const [d,label] of districts)sign(d+96,label.toUpperCase())
  sign(end,'ФИНИШ')
  for(let d=-100;d<end+600;d+=10){
    box(0,d,-.17,37,.32,10.6,0xffffff,asphalt)
    box(0,d,.32,.94,.66,10.3,0xb4afa8)
    for(const side of [-1,1]){
      box(side*16.5,d,.11,.5,.26,10.4,0xc3bdb3)
      for(const x of [1,4.75,8.5,12.25,16])box(side*x,d,.008,.135,.018,x===1||x===16?10.4:3.7,0xf5ebd7)
      if(d%40===0){
        box(side*17,d,5,.16,10,.16,0x4e565c)
        box(side*15.3,d,10,3.6,.15,.19,0x4e565c)
        box(side*13.8,d,9.91,1.3,.1,.38,0xffe6ae,lit)
      }
      const park=side<0&&d>4080&&d<6030
      if(d%20===0){
        box(side*23,d,.03,13,.1,21,0xb7af9f)
        for(let i=0;i<(park?8:1);i++){
          const x=side*(21+i*12),z=d+rng()*9
          box(x,z,2,.4,4,.4,0x56493b)
          box(x,z,5+rng()*2,3.7,5,3.6,[0x557043,0x778749,0xb19442,0x48664a][i%4],stone,crown)
        }
      }
      if(!park&&d%60===0&&!(side>0&&(d<360||d>900&&d<2050))){
        const h=26+rng()*32
        box(side*47,d,h/2,30,h,54,0xffffff,facades[Math.floor(rng()*2)])
        box(side*47,d,h,31,1.1,55,0xd7cfbe)
        box(side*47,d,2,31,4,55,0x65594f)
        for(let j=-2;j<=2;j++)box(side*31.25,d+j*10,3.8,.65,.85,7,j%2?0xa33825:0x214668)
      }
    }
  }
  box(0,4100,-.8,3000,1,11000,0x73845b)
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
  const arc=new T.Mesh(new T.TorusGeometry(6.6,1.25,8,36,Math.PI),new T.MeshLambertMaterial({color:0xefe0c6}))
  arc.rotation.y=Math.PI/2;arc.position.set(centre(arch)-26,12,-arch);scene.add(arc)
  box(-26,arch,21,9,5,27,0xd9c8ac)
  for(let i=-2;i<=2;i++)box(-26,arch+2*i,25,2,2,1,0x313739,stone,crown)
  box(-200,4700,70,3.8,140,3.8,0x4d4643)
  box(-200,4700,128,11,4,5,0xa38852,stone,crown)
  for(const {geom,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geom,mat,items.length)
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    scene.add(mesh)
  }
}
function vehicle(data,paint){
  const car=new T.Group()
  const palette=[paint,0x203749,0x17181c,0x080809,0xb4bdc8,0xe3e6ee,0x151519,0xb50009,0xff3020,0xff1820,0xf1fbff,0xffffee,0x162d8f,0xffb23a,0x25272a,0x4a4b50,0xe21a10,0x646263,0x343032]
  function part(geometry){
    const finish=geometry.attributes.finish,colors=[],c=new T.Color()
    for(let i=0;i<finish.count;i++){
      const m=finish.getX(i)
      c.set(palette[m]??0x303036).multiplyScalar(.34+.66*finish.getY(i)/255)
      colors.push(c.r,c.g,c.b)
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    return new T.Mesh(geometry,new T.MeshPhongMaterial({vertexColors:true,shininess:62,specular:0x363940,side:T.DoubleSide}))
  }
  car.add(part(data.body))
  const rim=part(data.wheel)
  for(const z of [data.rear,data.front])for(const side of [-1,1]){
    const wheel=rim.clone(),r=z>0?data.radius:data.frontRadius
    wheel.position.set(side*data.offset,r,z)
    wheel.scale.set(side,r/data.radius,side*r/data.radius)
    car.add(wheel)
  }
  const shade=new T.Mesh(new T.PlaneGeometry(2.28,4.7),new T.MeshBasicMaterial({color:0x080810,transparent:true,opacity:.59,depthWrite:false}))
  shade.rotation.x=-Math.PI/2;shade.position.y=.033;car.add(shade)
  return car
}

export async function moscow(Renderer=T.WebGLRenderer){
  document.title='STRADA — Москва · Кутузовский проспект'
  const ui=document.createElement('section')
  ui.id='city'
  document.body.append(ui)
  ui.innerHTML=`<style>
  #city{position:fixed;inset:0;pointer-events:none;z-index:90;color:white;font:600 14px Arial;letter-spacing:.04em}
  #city button,#city a{color:white;text-decoration:none;background:#101b26da;padding:12px 16px;border:0;border-radius:8px;cursor:pointer;pointer-events:auto;font:inherit;touch-action:none}
  #city header,#city footer{position:absolute;left:3%;right:3%;display:flex;align-items:center;gap:8px}
  #city header{top:4%}#city footer{bottom:5%}#city strong{font-size:clamp(20px,3vw,42px)}
  #city article{background:#111c29dc;padding:14px 18px;border-left:4px solid orange;margin-right:auto;border-radius:4px}
  #city small{display:block;color:#ffca68;margin-bottom:5px}#city progress{display:block;width:100%;height:5px;margin-top:8px;accent-color:orange}
  #city aside{position:absolute;top:44%;left:50%;transform:translate(-50%,-50%);background:#101820de;padding:22px;text-align:center;border-radius:10px}
  #city nav{display:none;pointer-events:auto}#city button:active{background:#bd701b}
  @media(pointer:coarse),(max-width:760px){#city nav{display:flex;position:absolute;left:3%;right:3%;bottom:4%;gap:8px}#city footer{bottom:18%}#city footer span{display:none}#city button,#city a{padding:10px}#city{font-size:11px}#city nav button{padding:18px;font-size:17px}#city article{padding:8px}}
  </style><header><article><small>МОСКВА · КУТУЗОВСКИЙ ПРОСПЕКТ</small><b></b><progress max="8300" value="0"></progress></article><button id="pauseCity">Ⅱ</button><button id="restartCity">↻</button><a href="?map=passo">Passo Sera</a></header>
  <footer><article><small>PORSCHE 911 CARRERA</small><strong>0</strong> км/ч</article><span>WASD / ↑ ← ↓ →　·　C Камера　·　R Заново　·　Esc Пауза</span></footer>
  <aside>Загрузка Кутузовского проспекта…</aside>
  <nav><button data-key="left">←</button><button data-key="right">→</button><button data-key="brake" style="margin-left:auto">Тормоз</button><button data-key="gas">Газ</button></nav>`
  document.getElementById('load').hidden=true
  const get=q=>ui.querySelector(q),renderer=new Renderer({canvas:document.getElementById('world'),antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.1,1420)
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)
  }
  resize();addEventListener('resize',resize)
  scene.fog=new T.FogExp2(0xf6d8b8,.00182)
  scene.background=new T.Color(0xf6d8b8)
  const sky=new T.Mesh(new T.SphereGeometry(1140,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;void main(){vec3 v=normalize(dir);float sun=distance(v,normalize(vec3(-.26,.19,-1.)));
    gl_FragColor=vec4(mix(vec3(.94,.69,.48),vec3(.09,.31,.64),smoothstep(.0,.63,v.y))+vec3(1.,.72,.38)*(.016/max(.006,sun)+1.-smoothstep(.022,.024,sun)),1.);
    #include <colorspace_fragment>
    }`
  }))
  const light=new T.DirectionalLight(0xffdbac,2.1);light.position.set(-5,7,-4)
  scene.add(sky,light,new T.HemisphereLight(0xfff6ea,0xa9bad3,1.8))
  const [player,...cars]=await Promise.all([vehicleData('911'),...[0,1,2,3,4,5].map(i=>vehicleData(i,true))])
  city(scene)
  let paint=1
  try{paint=JSON.parse(localStorage.getItem('strada-passo-sera-1'))?.paints?.[3]??1}catch{}
  const car=vehicle(player,colours[paint]?.[1]??0xbc230e)
  scene.add(car)
  const models=cars.map((data,i)=>vehicle(data,[0xadc2d5,0x263e5a,0xffb423,0xf3efe4,0x34353a,0xe5e7ee][i]))
  const traffic=Array.from({length:38},(_,i)=>{
    const mesh=models[i%6].clone();scene.add(mesh);return {mesh}
  })
  let s,paused,clock,view=0,audio,osc,gain
  const keys=new Set(),rng=random(104)
  function reset(){
    s={d:0,x:10.375,speed:0,side:0};paused=false;clock=0;keys.clear()
    traffic.forEach((t,i)=>Object.assign(t,{x:(i%2?-1:1)*(2.875+3.75*Math.floor(rng()*4)),v:(i%2?-1:1)*(13+rng()*15),d:80+i*31}))
    get('aside').hidden=true;get('#pauseCity').textContent='Ⅱ'
  }
  function pause(){
    if(s.d>=end)return
    paused=!paused;keys.clear();get('aside').hidden=!paused;get('aside').textContent='Пауза · Нажми ▶ или Esc'
    get('#pauseCity').textContent=paused?'▶':'Ⅱ'
  }
  function sound(){
    if(audio||!window.AudioContext)return
    audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain()
    gain.gain.value=0;osc.type='triangle';osc.connect(gain);gain.connect(audio.destination);osc.start()
  }
  reset()
  get('#pauseCity').onclick=pause;get('#restartCity').onclick=reset
  addEventListener('blur',()=>{if(!paused&&s.d<end)pause()})
  const bindings={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'}
  addEventListener('keydown',e=>{
    if(e.repeat)return
    if(e.code==='Escape')pause()
    if(e.code==='KeyR')reset()
    if(e.code==='KeyC')view=(view+1)%3
    if(bindings[e.code]){sound();keys.add(bindings[e.code])}
  })
  addEventListener('keyup',e=>keys.delete(bindings[e.code]))
  for(const el of ui.querySelectorAll('[data-key]')){
    el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);sound();keys.add(el.dataset.key)}
    el.onlostpointercapture=()=>keys.delete(el.dataset.key)
  }
  let last=performance.now()
  function frame(now){
    const dt=Math.min(.09,(now-last)/1000);last=now
    if(!paused&&s.d<end){
      if(s.speed||keys.has('gas'))clock+=dt
      const n=Math.ceil(dt*120)
      for(let j=0;j<n;j++)advance(s,keys,dt/n,traffic)
      if(s.d>=end){
        get('aside').hidden=false;get('aside').textContent='Финиш · 8,3 км · '+clock.toFixed(1)+' с · ↻ Заново'
      }
    }
    for(const t of traffic){
      if(t.d<s.d-60||t.d>s.d+1300)t.d=s.d+780+rng()*410
      t.mesh.visible=t.d<s.d+870
      t.mesh.position.set(centre(t.d)+t.x,0,-t.d)
      t.mesh.rotation.y=angle(t.d)+(t.v<0?Math.PI:0)
    }
    car.position.set(centre(s.d)+s.x,0,-s.d)
    car.rotation.y=angle(s.d)-s.side/(s.speed+16)
    car.visible=view!==2
    for(let i=1;i<=4;i++)car.children[i].rotation.x=-s.d/.35
    const back=[8.1,13,-1.8][view],height=[3.45,6.1,1.34][view]
    camera.position.set(centre(s.d-back)+s.x,height,-s.d+back)
    camera.lookAt(centre(s.d+23)+s.x+s.side*.25,view===2?1:-2,-s.d-23)
    sky.position.copy(camera.position)
    if(audio){
      osc.frequency.setTargetAtTime(43+s.speed*1.1+(s.speed%16)*3,audio.currentTime,.065)
      gain.gain.setTargetAtTime(paused||s.d===end?0:keys.has('gas')?.047:.017,audio.currentTime,.05)
    }
    get('strong').textContent=Math.round(s.speed*3.6)
    get('b').textContent=districts.findLast(([start])=>s.d>=start)[1]+' · '+(s.d/1000).toFixed(1).replace('.',',')+' / 8,3 км'
    get('progress').value=s.d
    renderer.render(scene,camera);requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
