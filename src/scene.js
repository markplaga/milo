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
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false)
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
export function play(a){action=a;started=performance.now()/1000}
export function moving(yaw=0){step=performance.now()+1250;turn=clamp(yaw,-1,1)}
let drag
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,goal];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!drag)return
 if(!live)goal=drag[2]+(e.clientX-drag[0])*6/w
}
canvas.onpointerup=e=>{
 if(!drag)return
 if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<10){
 if(live){side=clamp(e.clientX/w-.5,-.3,.3);anchor=clamp(e.clientY/h,.51,.84);step=performance.now()+1500}
 else window.dispatchEvent(new Event('pet'))
 }
 drag=null
}

let previousFrame=-100
function animate(ms){
 if(ms-previousFrame<30 || document.querySelector('dialog').open)return
 previousFrame=ms
 const t=ms/1000,u=t-started
 if(u>({Walk:6,Fetch:5,Treat:2,Jump:1.35}[action]||3))action=''
 pan+=(goal-pan)*.17
 air.position.y=.04*Math.sin(t*.5);air.position.x=.12*Math.sin(t*.3)
 lead+=((live&&ms<step&&!action?1:0)-lead)*.085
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
 if(action==='Down'||action==='Bow')z+=.105*smooth(u/.4)*smooth((3-u)/.4)
 if(action==='Walk'){
 const f=smooth((u-.25)/5.5),theta=2*Math.PI*f,r=Math.min(.37,cam.aspect*.24)
 x-=r*Math.sin(theta);z+=.30*(1-Math.cos(theta))
 const start=smooth(u/.6),end=smooth((u-5.4)/.6),heading=pan%(Math.PI*2)
 run=.82*(start-end)
 yaw=(1-start)*heading+start*(-Math.PI/2-theta)+end*(heading+Math.PI/2)
 }
 if(action==='Fetch'){
 const out=smooth((u-.35)/1.8),back=smooth((u-2.55)/2)
 const f=out-back,dx=Math.min(.45,cam.aspect*.36)
 z+=f*.84;x+=f*dx
 run=smooth(u/.5)-smooth((u-4.15)/.5)
 const heading=Math.PI-Math.atan2(dx,.84)
 yaw=(pan%(Math.PI*2))*(1-smooth(u/.55))+heading*smooth(u/.55)-Math.PI*smooth((u-2.1)/.56)+(Math.PI-heading+pan%(Math.PI*2))*smooth((u-4.1)/.8)
 const p=Math.min(1,u/1.85)
 ball.position.set((dx+.085)*p,base+scale*.078+.34*Math.abs(Math.sin(p*Math.PI*2))*(1-p),-.58-(1.35+scale*.53+(live?.15:0))*p)
 ball.scale.setScalar(.078*scale)
 carry=smooth((u-2.05)/.22)
 }
 if(action==='Jump'){
 jump=Math.max(0,sinJump((u-.1)/1.13))
 lift=scale*.51*jump
 }
 dog.position.set(x,base+lift,-z)
 dog.scale.setScalar(scale);dog.rotation.y=yaw
 const relative=Math.atan2(Math.sin(yaw),Math.cos(yaw))
 pose(t,action,u,run,jump,carry,relative,0)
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
 bubble.style.opacity=run>.3?0:1
 renderer.render(world,cam)
}
function sinJump(f){return f>0&&f<1?4*f*(1-f):0}
renderer.setAnimationLoop(animate)
