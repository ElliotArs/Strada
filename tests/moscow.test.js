import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {readFile} from 'node:fs/promises'
import {moscow} from '../src/moscow.js'
import {advance,end} from '../src/prospect.js'

test('Westbound route reaches finish and responds to traffic and braking',()=>{
  const s={d:0,x:10.375,side:0,speed:0},keys=new Set(['gas'])
  for(let i=0;i<20000;i++)advance(s,keys,1/120,[])
  assert.equal(s.d,end)
  s.d=20
  advance(s,keys,1/120,[{d:24,x:s.x,v:20}])
  assert.ok(s.speed<20)
  for(let i=0;i<240;i++)advance(s,new Set(['brake']),1/120,[])
  assert.equal(s.speed,0)
})
test('City loads real meshes and advances frames with a stub renderer',async t=>{
  const {window}=parseHTML('<html><head></head><body><canvas id="world"></canvas><div id="load"></div></body></html>')
  let next,scene
  Object.assign(globalThis,{window,document:window.document,innerWidth:1280,innerHeight:720,devicePixelRatio:1,
    addEventListener:window.addEventListener.bind(window),requestAnimationFrame:cb=>{next=cb}})
  window.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},strokeRect(){},fillText(){}})
  t.mock.method(globalThis,'fetch',async path=>new Response(await readFile('public/'+path)))
  await moscow(class {setSize(){}setPixelRatio(){}render(s){scene=s}})
  window.dispatchEvent(Object.assign(new window.Event('keydown'),{code:'KeyW'}))
  const now=performance.now()
  for(let i=1;i<=90;i++)next(now+i*16)
  assert.ok(+document.querySelector('#city strong').textContent>10)
  assert.ok(scene.children.filter(m=>m.isInstancedMesh).length>100)
  assert.ok(scene.children.some(m=>m.isGroup&&m.children[0].geometry.attributes.position.count>50000))
  document.querySelector('#restartCity').onclick()
  next(now+1500)
  assert.equal(document.querySelector('#city strong').textContent,'0')
})
