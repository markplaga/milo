import * as T from 'three'
import {GroundedSkybox} from 'three/addons/objects/GroundedSkybox.js'

// Fraction across each equirectangular photograph, followed by lighting at the site.
const sites=[
 {view:.66,sun:[-4,6,-3],key:1.85,sky:1.42,tint:0xfff0d2,bounce:0xb4966c},
 {view:.74,sun:[4,7,2],key:2.6,sky:1.72,tint:0xfff4dd,bounce:0xffdcb3},
 {view:.62,sun:[-2,4,-5],key:2.9,sky:1.45,tint:0xffdfa3,bounce:0xc7a553},
 {view:.46,sun:[5,7,-4],key:2.5,sky:1.64,tint:0xffefce,bounce:0xb4af84}
]
export function createLandscape(world,cam,loader,lights){
 const height=.78
 const sky=new GroundedSkybox(null,height,16,144)
 sky.position.set(0,height-.29,-1.09)
 sky.renderOrder=-10
 const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShadowMaterial({opacity:.45,color:0x131112}))
 floor.rotation.x=-Math.PI/2
 floor.position.set(0,-.29,-1.09)
 floor.receiveShadow=true
 floor.renderOrder=-1
 world.add(sky,floor)
 const {sun,hemi,rim,fill}=lights
 let current,texture,preview,followX=0,followZ=0,arc=0,range=1.15
 function change(index,live){
  sky.visible=floor.visible=!live
  followX=followZ=arc=0
  const site=sites[index]
  hemi.groundColor.set(live?0xc5bcb0:site.bounce)
  hemi.intensity=live?1.85:site.sky
  sun.color.set(live?0xfff8ed:site.tint)
  sun.intensity=live?1.45:site.key
  sun.position.copy(sun.target.position).add(new T.Vector3(...(live?[-3,5,4]:site.sun)))
  rim.intensity=live?.7:.52;fill.intensity=.35
  floor.material.opacity=index===0?.39:.56
  if(live||current===index)return
  current=index
  sky.rotation.y=(site.view-.25)*Math.PI*2
  preview?.dispose()
  preview=loader.load('./preview'+index+'.webp')
  preview.colorSpace=T.SRGBColorSpace
  sky.material.map=preview
  sky.material.needsUpdate=true
  texture?.dispose()
  texture=loader.load('./pano'+index+'.webp',map=>{
   if(texture!==map){map.dispose();return}
   map.colorSpace=T.SRGBColorSpace
   map.anisotropy=4
   sky.material.map=map
   preview.dispose()
  })
 }
 function follow(dt,live,pan,x,z,travel,zoom,tilt){
  if(live){
   cam.position.set(0,0,0);cam.rotation.set(0,0,0)
   return 0
  }
  const smooth=1-Math.exp(-dt*8)
  followX+=(x-followX)*smooth
  followZ+=(travel-followZ)*smooth
  // Bound the tracking error even on a dropped frame or a long sideways throw.
  const gap=Math.hypot(x-followX,travel-followZ)
  const slack=Math.min(.13,cam.aspect*.064)
  if(gap>slack){
   followX=x+(followX-x)*slack/gap
   followZ=travel+(followZ-travel)*slack/gap
  }
  // Ease into a side view along each leg of the walk, with the dog still in frame.
  arc+=((T.MathUtils.clamp(-x*.95+travel*.45,-.62,.62))-arc)*(1-Math.exp(-dt*3.5))
  const azimuth=arc-pan-.68
  const distance=1.09+(z-1.09-travel)+Math.hypot(travel,x)*.29+zoom
  range+=(distance-range)*smooth
  const elevation=.30+tilt
  cam.position.set(followX+range*Math.sin(azimuth),elevation-.29,-1.09-followZ+range*Math.cos(azimuth))
  cam.rotation.set(-Math.atan2(elevation-.235,range),azimuth,0,'YXZ')
  return azimuth
 }
 change(0,false)
 return {change,follow}
}
