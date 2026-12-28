// Use elapsed play time, so a hidden tab or an open menu cannot skip a nap.
export const durations={Walk:6,Fetch:5,Treat:2,Jump:1.35,Rest:13,Sniff:4.6}
export const duration=name=>durations[name]??3
export function createRoutine(random=Math.random){
 let queue=['Bow','Walk','Sniff','Rest'],pause=.48
 return {
  interrupt(){pause=1.45},
  next(dt){
   pause-=dt
   if(pause>0)return ''
   if(!queue.length){
    queue=random()<.5?['Walk','Sniff','Paw','Rest','Bow']:['Sniff','Bow','Walk','Rest','Paw']
   }
   pause=.35+random()*.65
   return queue.shift()
  }
 }
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function behavior(name,u){
 if(name==='Rest'){
  const remaining=durations.Rest-u
  return {
   rest:smooth(u/1.15)*smooth(remaining/1.12),
   sleep:smooth((u-2)/1.5)*smooth((remaining-1.55)/1.15),
   sniff:0
  }
 }
 if(name==='Sniff'){
  const sniff=smooth(u/.85)*smooth((durations.Sniff-u)/.8)
  return {sniff,rest:sniff*.37,sleep:0}
 }
 return {rest:0,sleep:0,sniff:0}
}
