import {behavior,createRoutine,duration} from './routine.js'
import {expression} from './voice.js'
import {createDog} from './dog'
import * as T from 'three'
const canvas=document.querySelector('canvas'), bubble=document.querySelector('#bubble')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const world=new T.Scene(),cam=new T.PerspectiveCamera(53.130102,1,.03,10)
const loader=new T.TextureLoader(), textures={}
for(const key of [0,1,2,'i0','i1','i2']){
 const map=loader.load('./'+key+'.webp')
 map.colorSpace=T.SRGBColorSpace
 textures[key]=map
}
function mesh(geometry,map,transparent=true){
 let obj=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent}))
 world.add(obj)
 return obj
}
// Reproject the landscape onto the ground and distant scenery from the starting viewpoint.
const terrain=[mesh(new T.PlaneGeometry(12,6,1,100),textures[0],false),mesh(new T.PlaneGeometry(12,2.5,64,80),textures[0],false)]
terrain[0].position.z=-3
terrain[1].rotation.x=-Math.PI/2
terrain[1].position.set(0,-.29,-1.75)
const {root:dog,pose,mouth,legs,head}=createDog(world)
const ball=new T.Mesh(new T.SphereGeometry(1,24,18),new T.MeshPhongMaterial({color:0xb2ed20}))
world.add(ball)
const prop=mesh(new T.PlaneGeometry(),textures.i1)
prop.renderOrder=3
const paper=document.createElement('canvas')
paper.width=paper.height=256
let ctx=paper.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128)
g.addColorStop(0,'#1a1009ee');g.addColorStop(.55,'#140d0899');g.addColorStop(1,'#140d0800')
ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
const shade=new T.CanvasTexture(paper)
const shadows=[0,1,2,3,4].map(()=>{let s=mesh(new T.PlaneGeometry(),shade);s.rotation.x=-Math.PI/2;return s})
const dust=new T.BufferGeometry(), motes=[]
for(let i=0;i<120;i++)motes.push(Math.random()*5-2.5,Math.random()*1.6-.28,-.6-Math.random()*2.2)
dust.setAttribute('position',new T.Float32BufferAttribute(motes,3))
const air=new T.Points(dust,new T.PointsMaterial({size:.005,color:0xffefaa,transparent:true,opacity:.48,depthWrite:false}))
world.add(air)
const clamp=T.MathUtils.clamp, smooth=x=>T.MathUtils.smoothstep(x,0,1)
let place=0,live=false,h,w,size,pan=-.68,goal=-.68,action='',started=0,lead=0,step=0,turn=0,anchor=.78,side=0
export function environment(index,ar){
 live=ar;place=index;air.visible=!ar;pan=goal=ar?0:-.68;lead=step=turn=side=0;anchor=.78
 terrain.forEach(o=>{o.visible=!live;o.material.map=textures[index]})
 resize()
}
function resize(){
 w=innerWidth;h=innerHeight
 cam.aspect=w/h;cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1800000/(w*h))));renderer.setSize(w,h,false)
 size=Math.min(.405,w/h*.73)
 const ratio=place?2:1.777
 const width=Math.max(w/h+.38,ratio)
 for(const o of terrain){
 const {position:p,uv}=o.geometry.attributes
 for(let i=0;i<p.count;i++){
 const v=o.localToWorld(new T.Vector3().fromBufferAttribute(p,i))
 uv.setXY(i,.5-v.x/v.z/width,clamp(.5-v.y/v.z,0,1))
 }
 uv.needsUpdate=true
 }
}
addEventListener('resize',resize);resize()
const routine=createRoutine()
let auto=false,rest=0,sleep=0,sniff=0
export function play(a){
 routine.interrupt()
 auto=false;action=a;started=performance.now()/1000
}
export function attention(){
 routine.interrupt()
 if(auto&&action!=='Walk'&&action!=='Rest')play('')
}
export function moving(yaw=0){step=performance.now()+1250;turn=clamp(yaw,-1,1)}
let drag,scratch=0,rubUntil=0,sideOfRub=1,zone='head',lastStroke=0
const ray=new T.Raycaster(),surfaces=[]
dog.traverse(o=>{if(o.isMesh&&!o.material.vertexColors)surfaces.push(o)})
function touch(e){
 ray.setFromCamera({x:e.clientX/w*2-1,y:1-e.clientY/h*2},cam)
 const hit=ray.intersectObjects(surfaces,false)[0]
 if(!hit)return null
 const point=dog.worldToLocal(hit.point.clone())
 const part=head.getObjectById(hit.object.id)?'head':point.z>.14?'chest':'back'
 return {part,sign:point.x>0?1:-1}
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,goal,hit:touch(e),rubbing:false}
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(!drag.hit){
  if(!live)goal=drag.goal+(e.clientX-drag.x)*6/w
  return
 }
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
 const now=performance.now()
 if(now-lastStroke<35)return
 const hit=touch(e)
 if(!hit)return
 lastStroke=now
 zone=hit.part
 if(!drag.rubbing||zone!==drag.hit.part||Math.abs(e.clientX-drag.x)>24)sideOfRub=hit.sign
 drag.x=e.clientX;drag.y=e.clientY
 drag.hit=hit
 rubUntil=now+420
 window.dispatchEvent(new CustomEvent('scratch',{detail:{first:!drag.rubbing,zone,x:drag.x,y:drag.y}}))
 drag.rubbing=true
}
canvas.onpointercancel=()=>{drag=null;rubUntil=0}
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(!drag.rubbing&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10){
 if(drag.hit)window.dispatchEvent(new Event('pet'))
 else if(live){side=clamp(e.clientX/w-.5,-.3,.3);anchor=clamp(e.clientY/h,.51,.84);step=performance.now()+1500}
 }
 drag=null
}
// Interpolate the shortest turn regardless of how many times the user spun Milo.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
let previousFrame=-100
function animate(ms){
 if(ms-previousFrame<15 || document.querySelector('dialog').open||document.hidden)return
 const dt=clamp((ms-previousFrame)/1000,0,.12)
 scratch+=((ms<rubUntil?1:0)-scratch)*(1-Math.exp(-dt*(ms<rubUntil?10:4)))
 const lastTick=previousFrame
 previousFrame=ms
 const t=ms/1000
 if(auto)started+=Math.max(0,(ms-lastTick)/1000-dt)
 if(t-started>duration(action)){action='';auto=false}
 if(!live&&!action&&!drag&&scratch<.1&&document.querySelector('#tricks').hidden){
  const next=routine.next(dt)
  if(next){
   action=next;started=t;auto=true
   window.dispatchEvent(new CustomEvent('activity',{detail:next}))
  }
 }
 const u=Math.max(0,t-started)
 const targetPose=behavior(action,u)
 const blend=1-Math.exp(-dt*10)
 rest+=(targetPose.rest-rest)*(1-Math.exp(-dt*6))
 sleep+=(targetPose.sleep*(1-scratch)-sleep)*blend
 sniff+=(targetPose.sniff-sniff)*blend
 pan+=(goal-pan)*(1-Math.exp(-dt*7))
 air.position.y=.04*Math.sin(t*.5);air.position.x=.12*Math.sin(t*.3)
 lead+=((live&&ms<step&&!action&&scratch<.1?1:0)-lead)*(1-Math.exp(-dt*3))
 let x=0,z=1.09,lift=0,run=lead,yaw=pan,jump=0,carry=0
 const base=live?(.5-anchor)*1.24:-.29
 if(!live&&h<780)z+=Math.min(.24,(780-h)*.00065)
 prop.visible=false
 ball.visible=action==='Fetch'
 if(live){
 z=1.24+lead*.87;x=(side*.5+turn*.18*lead)*cam.aspect*z
 yaw=lead*(Math.PI-turn*.42)
 }
 const scale=size
 z+=.11*rest
 if(action==='Down'||action==='Bow')z+=.105*smooth(u/.4)*smooth((3-u)/.4)
 if(action==='Walk'){
 const f=smooth((u-.36)/5.28),theta=2*Math.PI*f,r=Math.min(.37,cam.aspect*.31)
 // Face the tangent even on the narrow ellipse of a portrait screen.
 const tangent=Math.atan2(.30*Math.sin(theta),r*Math.cos(theta))+(theta>Math.PI?Math.PI*2:0)
 x-=r*Math.sin(theta);z+=.30*(1-Math.cos(theta))
 const start=smooth(u/.6),end=smooth((u-5.4)/.6),heading=wrap(pan+Math.PI/2)-Math.PI/2
 run=start-end
 yaw=(1-start)*heading+start*(-Math.PI/2-tangent)+end*(heading+Math.PI/2)
 }
 if(action==='Fetch'){
 const out=smooth((u-.35)/1.8),back=smooth((u-2.55)/2)
 const f=out-back,dx=Math.min(.45,cam.aspect*.36)
 z+=f*.84;x+=f*dx
 run=smooth(u/.5)-smooth((u-4.15)/.5)
 const heading=Math.PI-Math.atan2(dx,.84)
 yaw=heading+wrap(pan-heading)*(1-smooth(u/.55))-Math.PI*smooth((u-2.1)/.56)+wrap(pan-heading+Math.PI)*smooth((u-4.1)/.8)
 const p=Math.min(1,u/1.85)
 ball.position.set((dx+.085)*p,base+scale*.078+.34*Math.abs(Math.sin(p*Math.PI*2))*(1-p),-.58-(1.35+scale*.53+(live?.15:0))*p)
 ball.scale.setScalar(.078*scale)
 carry=smooth((u-2.05)/.22)
 }
 if(action==='Jump'){
 jump=Math.max(0,sinJump((u-.1)/1.13))
 lift=scale*.51*jump
 }
 // Leave space for the tail on narrow screens, particularly in profile.
 if(!live&&w<h){
  const margin=.095*Math.sin(yaw)**2*(1-run)
  z+=margin
  x+=.085*scale*Math.sin(yaw)*(1-run)
 }
 dog.position.set(x,base+lift,-z)
 dog.scale.setScalar(scale);dog.rotation.y=yaw
 const relative=wrap(yaw)
 pose(t,action,u,run,jump,carry,relative,sniff*.34*Math.sin(u*3),{rest,sleep,sniff,scratch,side:sideOfRub,zone,ar:live&&!action,...expression(t)})
 dog.updateMatrixWorld(true)
 const target=mouth.getWorldPosition(new T.Vector3())
 if(carry)ball.position.lerp(target,carry)
 if(action==='Treat'){
 const p=Math.min(1,u/1.15)
 prop.visible=p<1;prop.material.map=textures.i2
 prop.position.set(x+cam.aspect*.14,base+.03,-z*.6).lerp(target,p)
 prop.position.y+=.13*Math.sin(Math.PI*p)
 prop.scale.setScalar(.1-.055*p);prop.rotation.z=6*p
 }
 shadows.forEach((s,i)=>{
 const point=i?legs[i-1].paw.getWorldPosition(new T.Vector3()):dog.position
 s.position.set(point.x,base+.001,point.z)
 s.rotation.set(-Math.PI/2,yaw,0,'YXZ')
 s.scale.set((i?.22:.79)*scale,(i?.34:1.39)*scale,1)
 s.material.opacity=(i?.92:.84)*Math.max(.1,1-(point.y-base)*4)
 })
 const face=head.getWorldPosition(new T.Vector3()).project(cam)
 const px=w*.5*(face.x+1),top=h*(.5-face.y*.5-.23*scale/z)
 bubble.style.left=clamp(px+scale*h*.20/z,10,w-bubble.offsetWidth-12)+'px'
 bubble.style.top=Math.max(65,top-(w<700?75:48))+'px'
 bubble.style.opacity=run>.3||sleep>.6?0:1
 renderer.render(world,cam)
}
function sinJump(f){return f>0&&f<1?4*f*(1-f):0}
renderer.setAnimationLoop(animate)
