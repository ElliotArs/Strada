import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'

globalThis.location={search:'?map=moscow'}
const {LENGTH,sections,roadPoint,moscow}=await import('../src/route.js')
const {Drive}=await import('../src/drive.js')
const {garageCars,vehicleData,Motor}=await import('../src/motor.js')
const {LightRig,common}=await import('../src/light.js')
const {surfaceMaterials}=await import('../src/surface.js')
const {corridor}=await import('../src/road.js')
const {city}=await import('../src/moscow.js')
const {roadWidth}=await import('../src/contact.js')

test('Moscow uses Strada Drive, Motor, garage and traffic on the full road',async t=>{
  assert.equal(moscow,true)
  assert.equal(LENGTH,8300)
  assert.equal(garageCars.length,5)
  t.mock.method(globalThis,'fetch',async path=>new Response(await readFile('public/'+path)))
  const s=new Drive(),u=new LightRig({}).u
  const base=await vehicleData(0)
  for(const [slot,car] of garageCars.entries()){
    s.select(slot)
    const body=await vehicleData(car.model??slot)
    const model=new Motor(body,u,common,car.tint,base)
    assert.equal(model.rims.length,4)
    if(car.model==='camry'){
      assert.ok(Math.abs(body.rear-body.front-2.825)<.001)
      const {position,finish}=body.body.attributes
      let lastGlass=0
      for(let j=0;j<position.count;j++){
        if(finish.getX(j)===1&&position.getY(j)>.98)lastGlass=Math.max(lastGlass,position.getZ(j))
      }
      assert.ok(body.tail-lastGlass>.5,'Sedan must have a separate boot behind the rear glass')
    }
    assert.ok(model.params.probe===u.probe)
    for(const section of sections){
      s.reset(section.start,'drive')
      s.l=13.125
      assert.equal(s.car,car)
      assert.ok(s.traffic.some(v=>Math.abs(v.l)>4))
      for(let i=0;i<120;i++)s.tick({throttle:1,brake:0,turn:0,hand:0})
      assert.ok(s.kmh>10&&s.d>section.start)
      assert.equal(s.wrecked,false)
    }
    s.reset(LENGTH-2,'trial')
    for(let i=0;i<180;i++)s.tick({throttle:1,brake:0,turn:0,hand:0})
    assert.ok(s.finished)
  }
})
test('City geometry uses the original material, light rig, and continuous road',()=>{
  const rig=new LightRig({}),materials=surfaceMaterials(rig.u)
  for(let d=0;d<LENGTH;d+=80){
    const road=corridor(d,materials).getObjectByName('road')
    assert.equal(road.material,materials.road)
    const pos=road.geometry.attributes.position
    for(const [i,x] of [[0,-16.875],[18,16.875],[pos.count-10,0]]){
      const p=roadPoint(i>18?d+80:d,x,0)
      assert.ok(p.distanceTo(new T.Vector3().fromBufferAttribute(pos,i))<.002)
    }
    assert.equal(roadWidth(d,1),16.25)
  }
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})}
  const group=new T.Group()
  city(group,rig.u,materials.road)
  const streets=group.children.filter(m=>m.name==='city-asphalt')
  assert.ok(streets.length>=28)
  for(const mesh of streets){
    assert.equal(mesh.material,materials.road)
    const g=mesh.geometry
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y>61.99&&g.boundingBox.max.y<=62)
    for(const index of g.index.array)assert.ok(index<g.attributes.position.count)
  }
  assert.ok(group.plots.length>100)
  for(const mesh of group.children){
    assert.equal(mesh.material.uniforms.sun,rig.u.sun)
    const target=mesh.isInstancedMesh?mesh:mesh.geometry
    target.computeBoundingSphere()
    assert.ok(Number.isFinite(target.boundingSphere.radius))
  }
})

test('Ground connections are indexed and Camry responds to both steering keys',async()=>{
  const {segments,nearestStreet}=await import('../src/city-network.js')
  const {config}=await import('../src/chassis.js')
  let exits=0
  segments(s=>{
    if(!s.link||s.level)return
    assert.ok(nearestStreet((s.x+s.a)/2,(s.z+s.b)/2).edge<0)
    exits++
  })
  assert.ok(exits>100)
  for(const turn of [-1,1]){
    const s=new Drive()
    s.select(4)
    s.reset(500)
    assert.equal(config(s).drive,1)
    for(let i=0;i<6;i++)s.tick({turn,throttle:1,brake:0,hand:0,digitalSteer:true})
    assert.ok(s.angle*turn>.2)
  }
})

test('City starts support real driving in all directions, beyond the former 180 m wall',async()=>{
  const {sideStarts,startStreet}=await import('../src/city-map.js')
  const s=new Drive()
  s.trafficEnabled=false
  const sites=sideStarts()
  assert.equal(sites.length,9)
  for(const site of sites){
    startStreet({state:s,restart:(...args)=>s.reset(...args),invalidate(){}},site)
    const p=roadPoint(s.d,s.l)
    for(let i=0;i<360;i++)s.tick({throttle:1,brake:0,turn:0,hand:0})
    assert.ok(p.distanceTo(roadPoint(s.d,s.l))>39,site.name)
    assert.ok(Math.abs(s.camYaw-s.yaw)<.03)
    assert.equal(s.finished,false)
  }
})
test('Free driving allows a U-turn and reversing at the route endpoint',()=>{
  const s=new Drive()
  s.trafficEnabled=false
  s.reset(3000)
  s.l=-10
  for(let i=0;i<360;i++)s.tick({throttle:.35,brake:0,turn:1,hand:0,digitalSteer:true})
  assert.ok(s.yaw>Math.PI*.75)
  const before=s.d
  for(let i=0;i<100;i++)s.tick({throttle:.1,brake:0,turn:0,hand:0})
  assert.ok(s.d<before-3)
  s.reset(LENGTH-2)
  for(let i=0;i<180;i++)s.tick({throttle:1,brake:0,turn:0,hand:0})
  assert.equal(s.finished,false)
  assert.equal(s.d,LENGTH)
  for(let i=0;i<220;i++)s.tick({throttle:0,brake:1,turn:0,hand:0})
  assert.ok(s.d<LENGTH-1)
})
test('A right turn off Kutuzovsky reaches a cross street without a reset',()=>{
  const s=new Drive()
  s.trafficEnabled=false
  s.reset(2504)
  s.l=7;s.vel=6
  for(let i=0;i<750;i++)s.tick({throttle:i<165?.13:.55,brake:0,turn:i<165?1:0,hand:0,digitalSteer:true})
  assert.ok(s.l>70&&Math.abs(s.d-2512)<4)
  assert.ok(Math.abs(s.yaw-Math.PI/2)<.1)
})
