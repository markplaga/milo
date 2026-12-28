import * as T from 'three'

const clamp=T.MathUtils.clamp
export function aim(dx,dy,w,h,previous=0,rand=Math.random){
 const tap=Math.hypot(dx,dy)<12
 const force=tap?.2+rand()*.74:clamp(Math.hypot(dx,dy)/Math.min(h*.45,w*.75),0,1)
 const angle=tap?(previous>=0?-1:1)*(.22+.7*rand()):clamp(Math.atan2(dx,Math.max(-dy,30)),-1.18,1.18)
 return {angle,force}
}

export function createBall(world,cam,canvas,launch){
 const ball=new T.Mesh(new T.SphereGeometry(1,40,28),new T.MeshPhongMaterial({color:0xbee633,shininess:6}))
 const seam=[]
 for(let i=0;i<96;i++){
  const t=i*Math.PI/48
  const y=.73*Math.cos(2*t),r=Math.sqrt(1-y*y)
  seam.push(new T.Vector3(r*Math.cos(t),y,r*Math.sin(t)))
 }
 ball.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(seam,true),100,.057,6,true),new T.MeshLambertMaterial({color:0xffffed})))
 ball.visible=false;world.add(ball)
 let active=false,trip=null,hand=null,previous=0
 const notify=detail=>window.dispatchEvent(new CustomEvent('fetchmode',{detail}))
 const home=()=>({x:innerWidth*.77,y:Math.min(innerHeight*.7,innerHeight-document.querySelector('nav').offsetHeight-74)})
 const inHand=({x,y})=>new T.Vector3((x-innerWidth/2)/innerHeight*.39,(innerHeight/2-y)/innerHeight*.39,-.39).applyMatrix4(cam.matrixWorld)
 function reset(on){
  active=on;hand=trip=null
  ball.visible=on
  notify(on?'ready':'off')
 }
 function grab(e){
  if(!active||trip||!e.isPrimary)return false
  const {x,y}=home()
  if(Math.hypot(e.clientX-x,e.clientY-y)>Math.max(46,innerHeight*.065))return false
  hand={id:e.pointerId,x,y,startX:e.clientX,startY:e.clientY}
  canvas.setPointerCapture(e.pointerId)
  return true
 }
 function move(e){
  if(hand?.id!==e.pointerId)return false
  hand.x=e.clientX;hand.y=e.clientY
  return true
 }
 function release(e,view,live){
  if(!move(e))return false
  const {angle,force}=aim(hand.x-hand.startX,hand.y-hand.startY,innerWidth,innerHeight,previous)
  previous=angle
  const distance=(live?.50:.66)+force*(live?.46:.66)
  const bearing=(live?angle*Math.min(.6,cam.aspect*.68):angle)-view
  trip={from:inHand(hand),dx:Math.sin(bearing),dz:Math.cos(bearing),distance,force}
  hand=null
  launch()
  notify('chase')
  return true
 }
 function draw(u,target,base,scale,live){
  if(!active)return
  const radius=scale*.082,held=T.MathUtils.clamp(10/innerHeight,.014,.031)
  if(!trip){
   ball.position.copy(inHand(hand||home()))
   ball.scale.setScalar(held)
   ball.rotation.set(.33,.51,-.48)
   ball.castShadow=false
   return
  }
  const {from,dx,dz,distance,force}=trip
  const flight=clamp(u/1.8,0,1)
  const end=new T.Vector3(dx*(distance+.61*scale),base+radius,-(live?1.24:1.09)-dz*(distance+.61*scale))
  const bounce=flight<.69?Math.sin(Math.PI*flight/.69):.22*Math.sin(Math.PI*(flight-.69)/.31)
  ball.position.lerpVectors(from,end,flight)
  ball.position.y+=bounce*(.26+force*.23)
  ball.position.lerp(target,T.MathUtils.smoothstep(u,2.02,2.24))
  const drop=T.MathUtils.smoothstep(u,4.45,4.96)
  ball.position.lerp(inHand(home()),drop)
  ball.position.y+=.105*Math.sin(Math.PI*drop)
  ball.scale.setScalar(T.MathUtils.lerp(held,radius,Math.min(1,flight*4)*(1-drop)))
  ball.rotation.z=.24+flight*4*Math.PI
  ball.castShadow=flight>.25&&drop<.2
 }
 return {get active(){return active},get trip(){return trip},reset,grab,move,release,draw,cancel(){hand=null}}
}
