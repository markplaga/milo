// Audio is unlocked by a real interaction, as required by mobile Safari.
let context, source, speech, serial=0, cue='', onset=0, rate=1
const clips={}
let enabled=localStorage.puppySounds!=='false'
export function sounds(value){
 if(value!==undefined){
  enabled=value;localStorage.puppySounds=value
  if(!value)quiet()
 }
 return enabled
}
function unlock(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 if(!context){
  context=new Audio()
  for(const name of ['bark','whine','pant']){
   clips[name]=fetch('./'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data)).catch(()=>null)
  }
 }
 if(context.state!=='running')context.resume().catch(()=>{})
}
for(const event of ['pointerdown','pointerup','keydown'])addEventListener(event,unlock,true)
export function quiet(){
 serial++;cue=''
 if(source){source.stop();source=null}
 if(speech){speech=null;window.speechSynthesis?.cancel()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()})
export async function puppy(name){
 quiet()
 if(!enabled||document.hidden||!context)return
 const version=serial
 const buffer=await clips[name]
 if(!buffer||serial!==version)return
 source=context.createBufferSource()
 source.buffer=buffer
 rate=source.playbackRate.value=.94+Math.random()*.12
 source.connect(context.destination)
 onset=context.currentTime;cue=name
 source.start()
}
export function talk(line){
 quiet()
 if(!window.speechSynthesis)return false
 const word=new SpeechSynthesisUtterance(line)
 word.lang='en-US';word.pitch=1.32;word.rate=1.06
 speech=word
 word.onstart=()=>{if(speech===word)cue='talk'}
 word.onend=word.onerror=()=>{if(speech===word){cue='';speech=null}}
 speechSynthesis.speak(word)
 return true
}
export function expression(t){
 const age=((context?.currentTime||0)-onset)*rate
 const pulse=(center,span)=>Math.exp(-(((age-center)/span)**2))
 const bark=cue==='bark'?pulse(.15,.093)+pulse(.68,.098):0
 const whine=cue==='whine'?pulse(.46,.39)+.45*pulse(1,.34):0
 const speechOpen=cue==='talk'?.5+.29*Math.sin(t*22)+.18*Math.sin(t*37):0
 return {bark,whine,speechOpen}
}
