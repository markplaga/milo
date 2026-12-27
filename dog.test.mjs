import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {createDog} from './src/dog.js'
const scene=new Scene()
const {root,pose,legs,mouth}=createDog(scene)
let hairs=0
root.traverse(part=>{
 if(part.isMesh && part.material.vertexColors) hairs+=part.geometry.attributes.position.count/3
})
assert(hairs>50000)
const tip=()=>mouth.getWorldPosition(new Vector3())
pose(0,'',0,0,0,0,0,0)
const front=tip()
root.rotation.y=Math.PI
assert(front.z>0 && tip().z<0)
for(const trick of ['Paw','Jump','Walk','Down','Bow','Fetch','Pet','Treat']){
 for(let i=0;i<90;i++){
 const t=i/30
 pose(t,trick,t,['Walk','Fetch'].includes(trick)?1:0,trick==='Jump'?1:0,0,0,0)
 root.updateMatrixWorld()
 assert(Number.isFinite(tip().length()))
 for(const {paw,upper,lower} of legs){
 assert(paw.position.y>=.04)
 assert(upper.scale.y>0&&lower.scale.y>0)
 }
 if(trick==='Paw'&&i===30)assert(legs[0].paw.position.y>.4)
 }
}
console.log('Passed 720 animation samples with',hairs,'fur tufts')
// A planted foot should not slide while the body advances.
import {createGait} from './src/gait.js'
import {Group} from 'three'
const walk=createGait(legs),frame=new Group()
let fixed=0,raised=0,last
for(let i=0;i<180;i++){
 frame.position.z=i*.025
 const {tracks}=walk(i/30,frame,1)
 const p=tracks[0].pos.clone().add(frame.position)
 if(last&&p.y===0&&last.y===0){
  assert(Math.abs(p.z-last.z)<1e-5)
  fixed++
 }
 if(p.y>.045)raised++
 last=p
}
assert(fixed>65&&raised>15)
console.log('Validated foot contact and swing',fixed,raised)
