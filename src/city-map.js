import {segments} from './city-network.js'
import {LENGTH,heading,roadPoint,clamp} from './route.js'

// Invert the road frame for map picks and street starts. Newton's derivative
// is evaluated numerically so tight bends far from the avenue still converge.
export function streetPosition(x,z,angle){
  let d=-z
  const forward=t=>{
    const p=roadPoint(t),a=heading(t)
    return (x-p.x)*Math.sin(a)-(z-p.z)*Math.cos(a)
  }
  for(let i=0;i<6;i++)d+=forward(d)/Math.max(.25,forward(d)-forward(d+1))
  const p=roadPoint(d),a=heading(d)
  const l=(x-p.x)*Math.cos(a)+(z-p.z)*Math.sin(a)
  return {d,l,yaw:angle-a}
}
export function sideStarts(){
  const names=['набережная Тараса Шевченко','Украинский бульвар','Большая Дорогомиловская улица','улица 1812 года','улица Барклая','Минская улица','Славянский бульвар','Староможайское шоссе','Рублёвское шоссе']
  const choices=new Map()
  segments(({x,z,a,b,len,name})=>{
    if(!names.includes(name)||len<10||choices.get(name)?.len>=len)return
    const site=streetPosition((x+a)/2,(z+b)/2,Math.atan2(a-x,z-b))
    if(site.d<15||site.d>LENGTH-15||Math.abs(site.l)<30)return
    choices.set(name,{...site,name,len,description:'Начать поездку с этой улицы',section:'Москва'})
  })
  return [...choices.values()].sort((a,b)=>a.d-b.d)
}
export function startStreet(app,site){
  app.restart(site.d,'drive')
  const s=app.state
  s.l=site.l
  s.yaw=s.camYaw=site.yaw
  s.valid=false
  app.invalidate()
}

export function cityMap(canvas,app){
  const c=canvas.getContext('2d'),s=app.state
  const project=(x,z)=>[22-z*.108,95-x*.13]
  const lines=[]
  function line(x,z,a,b,color,width,main=false){
    const [u,v]=project(x,z),[i,j]=project(a,b)
    c.beginPath();c.moveTo(u,v);c.lineTo(i,j)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
    lines.push({x,z,a,b,u,v,du:i-u,dv:j-v,main})
  }
  c.lineCap='round'
  segments(({x,z,a,b,link,r})=>line(x,z,a,b,link?'#ffcf83':'#b8cbdc',Math.max(1.3,r*.4)))
  for(let d=0;d<LENGTH;d+=20){
    const p=roadPoint(d),q=roadPoint(d+20)
    line(p.x,p.z,q.x,q.z,'#ffb512',4,true)
  }
  const pos=roadPoint(s.d,s.l),[u,v]=project(pos.x,pos.z)
  c.beginPath();c.arc(u,v,8,0,Math.PI*2);c.fillStyle='#22ebdd';c.fill()
  c.strokeStyle='#12232d';c.lineWidth=3;c.stroke()
  c.fillStyle='#fff';c.font='18px Arial'
  c.fillText('Дорогомилово',22,24);c.fillText('Парк Победы',398,24);c.fillText('Давыдково',797,24)
  if(!s.cityDrive)return
  canvas.style.cursor='crosshair'
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect()
    const mx=(e.clientX-rect.left)*canvas.width/rect.width,my=(e.clientY-rect.top)*canvas.height/rect.height
    let best=16,site
    for(const {x,z,a,b,u,v,du,dv,main} of lines){
      const t=clamp(((mx-u)*du+(my-v)*dv)/(du*du+dv*dv),0,1)
      const dist=Math.hypot(mx-u-t*du,my-v-t*dv)
      if(dist>=best)continue
      const pick=streetPosition(x+t*(a-x),z+t*(b-z),Math.atan2(a-x,z-b))
      if(pick.d<0||pick.d>LENGTH)continue
      if(main){pick.l=5.625;pick.yaw=0}
      best=dist;site=pick
    }
    if(site)startStreet(app,site)
  }
}
