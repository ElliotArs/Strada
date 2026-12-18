// Distance along the boulevard, in metres. The bends are stylised.
export const end=8300
export const centre=d=>70*Math.sin(d/530)-22*Math.sin(d/248)
export const angle=d=>-Math.atan((centre(d+1)-centre(d-1))/2)
export const districts=[[0,'Новоарбатский мост'],[320,'Дорогомилово'],[1450,'Москва-Сити'],[2600,'Третье кольцо'],[3450,'Площадь Победы'],[4250,'Поклонная гора'],[5910,'Минская улица'],[6900,'Давыдково'],[7900,'Можайское шоссе']]
export function advance(s,keys,dt,traffic){
  const turn=Number(keys.has('right'))-Number(keys.has('left'))
  s.side+=(turn*Math.min(9,s.speed*.39)-s.side)*(1-Math.exp(-dt*6))
  s.speed=Math.max(0,Math.min(81.67,s.speed+dt*((keys.has('gas')?Math.min(8.7,175/(s.speed+1)):0)-.66-.00021*s.speed**2-(keys.has('brake')?15:0))))
  s.x+=s.side*dt
  if(s.x<1.6||s.x>15.1){
    s.x=Math.max(1.6,Math.min(15.1,s.x));s.side=0;s.speed*=Math.exp(-dt*3)
  }
  s.d=Math.min(end,s.d+dt*s.speed)
  for(const t of traffic){
    t.d+=dt*t.v
    if(t.x>0&&Math.abs(t.x-s.x)<1.97&&Math.abs(t.d-s.d)<4.65){
      if(t.d>s.d){s.speed=Math.min(s.speed,t.v*.83);s.d=Math.max(0,t.d-4.65)}
      else t.d=s.d-4.66
    }
  }
}
