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
