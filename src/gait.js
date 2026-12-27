import {Vector3,MathUtils} from 'three'
const up=new Vector3(0,1,0)
const clamp=MathUtils.clamp
// Convert last frame's contacts into the new body frame. A foot in stance
// remains fixed against the ground, including on the inside of a turn.
export function createGait(legs){
 const tracks=legs.map(({s,front})=>({
  neutral:new Vector3(s*.113,0,front?.26:-.26),
  offset: (s>0?.5:0)+(front?.25:0)
 }))
 let prev, cycle=0, drive=0
 return function update(t,root,amount,ar=false){
  const yaw=root.rotation.y,scale=root.scale.x
  const dt=t-(prev?.t??t)
  const active=amount>.005
  const reset=!prev||dt<=0||dt>.5||!active
  const angle=reset?0:Math.atan2(Math.sin(yaw-prev.yaw),Math.cos(yaw-prev.yaw))
  const shift=reset?new Vector3():root.position.clone().sub(prev.pos).applyAxisAngle(up,-yaw).divideScalar(scale)
  shift.y=0
  if(ar)shift.z+=dt*amount*.85
  prev={t,pos:root.position.clone(),yaw}
  const speed=(shift.length()+.23*Math.abs(angle))/Math.max(dt,.001)
  const trot=MathUtils.smoothstep(speed,1.15,2.1)
  const freq=clamp(speed/(.56+.35*trot),1.28,3.55)
  if(reset){cycle=0;drive=0}
  else {cycle+=freq*dt;drive+=(Math.min(1,speed*2.9)-drive)*(1-Math.exp(-dt*14))}
  const stance=.64-.16*trot
  for(const f of tracks){
   const phase=(cycle+f.offset+(f.offset % .5)*trot)%1
   const foot=f.pos??=f.neutral.clone()
   if(reset){foot.copy(f.neutral);f.swing=false;continue}
   foot.applyAxisAngle(up,-angle).sub(shift)
   const travel=shift.clone().add(f.neutral).sub(f.neutral.clone().applyAxisAngle(up,-angle))
   if(phase>=stance){
    if(!f.swing){f.origin=foot.clone();f.swing=true}
    const progress=(phase-stance)/(1-stance)
    const target=travel.multiplyScalar(stance/(2*freq*dt)).clampLength(0,.2).add(f.neutral)
    foot.lerpVectors(f.origin,target,MathUtils.smoothstep(progress,0,1))
    foot.y=(.074+.046*trot)*Math.sin(Math.PI*progress)**1.45
   }else {f.swing=false;foot.y=0}
   // Limit extension during a pivot or sudden reversal.
   const delta=foot.clone().sub(f.neutral)
   if(delta.length()>.24)foot.copy(f.neutral).add(delta.setLength(.24))
  }
  return {tracks,phase:cycle*Math.PI*2,drive:drive*amount,trot}
 }
}
