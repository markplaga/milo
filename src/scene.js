import * as T from 'three'
const canvas=document.querySelector('canvas'), bubble=document.querySelector('#bubble')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,preserveDrawingBuffer:true})
const world=new T.Scene(),cam=new T.PerspectiveCamera(53.130102,1,.03,10)
const loader=new T.TextureLoader(), textures={}
for(const key of ['sit','jump','paw','bow','away','ball','down',0,1,2,'i0','i1','i2']){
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
const dog=mesh(new T.PlaneGeometry(1,1,60,60),textures.sit)
dog.renderOrder=2
const original=dog.geometry.attributes.position.clone()
const prop=mesh(new T.PlaneGeometry(),textures.i1)
prop.renderOrder=3
const paper=document.createElement('canvas')
paper.width=paper.height=256
let ctx=paper.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128)
g.addColorStop(0,'#1a1009ee');g.addColorStop(.55,'#140d0899');g.addColorStop(1,'#140d0800')
ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
const shade=new T.CanvasTexture(paper)
const shadows=[0,1,2].map(()=>{let s=mesh(new T.PlaneGeometry(),shade);s.rotation.x=-Math.PI/2;return s})
const dust=new T.BufferGeometry(), motes=[]
for(let i=0;i<120;i++)motes.push(Math.random()*5-2.5,Math.random()*1.6-.28,-.6-Math.random()*2.2)
dust.setAttribute('position',new T.Float32BufferAttribute(motes,3))
const air=new T.Points(dust,new T.PointsMaterial({size:.005,color:0xffefaa,transparent:true,opacity:.48,depthWrite:false}))
world.add(air)
const clamp=T.MathUtils.clamp, smooth=x=>T.MathUtils.smoothstep(x,0,1)
let place=0,live=false,h,w,size,pan=0,goal=0,action='',started=0,lead=0,step=0,turn=0,anchor=.78,side=0
export function environment(index,ar){
 live=ar;place=index;air.visible=!ar;pan=goal=lead=step=turn=side=0;anchor=.78
 terrain.forEach(o=>{o.visible=!live;o.material.map=textures[index]})
 resize()
}
function resize(){
 w=innerWidth;h=innerHeight
 cam.aspect=w/h;cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false)
 size=Math.min(.535,w/h*.86)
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
 if(!live)goal=clamp(drag[2]-(e.clientX-drag[0])/h,-.105,.105)
}
canvas.onpointerup=e=>{
 if(!drag)return
 if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<10){
 if(live){side=clamp(e.clientX/w-.5,-.3,.3);anchor=clamp(e.clientY/h,.51,.84);step=performance.now()+1500}
 else window.dispatchEvent(new Event('pet'))
 }
 drag=null
}
const poses={Paw:'paw',Bow:'bow',Down:'down',Jump:'jump'}
let previousFrame=-100
function animate(ms){
 if(ms-previousFrame<30 || document.querySelector('dialog').open)return
 previousFrame=ms
 const t=ms/1000,u=t-started
 if(u>({Fetch:4,Treat:2,Pet:2,Jump:1.2}[action]||3))action=''
 pan+=(goal-pan)*.09;cam.position.x=pan
 air.position.y=.04*Math.sin(t*.5);air.position.x=.12*Math.sin(t*.3)
 lead+=((live&&ms<step&&!action?1:0)-lead)*.065
 let x=0,z=1,lift=0,pose=poses[action]||'sit'
 prop.visible=false
 if(live){z=1.24+lead*.88;x=(side*.5+turn*.18*lead)*cam.aspect*z;if(lead>.42)pose='away'}
 if(action==='Fetch'){
 const f=smooth((u-.25)/1.85)-smooth((u-2.1)/1.9)
 z+=f*.43;x+=f*cam.aspect*.59
 pose=u<.24?'bow':u<2.1?'away':'ball'
 const p=Math.min(1,u/1.5)
 prop.visible=u<2.1;prop.material.map=textures.i1
 prop.position.set(cam.aspect*(p*.59-.13*(1-p)),-.255+.26*Math.abs(Math.sin(p*Math.PI*1.5))*(1-p),-.55-.88*p)
 prop.scale.setScalar(.092);prop.rotation.z=-u*6
 }
 if(action==='Jump'){lift=.24*Math.max(0,Math.sin((u-.1)*Math.PI));if(!lift)pose='bow'}
 if(action==='Treat'){
 let p=Math.min(1,u/1.15)
 prop.visible=p<1;prop.material.map=textures.i2
 prop.position.set(x+cam.aspect*.14*(1-p),-.26+size*.71*p+.13*Math.sin(Math.PI*p),-z*(.6+.39*p))
 prop.scale.setScalar(.1-.055*p);prop.rotation.z=6*p
 if(p===1)pose='bow'
 }
 const running=['ball','away'].includes(pose)
 if(running)lift+=.037*Math.abs(Math.sin(10*t))
 const map=textures[pose],scale=size*({down:.68,bow:.8,jump:.86,away:.85,ball:.87}[pose]||1)
 const width=scale*(map.image?map.image.width/map.image.height:1)
 let base=live?(.5-anchor)*1.24:-.29
 dog.material.map=map
 dog.position.set(x+({sit:.097,paw:.078,down:.09,bow:.09}[pose]||0)*scale,base+scale*.49+lift,-z)
 dog.scale.set(width,scale,1)
 dog.rotation.z=running?.046*Math.sin(t*10):0
 const pos=dog.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
 const a=original.getX(i),b=original.getY(i)
 const head=smooth((b+.02)*3),tilt=pose==='sit'?(action==='Pet'?.14*Math.sin(4*u):.042*Math.sin(t*1.48)):0
 const tail=pose==='sit'?smooth((a-.16)*3):0
 pos.setXY(i,a-head*tilt*(b-.02),b+head*((a+.1)*tilt+.006*Math.sin(t*3.6))+tail*.047*(1+Math.sin(t*7)))
 }
 pos.needsUpdate=true
 shadows.forEach((s,i)=>{
 s.position.set(x+[.08,-.085,.085][i]*scale,base+.001,-z+[-.05,.003,.003][i]*scale)
 s.scale.set((i?.25:1.06)*scale,(i?.14:.44)*scale,1)
 s.material.opacity=(i&&pose!=='sit'?0:.94)*Math.max(.24,1-lift*5)
 })
 const px=w*.5+(x-pan)*h/z,top=h*(.5-(base+scale+lift)/z)
 bubble.style.left=clamp(px+scale*h*.20/z,10,w-bubble.offsetWidth-12)+'px'
 bubble.style.top=Math.max(65,top-(w<700?75:35))+'px'
 bubble.style.opacity=running?0:1
 renderer.render(world,cam)
}
renderer.setAnimationLoop(animate)
