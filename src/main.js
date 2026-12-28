import {sounds,puppy,talk} from './voice.js'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import {createIcons,MessageCircleMore,MapPin,Settings,Scan,ChevronDown,X} from 'lucide'
import {environment,play,moving,attention,toggleFetch} from './scene'

const $=q=>document.querySelector(q), modal=$('dialog'),section=$('section'),video=$('video')
const locations=['Lakeside','Sunny Beach','Autumn Park','Alpine Meadow']
let place=0,live=false,timer,photo,voice=localStorage.voice==='true'
function say(message,mood='Happy',icon=0){
 clearTimeout(timer)
 $('#bubble').innerHTML=message+(icon!==null?' <img alt="" src="./i'+icon+'.webp">':'')
 $('#mood').textContent=mood
 if(mood!=='Happy')timer=setTimeout(()=>say(live?'Right here!':'Let’s play!'),5200)
}
say('Scratch my ears?')
$('#bubble').hidden=localStorage.captions==='false'
function show(title,body){
 section.innerHTML='<h2>'+title+'</h2>'+body
 modal.showModal()
}
$('.close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
function button(parent,title,fn,css=''){
 const b=document.createElement('button');b.className=css;b.innerHTML=title;b.onclick=fn;$(parent).append(b);return b
}
$('#profile').onclick=()=>{
 show('Milo','<span class="portrait"></span><p style="text-align:center">Golden Retriever · '+$('#mood').textContent+'</p><p>Rub my ears, chest or back with your finger. Drag the scenery to look around me. Pinch or scroll to zoom. Tap Talk to hear my thoughts. Turn on Fetch, then tap the ball or flick it to aim. When I bring it back, throw it again! Tap End fetch when you’re finished.</p>')
 button('section','Give Milo a treat',()=>{modal.close();act('Treat')},'primary')
}
$('#settings').onclick=()=>{
 show('Settings','<label>Puppy sounds<input type="checkbox" id="sounds"></label><label>Thought captions<input type="checkbox" id="captions"></label><label>Read thoughts aloud<input type="checkbox" id="voice"></label><p>Camera and motion are used only during AR Walk. Snapshots stay on this device.</p>')
 $('#sounds').checked=sounds()
 $('#sounds').onchange=e=>{if(sounds(e.target.checked))puppy('bark')}
 $('#captions').checked=!$('#bubble').hidden
 $('#captions').onchange=e=>{localStorage.captions=e.target.checked;$('#bubble').hidden=!e.target.checked}
 $('#voice').checked=voice;$('#voice').disabled=!window.speechSynthesis
 $('#voice').onchange=e=>{localStorage.voice=voice=e.target.checked;if(voice)talk('Hi! I’m Milo!');else window.speechSynthesis.cancel()}
}
$('#place').onclick=()=>{
 show('Choose a place','')
 locations.forEach((name,i)=>{
 const b=button('section',name+(!live&&place===i?' ✓':''),()=>{place=i;stopCamera();modal.close();say(['Let’s play!','Beach day!','I love leaves!','Fresh air!'][i])},'location')
 b.style.backgroundImage='linear-gradient(90deg,#0007,transparent),url(./'+i+'.webp)'
 })
}
const lines={Walk:['Let’s go!','Exploring',3],Pet:['I love you!','Loved'],Fetch:['Watch me!','Playful',1],Treat:['Yum!','Delighted',2],Paw:['High five!','Proud',3],Jump:['Wheee!','Excited',null],Down:['So comfy!','Relaxed'],Bow:['Your turn!','Playful',1],Bark:['Woof woof!','Excited',3],Whimper:['Stay with me?','Hopeful',0]}
const thoughts=['Hi! I’m Milo!','Can we play fetch?','Scratch my ears!','I love you!','Got any treats?','Let’s go for a walk!']
let thought=0,lastHeart=-Infinity,lastSound=-Infinity

function heartAt(x,y){
 const heart=new Image();heart.src='./i0.webp'
 heart.style='position:fixed;pointer-events:none;width:26px;opacity:0;left:'+(x-13)+'px;top:'+(y-18)+'px'
 document.body.append(heart)
 heart.animate([{opacity:1},{transform:'translate('+(Math.random()-.5)*95+'px,-105px) rotate(20deg)',opacity:0}],{duration:1000}).onfinish=()=>heart.remove()
}
function act(name){
 attention()
 $('#tricks').hidden=true
 if(name==='Fetch')return toggleFetch()
 if(name==='Talk'){
  const message=thoughts[thought++%thoughts.length]
  say(message,'Chatty',0)
  if(!talk(message))puppy('bark')
  return
 }
 if(!['Whimper','Bark'].includes(name))play(name)
 say(...lines[name])
 if(name==='Bark'||name==='Whimper')puppy(name==='Bark'?'bark':'whine')
 else if(!voice||!talk(lines[name][0]))puppy(['Jump','Fetch','Bow'].includes(name)?'bark':'pant')
 if(name==='Pet')for(let i=0;i<4;i++)setTimeout(()=>heartAt(innerWidth*.5,innerHeight*.46),i*130)
}
addEventListener('pet',()=>act('Pet'))
addEventListener('scratch',({detail:{first,x,y,zone}})=>{
 const now=performance.now()
 attention()
 if(first||now-lastSound>3000){
  say(({head:'Right there!',chest:'Chin rubs!',back:'That feels good!'})[zone],'Loved',0)
  if(now-lastSound>1700){puppy('pant');lastSound=now}
 }
 if(now-lastHeart>220){heartAt(x,y);lastHeart=now}
})
const activities={
 Bow:['Play with me?','Playful',1],Walk:['Let’s explore!','Exploring',3],
 Sniff:['What’s that smell?','Curious',null],Rest:['Nap time…','Resting',null],
 Paw:['High five?','Hopeful',3]
}
addEventListener('activity',({detail:name})=>{
 say(...activities[name])
 if(name==='Rest'||name==='Walk')clearTimeout(timer)
 if(name==='Paw')puppy('whine')
 if(name==='Rest')puppy('pant')
 if(name==='Bow'&&Math.random()<.35)puppy('bark')
})
;['Pet','Fetch','Treat','Tricks','Talk','Snapshot'].forEach((a,i)=>{
 const art=a==='Talk'?'<span class="talk-icon"><i data-lucide="message-circle-more"></i></span>':'<img draggable="false" alt="" src="./i'+(i===5?4:i)+'.webp">'
 const control=button('nav',art+'<span>'+a+'</span>',()=>{
 if(a==='Tricks')$('#tricks').hidden=!$('#tricks').hidden
 else if(a==='Snapshot')snap()
 else act(a)
 })
 if(a==='Fetch'){
  control.setAttribute('aria-pressed','false')
  addEventListener('fetchmode',({detail})=>{
   const on=detail!=='off'
   control.setAttribute('aria-pressed',String(on))
   control.classList.toggle('selected',on)
   control.lastElementChild.textContent=on?'End fetch':'Fetch'
   if(detail==='chase'){say('On it!','Chasing',1);puppy('bark')}
   if(detail==='ready'){say('Tap or flick it!','Ready',1);clearTimeout(timer)}
   if(!on)say('Good game!')
  })
 }
})
createIcons({icons:{MapPin,Settings,Scan,ChevronDown,X,MessageCircleMore}})
for(const a of ['Paw','Jump','Down','Bow','Walk','Bark','Whimper'])button('#tricks',a,()=>act(a))
function snap(){
 const c=$('canvas'),out=document.createElement('canvas'),ctx=out.getContext('2d')
 out.width=c.width;out.height=c.height
 if(live&&video.videoWidth){
 const s=Math.max(c.width/video.videoWidth,c.height/video.videoHeight)
 const w=s*video.videoWidth,h=s*video.videoHeight
 ctx.drawImage(video,(c.width-w)/2,(c.height-h)/2,w,h)
 }
 ctx.drawImage(c,0,0)
 if(photo)URL.revokeObjectURL(photo)
 out.toBlob(blob=>{
 if(!blob)return show('Snapshot unavailable','Please try again.')
 photo=URL.createObjectURL(blob)
 show('Snapshot','<img alt="Milo snapshot" src="'+photo+'">')
 const file=new File([blob],'Milo.jpg',{type:blob.type})
 if(navigator.canShare?.({files:[file]})){
 button('section','Share or save image',async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')download()}},'primary')
 section.insertAdjacentHTML('beforeend','<p>On iPhone, choose Save Image in the share sheet to add it to Photos.</p>')
 }
 function download(){const a=document.createElement('a');a.href=photo;a.download='Milo.jpg';a.click()}
 button('section','Download photo',download,'primary')
 },'image/jpeg',.95)
}
let last=0,turn=0,hits=0
function motion(e){
 const a=e.acceleration||e.accelerationIncludingGravity
 if(!a)return
 const force=Math.abs(Math.hypot(a.x,a.y,a.z)-(e.acceleration?0:9.81))
 turn=.85*turn+.15*(e.rotationRate?.beta||0)/45
 const now=performance.now()
 if(force>1.4&&now-last>265){
 hits=now-last<1050?hits+1:1;last=now
 if(hits>=2)moving(turn)
 }
}
function stopCamera(){
 live=false;removeEventListener('devicemotion',motion)
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
 document.body.classList.remove('live')
 $('#walk span').textContent='AR Walk';$('#place span').textContent=locations[place]
 environment(place,false);play('');say('Let’s play!')
}
addEventListener('pagehide',stopCamera)
$('#walk').onclick=()=>{
 if(live)return stopCamera()
 show('AR Walk','<p>Point the camera at a clear path. Milo trots ahead as you walk or tap the ground.</p><p>This camera overlay estimates steps and turns. It can’t detect obstacles. Stay aware of your surroundings.</p>')
 button('section','Start walk',async e=>{
 e.currentTarget.disabled=true
 try{
 const sensor=window.DeviceMotionEvent?.requestPermission?.().catch(()=> 'denied')
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
 if(!modal.open){stream.getTracks().forEach(t=>t.stop());return}
 video.srcObject=stream;await video.play()
 const permission=await sensor
 if(!modal.open)return stopCamera()
 live=true;modal.close();document.body.classList.add('live')
 environment(place,true);play('');$('#walk span').textContent='End walk';$('#place span').textContent='Camera'
 if(permission!=='denied')addEventListener('devicemotion',motion)
 say('Tap my path!','Ready',3)
 stream.getVideoTracks()[0].onended=stopCamera
 }catch{
 stopCamera()
 if(modal.open)show('Camera unavailable','<p>Open this page directly in Safari or Chrome over HTTPS. Allow camera access in your browser settings and try again.</p>')
 }
 },'primary')
}
