import {createGait} from './gait.js'
import * as T from 'three'
import {MeshSurfaceSampler} from 'three/addons/math/MeshSurfaceSampler.js'

const V=T.Vector3, {sin,cos,PI}=Math
const clamp=T.MathUtils.clamp, ease=x=>T.MathUtils.smoothstep(x,0,1)
const gold=0xe4a65c, cream=0xffda99, honey=0xbb7839, dark=0x20161a
function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 parent.add(g);g.position.set(x,y,z);return g
}
function solid(parent,geo,color,shine=8){
 const mat=new T.MeshPhongMaterial({color,shininess:shine,specular:shine>20?0x555555:0x090807})
 const obj=new T.Mesh(geo,mat)
 obj.receiveShadow=true;obj.castShadow=true;parent.add(obj);return obj
}
function oval(parent,col,x,y,z,w,h,d,shine,shape){
 const segments=w<.04?14:28
 const geo=new T.SphereGeometry(1,segments,segments*.5),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
 const v=new V().fromBufferAttribute(p,i)
 if(shape)shape(v)
 p.setXYZ(i,v.x*w,v.y*h,v.z*d)
 }
 geo.computeVertexNormals()
 const obj=solid(parent,geo,col,shine);obj.position.set(x,y,z)
 return obj
}
// Each tapered lock follows the surface tangent, with darker roots and sunlit tips.
let seed=781
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const hairMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
// A tuft has one outward normal, including when seen across its thin edge.
hairMaterial.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
}
function coat(obj,count,len,comb=[0,-1,-.4],width=.003,tone=null){
 if(tone){
  const p=obj.geometry.attributes.position,colors=[],q=new V()
  for(let i=0;i<p.count;i++){
   const color=tone(q.fromBufferAttribute(p,i))
   colors.push(color.r,color.g,color.b)
  }
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  obj.material.vertexColors=true
 }
 const sampler=new MeshSurfaceSampler(obj).setRandomGenerator(rand).build()
 const pos=[],norm=[],rgb=[],v=new V(),n=new V(),dir=new V(),axis=new V(),tip=new V()
 for(let i=0;i<count;i++){
 sampler.sample(v,n)
 const length=len*(.48+.8*rand()),b=width*(.45+rand())
 dir.set(...comb)
 dir.addScaledVector(n,-dir.dot(n)+.38+.34*rand())
 dir.x+=.36*(rand()-.5)+.13*sin(v.y*88+v.z*43)
 dir.z+=.34*(rand()-.5)
 dir.normalize()
 axis.crossVectors(n,dir).normalize().multiplyScalar(b)
 tip.copy(v).addScaledVector(dir,length)
 const c=obj.material.color.clone().multiplyScalar(.60+.78*rand())
 if(tone)c.multiply(tone(v))
 for(const k of [-1,1,0]){
 const point=k?v:tip
 pos.push(point.x+axis.x*k,point.y+axis.y*k,point.z+axis.z*k)
 norm.push(n.x,n.y,n.z)
 const shade=k?.79:1.44
 rgb.push(c.r*shade,c.g*shade,c.b*shade)
 }
 }
 const geo=new T.BufferGeometry()
 for(const [name,data] of [['position',pos],['normal',norm],['color',rgb]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 // Keep both faces lit as outward-facing hairs.
 geo.setIndex(Array.from({length:count*3},(_,i)=>i%3===0?i:i%3===1?i+1:i-1))
 const fur=new T.Mesh(geo,hairMaterial);fur.userData.fur=true;fur.receiveShadow=true;obj.add(fur)
 return obj
}
function link(parent,col,r,length,taper,hairs){
 const g=group(parent)
 coat(oval(g,col,0,-length*.47,0,r,length*.64,r*1.06,5,v=>{
 const f=1+taper*v.y;v.x*=f;v.z*=f
 }),hairs,r*.24,[0,-1,0],.0026)
 return g
}
export function createDog(world){
 const root=group(world),body=group(root)
 const lights={hemi:new T.HemisphereLight(0xe4efff,0xd5c2b4,1.48)};world.add(lights.hemi)
 for(const [x,y,z,p,c] of [[-4,5,4,1.75,0xfff3db],[3,3,-4,2.55,0xffdfaa],[4,1,4,.61,0xdfeeff]]){
 const lamp=new T.DirectionalLight(c,p);lamp.position.set(x,y,z);world.add(lamp)
 lights[x<0?"sun":x===3?"rim":"fill"]=lamp
 if(x<0){
 lamp.castShadow=true
 lamp.target.position.set(0,0,-1.28);world.add(lamp.target)
 Object.assign(lamp.shadow.camera,{top:.78,bottom:-.78,left:-.88,right:.88,near:4,far:11})
 lamp.shadow.camera.updateProjectionMatrix()
 lamp.shadow.mapSize.set(768,768)
 lamp.shadow.normalBias=.004;lamp.shadow.bias=-.0004
 }
 }
 coat(oval(body,gold,0,0,0,.177,.198,.452,4,v=>{
 const f=1-.15*Math.exp(-((v.z+.27)**2)/.1)
 v.x*=f;v.y=v.y*f+.12*(1-f)*6
 }),13500,.044,[0,-.52,-1],.0037,v=>{
  const back=ease((v.y+.045)/.22)
  return new T.Color(1.1-.2*back,1.12-.36*back,1.2-.56*back)
 })
 coat(oval(body,cream,0,.014,.243,.174,.226,.183),5500,.05,[0,-1,.02],.004)
 const neck=group(body,0,.083,.22)
 coat(oval(neck,gold,0,.086,.044,.164,.211,.159),4200,.03)
 // The neck points up and forward. Fit the band perpendicular to that axis,
 // leaving room below the jaw for the tag when the head turns or dips.
 const collar=group(neck,0,.086,.044)
 collar.rotation.x=Math.atan2(.12,.247)
 const strap=solid(collar,new T.CylinderGeometry(.177,.185,.047,64),0x116557)
 strap.material.side=T.DoubleSide
 for(const y of [-.022,.022]){
  const trim=solid(collar,new T.TorusGeometry(y>0?.177:.185,.0035,8,64),0x08483e)
  trim.rotation.x=PI/2;trim.position.y=y
 }
 const ring=solid(collar,new T.TorusGeometry(.014,.0038,10,24),0xf1bf6c,42)
 ring.position.set(0,-.021,.198)
 const tag=group(collar,0,-.032,.207)
 oval(tag,0xeeb152,0,-.029,0,.033,.033,.006,48)
 oval(tag,0xffce76,0,-.029,.004,.027,.027,.004,30)
 const head=group(neck,0,.247,.12)
 coat(oval(head,gold,0,0,0,.181,.173,.196,5,v=>{
 v.x*=1-.06*v.y-.08*Math.max(0,-v.y)
 v.y-=.07*v.z*v.z
 v.z-=.085*Math.exp(-((Math.abs(v.x)-.44)**2+v.y*v.y)/.052)*Math.max(0,v.z)
 }),12400,.018,[0,-.45,-1],.002,v=>{
  const socket=Math.exp(-(((Math.abs(v.x)-.078)/.049)**2+((v.y-.013)/.038)**2))*ease(v.z/.13)
  const bridge=Math.exp(-((v.x/.042)**2))*ease(v.z/.17)
  return new T.Color(1+bridge*.19,1+bridge*.25,1+bridge*.3).multiplyScalar(1-socket*.82)
 })
 const ears=[],eyes=[]
 for(const s of [-1,1]){
 const ear=group(head,s*.144,.094,-.028)
 ears.push(ear)
 coat(oval(ear,honey,s*.042,-.118,.008,.048,.16,.095,5,v=>{
 v.x+=s*(.18*v.y-.34*v.y*v.y);v.z+=.26*v.y*v.y;v.z*=1+.26*v.y;v.x+=s*.1*sin(6*v.z+v.y*4)
 }),4100,.038,[0,-1,-.12],.0026)
 const eye=group(head,s*.078,.012,.152)
 eyes.push(eye);eye.rotation.y=s*.32;eye.rotation.z=s*.17;eye.scale.x=.90
 oval(eye,0x482516,0,0,0,.046,.035,.018)
 oval(eye,0x1e1310,0,0,.006,.037,.029,.019,65)
 oval(eye,0x824019,-s*.003,-.001,.014,.027,.026,.014,50)
 oval(eye,0x110e0e,-s*.004,.002,.02,.022,.022,.012,85)
 oval(eye,0xe9f6ff,-.009,.012,.032,.006,.003,.002,40)
 oval(eye,0xffedd8,.012,-.007,.031,.0025,.0025,.002)
 coat(oval(head,0xd99b50,s*.089,.049,.132,.055,.021,.024),440,.011,[s,-.1,-.4],.0017)
 }
 // Muzzle, black lip line, nose leather, lower jaw and tongue
 oval(head,dark,0,-.103,.175,.101,.042,.092)
 coat(oval(head,0xefba74,0,-.038,.182,.092,.067,.115),2100,.011,[0,-.4,-1],.002)
 for(const s of [-1,1]){
 coat(oval(head,cream,s*.039,-.068,.228,.062,.061,.079),1350,.009,[s,-1,0],.0016)
 for(let i=0;i<5;i++)oval(head,0x9e6f49,s*(.041+.01*i),-.066-.009*(i%2),.298-.002*i*i,.002,.002,.002)
 }
 oval(head,0x241d1c,0,-.028,.302,.058,.04,.036,45,v=>{v.x*=1+.32*v.y})
 for(const s of [-1,1])oval(head,0x0b0808,s*.029,-.028,.33,.013,.009,.008)
 const jaw=group(head,0,-.093,.108)
 oval(jaw,cream,0,-.033,.085,.081,.032,.092)
 oval(jaw,dark,0,-.014,.09,.084,.028,.096)
 const tongue=group(jaw,0,.008,.138)
 oval(tongue,0xd86e79,0,-.004,.055,.041,.013,.07,17,v=>{v.y-=Math.max(0,v.z)**2*2.1+.19*Math.exp(-55*v.x*v.x)})
 oval(tongue,0xbd556b,0,.009,.04,.0018,.0015,.052)
 const tail=[]
 let bone=group(body,0,.092,-.35)
 for(let i=0;i<7;i++){
 bone=group(bone,0,0,i?-.069:0);tail.push(bone)
 const r=.047-.0029*i
 coat(oval(bone,i<4?gold:cream,0,-.009,-.039,r,r*1.3,.072),700,.055,[0,-.65,-1],.0036)
 }
 const legs=[]
 for(const front of [true,false])for(const s of [-1,1]){
 const upper=link(root,gold,front?.075:.095,.243,.3,2100)
 const lower=link(root,front?0xf4c68d:gold,front?.05:.056,.217,.14,1600)
 const paw=group(root)
 coat(oval(paw,cream,0,.002,.015,.057,.044,.075),480,.012)
 for(let i=-1;i<=1;i++){
 oval(paw,cream,.031*i,-.009,.063-.01*i*i,.024,.033,.037)
 oval(paw,0x765746,.031*i,-.021,.093-.01*i*i,.008,.009,.012)
 }
 oval(paw,0x503930,0,-.038,.009,.032,.006,.033)
 legs.push({s,front,upper,lower,paw})
 }
 const gait=createGait(legs)
 const mouth=group(head,0,-.143,.312)
 let tailPhase=0,lastTime=0,attention=0,nextLook=0,aim=0,blinkAt=2
 function pose(t,a,u,run,jump,carry,yaw,look,state={}){
 const {scratch=0,side=1,zone='head',bark=0,whine=0,speechOpen=0,ar=false}=state
 const dt=clamp(t-lastTime,0,.12);lastTime=t
 const active=name=>a===name?ease(u/.46)*ease((3-u)/.45):0
 const rest=state.rest||0, sleep=state.sleep||0
 const down=Math.max(rest,active('Down')),bow=active('Bow'),wave=active('Paw'),pet=active('Pet')
 const {tracks,phase,drive,trot}=gait(t,root,run,ar)
 const idle=(1-run)*(1-scratch)*(a?0:1)*(1-sleep)
 if(t>nextLook){aim=(rand()-.5)*.8;nextLook=t+1.1+rand()*3.8}
 attention+=(aim-attention)*(1-Math.exp(-dt*6))
 if(t>blinkAt+.16)blinkAt=t+1.7+rand()*4
 const sniff=(state.sniff||0)+idle*(1-rest)*ease((sin(t*.68+.28*sin(.93*t))-.73)/.27)
 const breathe=sin(t*2.9+.4*sin(t*.74))
 const wag=scratch+.63*pet+.48*bark+.55*run
 tailPhase+=dt*(4.6+wag*5.4+1.3*sin(t*1.2))
 const sway=drive*.018*sin(phase)+.01*idle*sin(t*1.47)
 const bob=-drive*(.012+.018*trot)*cos(phase*2)+.005*breathe
 const chin=zone==='chest'?scratch:0
 const rub=scratch*side
 const low=.274*down,angle=.43*bow-.16*wave+.04*sniff-.042*bark
 body.position.set(sway+.03*rub,.498+bob-low-.115*bow-.042*wave-.024*drive-.018*scratch,.012*sniff+.015*bark)
 body.rotation.set(angle+.027*drive*sin(phase*2),.046*drive*sin(phase+.8),-1.75*sway-.06*rub)
 tag.rotation.z=.14*sin(phase)*drive+.035*breathe
 tag.rotation.x=-.18+.09*sin(phase*2)*drive
 neck.rotation.x=sniff*.93-.54*bow-.1*down+1.42*sleep+.055*drive*sin(phase*2-.85)-.12*scratch-.15*bark-.07*whine
 head.rotation.order='YXZ'
 head.rotation.y=-.82*sin(yaw)*(1-run)+attention*idle+.06*sin(t*1.56)+look-.23*rub+.07*sin(phase)*drive
 head.rotation.z=.04*sin(t*1.92)+pet*.17*sin(u*4)-rub*(.32+.035*sin(t*15))+.19*whine+.13*idle*sin(1.1*t)*sin(.64*t)
 head.rotation.x=-1.28*sleep-angle*.45+.095+.028*breathe-.13*pet+.08*run+sniff*(.19+.045*sin(t*14))-.23*chin-.12*bark-.09*whine-.07*speechOpen
 head.rotation.y*=1-.9*sleep-.78*sniff
 head.rotation.z*=1-.8*sleep-.6*sniff
 jaw.rotation.x=.26+.049*sin(t*10)+carry*.32+.43*bark-.17*whine+.32*speechOpen-.16*sniff-.09*scratch
 jaw.rotation.x*=1-.94*sleep
 tongue.visible=sleep<.35&&carry<.3&&bark<.21&&speechOpen<.15&&whine<.34&&sniff<.72
 tongue.rotation.x=.12+.078*sin(t*10)+.1*drive*sin(phase*2)
 ears.forEach((e,i)=>{
  const s=i?1:-1
  e.rotation.z=s*(.13+.06*sin(t*3+i)+jump*.6+drive*.18*sin(phase*2-.8)+.13*bark)+rub*.16
  e.rotation.x=drive*(.24+.15*sin(phase*2-.5))+.17*whine+.075*scratch*sin(t*14+i)
 })
 const blink=Math.max(0,1-Math.abs(t-blinkAt)/.13)
 eyes.forEach(e=>e.scale.y=.86-.81*Math.max(sleep,blink,.92*scratch,.5*pet))
 tail.forEach((b,i)=>{
 const wave=tailPhase-i*.41
 b.rotation.y=(i?.115:.5)*sin(wave)*(.68+.55*wag)*(1-.83*sleep)
 b.rotation.x=i?.088*sin(wave*.5):.16+.22*run+.15*sin(t*2.4)+.19*scratch-.19*whine-.52*down
 })
 legs.forEach(({s,front,upper,lower,paw},i)=>{
 const sign=front?1:-1,high=front&&s===-1?wave:0
 const hip=new V(s*.109,-.014,sign*.246).applyQuaternion(body.quaternion).add(body.position)
 const foot=tracks[i].neutral.clone().lerp(tracks[i].pos,run)
 const kick=!front&&s===side?scratch*(.5+.5*sin(t*18)):0
 foot.y+=.044+high*.42+jump*.17+kick*.086
 foot.z+=high*.25+(front?.34*(down+bow):.17*down)+sign*.09*jump+kick*.065
 const delta=foot.clone().sub(hip),dist=delta.length()
 const flex=Math.sqrt(Math.max(.0003,.232**2-(dist/2)**2))
 const knee=hip.clone().lerp(foot,.51).addScaledVector(new V(0,-delta.z,delta.y).normalize(),sign*flex)
 knee.y=Math.max(.058,knee.y)
 knee.x+=s*down*(front?.03:.067)
 for(const [joint,start,end] of [[upper,hip,knee],[lower,knee,foot]]){
 joint.position.copy(start)
 joint.quaternion.setFromUnitVectors(new V(0,-1,0),end.clone().sub(start).normalize())
 joint.scale.y=start.distanceTo(end)/(joint===upper?.243:.217)
 }
 paw.position.copy(foot);paw.rotation.x=-1.36*high+.4*jump+tracks[i].pos.y*2.5
 })
 }
 return {root,pose,mouth,legs,head,body,collar,lights}
}
