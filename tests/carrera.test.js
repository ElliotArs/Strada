import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Drive} from '../src/drive.js'
import {config} from '../src/chassis.js'
import {vehicleData,carrera} from '../src/motor.js'

test('Carrera retains its rear drive and eight ratios across restarts',()=>{
  const s=new Drive()
  s.select(3)
  s.reset()
  assert.equal(s.car,carrera)
  assert.equal(config(s).drive,0)
  assert.equal(config(s).gears.length,8)
  for(let i=0;i<360;i++)s.tick({throttle:1,brake:0,turn:0,hand:0})
  assert.ok(s.kmh>40)
  s.select(0)
  assert.equal(s.car.name,'Corsa 6S')
  assert.equal(config(s).drive,.34)
})
test('Carrera mesh loads with compatible wheel and chassis anchors',async t=>{
  t.mock.method(globalThis,'fetch',async path=>new Response(await readFile('public/'+path)))
  const car=await vehicleData(carrera.model)
  assert.equal(car.id,0)
  assert.equal(car.label,carrera.name)
  assert.ok(car.body.attributes.position.count>50000)
})
