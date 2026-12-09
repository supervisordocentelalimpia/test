/* CEVAZ LA LIMPIA — AMERICAN LANDMARKS / HERITAGE QUEST
 * Three exhibits, photo-tile swap puzzle, shared digits, chronological archive lock.
 * A-Frame 1.7.1, PeerJS 1.5.5. Anonymous rooms, consent-based voice and telemetry.
 */
(function(){
"use strict";
const $=id=>document.getElementById(id),scene=$("scene"),world=$("world"),rig=$("rig"),head=$("head"),left=$("left"),right=$("right");
const T=AFRAME.THREE,N="#10059f",NAVY="#18254a",R="#d40032",B="#3080e3",W="#fffdf7",G="#d6b66e",I="#f4eddb",STONE="#e4dfcf",GREEN="#16764c";
const palette=[B,R,"#8a5cb9","#208f77","#b36f26","#5268b7"];
const p=(x,y,z)=>[x,y,z].join(" ");
let staticBuild=false,batchReady=false;const staticParts=[],batchedMeshes=[],layoutElements=[];
const perf={frames:0,sum:0,fps:0,calls:0,triangles:0,sourceMeshes:0,batches:0,quality:"auto",level:1,slow:0,fast:0};
function staticPart(e){if(staticBuild)staticParts.push(e);return e}
function layoutTag(g,w,h,value){g._layout={w,h};g._caption=value;layoutElements.push(g);return g}
function layoutAudit(){const seen=new Map(),issues=[];for(const e of layoutElements){if(!e.isConnected||!e._caption||!isVisibleHit(e))continue;const list=seen.get(e.parentElement)||[];list.push(e);seen.set(e.parentElement,list)}
 for(const list of seen.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j],p=a.object3D.position,q=b.object3D.position,A=a._layout,B=b._layout;if(Math.abs(p.z-q.z)>.19||Math.abs(a.object3D.quaternion.dot(b.object3D.quaternion))<.999)continue;const x=(A.w+B.w)/2-Math.abs(p.x-q.x),y=(A.h+B.h)/2-Math.abs(p.y-q.y);if(x>.035&&y>.035)issues.push({a:a._caption||"panel",b:b._caption||"panel",overlap:[+x.toFixed(3),+y.toFixed(3)]})}return issues}
function batchStatic(){if(batchReady)return;batchReady=true;if(qaMode&&new URLSearchParams(location.search).get("batch")==="0")return;
 world.object3D.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(world.object3D.matrixWorld).invert(),groups=new Map(),v=new T.Vector3(),n=new T.Vector3(),m=new T.Matrix4(),nm=new T.Matrix3();
 for(const e of staticParts){const mesh=e.getObject3D("mesh"),g=mesh?.geometry,mat=mesh?.material;if(!mesh?.isMesh||!g?.attributes.position||!g.attributes.normal||!mat?.isMeshStandardMaterial||mat.map||mat.transparent||!mat.color||!isVisibleHit(e))continue;
  const c=mesh.getWorldPosition(v);const key=[Math.floor(c.x/9),Math.floor(c.z/9),mat.roughness,mat.metalness,mat.side].join(":");const entry=groups.get(key)||{items:[],mat};entry.items.push(mesh);groups.set(key,entry)}
 for(const {items,mat} of groups.values()){if(items.length<2)continue;let count=0;for(const mesh of items){const g=mesh.geometry;count+=g.index?g.index.count:g.attributes.position.count}const pos=new Float32Array(count*3),norm=new Float32Array(count*3),colors=new Float32Array(count*3);let o=0;
  for(const mesh of items){m.multiplyMatrices(inv,mesh.matrixWorld);nm.getNormalMatrix(m);const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,C=mesh.material.color,idx=g.index,len=idx?idx.count:P.count;
   for(let k=0;k<len;k++){const i=idx?idx.getX(k):k;v.fromBufferAttribute(P,i).applyMatrix4(m);n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();pos[o]=v.x;pos[o+1]=v.y;pos[o+2]=v.z;norm[o]=n.x;norm[o+1]=n.y;norm[o+2]=n.z;colors[o]=C.r;colors[o+1]=C.g;colors[o+2]=C.b;o+=3}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(norm,3));g.setAttribute("color",new T.BufferAttribute(colors,3));g.computeBoundingSphere();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:mat.roughness,metalness:mat.metalness,side:mat.side});const batch=new T.Mesh(g,material);batch.name="heritage-static-sector";world.object3D.add(batch);batchedMeshes.push(batch);
  for(const mesh of items){mesh.visible=false;mesh.layers.set(31)}perf.sourceMeshes+=items.length;perf.batches++;
 }
 scene.setAttribute("data-static-meshes",String(perf.sourceMeshes));scene.setAttribute("data-static-batches",String(perf.batches));}
function applyQuality(level){if(perf.level===level)return;perf.level=level;try{scene.renderer?.xr?.setFoveation?.(level?.65:1)}catch(e){}if(mirrorMesh)mirrorMesh.userData.maxDistance=level?8:4.5}
function samplePerformance(dt){if(document.hidden&&!xrSession()||!Number.isFinite(dt)||dt<=0||dt>1000)return;perf.frames++;perf.sum+=dt;if(perf.sum<2000)return;
 perf.fps=Math.round(perf.frames*1000/perf.sum);perf.calls=scene.renderer?.info.render.calls||0;perf.triangles=scene.renderer?.info.render.triangles||0;perf.frames=perf.sum=0;
 const e=$("performance-status");if(e)e.textContent=perf.fps+" FPS (sample) · "+perf.calls+" draws · "+(perf.quality==="auto"?(perf.level?"standard":"light"):perf.quality);if(at(-9,9,5))textPanel(frameLabel,perf.fps+" FPS | "+perf.calls+" DRAW CALLS");
 if(xrSession()&&perf.quality==="auto"){const target=xrSession().frameRate||72;perf.slow=perf.fps<target*.83?perf.slow+1:0;perf.fast=perf.fps>target*.98?perf.fast+1:0;if(perf.slow>=2)applyQuality(0);if(perf.fast>=5)applyQuality(1)}
}
let mask=0,unlocked=false,escaped=false,roomNet=null,slot=0,players=0,netMessage="Joining room...",waveUntil=0,code="",started=false;
const qaMode=new URLSearchParams(location.search).get("qa")==="1";
let roster=[],spawned=false,roomReady=false,gazeMode=false,handWalk=false,handWalkSince=0,carriedByDesktop=false;
const avatars=[{name:"Atlas",color:"#2257a0",skin:"#b77a52",hair:"#2a2630"},{name:"Liberty",color:"#bf2445",skin:"#e8bd91",hair:"#663d26"},{name:"Scout",color:"#24816e",skin:"#84543d",hair:"#201d24"},{name:"Nova",color:"#8555b4",skin:"#e4ae85",hair:"#352a27"},{name:"Pioneer",color:"#bf782f",skin:"#9d694d",hair:"#38241c"},{name:"Eagle",color:"#46799a",skin:"#d6a57b",hair:"#624634"}];
const telemetry=(event,detail={})=>{try{window.HeritageTelemetry?.record(event,{room:roomNet?.room||new URLSearchParams(location.search).get("room")||"cevaz-ll-heritage",explorer:slot,device:xrSession()?"VR":"Desktop",connected:players,...detail})}catch(e){}};
let musicOn=true,audioCtx=null,musicTimer=null,scoreIndex=0,voiceOn=true;
const legacyVoices=[{id:"emma",name:"Emma",label:"Classic US female",kind:"legacy"},{id:"alex",name:"Alex",label:"Classic US male",kind:"legacy"},{id:"jordan",name:"Jordan",label:"Classic US male",kind:"legacy"}];
let narrators=[...legacyVoices],neuralVoices=[],savedVoice="",voiceChoiceMade=false,voiceManifestStatus="Checking neural voices...";
const legacyCues=new Set(["test","liberty","washington","lincoln","complete"]);
const voiceLines={
 test:"Welcome, explorers. Your audio is working. Let's discover American history!",
 liberty:"Look at the torch, the crown, and the tablet. Rebuild the photograph to earn your digit.",
 washington:"This monument honors the first president of the United States. Notice its tall, four-sided shape.",
 lincoln:"In 1963, Martin Luther King Jr. gave his historic I Have a Dream speech at the Lincoln Memorial.",
 complete:"Congratulations, explorers! Mission complete. You escaped the museum together!",
 welcome:"Welcome to Heritage Quest. Visit the three galleries and solve each challenge. Remember the year and the digit you collect. Press A on your right controller to travel to your next objective.",
 collected:"Excellent! Your team has collected another digit. Check your explorer guide and choose your next challenge.",
 archive:"All three digits are collected. Compare the dedication dates. Enter the digits from the oldest monument to the newest, then select Enter.",
 unlocked:"The archive is open. Follow the green marker to the reward room."
};
let narrator=0,narrationActive=false,voiceVolume=.9,activeSource=null,activeAudio=null,voiceRun=0;
const buffers=new Map(),loading=new Map(),voicePanels=[],audioPanels=[];
try{savedVoice=localStorage.getItem("heritage-voice-v3")||""}catch(e){}

const avatarMap=new Map(),badgePanels=[],nearControls=[],statuses=[],audioButtons=[],musicButtons=[],doorParts=[],answerPanels=[],digitBoards=[];
let guideUI=null,guideEnabled=true,lastMessage="",messageUntil=0,guideSignature="",wristForcedUntil=0,suppressClickUntil=0,grabState=null,trophyHold=null,activePanner=null;
let moveMode=0,movePhase=0,stepClock=0,comfortMode=false,snapReady=true,localVelocity=new T.Vector3();
const keysDown=new Set(),challengeClock=[0,0,0],challengeElapsed=[0,0,0],challengeLimit=[120,75,90],voiceControls=[];
const POS=[[-13,0,90],[0,-13,0],[13,0,-90]], plaza=[0,3.7], keypad=[-3.15,15.22], exitSpot=[0,19.5];
const MAP_LIMIT=31,trainingSpot=[6,-4.2],mirrorSpot=[-7.6,-3.5];let trainingStep=0,trainingSkipped=false,practiceHold=null,practiceSelected=false,localAvatar=null,localAvatarSlot=0,audioAuthorized=false;
function spot(i,x,z){const a=POS[i],r=a[2]*Math.PI/180;return [a[0]+x*Math.cos(r)+z*Math.sin(r),a[1]-x*Math.sin(r)+z*Math.cos(r)]}
function localSpot(i,pos){const a=POS[i],r=-a[2]*Math.PI/180,x=pos.x-a[0],z=pos.z-a[1];return [x*Math.cos(r)+z*Math.sin(r),-x*Math.sin(r)+z*Math.cos(r)]}
function galleryIndex(pos){return POS.findIndex((a,i)=>{const [x,z]=localSpot(i,pos);return z< -1.1&&z> -11.0&&Math.abs(x)<5.0})}
const NEAR=2.35;
function el(tag,a={},par=world){const e=document.createElement(tag);Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v));par.appendChild(e);return e}
function group(x,y,z,par=world,rot="0 0 0"){return el("a-entity",{position:p(x,y,z),rotation:rot},par)}
function box(x,y,z,w,h,d,color,par=world,rot="0 0 0"){return staticPart(el("a-box",{position:p(x,y,z),width:w,height:h,depth:d,color,rotation:rot,material:"roughness:0.88;metalness:0"},par))}
function plane(x,y,z,w,h,color,par=world,rot="0 0 0"){return el("a-plane",{position:p(x,y,z),rotation:rot,width:w,height:h,material:"shader:flat;color:"+color},par)}
function cyl(x,y,z,r,h,color,par=world,top=r,segments=12,rot="0 0 0"){return staticPart(el("a-entity",{position:p(x,y,z),rotation:rot,geometry:{primitive:"cylinder",radius:r,radiusTop:top,height:h,segmentsRadial:segments},material:{color,roughness:.8}},par))}
function cone(x,y,z,r1,r2,h,color,par=world,segments=12,rot="0 0 0"){return staticPart(el("a-entity",{position:p(x,y,z),rotation:rot,geometry:{primitive:"cone",radiusBottom:r1,radiusTop:r2,height:h,segmentsRadial:segments},material:{color,roughness:.82}},par))}
function ball(x,y,z,r,color,par=world,scale="1 1 1"){return staticPart(el("a-sphere",{position:p(x,y,z),radius:r,color,scale,segmentsWidth:12,segmentsHeight:8},par))}
function txt(x,y,z,w,value,color=W,par=world,wrap=36,align="center",rot="0 0 0"){
 return el("a-text",{position:p(x,y,z),rotation:rot,width:w,value,align,color,wrapCount:wrap,baseline:"center",font:"mozillavr",side:"front"},par)
}
function set(t,value){if(t._paint){t._paint(String(value));return}t.setAttribute("value",value)}
// Canvas text fits both the width and height: no clipping or overlapping the next panel.
function fittedText(x,y,z,w,h,value,color,par,wrap=32){
 const e=group(x,y,z,par),c=document.createElement("canvas"),ratio=w/h;
 c.width=Math.min(1024,Math.max(192,Math.round(w*220)));c.height=Math.max(80,Math.min(512,Math.round(c.width/ratio)));
 const ctx=c.getContext("2d"),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.FrontSide});
 e.setObject3D("mesh",new T.Mesh(new T.PlaneGeometry(w,h),mat));
 let prior=null;
 e._paint=text=>{if(text===prior)return;prior=text;const W=c.width,H=c.height,pad=Math.max(7,W*.035);
  ctx.clearRect(0,0,W,H);let font=Math.min(H*.73,Math.max(23,W/Math.max(1,Math.min(wrap,text.length||1)))*1.42),rows=[];
  function lines(){let out=[];for(const block of text.split("\n")){let line="";for(const word of block.split(/\s+/)){let next=line?line+" "+word:word;if(ctx.measureText(next).width>W-2*pad&&line){out.push(line);line=word}else line=next}out.push(line)}return out}
  while(font>10){ctx.font="600 "+font+"px Arial, sans-serif";rows=lines();if(rows.length*font*1.16<=H-pad&&rows.every(r=>ctx.measureText(r).width<=W-2*pad))break;font-=1}
  ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="600 "+font+"px Arial, sans-serif";
  rows.forEach((r,i)=>ctx.fillText(r,W/2,H/2+(i-(rows.length-1)/2)*font*1.16,W-pad*2));tex.needsUpdate=true;
 };
 e._paint(String(value));return e;
}
function label(x,y,z,w,h,value,par=world,bg=NAVY,fg=W,wrap=32){
 const g=layoutTag(group(x,y,z,par),w,h,value);plane(0,0,0,w,h,bg,g);g.label=fittedText(0,0,.025,w*.96,h*.94,value,fg,g,wrap);return g
}
function visible(e,v){
 e.setAttribute("visible",!!v);e.object3D.visible=!!v;
 // Remove hidden hit targets from every raycaster, including descendants.
 for(const node of [e,...e.querySelectorAll("[data-interactive]")]){if(node.hasAttribute("data-interactive")){let ok=true;for(let a=node.object3D;a;a=a.parent)if(!a.visible){ok=false;break}node.classList.toggle("hit",ok)}}
}
function click(e,fn){
 e.setAttribute("data-interactive","true");e.classList.add("hit");let last=0;
 e.addEventListener("click",ev=>{const now=performance.now();if((!roomReady&&!qaMode)||grabState||now<suppressClickUntil||now-last<180)return;last=now;for(let obj=e.object3D;obj;obj=obj.parent){if(!obj.visible)return}wakeAudio();fn(ev)});
 return e;
}
function button(x,y,z,w,h,value,fn,par=world,bg=B,wrap=22){
 bg=bg===B?"#2257a0":bg===R?"#bd1035":bg===GREEN?"#146443":bg;
 const g=layoutTag(group(x,y,z,par),w,h,value);box(0,0,-.035,w+.025,h+.025,.07,NAVY,g);
 const face=plane(0,0,.025,w,h,bg,g);g.face=face;
 g.label=fittedText(0,0,.05,w*.94,h*.92,value,W,g,wrap);
 const tint=()=>face.setAttribute("material","color",bg);
 face.addEventListener("mouseenter",()=>face.setAttribute("material","color","#273591"));
 face.addEventListener("mouseleave",tint);
 click(face,()=>{sfx("tap");fn()});return g;
}
function textPanel(e,s){e._caption=String(s);set(e.label,s)}
function info(s){$("message").textContent=s;lastMessage=s;messageUntil=Date.now()+6500;guideSignature="";for(const panel of statuses)textPanel(panel,s)}
function tone(freq,dur,delay=0,vol=.06,type="sine"){
 if(!audioCtx||audioCtx.state!=="running")return;
 const o=audioCtx.createOscillator(),g=audioCtx.createGain(),start=audioCtx.currentTime+delay;
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),start+.025);g.gain.exponentialRampToValueAtTime(.0001,start+dur);
 o.connect(g);g.connect(audioCtx.destination);o.onended=()=>{o.disconnect();g.disconnect()};o.start(start);o.stop(start+dur+.03)
}
function sfx(kind){if(!audioCtx)return;
 if(kind==="good"){[523.25,659.25,783.99].forEach((f,i)=>tone(f,.28,i*.09,.095,"triangle"))}
 else if(kind==="bad"){tone(196,.2,0,.075,"triangle");tone(146.83,.25,.1,.07,"triangle")}
 else if(kind==="win"){[392,523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.5,i*.15,.105,"triangle"))}
 else if(kind==="travel"){tone(330,.15,0,.055);tone(495,.15,.07,.04)}
 else tone(580,.11,0,.045,"triangle");
}
// Original lo-fi-inspired 72 BPM instrumental: Rhodes-like chords, bass and soft drums.
const chords=[[130.81,164.81,196,246.94],[110,130.81,164.81,196],[87.31,110,130.81,164.81],[98,123.47,146.83,174.61]];
let musicNoise=null;
function drum(delay,vol,kick){if(!audioCtx||audioCtx.state!=="running")return;const t=audioCtx.currentTime+delay,g=audioCtx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+(kick?.22:.095));g.connect(audioCtx.destination);
 if(kick){const o=audioCtx.createOscillator();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(40,t+.16);o.connect(g);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.24)}
 else{if(!musicNoise){musicNoise=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.13),audioCtx.sampleRate);const a=musicNoise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)}const o=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter();f.type="lowpass";f.frequency.value=1350;o.buffer=musicNoise;o.connect(f);f.connect(g);o.onended=()=>{o.disconnect();f.disconnect();g.disconnect()};o.start(t)}
}
function musicStep(){if(!started||!musicOn||narrationActive||!audioCtx||audioCtx.state!=="running"||document.hidden&&!scene.is("vr-mode"))return;
 const c=chords[scoreIndex++%chords.length],vol=unlocked?.021:.013,beat=60/72;
 c.forEach((f,i)=>tone(f,2.9,i*.025,vol,"triangle"));
 for(let j=0;j<4;j++){if(j===0||j===2){drum(j*beat,.027,true);tone(c[0]/2,.48,j*beat,.021,"sine")}else drum(j*beat,.012,false);drum((j+.54)*beat,.004,false)}
 tone(c[2]*2,.55,beat*1.5,.008,"sine");tone(c[1]*2,.35,beat*3.2,.009,"sine")
}
function audioStatus(message){
 const dom=$("audio-status");if(dom)dom.textContent=message;
 const short=$("audio-state");if(short)short.textContent=message;
 for(const e of audioPanels)textPanel(e,message);
}
function wakeAudio(){
 if(!audioCtx){try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();audioCtx.addEventListener("statechange",()=>{if(audioCtx.state==="suspended"||audioCtx.state==="interrupted")audioStatus("Audio paused. Tap TEST SOUND to resume.")})}catch(e){return Promise.resolve(false)}}
 const resumed=audioCtx.state==="running"?Promise.resolve():audioCtx.resume();
 if(!musicTimer){musicTimer=setInterval(musicStep,3333)}
 return Promise.resolve(resumed).then(()=>audioCtx.state==="running").catch(()=>false);
}
function musicToggle(){wakeAudio();musicOn=!musicOn;$("music").textContent=musicOn?"Lo-fi: on":"Lo-fi: off";musicButtons.forEach(b=>textPanel(b,musicOn?"MUSIC ON":"MUSIC OFF"));if(musicOn)musicStep()}
function voiceFile(id,cue){return new URL("audio/"+id+"-"+cue+".mp3?v=2.1",location.href).href}
function getBuffer(id,cue){
 const key=id+":"+cue;if(buffers.has(key))return Promise.resolve(buffers.get(key));if(loading.has(key))return loading.get(key);
 const promise=fetch(voiceFile(id,cue),{cache:"force-cache"}).then(r=>{if(!r.ok)throw Error("Audio HTTP "+r.status);return r.arrayBuffer()}).then(a=>{if(!audioCtx)throw Error("No Web Audio");return audioCtx.decodeAudioData(a)}).then(b=>{buffers.set(key,b);while(buffers.size>18)buffers.delete(buffers.keys().next().value);return b}).finally(()=>loading.delete(key));
 loading.set(key,promise);return promise;
}
function prefetch(){
 if(!audioCtx)return;const v=narrators[narrator];if(!v||v.kind==="device")return;
 for(const cue of ["test","liberty","washington","lincoln"])getBuffer(v.id,cue).catch(()=>{});
}
function stopNarration(){
 voiceRun++;narrationActive=false;if(activePanner){try{activePanner.disconnect()}catch(e){}activePanner=null}
 if(activeSource){try{activeSource.stop()}catch(e){}activeSource=null}
 if(activeAudio){activeAudio.pause();activeAudio=null}
 if("speechSynthesis" in window)try{speechSynthesis.cancel()}catch(e){}
}
function finishVoice(run,message){if(run!==voiceRun)return;narrationActive=false;try{activeSource?.disconnect();activePanner?.disconnect()}catch(e){}activeSource=null;activeAudio=null;activePanner=null;audioStatus(message)}
function usVoices(){
 try{return (window.speechSynthesis?.getVoices()||[]).filter(v=>/^en[-_]us$/i.test(v.lang)).sort((a,b)=>Number(/Google US English/i.test(b.name))-Number(/Google US English/i.test(a.name))||a.name.localeCompare(b.name))}catch(e){return []}
}
function populateVoiceMenus(){
 for(const id of ["narrator","narrator-small"]){
  const select=$(id);if(!select)continue;select.replaceChildren();
  for(const [kind,heading] of [["device","Device voices (US English)"],["neural","Neural US recordings"],["legacy","Classic backup voices"]]){
   const g=document.createElement("optgroup");g.label=heading;
   narrators.forEach((v,i)=>{if(v.kind===kind){const o=document.createElement("option");o.value=String(i);o.textContent=v.name+" | "+v.label;g.appendChild(o)}});
   if(g.children.length)select.appendChild(g);
  }
  select.value=String(narrator);
 }
 const meta=$("voice-pool-status");
 if(meta)meta.textContent=(usVoices().some(v=>/Google US English/i.test(v.name))?"Google US English available. ":"Google US English is shown only if installed on this device. ")+voiceManifestStatus;
}
function chooseVoice(i,preview=false,manual=true){
 narrator=((Number(i)||0)%narrators.length+narrators.length)%narrators.length;
 stopNarration();const v=narrators[narrator];if(!v)return;
 if(manual){voiceChoiceMade=true;savedVoice=v.id;try{localStorage.setItem("heritage-voice-v3",savedVoice)}catch(e){}}
 for(const id of ["narrator","narrator-small"])if($(id))$(id).value=String(narrator);
 for(const b of voicePanels)textPanel(b,"VOICE: "+v.name.toUpperCase().slice(0,25));
 audioStatus(v.name+" selected | American English");
 if(preview)playVoice("test");else if(audioCtx)prefetch();
}
function refreshVoices(){
 const old=narrators[narrator],device=usVoices().map(v=>({id:"device:"+v.voiceURI,name:v.name,label:"Browser US voice",kind:"device",voice:v}));
 narrators=[...device,...neuralVoices,...legacyVoices];
 let target=narrators.findIndex(v=>v.id===savedVoice);
 if(target<0&&voiceChoiceMade&&old)target=narrators.findIndex(v=>v.id===old.id);
 if(target<0)target=narrators.findIndex(v=>v.kind==="device"&&/Google US English/i.test(v.name));
 if(target<0)target=narrators.findIndex(v=>v.id==="heart");
 if(target<0)target=narrators.findIndex(v=>v.kind==="device");
 if(target<0)target=narrators.findIndex(v=>v.kind==="neural");
 if(target<0)target=0;
 narrator=target;populateVoiceMenus();
 const v=narrators[narrator];
 for(const b of voicePanels)textPanel(b,"VOICE: "+v.name.toUpperCase().slice(0,25));
 if(!narrationActive)audioStatus(v.name+" selected | American English");
 if(audioCtx)prefetch();
}
function initVoicePool(){
 refreshVoices();
 if(window.speechSynthesis)window.speechSynthesis.addEventListener("voiceschanged",refreshVoices);
 fetch(new URL("audio/neural-voices.json?v=3.0",location.href),{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Neural pack not published");return r.json()}).then(m=>{
  if(m.language!=="en-US"||!Array.isArray(m.voices))throw Error("Invalid voice manifest");
  neuralVoices=m.voices.filter(v=>/^(heart|bella|michael|fenrir)$/.test(v.id)).map(v=>({id:v.id,name:v.name,label:v.label,kind:"neural"}));
  voiceManifestStatus=neuralVoices.length+" neural US narrators ready.";refreshVoices();
 }).catch(()=>{voiceManifestStatus="Neural voice pack not available yet; device and classic voices remain usable.";populateVoiceMenus()});
}
function browserSpeak(cue,run,v,onFail){
 if(run!==voiceRun)return false;
 const available=usVoices(),voice=v?.voice||available[0];if(!voice)return false;
 try{
  const u=new SpeechSynthesisUtterance(voiceLines[cue]);u.voice=voice;u.lang="en-US";u.rate=.94;u.volume=voiceVolume;
  let didStart=false,settled=false;
  const fail=()=>{if(settled||run!==voiceRun)return;settled=true;clearTimeout(watchdog);onFail()};
  const watchdog=setTimeout(()=>{if(!didStart&&!settled&&run===voiceRun){settled=true;try{window.speechSynthesis.cancel()}catch(e){}onFail()}},3200);
  u.onstart=()=>{if(run!==voiceRun)return;didStart=true;clearTimeout(watchdog);audioStatus("Playing "+voice.name)};
  u.onend=()=>{if(settled)return;settled=true;clearTimeout(watchdog);finishVoice(run,"Narration finished | "+voice.name)};
  u.onerror=fail;
  window.speechSynthesis.speak(u);return true
 }catch(e){return false}
}
function bestRecording(cue,except){
 return neuralVoices.find(v=>v.id!==except)||(legacyCues.has(cue)?legacyVoices.find(v=>v.id!==except):null);
}
async function recordedPlay(cue,run,v,allowFallback=true){
 if(run!==voiceRun)return;
 if(!v||(v.kind==="legacy"&&!legacyCues.has(cue))){
  const alt=bestRecording(cue,v?.id);
  if(alt){await recordedPlay(cue,run,alt,false);return}
  if(browserSpeak(cue,run,null,()=>finishVoice(run,"Read the on-screen instructions.")))return;
  finishVoice(run,"Read the on-screen instructions.");return;
 }
 const id=v.id,name=v.name,ready=await wakeAudio();
 if(run!==voiceRun)return;
 if(ready){
  try{
   const buffer=await getBuffer(id,cue);if(run!==voiceRun)return;
   if(audioCtx.state!=="running")throw Error("Audio context suspended");
   const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();source.buffer=buffer;gain.gain.value=voiceVolume;
   source.connect(gain);const loc=voiceLocation(cue);if(loc){activePanner=makePanner(loc);gain.connect(activePanner);activePanner.connect(audioCtx.destination);updateListener()}else gain.connect(audioCtx.destination);activeSource=source;
   source.onended=()=>finishVoice(run,"Narration finished | "+name);source.start();
   audioStatus("Playing "+name+" | "+(v.kind==="neural"?"Neural US":"US recording"));return
  }catch(e){console.warn("Museum narration Web Audio:",e)}
 }
 if(run!==voiceRun)return;
 let handled=false;
 const fallback=()=>{
  if(handled||run!==voiceRun)return;handled=true;activeAudio=null;
  const alt=allowFallback?bestRecording(cue,id):null;
  if(alt){recordedPlay(cue,run,alt,false);return}
  if(browserSpeak(cue,run,null,()=>finishVoice(run,"Audio unavailable. Read the on-screen clue.")))return;
  finishVoice(run,"Audio unavailable. Read the on-screen clue.");
 };
 try{
  const media=new Audio(voiceFile(id,cue));activeAudio=media;media.volume=voiceVolume;media.preload="auto";
  media.onended=()=>finishVoice(run,"Narration finished | "+name);media.onerror=fallback;
  await media.play();if(run!==voiceRun){media.pause();return}if(!handled)audioStatus("Playing "+name+" | American English");
 }catch(e){fallback()}
}
let lastCue="welcome";
function playVoice(cue){
 if(!voiceLines[cue])return;
 stopNarration();lastCue=cue;const run=voiceRun,v=narrators[narrator];
 if(!v)return;narrationActive=true;audioStatus("Loading "+v.name+"'s narration...");
 wakeAudio();
 if(v.kind==="device"){
  // Speak synchronously within the interaction for browser autoplay rules.
  if(!browserSpeak(cue,run,v,()=>recordedPlay(cue,run,bestRecording(cue),false)))recordedPlay(cue,run,bestRecording(cue),false);
 }else recordedPlay(cue,run,v);
}
function testSound(){wakeAudio().then(ok=>{if(ok)tone(660,.22,0,.12,"triangle")});playVoice("test");prefetch()}
function narrate(words,feedback){textPanel(feedback,words);const cue=Object.keys(voiceLines).find(k=>voiceLines[k]===words);if(cue&&voiceOn)playVoice(cue);else audioStatus("Read the on-screen clue.")}
const data=[
 {name:"Statue of Liberty",short:"LIBERTY",center:-10,year:1886,number:7,theme:"#273591",wall:"#294679",
  fact:"A gift from France. Dedicated in New York Harbor in 1886.",clue:"Look at the torch, the crown, and the tablet. Rebuild the photograph to earn your digit.",
  credit:"Photo: National Park Service | Public domain",
  photo:"assets/liberty.jpg",
  original:"https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Statueofliberty_nps.jpg/500px-Statueofliberty_nps.jpg",ratio:1900/2848,
  source:"https://commons.wikimedia.org/wiki/File:Statueofliberty_nps.jpg"},
 {name:"Washington Monument",short:"WASHINGTON",center:0,year:1885,number:4,theme:"#10059f",wall:"#263465",
  fact:"Dedicated in 1885. The obelisk honors George Washington.",
  clue:"This monument honors the first president of the United States. Notice its tall, four-sided shape.",
  credit:"Photo: Ed Brown | Public domain",
  photo:"assets/washington.jpg",original:"https://upload.wikimedia.org/wikipedia/commons/9/99/Washington_Monument.jpg",ratio:407/600,
  source:"https://commons.wikimedia.org/wiki/File:Washington_Monument.jpg"},
 {name:"Lincoln Memorial",short:"LINCOLN",center:10,year:1922,number:9,theme:"#a81739",wall:"#762d43",
  fact:"Dedicated in 1922. The memorial honors Abraham Lincoln, the 16th president.",
  clue:"In 1963, Martin Luther King Jr. gave his historic I Have a Dream speech at the Lincoln Memorial.",
  credit:"Photo: Miguel Hermoso Cuesta | CC BY-SA 4.0",
  photo:"assets/lincoln.jpg",original:"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Exterior_Lincoln_Memorial_01.jpg/960px-Exterior_Lincoln_Memorial_01.jpg",ratio:4/3,
  source:"https://commons.wikimedia.org/wiki/File:Exterior_Lincoln_Memorial_01.jpg"}
];
const stops=[];
function pad(x,z,name,kind=B,allowed=()=>true){
 const previousStatic=staticBuild;staticBuild=false;const g=group(x,.028,z);cyl(0,0,0,.48,.045,NAVY,g, .48,24);
 cyl(0,.028,0,.42,.018,kind,g,.42,24);const ring=el("a-ring",{position:"0 .045 0",rotation:"-90 0 0",radiusInner:.31,radiusOuter:.38,material:"shader:flat;color:#fffdf7;side:double"},g);
 const hit=plane(0,.053,0,.86,.86,kind,g,"-90 0 0");hit.setAttribute("material",{shader:"flat",color:kind,transparent:true,opacity:0.001,depthWrite:false});
 const floorText=label(0,.068,.76,1.22,.29,name,g,NAVY,W,15);floorText.setAttribute("rotation","-90 0 0");
 click(hit,()=>{if(allowed())travel(x,z);else info("The archive is still locked.")});
 stops.push({x,z,name,allowed});staticBuild=previousStatic;return g;
}
function worldPos(e){return e.object3D.getWorldPosition(new T.Vector3())}
function voiceLocation(cue){let i=["liberty","washington","lincoln"].indexOf(cue);if(i<0)return null;const [x,z]=spot(i,0,-6.15);return [x,1.9,z]}
function makePanner(loc){const pan=audioCtx.createPanner();pan.panningModel="HRTF";pan.distanceModel="inverse";pan.refDistance=2.1;pan.rolloffFactor=.55;pan.maxDistance=30;pan.positionX.value=loc[0];pan.positionY.value=loc[1];pan.positionZ.value=loc[2];return pan}
function updateListener(){if(!audioCtx||audioCtx.state!=="running")return;const l=audioCtx.listener,h=worldPos(head),q=head.object3D.getWorldQuaternion(new T.Quaternion()),front=new T.Vector3(0,0,-1).applyQuaternion(q),up=new T.Vector3(0,1,0).applyQuaternion(q);
 if(l.positionX){l.positionX.value=h.x;l.positionY.value=h.y;l.positionZ.value=h.z;l.forwardX.value=front.x;l.forwardY.value=front.y;l.forwardZ.value=front.z;l.upX.value=up.x;l.upY.value=up.y;l.upZ.value=up.z}
 else{l.setPosition(h.x,h.y,h.z);l.setOrientation(front.x,front.y,front.z,up.x,up.y,up.z)}
}
function buzz(controller,strength=.32,ms=85){try{const session=scene.renderer?.xr?.getSession(),hand=controller===left?"left":"right",input=[...(session?.inputSources||[])].find(s=>s.handedness===hand),a=input?.gamepad?.hapticActuators?.[0];if(a?.pulse)Promise.resolve(a.pulse(strength,ms)).catch(()=>{})}catch(e){}}
function bothBuzz(strength=.45,ms=120){buzz(left,strength,ms);buzz(right,strength,ms)}
function travel(x,z){
 if(!roomReady&&!qaMode)return;if(grabState)releaseTile(grabState.controller,true);if(practiceHold)finishPractice(practiceHold,true);if(trophyHold){prevHand=null;throwVelocity.set(0,0,0)}
 const camera=worldPos(head),root=worldPos(rig);
 rig.object3D.position.x+=x-camera.x;rig.object3D.position.z+=z-camera.z;moveMode=0;localVelocity.set(0,0,0);guideSignature="";sfx("travel");if(roomNet)roomNet.broadcast();
}
function at(x,z,d=4){const q=worldPos(head);return Math.hypot(q.x-x,q.z-z)<=d}
function nearExhibit(i,d=NEAR){return at(...spot(i,0,-5.95),d)}
function travelGallery(i){travel(...spot(i,0,-4.05))}
function nav(x,y,z,par=world,reverse=false){
 const g=group(x,y,z,par,reverse?"0 180 0":"0 0 0");
 const names=[["PLAZA",...plaza],["LIBERTY",...spot(0,0,-4.05)],["WASHINGTON",...spot(1,0,-4.05)],["LINCOLN",...spot(2,0,-4.05)],["ARCHIVE",...keypad]];
 names.forEach((a,i)=>button((i-2)*.99,0,0,.94,.37,a[0],()=>travel(a[1],a[2]),g,i===0?R:N,14));return g;
}
function wall(x,y,z,w,h,depth,color){return box(x,y,z,w,h,depth,color)}
// A walk-around outdoor heritage plaza: west, north, east, south.
staticBuild=true;
const ground=el("a-circle",{position:"0 -.16 0",rotation:"-90 0 0",radius:52,color:"#658b76",segments:64});
cyl(0,-.16,0,34,.25,I,world,34,80);
cyl(0,-.023,0,10.0,.046,"#e7dbc1",world,10.0,64);
for(let i=0;i<4;i++){const angle=i*Math.PI/2;const g=group(0,.004,0,world,p(0,i*90,0));box(0,.01,-10.7,4.2,.03,21.1,"#bdcce2",g);box(0,.03,-10.7,.18,.02,21.1,i===1?R:i===3?"#208f77":N,g)}
el("a-ring",{position:"0 .025 0",rotation:"-90 0 0",radiusInner:9.55,radiusOuter:9.68,material:"shader:flat;color:"+G+";side:double"},world);
// Open sky with original procedural gradient, no external skybox dependency.
const skyCanvas=document.createElement("canvas");skyCanvas.width=1024;skyCanvas.height=512;
const sk=skyCanvas.getContext("2d"),grad=sk.createLinearGradient(0,0,0,512);
grad.addColorStop(0,"#162d5e");grad.addColorStop(.36,"#4b88c1");grad.addColorStop(.52,"#e2c5a2");grad.addColorStop(.68,"#b0c6c0");grad.addColorStop(1,"#698879");sk.fillStyle=grad;sk.fillRect(0,0,1024,512);
for(let i=0;i<13;i++){const x=(i*173+81)%1024,y=145+(i*23)%71;sk.fillStyle="rgba(255,239,215,0.10)";sk.beginPath();sk.ellipse(x,y,55+(i%3)*19,8+i%5,0,0,Math.PI*2);sk.fill()}
const skyTex=new T.CanvasTexture(skyCanvas);skyTex.colorSpace=T.SRGBColorSpace;
const skyEnt=group(0,0,0);const skyMesh=new T.Mesh(new T.SphereGeometry(90,32,16),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false,depthWrite:false}));skyMesh.renderOrder=1000;skyEnt.setObject3D("mesh",skyMesh);
for(let i=0;i<20;i++){const a=i*Math.PI*2/20,x=Math.cos(a)*36,z=Math.sin(a)*36;
 const h=1.4+(i%4)*.45;cyl(x,h*.4,z,.17,h*.8,"#705442");cone(x,h+.55,z,.75,.05,2.1,"#315f58",world,7);cone(x,h+1.15,z,.58,.02,1.5,"#507d69",world,7);
}
for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;const x=Math.sin(a)*42,z=Math.cos(a)*42;box(x,1.2,z,4.5,2.4,3.7,"#a0a9b4");box(x,2.5,z,4.7,.22,3.9,"#d7cbbb")}
for(let i=0;i<3;i++){
 const [gx,gz]=spot(i,0,-.9),g=group(gx,0,gz,world,p(0,POS[i][2],0));
 const color=i===0?"#276a67":i===1?"#273591":"#a81739";
 for(const side of [-1,1]){box(side*2.85,1.8,0,.42,3.6,.55,color,g);box(side*2.85,.18,0,.68,.36,.77,G,g)}
 box(0,3.53,0,6.2,.78,.48,color,g);box(0,3.96,.04,6.26,.07,.50,G,g);
 txt(0,3.52,.28,5.8,(i===0?"WEST":i===1?"NORTH":"EAST")+"  |  "+data[i].short,W,g,24);
 const [px,pz]=spot(i,0,-4.05);pad(px,pz,"CHALLENGE "+(i+1),color);
}
for(let i=0;i<4;i++){const a=i*Math.PI/2;let x=Math.sin(a)*9.7,z=Math.cos(a)*9.7;const g=group(x,0,z);cyl(0,.09,0,.35,.18,NAVY,g);cyl(0,1.15,0,.07,2.2,NAVY,g);ball(0,2.32,0,.14,G,g)}
// The south archive remains a physical door and vault.
box(0,-.14,17,17.5,.25,6.5,I);wall(-5.2,2.3,17.15,7.0,4.6,.35,NAVY);wall(5.2,2.3,17.15,7.0,4.6,.35,NAVY);wall(0,3.8,17.15,3.45,1.8,.35,NAVY);
box(0,4.48,17.1,17.5,.17,.46,G);
staticBuild=false;
const mission=group(0,3.67,16.89,world,"0 180 0");label(0,0,.02,4.9,.48,"THE NATIONAL ARCHIVE",mission,NAVY,W,23);
// Full original square logo, aspect-preserving canvas, twin supports outside the artwork.
const brandStand=group(4.7,2.05,7.8,world,"0 180 0");
for(const x of [-1.23,1.23]){box(x,-.57,-.15,.16,2.9,.22,G,brandStand);box(x,-1.97,-.15,.56,.15,.63,NAVY,brandStand)}
box(0,0,-.12,2.56,2.50,.20,NAVY,brandStand);box(0,0,.002,2.33,2.31,.07,G,brandStand);
const brandCanvas=document.createElement("canvas");brandCanvas.width=1024;brandCanvas.height=1024;
const brandCtx=brandCanvas.getContext("2d");brandCtx.fillStyle="#fffdf7";brandCtx.fillRect(0,0,1024,1024);
const brandTex=new T.CanvasTexture(brandCanvas);brandTex.colorSpace=T.SRGBColorSpace;brandTex.minFilter=T.LinearFilter;
const brandImage=layoutTag(imagePlane(0,0,.051,2.19,2.19,brandTex,brandStand),2.19,2.19,"CEVAZ logo");brandImage.id="cevaz-logo-full";
const brandSource=new Image();brandSource.onload=()=>{const ratio=Math.min(940/brandSource.naturalWidth,940/brandSource.naturalHeight),w=brandSource.naturalWidth*ratio,h=brandSource.naturalHeight*ratio;brandCtx.fillStyle="#fffdf7";brandCtx.fillRect(0,0,1024,1024);brandCtx.drawImage(brandSource,(1024-w)/2,(1024-h)/2,w,h);brandTex.needsUpdate=true;brandImage.setAttribute("data-logo-ready","true")};brandSource.src="assets/cevaz-la-limpia.png";
label(0,-1.43,.05,2.43,.35,"CEVAZ LA LIMPIA",brandStand,NAVY,W,16);
const welcome=group(-5.60,2.0,16.88,world,"0 180 0");welcome.setAttribute("scale",".71 .71 .71");
label(0,0,0,5.4,2.5,"EXPLORE 3 LANDMARKS\nCollect 3 digits.\nOrder by year. Unlock the archive.",welcome,N,W,27);
label(0,1.56,.03,5.3,.40,"CEVAZ LA LIMPIA | AMERICAN SPACES",welcome,NAVY,G,29);
const team=group(5.25,2.12,16.85,world,"0 180 0");team.setAttribute("scale",".82 .82 .82");
label(0,0,0,5.2,2.45,"",team,NAVY);label(0,1.0,.04,4.8,.30,"TEAM STATUS",team,NAVY,G,17);
const teamPanel=label(0,.58,.055,4.8,.45,"Joining room...",team,N);
const digitPanel=label(0,-.02,.055,4.8,.5,"LIBERTY  ?    WASHINGTON  ?    LINCOLN  ?",team,NAVY,W,46);
const teamHint=label(0,-.58,.055,4.7,.55,"Talk to your teammates in English.",team,NAVY,W,36);
const mus=button(-1.5,-1.04,.06,1.5,.35,"MUSIC ON",musicToggle,team,N,16);musicButtons.push(mus);
const voiceBoard=group(0,-1.82,.04,team);
box(0,0,-.055,5.2,.94,.09,NAVY,voiceBoard);
const voiceBtn=button(-1.22,.16,.025,2.25,.35,"CHOOSE VOICE",()=>chooseVoice(narrator+1,true),voiceBoard,N,23);voicePanels.push(voiceBtn);
button(1.22,.16,.025,2.25,.35,"TEST SOUND",testSound,voiceBoard,R,22);
const audioBoard=label(0,-.24,.027,4.9,.34,"Tap TEST SOUND to activate narration.",voiceBoard,NAVY,W,49);audioPanels.push(audioBoard);

button(0,-1.04,.06,1.35,.35,"WAVE",()=>{waveUntil=Date.now()+2500;info("You waved to your team.");if(roomNet)roomNet.broadcast()},team,R,16);
button(1.5,-1.04,.06,1.5,.35,"RECONNECT",()=>roomNet&&roomNet.retry(),team,N,16);
// Gallery portals are placed at their cardinal entrances.
pad(0,0,"PLAZA",N);pad(-10.7,0,"WEST",B);pad(0,-10.7,"NORTH",B);pad(10.7,0,"EAST",R);pad(0,12.8,"SOUTH");pad(0,15.25,"ARCHIVE",R);pad(...keypad,"KEYPAD",R);pad(...trainingSpot,"TRAINING",GREEN);pad(...mirrorSpot,"MIRROR",B);pad(9,6,"CHIMES",B);pad(-22,7,"WEST GARDEN",B);pad(22,7,"EAST GARDEN",B);
// Doorway remains free of navigation strips.
// Flags and star details: original geometric artwork, not official seals.
function star(x,y,z,size,color,par){
 const sh=new T.Shape();for(let j=0;j<10;j++){let a=Math.PI/2+j*Math.PI/5,r=j%2?size*.42:size;let u=Math.cos(a)*r,v=Math.sin(a)*r;j?sh.lineTo(u,v):sh.moveTo(u,v)}sh.closePath();
 const e=group(x,y,z,par);const mesh=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshBasicMaterial({color,side:T.DoubleSide}));e.setObject3D("mesh",mesh);return e
}
let flagTexture=null;
function flag(x,y,z,par=world,rot="0 0 0"){
 if(!flagTexture){
  const c=document.createElement("canvas");c.width=570;c.height=300;const ctx=c.getContext("2d");
  for(let i=0;i<13;i++){ctx.fillStyle=i%2?W:R;ctx.fillRect(0,i*300/13,570,Math.ceil(300/13))}
  const uw=570*.4,uh=300*7/13;ctx.fillStyle=N;ctx.fillRect(0,0,uw,uh);
  ctx.fillStyle=W;
  for(let row=0;row<9;row++)for(let col=0;col<(row%2?5:6);col++){
   const xx=uw*(col+(.5+(row%2?.5:0)))/6,yy=uh*(row+.5)/9;
   ctx.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,r=j%2?3.5:7.4;const px=xx+Math.cos(a)*r,py=yy+Math.sin(a)*r;j?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fill();
  }
  flagTexture=new T.CanvasTexture(c);flagTexture.colorSpace=T.SRGBColorSpace;flagTexture.minFilter=T.LinearFilter;
 }
 const g=group(x,y,z,par,rot);box(0,0,-.03,1.98,1.08,.06,G,g);imagePlane(0,0,.015,1.9,1,flagTexture,g);return g;
}
for(const x of [-7.6,7.6]){const stand=group(x,0,15.95,world,"0 180 0");cyl(0,.09,0,.35,.18,NAVY,stand,.35,20);cyl(0,1.58,0,.055,3.05,G,stand,.055,12);ball(0,3.15,0,.095,G,stand);const f=flag(.84,2.47,0,stand);f.setAttribute("scale",".87 .87 .87")}
// Photo textures: load public-domain/CC photographs anonymously. A local vector fallback
// preserves a playable puzzle if the image host or CORS is unavailable.
const art=[],photoPlanes=[];
function drawFallback(ctx,i,w,h){
 ctx.fillStyle="#b6cee6";ctx.fillRect(0,0,w,h);ctx.fillStyle="#537764";ctx.fillRect(0,h*.83,w,h*.17);
 ctx.fillStyle="#e9e0c4";
 if(i===0){ctx.fillRect(w*.27,h*.76,w*.46,h*.13);ctx.fillRect(w*.34,h*.66,w*.32,h*.12);ctx.fillStyle="#639e8e";ctx.beginPath();ctx.moveTo(w*.29,h*.66);ctx.lineTo(w*.4,h*.36);ctx.lineTo(w*.62,h*.36);ctx.lineTo(w*.75,h*.66);ctx.fill();ctx.beginPath();ctx.arc(w*.5,h*.3,w*.105,0,Math.PI*2);ctx.fill();ctx.lineWidth=w*.075;ctx.strokeStyle="#639e8e";ctx.beginPath();ctx.moveTo(w*.58,h*.4);ctx.lineTo(w*.72,h*.12);ctx.stroke();ctx.fillStyle="#f0b83c";ctx.fillRect(w*.67,h*.045,w*.1,h*.12);ctx.fillStyle="#639e8e";for(let j=0;j<7;j++){let a=Math.PI+j*Math.PI/6;ctx.beginPath();ctx.moveTo(w*.5,h*.3);ctx.lineTo(w*.5+Math.cos(a)*w*.2,h*.3+Math.sin(a)*w*.22);ctx.lineTo(w*.5+Math.cos(a+.15)*w*.12,h*.3+Math.sin(a+.15)*w*.12);ctx.fill()}}
 else if(i===1){ctx.beginPath();ctx.moveTo(w*.34,h*.84);ctx.lineTo(w*.42,h*.18);ctx.lineTo(w*.5,h*.07);ctx.lineTo(w*.58,h*.18);ctx.lineTo(w*.66,h*.84);ctx.closePath();ctx.fill()}
 else{ctx.fillRect(w*.08,h*.76,w*.84,h*.08);ctx.fillRect(w*.14,h*.25,w*.72,h*.1);for(let j=0;j<6;j++)ctx.fillRect(w*(.15+j*.133),h*.36,w*.055,h*.39)}
 ctx.fillStyle="#18254a";ctx.fillRect(0,h*.91,w,h*.09);ctx.fillStyle=W;ctx.font=Math.round(w*.038)+"px sans-serif";ctx.textAlign="center";ctx.fillText("Illustration fallback",w/2,h*.965);
}
data.forEach((d,i)=>{const canvas=document.createElement("canvas");canvas.width=512;canvas.height=Math.round(512/d.ratio);drawFallback(canvas.getContext("2d"),i,canvas.width,canvas.height);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;art.push({canvas,texture,loaded:false,update:[]});
 function load(url,fallback){const img=new Image();img.crossOrigin="anonymous";img.onload=()=>{const a=art[i],c=a.canvas;try{c.getContext("2d").drawImage(img,0,0,c.width,c.height);a.texture.needsUpdate=true;a.loaded=true;a.update.forEach(fn=>fn());photoPlanes.filter(v=>v.i===i).forEach(v=>set(v.credit,d.credit))}catch(e){console.warn("Photo texture",e)}};img.onerror=()=>{if(fallback&&fallback!==url)load(fallback,null)};img.src=url}
 load(d.photo,d.original);
});
function imagePlane(x,y,z,w,h,texture,par){
 const e=group(x,y,z,par);const material=new T.MeshBasicMaterial({map:texture,side:T.FrontSide});e.setObject3D("mesh",new T.Mesh(new T.PlaneGeometry(w,h),material));return e;
}
function photo(x,y,z,w,h,i,par){
 box(x,y,z-.045,w+.16,h+.16,.09,G,par);box(x,y,z-.005,w+.045,h+.045,.04,NAVY,par);
 layoutTag(imagePlane(x,y,z+.024,w,h,art[i].texture,par),w,h,"historical photograph");
 let credit=label(x,y-h/2-.20,z+.06,w+.18,.25,art[i].loaded?data[i].credit:"Illustration fallback / loading photo",par,NAVY,W,35).label;photoPlanes.push({i,credit});
}
// Three separate gallery rooms, each connected to the lobby by a wide opening.
function room(d,i){
 staticBuild=true;const g=group(POS[i][0],0,POS[i][1],world,p(0,POS[i][2],0));box(0,-.13,-6,9.65,.26,9.6,I,g);
 // Open pavilions: rear exhibit wall, low side walls, columns, no roof.
 box(0,2.55,-10.73,9.65,5.1,.24,d.wall,g);
 box(-4.83,.46,-6,.24,.92,9.6,d.wall,g);box(4.83,.46,-6,.24,.92,9.6,d.wall,g);
 for(const side of [-1,1])for(const z of [-9.8,-5.4,-1.55]){box(side*4.74,2.4,z,.30,4.8,.35,"#d5c6a2",g);box(side*4.74,4.72,z,.58,.14,.58,G,g)}
 for(const side of [-1,1])box(side*4.74,4.8,-6,.35,.23,9.6,d.theme,g);
 for(let x of [-4.72,4.72]){box(x,.2,-6,.14,.4,9.5,NAVY,g);box(x,3.93,-6,.12,.08,9.5,G,g)}
 box(0,.2,-10.6,9.5,.4,.14,NAVY,g);box(0,3.93,-10.6,9.5,.09,.14,G,g);
 for(let x of [-4.5,0,4.5]){box(x,2.12,-10.53,.22,4.22,.28,"#bfab79",g);box(x,.18,-10.41,.42,.36,.47,NAVY,g)}
 box(0,.015,-6.2,8.5,.025,7.8,i===2?"#ead7cf":"#e1e7f1",g);
 // Geometric ceiling light strips. No heavy shadows or real-time reflections.
 for(let x of [-2.8,2.8]){box(x,4.78,-9.95,.23,.16,1.18,G,g);box(x,4.65,-9.45,.30,.22,.35,NAVY,g)}
 label(0,4.71,-10.46,8.2,.47,d.name.toUpperCase(),g,d.theme,W,25);
 label(0,4.10,-10.46,8.2,.45,d.fact,g,NAVY,W,48);
 const base=group(-2.22,0,-8.65,g);box(0,.3,0,2.65,.6,2.1,NAVY,base);box(0,.64,0,2.78,.12,2.22,G,base);
 label(0,.36,1.12,2.3,.33,"DEDICATED "+d.year,base,N,W,21);
 const model=group(0,.71,0,base);model.setAttribute("scale",i===1?"1.35 1.62 1.35":i===0?"1.27 1.43 1.27":"1.08 1.44 1.08");
 if(i===0){
  const bronze="#74a698",shade="#477e70",light="#93b9a5";
  // Architectural pedestal, original low-poly interpretation.
  box(0,.10,0,1.23,.2,1.15,STONE,model);box(0,.34,0,1.05,.30,.99,"#d4c8b2",model);box(0,.58,0,.90,.18,.88,STONE,model);box(0,.72,0,.72,.13,.72,"#c6bbab",model);
  const robe=group(0,.76,0,model);const profile=[[.38,0],[.36,.12],[.32,.32],[.27,.56],[.24,.82],[.18,1.02]];
  const mesh=new T.Mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),24),new T.MeshStandardMaterial({color:bronze,roughness:.73,metalness:.16}));
  robe.setObject3D("mesh",mesh);
  for(let k=0;k<11;k++){const a=k*Math.PI*2/11;const e=group(Math.sin(a)*.23,.18,Math.cos(a)*.23,robe);e.object3D.rotation.y=a;box(0,.35,.04,.035,.90,.035,k%2?shade:light,e,"0 0 "+(k%2?10:-10))}
  ball(0,1.78,0,.205,bronze,model,".9 1.13 .90");ball(0,1.71,.16,.055,shade,model,".7 1.2 1");
  box(0,1.56,0,.19,.18,.19,bronze,model);cyl(0,1.91,0,.22,.10,shade,model,.22,24);
  for(let k=0;k<7;k++){const a=(k-3)*.46;cone(Math.sin(a)*.27,1.98+Math.cos(a)*.10,0,.045,0,.27,light,model,5,p(0,0,-a*57.3))}
  // Tablet, draped left arm, raised right arm and torch.
  box(-.28,1.36,.05,.20,.60,.19,bronze,model,"-8 0 -23");box(-.28,1.27,.23,.33,.45,.075,shade,model,"0 0 -12");
  box(.24,1.54,0,.19,.64,.18,bronze,model,"0 0 -31");box(.47,1.98,0,.14,.55,.14,bronze,model,"0 0 -12");ball(.51,2.22,0,.095,bronze,model);
  cyl(.51,2.39,0,.058,.27,G,model,.08,16);cyl(.51,2.52,0,.12,.065,G,model,.12,20);cone(.51,2.65,0,.12,0,.24,"#e5aa37",model,12,"0 0 -12");
 } else if(i===1){
  // Square obelisk with stone courses, tapered shaft and pyramidion.
  for(let n=0;n<3;n++)box(0,.035+n*.07,0,1.42-n*.16,.07,1.42-n*.16,n===0?"#b9b2a4":STONE,model);
  const shaft=group(0,1.29,0,model);
  shaft.setObject3D("mesh",new T.Mesh(new T.CylinderGeometry(.27,.46,2.30,4,1),new T.MeshStandardMaterial({color:"#e1dbcf",roughness:.82})));
  shaft.object3D.rotation.y=Math.PI/4;
  const cap=group(0,2.61,0,model);cap.setObject3D("mesh",new T.Mesh(new T.ConeGeometry(.27,.34,4),new T.MeshStandardMaterial({color:"#f5f2e7",roughness:.82})));cap.object3D.rotation.y=Math.PI/4;
  for(let j=0;j<12;j++){let y=.22+j*.18,r=.46-(y-.14)/2.30*.19;const w=Math.SQRT2*r;box(0,y,0,w+.006,.008,w+.006,j===4?"#c4b9a3":"#d5ccbd",model)}
  for(let j=0;j<4;j++){const a=j*Math.PI/2;const pole=group(Math.sin(a)*.76,.06,Math.cos(a)*.76,model);cyl(0,.37,0,.016,.70,G,pole,.016,8);flag(.10,.65,0,pole,"0 0 0").setAttribute("scale",".15 .15 .15")}
 } else{
  // Neoclassical temple facade with eight fluted columns and a seated figure.
  for(let j=0;j<4;j++)box(0,.065+j*.11,0,2.78-j*.16,.11,1.98-j*.14,j%2?"#d8d0bf":STONE,model);
  box(0,1.12,-.72,2.15,1.45,.13,STONE,model);box(0,1.12,0,.14,1.45,1.45,"#e8e0d0",model);
  for(let j=0;j<8;j++){let x=(j-3.5)*.286;const c=group(x,0,.69,model);box(0,.48,0,.21,.10,.21,"#f2ebdc",c);cyl(0,1.10,0,.083,1.16,STONE,c,.077,16);box(0,1.72,0,.21,.11,.21,"#f4ecda",c);
   for(let k=0;k<6;k++){let a=k*Math.PI/3;box(Math.sin(a)*.078,1.10,Math.cos(a)*.078,.012,1.02,.012,"#bfb7a6",c)}
  }
  box(0,1.83,0,2.32,.17,1.56,STONE,model);box(0,1.98,0,2.48,.15,1.72,"#f0e7d2",model);box(0,2.10,0,2.34,.09,1.65,"#d2c7ac",model);
  const statue=group(0,.44,-.25,model);box(0,.22,-.12,.73,.44,.58,"#c4bcae",statue);box(0,.63,-.35,.68,.53,.15,STONE,statue);
  ball(0,.69,-.14,.24,"#eee7dc",statue,".85 1.25 .66");ball(0,1.03,-.12,.145,"#eee7dc",statue,".86 1.15 .86");ball(0,.97,-.018,.063,"#bfb6aa",statue,"1 .75 .72");
  for(let side of [-1,1]){box(side*.14,.45,.12,.18,.19,.40,"#e7ded1",statue);box(side*.14,.23,.29,.15,.29,.17,"#e8dfd4",statue);box(side*.14,.10,.35,.16,.09,.27,STONE,statue);box(side*.29,.62,.03,.15,.16,.40,STONE,statue);ball(side*.29,.60,.23,.075,STONE,statue)}
 }
 // Photo beside the scale model, above its caption.
 photo(2.25,2.0,-10.47,i===2?2.9:1.47,i===2?2.175:2.18,i,g);
 // Central kiosk: challenge appears only after approaching and selecting it.
 staticBuild=false;const kiosk=group(0,1.65,-6.1,g);box(0,0,-.13,3.12,2.68,.17,NAVY,kiosk);
 box(0,1.34,-.04,3.18,.10,.08,G,kiosk);
 const title=label(0,1.08,0,3.0,.36,"CHALLENGE "+(i+1)+"  |  "+(i===0?"PHOTO RESTORATION":i===1?"CIVIC KNOWLEDGE":"HISTORICAL VOICES"),kiosk,d.theme,W,34);
 const instruction=label(0,.66,.01,2.9,.43,"Select the CHALLENGE floor marker or press A.",kiosk,NAVY,W,31);
 const detail=label(0,.09,.02,2.88,.69,"Study the exhibit.\nListen to the clue.\nStart the challenge.",kiosk,NAVY,W,25);
 const start=button(0,-.48,.03,2.65,.43,"START CHALLENGE",()=>openChallenge(i),kiosk,R,24);
 const listen=button(-.74,-1.0,.04,1.30,.34,"PLAY CLUE",()=>narrate(d.clue,detail),kiosk,N,16);
 const back=button(.74,-1.0,.04,1.30,.34,"LOBBY",()=>travel(...plaza),kiosk,B,14);
 const challenge=group(0,1.68,-5.95,g);
 box(0,0,-.14,4.45,3.26,.16,NAVY,challenge);box(0,1.62,-.04,4.52,.11,.08,G,challenge);
 const award=label(-.50,1.37,.025,2.98,.40,"CHALLENGE "+(i+1),challenge,d.theme,W,22);
 const timer=label(1.48,1.37,.05,.88,.40,"--:--",challenge,N,G,5);
 const feedback=label(-.50,-1.34,.03,3.08,.36,"",challenge,NAVY,W,33);
 const close=button(1.57,-1.34,.05,.92,.34,"BACK",()=>closeChallenge(i),challenge,N,13);
 badgePanels.push({award,feedback,instruction,start,detail,challenge,kiosk,listen,close,back,timer});
 nearControls.push({d,i,instruction,start});
 // A large collectible-number display remains available when the challenge closes.
 const reward=group(3.45,1.76,-6.65,g);reward.setAttribute("scale","1.15 1.15 1.15");
 box(0,0,-.075,1.40,1.94,.15,G,reward);
 plane(0,0,.012,1.30,1.84,NAVY,reward);
 const flagTitle=label(0,.71,.024,1.25,.24,"YOUR TEAM DIGIT",reward,N,W,18);
 const digit=layoutTag(fittedText(0,.09,.045,1.16,.83,"?",G,reward,2),1.16,.83,"collectible digit");
 const year=label(0,-.52,.023,1.25,.28,"DEDICATED "+d.year,reward,NAVY,W,17);
 const rewardState=label(0,-.79,.025,1.24,.23,"LOCKED",reward,R,W,13);
 digitBoards.push({digit,rewardState,flagTitle});

 visible(challenge,false);
 pad(...spot(i,-2.4,-6.75),"MODEL",B);pad(...spot(i,2.9,-7.1),"PHOTO",B);pad(...spot(i,0,-1.95),"ENTRANCE",R);
 // Navigation strip faces the gallery entrance; teleport buttons supplement floor markers.
 // No menu floating above the challenge; travel via world markers or the wrist.
}
data.forEach(room);
function openChallenge(i){
 if(!nearExhibit(i)){info("Move to the CHALLENGE marker.");return}
 guideSignature="";
 const b=badgePanels[i];visible(b.kiosk,false);visible(b.challenge,true);if(!(mask&(1<<i))&&!challengeClock[i]){challengeClock[i]=performance.now();telemetry("challenge_start",{gallery:data[i].short})}
 if(mask&(1<<i))textPanel(b.feedback,"Team collected digit "+data[i].number+" | Dedicated "+data[i].year);
 else textPanel(b.feedback,i===0?"Hold a tile. Drag. Release to swap.":i===1?"Identify the president.":"Listen. Identify the speech.");
 info(i===0?"Hold, drag and release. Match six pieces.":i===1?"Identify the president, then restore three seals.":"Play or read the clue. Rebuild the speech title.");
}
function closeChallenge(i){if(i===0&&grabState)releaseTile(grabState.controller,true);visible(badgePanels[i].challenge,false);visible(badgePanels[i].kiosk,true);guideSignature=""}
// A genuine 2-column x 3-row picture puzzle. Each tile has its own UV crop.
// Use the same source photo on the reference wall and the canvas tiles.
const pg=badgePanels[0].challenge, order=[4,0,3,5,1,2], tiles=[],textures=[],tileSizeW=.56,tileSizeH=.56;
let selected=-1,revision={clock:0,author:""},puzzleAuthor=Math.random().toString(36).slice(2,11),remoteHeld=new Map();
label(0,1.00,.055,4.1,.25,"RESTORE THE PHOTOGRAPH",pg,NAVY,W,27);
label(-1.31,.69,.06,1.45,.21,"Hold. Drag. Release.",pg,NAVY,W,18);
const refH=1.33,refW=refH*data[0].ratio;
box(-1.31,-.12,.02,refW+.09,refH+.09,.04,G,pg);
layoutTag(imagePlane(-1.31,-.12,.06,refW,refH,art[0].texture,pg),refW,refH,"reference photograph");
label(-1.31,-1.025,.055,1.32,.20,"REFERENCE",pg,NAVY,W,17);
function cropTiles(){
 const c=art[0].canvas;
 for(let k=0;k<6;k++){
  const tc=textures[k].image;const sx=(k%2)*c.width/2,sy=Math.floor(k/2)*c.height/3;
  tc.getContext("2d").drawImage(c,sx,sy,c.width/2,c.height/3,0,0,tc.width,tc.height);textures[k].needsUpdate=true;
 }
}
for(let k=0;k<6;k++){let c=document.createElement("canvas");c.width=c.height=256;let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;textures.push(t)}
cropTiles();art[0].update.push(cropTiles);
for(let i=0;i<6;i++){
 const x=.22+(i%2)*.61,y=.60-Math.floor(i/2)*.61;
 const g=group(x,y,.09,pg);const bg=box(0,0,-.028,tileSizeW+.045,tileSizeH+.045,.04,G,g);
 const im=imagePlane(0,0,.025,tileSizeW,tileSizeH,textures[order[i]],g);tiles.push({im,bg,x,y});im.setAttribute("data-tile",String(i));
 click(im,()=>{if(!scene.is("vr-mode"))chooseTile(i)});
}
function renderTiles(){tiles.forEach((t,i)=>{const mesh=t.im.getObject3D("mesh");if(mesh.material.map!==textures[order[i]])mesh.material.map=textures[order[i]];mesh.visible=!(grabState&&grabState.from===i);t.bg.setAttribute("color",(selected===i||grabState?.from===i)?"#3080e3":order[i]===i?"#16805f":G)})}
function localPuzzle(){return {order:[...order],clock:revision.clock,author:revision.author,hold:grabState?{piece:order[grabState.from],x:grabState.x,y:grabState.y}:null}}
function validPuzzle(d){return d&&Array.isArray(d.order)&&d.order.length===6&&d.order.every(v=>Number.isInteger(v)&&v>=0&&v<6)&&new Set(d.order).size===6&&Number.isSafeInteger(d.clock)&&d.clock>=0&&typeof d.author==="string"&&d.author.length<=20}
function newerPuzzle(d){return d.clock>revision.clock||d.clock===revision.clock&&d.author>revision.author}
function revisePuzzle(){revision={clock:revision.clock+1,author:puzzleAuthor};if(roomNet)roomNet.broadcast()}
function acceptPuzzle(n,d){if(!validPuzzle(d))return;
 if(!(mask&1)&&newerPuzzle(d)){if(grabState)releaseTile(grabState.controller,true);order.splice(0,6,...d.order);revision={clock:d.clock,author:d.author};selected=-1;renderTiles();if(order.every((v,i)=>v===i))complete(0)}
 const h=d.hold;if(h&&Number.isInteger(h.piece)&&h.piece>=0&&h.piece<6&&Number.isFinite(h.x)&&Number.isFinite(h.y)&&Math.abs(h.x)<2.4&&Math.abs(h.y)<2.0&&!(mask&1)){
  let ghost=remoteHeld.get(n);if(!ghost){ghost=imagePlane(0,0,.205,.56,.56,textures[h.piece],pg);remoteHeld.set(n,ghost)}
  ghost.getObject3D("mesh").material.map=textures[h.piece];ghost.object3D.position.set(h.x,h.y,.205);
 }else{const g=remoteHeld.get(n);if(g){g.remove();remoteHeld.delete(n)}}
}
function swapTiles(a,b){if(mask&1||a===b)return;const before=order.filter((x,j)=>x===j).length;
 [order[a],order[b]]=[order[b],order[a]];selected=-1;renderTiles();revisePuzzle();
 const matched=order.filter((x,j)=>x===j).length;
 if(matched>before){sfx("good");bothBuzz(.25,65);for(const i of [a,b])if(order[i]===i){tiles[i].bg.setAttribute("color",G);setTimeout(()=>{if(!grabState&&order[i]===i)renderTiles()},450)}}else sfx("tap");
 if(matched===6)complete(0);else textPanel(badgePanels[0].feedback,matched+" / 6 pieces in place.")}
function chooseTile(i){if(mask&1)return;if(selected===i){selected=-1;renderTiles();return}if(selected<0){selected=i;renderTiles();textPanel(badgePanels[0].feedback,"Piece selected. Choose a second piece.");return}const first=selected;selected=-1;swapTiles(first,i)}
button(1.62,.53,.05,.88,.37,"RESET",()=>{if(mask&1)return;if(grabState)releaseTile(grabState.controller,true);order.splice(0,6,4,0,3,5,1,2);selected=-1;renderTiles();revisePuzzle();textPanel(badgePanels[0].feedback,"Hold. Drag. Release.")},pg,N,12);
const grabGhost=imagePlane(0,0,.26,.56,.56,textures[0],pg);visible(grabGhost,false);
function getHit(controller){const rc=controller.components?.raycaster;if(!rc)return null;for(const e of (rc.intersectedEls||[])){if(e.classList?.contains("hit")&&isVisibleHit(e))return e}return null}
function isVisibleHit(e){for(let o=e.object3D;o;o=o.parent)if(!o.visible)return false;return true}
function grabTile(controller,i){if(grabState||practiceHold||trophyHold||mask&1||!nearExhibit(0)||!pg.object3D.visible)return false;const t=tiles[i];if(!t)return false;grabState={controller,from:i,x:t.x,y:t.y,clock:revision.clock,author:revision.author};selected=-1;grabGhost.getObject3D("mesh").material.map=textures[order[i]];grabGhost.object3D.position.set(t.x,t.y,.26);visible(grabGhost,true);renderTiles();buzz(controller,.26,65);textPanel(badgePanels[0].feedback,"Move the piece. Release over a slot.");return true}
function dragTile(){if(!grabState)return;const ctrl=grabState.controller,rc=ctrl.components?.raycaster?.raycaster?.ray;const q=ctrl.object3D.getWorldQuaternion(new T.Quaternion()),o=worldPos(ctrl),dir=rc?.direction?.clone()||new T.Vector3(0,0,-1).applyQuaternion(q);const local=pg.object3D.worldToLocal(o.clone()),local2=pg.object3D.worldToLocal(o.clone().add(dir)),d=local2.sub(local);
 if(Math.abs(d.z)<.001)return;const t=(.26-local.z)/d.z;if(t<=0||t>18)return;const x=Math.max(-.12,Math.min(1.20,local.x+d.x*t)),y=Math.max(-.82,Math.min(.82,local.y+d.y*t));grabState.x=x;grabState.y=y;grabGhost.object3D.position.set(x,y,.26)}
function releaseTile(controller,cancel=false){const g=grabState;if(!g||g.controller!==controller)return;if(!cancel)dragTile();grabState=null;visible(grabGhost,false);suppressClickUntil=performance.now()+220;
 const sameVersion=g.clock===revision.clock&&g.author===revision.author;let best=-1,dist=Infinity;tiles.forEach((t,i)=>{const d=Math.hypot(t.x-g.x,t.y-g.y);if(d<dist){best=i;dist=d}});
 if(!cancel&&sameVersion&&best>=0&&best!==g.from&&dist<.46){swapTiles(g.from,best);buzz(controller,.42,100)}else{renderTiles();if(!(mask&1))textPanel(badgePanels[0].feedback,"Hold. Drag. Release over a slot.")}if(roomNet)roomNet.broadcast()}
// Washington: question from the exhibit's plaque and monument shape.
const quizPanels=new Map();
function quiz(i,question,answers,correct,explanation){
 const b=badgePanels[i],g=b.challenge;
 const title=label(0,.89,.055,3.95,.54,question,g,NAVY,W,29);const qBtns=[];
 answers.forEach((a,j)=>{const btn=button(0,.32-j*.44,.055,3.45,.36,a,()=>{
  if(j===correct){qBtns.forEach(v=>visible(v,false));visible(title,false);openSealChallenge();textPanel(b.feedback,"Correct. Restore the three gold seals.")}
  else{sfx("bad");textPanel(b.feedback,"Not quite. Read the exhibit plaque and try again.")}
 },g,j%2===0?N:B,28);answerPanels.push(btn);qBtns.push(btn)});quizPanels.set(i,[title,...qBtns]);
}
quiz(1,"Who does the Washington Monument honor?",["Thomas Jefferson","George Washington","Abraham Lincoln"],1,"George Washington, the first U.S. president.");
const seals=group(0,0,.07,badgePanels[1].challenge),sealTargets=[];let sealStep=0;
label(0,.90,.01,3.96,.38,"RESTORE THE ARCHIVE SEALS",seals,N,W,28);
label(0,.51,.02,3.9,.29,"Select the glowing seal: 1, 2, 3.",seals,NAVY,W,26);
for(let i=0;i<3;i++){const g=group((i-1)*1.18,-.17,.025,seals);const base=cyl(0,0,0,.43,.12,N,g,.43,24,"90 0 0");
 const face=plane(0,0,.09,.67,.67,"#273591",g);const icon=fittedText(0,0,.13,.58,.58,String(i+1),G,g,2);
 click(face,()=>hitSeal(i));sealTargets.push({base,face,icon})}
function openSealChallenge(){for(const e of quizPanels.get(1)||[])visible(e,false);visible(seals,true);updateSeals()}
function updateSeals(){sealTargets.forEach((t,i)=>t.face.setAttribute("material","color",i<sealStep?GREEN:i===sealStep?"#8b6017":N))}
function hitSeal(i){if(mask&2)return;if(i!==sealStep){sfx("bad");textPanel(badgePanels[1].feedback,"Find the glowing seal.");return}sealStep++;updateSeals();sfx("good");bothBuzz(.32,90);if(sealStep===3)complete(1);else textPanel(badgePanels[1].feedback,"Seal "+sealStep+"/3 restored.")}
visible(seals,false);
// Listening challenge: readable transcript and physical-order action.
const lb=badgePanels[2],lg=lb.challenge;
const question=label(0,.93,.055,4.02,.42,"Which speech was delivered here in 1963?",lg,NAVY,W,29);
const lf=label(0,.49,.055,4.04,.48,"Listen to the curator or read the clue.",lg,N,W,30);
const lbtn=button(-.96,.09,.06,1.78,.33,"PLAY CLUE",()=>{textPanel(lf,"Listen: 1963 | Lincoln Memorial");playVoice("lincoln")},lg,R,17);
const rbtn=button(.96,.09,.06,1.78,.33,"READ CLUE",()=>{visible(transcript,true);for(const e of lincolnQuestion)visible(e,false)},lg,N,17);
const lincolnQuestion=[question,lf,lbtn,rbtn];let phraseOrder=0;
["I Have a Dream","The Gettysburg Address","The First Inaugural Address"].forEach((a,i)=>{const b=button(0,-.27-i*.35,.055,3.5,.30,a,()=>{if(i===0){lincolnQuestion.forEach(e=>visible(e,false));visible(phraseBoard,true);textPanel(lb.feedback,"Correct! Rebuild the title.")}else{sfx("bad");textPanel(lb.feedback,"Try again. Play or read the clue.")}},lg,i===0?N:B,31);lincolnQuestion.push(b)});
const transcript=group(0,0,.11,lg);
box(0,0,-.04,4.20,2.34,.11,NAVY,transcript);
label(0,.92,.03,4.03,.38,"CURATOR'S CLUE",transcript,R,W,22);
label(0,.14,.04,3.95,1.14,"In 1963, Martin Luther King Jr. gave his historic I Have a Dream speech at the Lincoln Memorial.",transcript,N,W,32);
button(-.94,-.73,.05,1.76,.40,"REPLAY",()=>playVoice("lincoln"),transcript,N,15);
button(.94,-.73,.05,1.76,.40,"BACK TO QUESTION",()=>{visible(transcript,false);lincolnQuestion.forEach(e=>visible(e,true))},transcript,R,17);
visible(transcript,false);
const phraseBoard=group(0,0,.13,lg);
label(0,.89,.01,4.05,.40,"REBUILD THE SPEECH TITLE",phraseBoard,N,W,23);
const phraseDisplay=label(0,.39,.02,3.90,.52,"___  ___  ___",phraseBoard,NAVY,G,20);
const phraseBtns=[];
["HAVE","A DREAM","I"].forEach((word,i)=>{let b=button((i-1)*1.23,-.28,.03,1.12,.54,word,()=>phraseSelect(word,b),phraseBoard,N,10);phraseBtns.push(b)});
function phraseSelect(word,b){if(mask&4)return;const correct=["I","HAVE","A DREAM"];if(word!==correct[phraseOrder]){sfx("bad");textPanel(lb.feedback,"Try the next word.");return}phraseOrder++;visible(b,false);sfx("good");bothBuzz(.32,90);textPanel(phraseDisplay,correct.slice(0,phraseOrder).join(" "));if(phraseOrder===3)complete(2);else textPanel(lb.feedback,"Choose the next part.")}
visible(phraseBoard,false);
// Archive: a real opening, paired sliding panels, keypad, and a separate reward room.
const doorframe=group(0,0,17.10,world,"0 180 0");
for(let x of [-1.65,1.65])box(x,1.45,0,.24,2.9,.43,G,doorframe);box(0,2.9,0,3.52,.18,.44,G,doorframe);
for(let s of [-1,1]){
 const d=group(s*.78,0,.04,doorframe);box(0,1.40,0,1.55,2.8,.20,N,d);box(0,1.4,.13,1.37,2.60,.04,"#273591",d);box(-s*.55,1.25,.18,.08,.33,.09,G,d);
 doorParts.push({d,s});
}
const lockLabel=label(0,3.11,.20,2.60,.32,"COLLECT 3 DIGITS",doorframe,R,W,18);
const k=group(-3.15,1.48,16.94,world,"0 180 0");box(0,0,-.08,2.50,2.78,.15,NAVY,k);label(0,1.24,.03,2.35,.24,"ARCHIVE KEYPAD",k,R,W,24);
const display=label(0,.91,.035,2.25,.40,"_ _ _",k,N,G,5);
const keyNote=label(0,-1.18,.035,2.35,.47,"Order by dedication year: oldest to newest.",k,NAVY,W,26);
const exitPad=pad(...exitSpot,"ESCAPE",GREEN,()=>unlocked);
visible(exitPad,false);
let escapeGate=null;
function drawCode(){textPanel(display,[0,1,2].map(i=>code[i]||"_").join(" "))}
function key(v){
 if(!at(-3.15,16.94,5.0)){info("Travel to the archive keypad first.");return}
 if(unlocked){textPanel(keyNote,"OPEN | Enter the reward room.");return}
 if(v==="CLEAR"){code="";drawCode();return}
 if(v==="ENTER"){
  if((mask&7)!==7){textPanel(keyNote,"LOCKED: collect all 3 digits first.");info("Finish the remaining gallery challenges.");sfx("bad");return}
  if(code.length!==3){textPanel(keyNote,"Enter three digits.");return}
  // Order by year: Washington 1885 (4), Liberty 1886 (7), Lincoln 1922 (9).
  if(code!=="479"){code="";drawCode();textPanel(keyNote,"TRY AGAIN: oldest to newest.");info("Incorrect code. Compare the dedication years.");sfx("bad");return}
  mergeMask(mask|8);telemetry("archive_unlock");if(roomNet)roomNet.broadcast();return;
 }
 if(code.length<3){code+=v;drawCode()}
}
["1","2","3","4","5","6","7","8","9","CLEAR","0","ENTER"].forEach((v,i)=>button((i%3-1)*.72,.46-Math.floor(i/3)*.39,.06,.66,.34,v,()=>key(v),k,v==="ENTER"?R:N,v.length>2?12:9));
// Physical entry control stands independently before the door and above floor markers.
const entryStand=group(2.45,1.33,15.45,world,"0 180 0");
box(0,-.72,-.05,.18,1.22,.20,G,entryStand);box(0,-1.28,-.05,.68,.13,.55,NAVY,entryStand);
escapeGate=button(0,0,0,1.92,.57,"ENTER ARCHIVE",()=>{if(unlocked){travel(...exitSpot);celebrate()}else info("Unlock the archive first.")},entryStand,GREEN,15);
const entryFront=button(0,.65,0,1.92,.38,"OPEN • WALK IN",()=>{if(unlocked){travel(...exitSpot);celebrate()}},entryStand,GREEN,16);
visible(entryFront,false);
visible(escapeGate,false);
staticBuild=true;const vault=group(0,0,0);box(0,-.14,22.3,12.8,.26,10.4,I,vault);box(0,4.45,22.3,12.8,.16,10.4,NAVY,vault);
box(-6.4,2.2,22.3,.2,4.4,10.4,"#273591",vault);box(6.4,2.2,22.3,.2,4.4,10.4,"#273591",vault);box(0,2.2,27.5,12.8,4.4,.2,NAVY,vault);
for(const side of [-1,1])for(const z of [19.4,23.0,26.3]){box(side*5.95,2.1,z,.23,4.2,.23,G,vault);box(side*3.9,4.32,z,2.6,.07,.65,"#e9d9ab",vault)}
for(let x of [-4.7,4.7]){const f=flag(x,3.45,27.36,vault,"0 180 0");f.setAttribute("scale",".72 .72 .72")}
staticBuild=false;
function makeTrophy(parent,scale=1){
 const g=group(0,0,0,parent);g.setAttribute("scale",p(scale,scale,scale));
 const gold=new T.MeshStandardMaterial({color:"#eac262",roughness:.29,metalness:.50}),goldLight=new T.MeshStandardMaterial({color:"#ffe4a1",roughness:.24,metalness:.35}),dark=new T.MeshStandardMaterial({color:"#20263e",roughness:.52,metalness:.14});
 function shape(points,mat){const e=group(0,0,0,g);e.setObject3D("mesh",new T.Mesh(new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),32),mat));return e}
 shape([[0,0],[.38,0],[.40,.08],[.35,.13],[.35,.22],[.30,.25],[0,.25]],dark);
 shape([[0,.24],[.30,.24],[.32,.28],[.22,.32],[.16,.40],[.09,.51],[.10,.57],[.24,.60],[.31,.68],[.36,.79],[.43,.95],[.46,1.10],[.47,1.15],[.41,1.15],[.40,1.08],[.36,.93],[.30,.78],[.22,.68],[.08,.63],[0,.63]],gold);
 shape([[.42,1.10],[.49,1.12],[.49,1.16],[.43,1.18],[.41,1.15]],goldLight);
 for(const side of [-1,1]){const h=group(side*.46,.87,0,g);const mesh=new T.Mesh(new T.TorusGeometry(.24,.042,10,32),goldLight);mesh.scale.set(.68,1.16,.82);h.setObject3D("mesh",mesh)}
 const band=label(0,.15,.39,.48,.12,"HERITAGE",g,NAVY,G,10);star(0,.86,.42,.15,"#fff1b9",g);
 return g
}
const stage=group(0,0,24.3,vault);cyl(0,.23,0,1.6,.46,N,stage,1.6,32);cyl(0,.49,0,1.49,.08,G,stage,1.49,32);
const cup=makeTrophy(stage,1.24);cup.setAttribute("position","0 .55 0");cup.setAttribute("animation__spin",{property:"rotation",to:"0 360 0",loop:true,dur:22000,easing:"linear"});
const celebration=group(0,2.68,27.35,vault,"0 180 0");label(0,0,0,5.6,.93,"MISSION COMPLETE!\nAmerican Heritage Explorers",celebration,N,W,29);
label(0,-.72,.035,5.5,.34,"You restored the archive together.",celebration,NAVY,W,28);
const stars=group(0,0,24.1,vault);
for(let i=0;i<12;i++){const a=i*Math.PI/6;const st=star(Math.cos(a)*1.45,1.8+(i%3)*.28,Math.sin(a)*.80,.115,i%2?G:W,stars);st.setAttribute("animation",{property:"position",dir:"alternate",loop:true,to:p(Math.cos(a)*1.45,2.15+(i%3)*.28,Math.sin(a)*.80),dur:950+i*53,easing:"easeInOutSine"})}
visible(stars,false);
const returnStand=group(0,1.05,27.30,vault,"0 180 0");button(0,0,0,2.4,.40,"RETURN TO LOBBY",()=>travel(...plaza),returnStand,R,24);pad(0,22.2,"TROPHY",GREEN,()=>unlocked);const carryStand=group(-2.85,1.25,23.0,vault,"0 180 0");button(0,0,0,1.92,.46,"CARRY TROPHY",()=>desktopTrophy(),carryStand,GREEN,15);
function celebrate(){if(!unlocked)return;if(!escaped){escaped=true;telemetry("escape");visible(stars,true);visible(trophyTarget,!trophyState);visible(holdSign,true);bothBuzz(.65,240);sfx("win");info("MISSION COMPLETE! You escaped the museum!");if(voiceOn)playVoice("complete")}}
function progress(){for(let i=0;i<3;i++){
 const b=badgePanels[i],solved=!!(mask&(1<<i));
 set(digitBoards[i].digit,solved?String(data[i].number):"?");textPanel(digitBoards[i].rewardState,solved?"COLLECTED":"LOCKED");digitBoards[i].rewardState.children[0].setAttribute("material","color",solved?GREEN:R);
 if(solved){textPanel(b.award,"DIGIT "+data[i].number+"  |  "+data[i].year);textPanel(b.feedback,"Team digit "+data[i].number+" | Dedicated "+data[i].year);textPanel(b.detail,"DIGIT "+data[i].number+" | "+data[i].year+" | Team collected");textPanel(b.start,"REVISIT CHALLENGE")}
 else{textPanel(b.award,"CHALLENGE "+(i+1));textPanel(b.start,"START CHALLENGE")}
 }
 const count=[1,2,4].filter(x=>mask&x).length;const collected=data.map((d,i)=>d.short+" "+((mask&(1<<i))?d.number:"?")).join("    ");
 textPanel(digitPanel,collected);$("progress").textContent=count+"/3 digits";
 for(let i=0;i<3;i++){const d=$("digit-"+i);if(d){d.textContent=mask&(1<<i)?data[i].number:"?";d.parentElement.classList.toggle("collected",!!(mask&(1<<i)))}}
 guideSignature="";
 textPanel(teamHint,count===3?"All digits collected. Order them by dedication date.":"Share each digit and year with your team.");
 if((mask&15)===15&&!unlocked){unlocked=true;for(const {d,s} of doorParts)d.setAttribute("animation__open",{property:"position",to:p(s*2.48,0,.04),dur:1100,easing:"easeInOutQuad"});
 textPanel(lockLabel,"UNLOCKED");textPanel(keyNote,"OPEN | Enter the reward room.");textPanel(display,"OPEN");visible(exitPad,true);visible(escapeGate,true);visible(entryFront,true);info("Archive unlocked! Follow the green marker to escape.");sfx("win");if(narrators[narrator]?.kind!=="legacy")playVoice("unlocked")}
}
function mergeMask(next){const before=mask;mask|=(next&15);if((mask&7)!==7)mask&=7;if((mask&1)&&!(before&1)){if(grabState)releaseTile(grabState.controller,true);order.splice(0,6,0,1,2,3,4,5);renderTiles()}if(mask!==before)progress()}
function complete(i){const bit=1<<i,was=!!(mask&bit);if(challengeClock[i]){challengeElapsed[i]=Math.floor((performance.now()-challengeClock[i])/1000);challengeClock[i]=0}mergeMask(mask|bit);if(!was){telemetry("challenge_complete",{gallery:data[i].short,elapsed:challengeElapsed[i]});sfx("good");bothBuzz(.48,150);digitReward(i);info("DIGIT "+data[i].number+" COLLECTED | "+data[i].name+" | "+data[i].year);if(roomNet)roomNet.broadcast();if(narrators[narrator]?.kind!=="legacy")playVoice((mask&7)===7?"archive":"collected")}else{textPanel(badgePanels[i].feedback,"Team digit "+data[i].number+" | Dedicated "+data[i].year)}}
// Direction, persistent digit collection and guided next objective.
// No forced camera turns. The small VR guide is attached below the central field of view.
function locationName(pos){
 if(pos.z>18.25&&pos.z<27.8&&Math.abs(pos.x)<6.5)return "REWARD ROOM";
 if(pos.z>14.0&&pos.z<18.25&&Math.abs(pos.x)<8.8)return "ARCHIVE";
 if(Math.hypot(pos.x-trainingSpot[0],pos.z-trainingSpot[1])<3)return "TRAINING";
 if(Math.hypot(pos.x-mirrorSpot[0],pos.z-mirrorSpot[1])<3)return "AVATAR STUDIO";
 const index=galleryIndex(pos);
 return index<0?"LOBBY":data[index].short+" GALLERY";
}
function directionTo(x,z,cam){
 if(Math.hypot(x-cam.x,z-cam.z)<.3)return "HERE";
 const v=new T.Vector3(x-cam.x,0,z-cam.z);
 const q=head.object3D.getWorldQuaternion(new T.Quaternion());v.applyQuaternion(q.invert());
 const a=Math.atan2(v.x,-v.z)*180/Math.PI;
 if(Math.abs(a)<32)return "AHEAD";
 if(Math.abs(a)>142)return "TURN AROUND";
 return a>0?"LOOK RIGHT":"LOOK LEFT";
}
function guidePlan(){
 const pos=worldPos(head),loc=locationName(pos),pending=data.map((d,i)=>i).filter(i=>!(mask&(1<<i)));
 const cur=galleryIndex(pos);
 if(escaped)return {loc,step:"MISSION COMPLETE",detail:trophyHold?"Take your trophy anywhere.":"Visit the trophy or explore the gardens.",action:trophyHold?"PLAZA":"TROPHY ROOM",target:trophyHold?plaza:[0,22.2],run:()=>trophyHold?travel(...plaza):travel(0,22.2)};
 if(!qaMode&&!trainingSkipped&&trainingStep<3&&mask===0){if(!at(...trainingSpot,2.2))return {loc,step:"TRAINING | LEARN THE CONTROLS",detail:"Follow the green practice marker.",action:"TRAVEL",target:trainingSpot,run:()=>travel(...trainingSpot)};return {loc,step:trainingStep===0?"MOVE TO THE GREEN RING":trainingStep===1?"TOUCH THE GOLD ORB":"GRAB AND PLACE",detail:trainingStep<2?"Follow the illuminated target.":"Move the orb to its stand.",action:"HELP",target:trainingSpot,run:()=>info(trainingStep===2?"Hold or pinch the orb. Move it to the green stand. Release.":"Touch the illuminated gold orb.")}}
 if(unlocked){
  if(at(0,15.25,2.8))return {loc,step:"ENTER THE ARCHIVE",detail:directionTo(0,17.10,pos)+" | Green door marker",action:"ESCAPE",target:exitSpot,run:()=>{travel(...exitSpot);celebrate()}};
  return {loc,step:"ARCHIVE UNLOCKED",detail:"Travel to the open archive.",action:"GO TO EXIT",target:[0,15.25],run:()=>travel(0,15.25)};
 }
 if(!pending.length){
  if(at(-3.15,16.94,3.45))return {loc,step:"FINAL CODE",detail:directionTo(-3.15,16.94,pos)+" | Order digits by year.",action:"KEYPAD",target:keypad,run:()=>info("Oldest to newest. Enter the code.")};
  return {loc,step:"3 / 3 DIGITS COLLECTED",detail:"Go to the archive keypad.",action:"GO TO KEYPAD",target:keypad,run:()=>travel(...keypad)};
 }
 const i=cur>=0&&pending.includes(cur)?cur:pending[0],d=data[i],active=badgePanels[i].challenge.object3D.visible;
 if(cur===i&&active&&nearExhibit(i)){
  return {loc,step:"CHALLENGE "+(i+1)+" | "+d.short,detail:directionTo(...spot(i,0,-5.95),pos)+" | "+(i===0?"Hold. Drag. Release.":i===1?"Choose the correct answer.":"Listen, then choose the speech."),action:"HELP",target:spot(i,0,-4.05),run:()=>{info(i===0?"Hold. Drag. Release. Match the photo.":i===1?"Identify the president.":"Listen. Identify the speech.");if(i===2)playVoice("lincoln")}}
 }
 if(cur===i&&nearExhibit(i))return {loc,step:"START CHALLENGE "+(i+1),detail:directionTo(...spot(i,0,-5.95),pos)+" | Select START CHALLENGE.",action:"OPEN",target:spot(i,0,-4.05),run:()=>openChallenge(i)};
 return {loc,step:"NEXT: GALLERY "+(i+1)+" | "+d.short,detail:"Follow the golden path.",action:"TRAVEL",target:spot(i,0,-4.05),run:()=>travelGallery(i)};
}
function nextObjective(){wakeAudio();guidePlan().run();guideSignature="";refreshGuide(true)}
function toggleGuide(){wristForcedUntil=wristForcedUntil>Date.now()?0:Date.now()+6000;guideSignature="";refreshGuide(true)}
// Start directory directly in front of the spawn point.
const directory=group(-8.4,1.42,5.8,world,"0 90 0");directory.setAttribute("scale","0.76 0.76 0.76");
box(0,0,-.08,5.75,2.65,.18,NAVY,directory);
box(0,1.26,.015,5.75,.10,.08,G,directory);
label(0,1.02,.035,5.55,.38,"YOUR MISSION  |  START HERE",directory,R,W,26);
label(0,.60,.06,5.16,.30,"EXPLORE  >  COLLECT  >  UNLOCK  >  ESCAPE",directory,NAVY,G,38);
label(0,.19,.06,5.17,.38,"Solve each challenge. Collect a digit and year.",directory,NAVY,W,42);
const lobbyStatus=label(0,-.24,.055,5.22,.36,"0 / 3 DIGITS | Choose a gallery.",directory,N,W,34);
const directoryButtons=[];
data.forEach((d,i)=>{
 const buttonEntry=button((i-1)*1.76,-.77,.06,1.65,.50,"0"+(i+1)+"  "+d.short,()=>travelGallery(i),directory,i===2?R:N,19);
 directoryButtons.push(buttonEntry);
});
button(-1.35,-1.14,.06,2.50,.30,"GUIDED NEXT",nextObjective,directory,R,23);
button(1.35,-1.14,.06,2.50,.30,"ARCHIVE KEYPAD",()=>travel(...keypad),directory,N,23);
// Compact in-headset mission card; never moves the viewer or forces a turn.
const guideRoot=group(0,0,0,world);guideRoot.id="wrist-guide";guideRoot.setAttribute("scale","0.55 0.55 0.55");
// Wrist panel: a single flat canvas, separate large controls. No 3D labels cross.
const wristCanvas=document.createElement("canvas");wristCanvas.width=1024;wristCanvas.height=704;
const wristTexture=new T.CanvasTexture(wristCanvas);wristTexture.colorSpace=T.SRGBColorSpace;wristTexture.minFilter=T.LinearFilter;wristTexture.generateMipmaps=false;
box(0,.035,-.025,1.04,.76,.045,NAVY,guideRoot);
layoutTag(imagePlane(0,.064,.011,1.02,.701,wristTexture,guideRoot),1.02,.701,"wrist status display");
const guideGo=button(-.255,-.367,.025,.48,.12,"NEXT",nextObjective,guideRoot,R,12);
const guideReplay=button(.255,-.367,.025,.48,.12,"REPLAY",()=>playVoice(lastCue),guideRoot,N,12);
const guideUIRef={g:guideRoot,go:guideGo,replay:guideReplay};guideUI=guideUIRef;
function paintWrist(plan,count){
 const c=wristCanvas.getContext("2d");c.fillStyle=NAVY;c.fillRect(0,0,1024,704);c.fillStyle=R;c.fillRect(0,0,1024,12);
 function text(str,x,y,size,color=W,align="left"){c.fillStyle=color;c.font="bold "+size+"px Arial";c.textAlign=align;c.textBaseline="middle";c.fillText(str,x,y,960)}
 text(plan.loc,36,51,38,G);text(count+"/3",988,51,38,G,"right");
 text(plan.step.replace("NEXT: ","").slice(0,40),36,119,48);
 const hint=plan.action==="HELP"?"Complete the challenge.":plan.action==="KEYPAD"?"Oldest year first.":plan.action==="OPEN"?"Start the challenge.":plan.action==="ESCAPE"?"Enter the open archive.":escaped?"Carry your trophy.":"Follow the golden path.";
 text(hint,36,183,40,"#d7e4fb");
 data.forEach((d,i)=>{const x=32+i*328,solved=!!(mask&(1<<i));c.fillStyle=solved?"#146443":"#273591";c.fillRect(x,236,304,220);text(d.short,x+152,277,33,W,"center");text(solved?String(d.number):"?",x+152,357,94,G,"center");text(String(d.year),x+152,424,32,W,"center")});
 text("TEAM "+players+"/6  |  VOICE "+(roomNet?.voiceState().connections||0),36,517,33,G);
 text(roster.length?roster.map(n=>avatars[n-1]?.name||"Explorer "+n).join(" · ").slice(0,60):"Waiting for teammates",36,571,29,W);
 text("Lower your wrist to hide",36,654,28,"#cad9f7");wristTexture.needsUpdate=true;
}
visible(guideRoot,false);
function refreshGuide(force=false){
 const plan=guidePlan(),count=[1,2,4].filter(x=>mask&x).length;
 const signature=[plan.loc,plan.step,plan.detail,plan.action,mask,escaped,players,roster.join(","),roomNet?.voiceState().connections||0,guideEnabled,Date.now()<messageUntil?lastMessage:""].join("|");
 if(!force&&signature===guideSignature)return;guideSignature=signature;
 $("location-now").textContent=plan.loc;
 $("objective").textContent=plan.step;
 $("objective-detail").textContent=plan.detail;
 $("next-objective").textContent=plan.action;
 $("stage").textContent=escaped?"COMPLETE":unlocked?"ESCAPE":count===3?"UNLOCK":"EXPLORE & COLLECT";
 const stages=$("stage-list");if(stages){stages.querySelectorAll("[data-stage]").forEach(e=>{
  const n=Number(e.dataset.stage),active=escaped?4:unlocked?3:count===3?2:count>0?1:0;
  e.classList.toggle("active",n===active);e.classList.toggle("done",n<active);
 })}
 textPanel(lobbyStatus,count+" / 3 DIGITS | "+(escaped?"Mission complete.":unlocked?"Archive open.":count===3?"Go to the archive keypad.":"Choose a gallery."));
 directoryButtons.forEach((b,i)=>textPanel(b,(mask&(1<<i)?"DONE: ":"0"+(i+1)+"  ")+data[i].short));
 paintWrist(plan,count);textPanel(guideGo,plan.action==="KEYPAD"?"CODE":plan.action==="ESCAPE"?"ENTER":plan.action==="HELP"?"HELP":"NEXT");
}
// Make orientation shortcuts available on the Meta Touch controllers.
right.addEventListener("abuttondown",nextObjective);
right.addEventListener("bbuttondown",()=>playVoice(lastCue));
left.addEventListener("xbuttondown",toggleGuide);
left.addEventListener("ybuttondown",()=>chooseVoice(narrator+1,true));

// World-based navigation. Lights are stable and gently flow; no flashing or full-screen HUD.
const pathCapacity=82,pathLights=new T.InstancedMesh(new T.PlaneGeometry(.19,.45),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),pathCapacity);
pathLights.instanceMatrix.setUsage(T.DynamicDrawUsage);pathLights.count=0;pathLights.frustumCulled=false;world.object3D.add(pathLights);
const routeTransform=new T.Object3D(),routeColor=new T.Color();let lastPulse=-1;
const beacon=group(0,0,0);
const halo=el("a-ring",{position:"0 .065 0",rotation:"-90 0 0",radiusInner:.59,radiusOuter:.77,material:"shader:flat;color:"+G+";side:double"},beacon);
halo.setAttribute("animation__pulse",{property:"scale",from:"1 1 1",to:"1.13 1.13 1.13",dir:"alternate",loop:true,dur:1250,easing:"easeInOutSine"});
cyl(0,.42,0,.025,.84,G,beacon,.025,8);ball(0,.87,0,.065,G,beacon);visible(beacon,false);
let routeKey="",routeCount=0;
function routeUpdate(time,cam){
 const plan=guidePlan(),target=plan.target;
 if(!target){if(beacon.object3D.visible)visible(beacon,false);if(routeCount){pathLights.count=0;routeCount=0}routeKey="";return}
 const key=target.join(",")+"|"+Math.round(cam.x*2)+","+Math.round(cam.z*2);
 if(key!==routeKey){routeKey=key;beacon.object3D.position.set(target[0],0,target[1]);visible(beacon,true);
  const pts=[[cam.x,cam.z]],from=galleryIndex(cam),to=galleryIndex({x:target[0],z:target[1]});
  if(from>=0&&from!==to)pts.push(spot(from,0,-.8));
  if(from!==to&&!(cam.z>14&&target[1]>14))pts.push([0,0]);
  if(to>=0&&from!==to)pts.push(spot(to,0,-.8));
  pts.push(target);let used=0;
  for(let j=0;j<pts.length-1;j++){const [x,z]=pts[j],[xx,zz]=pts[j+1],dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz);
   for(let d=.6;d<len-.22&&used<pathCapacity;d+=.76){routeTransform.position.set(x+dx*d/len,.046,z+dz*d/len);routeTransform.rotation.set(-Math.PI/2,0,-Math.atan2(dx,dz));routeTransform.updateMatrix();pathLights.setMatrixAt(used++,routeTransform.matrix)}
  }
  routeCount=used;pathLights.count=used;pathLights.instanceMatrix.needsUpdate=true;lastPulse=-1
 }
 const pulse=Math.floor(time/170)%Math.max(1,routeCount);
 if(pulse!==lastPulse){lastPulse=pulse;for(let i=0;i<routeCount;i++)pathLights.setColorAt(i,routeColor.set(i===pulse||i===(pulse+1)%routeCount?"#fff3bc":G));if(pathLights.instanceColor)pathLights.instanceColor.needsUpdate=true}
}
function xrSession(){return scene.renderer?.xr?.getSession?.()||null}
function hasController(hand){return [...(xrSession()?.inputSources||[])].some(s=>s.handedness===hand&&!s.hand)}
function hasHand(hand){return [...(xrSession()?.inputSources||[])].some(s=>s.handedness===hand&&!!s.hand)}
function wristUpdate(cam){
 if(!xrSession()){if(guideRoot.object3D.visible)visible(guideRoot,false);return}
 const wristSide=hasController("left")||hasHand("left")?"left":"right";const pos=hasHand(wristSide)&&handInputs[wristSide].valid?handInputs[wristSide].wrist:worldPos(wristSide==="left"?left:right),dist=cam.distanceTo(pos),forward=new T.Vector3(0,0,-1).applyQuaternion(head.object3D.getWorldQuaternion(new T.Quaternion()));
 const delta=pos.clone().sub(cam),raised=pos.y>=cam.y-.48&&pos.y<cam.y+.30&&dist>.22&&dist<1.02&&delta.dot(forward)>.10;
 const should=!!xrSession()&&(hasController(wristSide)||hasHand(wristSide))&&(raised||wristForcedUntil>Date.now());
 const guideWasVisible=guideRoot.object3D.visible;if(guideWasVisible!==should)visible(guideRoot,should);
 if(should){const dest=pos.clone();dest.y+=.19;const away=dest.clone().sub(cam);if(away.length()<.70)dest.copy(cam.clone().add(away.normalize().multiplyScalar(.70)));if(!guideWasVisible)guideRoot.object3D.position.copy(dest);else guideRoot.object3D.position.lerp(dest,.35);guideRoot.object3D.lookAt(cam)}
}
// Short gold token flight from the completed exhibit to the wrist.
const rewardFX=group(0,0,0);const rewardDisk=cyl(0,0,0,.19,.07,G,rewardFX,.19,24,"90 0 0");
const rewardText=txt(0,0,.05,.30,"?",NAVY,rewardFX,2);
visible(rewardFX,false);let rewardFlight=null;
function digitReward(i){const [x,z]=spot(i,0,-5.8);rewardFlight={at:performance.now(),from:new T.Vector3(x,1.65,z),i};set(rewardText,String(data[i].number));visible(rewardFX,true)}
function updateReward(time,cam){
 if(!rewardFlight)return;const t=Math.min(1,(performance.now()-rewardFlight.at)/1000),target=hasHand("left")&&handInputs.left.valid?handInputs.left.wrist:hasController("left")?worldPos(left):cam.clone().add(new T.Vector3(0,-.35,0));const from=rewardFlight.from;
 rewardFX.object3D.position.copy(from).lerp(target,t);rewardFX.object3D.position.y+=Math.sin(Math.PI*t)*.7;rewardFX.object3D.lookAt(cam);
 if(t===1){visible(rewardFX,false);rewardFlight=null;wristForcedUntil=Date.now()+1800}
}
// A small shared trophy can be held, tossed and caught inside the reward room.
// Simplified, bounded physics; all movement is visual and non-damaging.
const trophyHand=makeTrophy(world,.37);visible(trophyHand,false);
const trophyTarget=box(0,1.30,24.3,1.4,1.7,1.4,G);
trophyTarget.setAttribute("material",{transparent:true,opacity:.001,depthWrite:false});
trophyTarget.setAttribute("data-interactive","true");trophyTarget.setAttribute("data-trophy","true");trophyTarget.classList.add("hit");visible(trophyTarget,false);
const tossHit=box(0,.48,0,1.35,1.55,1.35,G,trophyHand);tossHit.setAttribute("material",{transparent:true,opacity:.001,depthWrite:false});tossHit.setAttribute("data-interactive","true");tossHit.setAttribute("data-trophy","true");visible(trophyHand,false);
const holdSign=group(2.62,1.18,23.62);label(0,0,0,2.05,.46,"GRAB • CARRY • PASS",holdSign,NAVY,W,18);holdSign.setAttribute("rotation","0 180 0");visible(holdSign,false);
let trophyState=null,trophySeq=0,prevHand=null,throwVelocity=new T.Vector3();
function trophyPacket(){return trophyState?{...trophyState,p:[...trophyState.p],v:[...trophyState.v]}:null}
function validTrophy(t){return t&&typeof t.author==="string"&&t.author.length<=20&&Number.isSafeInteger(t.rev)&&t.rev>=0&&Number.isSafeInteger(t.seq)&&t.seq>=0&&["held","flight","rest"].includes(t.mode)&&Array.isArray(t.p)&&t.p.length===3&&t.p.every(Number.isFinite)&&Math.abs(t.p[0])<=MAP_LIMIT&&t.p[1]>=0&&t.p[1]<=4.3&&Math.abs(t.p[2])<=MAP_LIMIT&&Array.isArray(t.v)&&t.v.length===3&&t.v.every(x=>Number.isFinite(x)&&Math.abs(x)<=8)}
function receiveTrophy(n,t){
 if(!unlocked||!validTrophy(t)||t.owner!==undefined&&(!Number.isInteger(t.owner)||t.owner<0||t.owner>6))return;
 const old=trophyState,newer=!old||t.rev>old.rev||t.rev===old.rev&&(t.author>old.author||t.author===old.author&&t.seq>old.seq);
 if(!newer)return;if(trophyHold){trophyHold=null;carriedByDesktop=false;prevHand=null;suppressClickUntil=performance.now()+220}
 trophyState={...t,p:[...t.p],v:[...t.v]};visible(trophyHand,true);visible(trophyTarget,false);
}
function grabTrophy(controller){
 if(!unlocked||!escaped||trophyHold||grabState||practiceHold)return;
 const pos=worldPos(controller);if(!trophyState&&(pos.z<18.25||Math.abs(pos.x)>6.2||Math.hypot(pos.x,pos.z-24.3)>5.6))return;if(trophyState&&new T.Vector3(...trophyState.p).distanceTo(pos)>5.5)return;
 trophyHold=controller;prevHand=null;throwVelocity.set(0,0,0);trophySeq=0;
 trophyState={rev:(trophyState?.rev||0)+1,author:puzzleAuthor,owner:slot,seq:0,mode:"held",p:[pos.x,Math.max(.05,Math.min(3.7,pos.y)),pos.z],v:[0,0,0]};
 visible(trophyHand,true);visible(trophyTarget,false);telemetry("trophy_pickup");buzz(controller,.55,140);sfx("good");info("Hold the trophy. Release to pass.");if(roomNet)roomNet.broadcast()
}
function releaseTrophy(cancel=false){
 if(!trophyHold)return;carriedByDesktop=false;const controller=trophyHold;trophyHold=null;prevHand=null;suppressClickUntil=performance.now()+220;
 if(!trophyState||trophyState.author!==puzzleAuthor)return;
 const v=cancel?new T.Vector3():throwVelocity.clone();if(v.length()>5.2)v.setLength(5.2);
 trophyState.mode="flight";trophyState.v=v.toArray();trophyState.seq=++trophySeq;telemetry("trophy_drop");buzz(controller,.2,55);if(roomNet)roomNet.broadcast()
}
function updateTrophy(dt){
 if(!trophyState)return;
 const seconds=Math.min(.05,Math.max(.001,(dt||16)/1000));
 if(trophyState.author===puzzleAuthor){
  if(trophyHold){const q=trophyHold.object3D.getWorldQuaternion(new T.Quaternion()),hand=worldPos(trophyHold).add((carriedByDesktop?new T.Vector3(.35,-.43,-.65):new T.Vector3(0,0,-.17)).applyQuaternion(q));hand.x=Math.max(-30,Math.min(30,hand.x));hand.y=Math.max(.07,Math.min(3.7,hand.y));hand.z=Math.max(-30,Math.min(30,hand.z));
   if(prevHand){const instant=hand.clone().sub(prevHand).divideScalar(seconds);if(instant.length()<15)throwVelocity.lerp(instant,.35)}prevHand=hand.clone();
   trophyState.p=hand.toArray();trophyState.seq=++trophySeq;trophyHand.object3D.quaternion.copy(q)
  }else if(trophyState.mode==="flight"){
   const pos=new T.Vector3(...trophyState.p),v=new T.Vector3(...trophyState.v);v.y-=5.7*seconds;pos.addScaledVector(v,seconds);
   if(pos.y<.09){pos.y=.09;v.y=Math.abs(v.y)*.35;v.x*=.65;v.z*=.65}
   if(Math.abs(pos.x)>30){pos.x=Math.sign(pos.x)*30;v.x*=-.45}
   if(Math.abs(pos.z)>30){pos.z=Math.sign(pos.z)*30;v.z*=-.45}
   if(pos.y>3.7){pos.y=3.7;v.y=-Math.abs(v.y)*.45}
   if(pos.y<=.10&&v.length()<.20){trophyState.mode="rest";v.set(0,0,0)}
   trophyState.p=pos.toArray();trophyState.v=v.toArray();trophyState.seq=++trophySeq;
  }
 }
 if(trophyState.mode!=="held"||trophyState.author!==puzzleAuthor)trophyHand.object3D.rotation.y+=seconds*(trophyState.mode==="flight"?3.4:.35);
 trophyHand.object3D.position.lerp(new T.Vector3(...trophyState.p),trophyHold?1:.38);
}
for(const controller of [left,right]){
 controller.addEventListener("triggerdown",()=>{if(!xrSession()||!hasController(controller===left?"left":"right"))return;const hit=getHit(controller);if(!hit)return;wakeAudio();
  if(hit===practiceOrb)pickPractice(controller);
  else if(hit.hasAttribute("data-tile"))grabTile(controller,Number(hit.getAttribute("data-tile")));
  else if(hit===trophyTarget||hit===tossHit)grabTrophy(controller)
 });
 controller.addEventListener("triggerup",()=>{if(practiceHold===controller)finishPractice(controller);if(grabState?.controller===controller)releaseTile(controller);if(trophyHold===controller)releaseTrophy()});
 controller.addEventListener("controllerdisconnected",()=>{if(practiceHold===controller)finishPractice(controller,true);if(grabState?.controller===controller)releaseTile(controller,true);if(trophyHold===controller)releaseTrophy(true)});
}
// Native WebXR hand input, including controller-free navigation and accessible dwell selection.
const handInputs={};for(const hand of ["left","right"]){
 const proxy=group(0,0,0,rig);proxy._hand=hand;
 const ray=group(0,0,0,proxy);box(0,0,-.23,.007,.007,.46,"#cceaff",ray);visible(ray,false);
 handInputs[hand]={proxy,ray,wrist:new T.Vector3(),valid:false,pending:null,down:false};
}
const nativeRay=new T.Raycaster();nativeRay.far=22;
function handPose(frame,input){
 const h=handInputs[input.handedness],ref=scene.renderer?.xr?.getReferenceSpace?.();
 if(!h||!input.hand||!frame||!ref)return null;
 try{
  const pose=frame.getPose(input.targetRaySpace,ref),w=frame.getJointPose(input.hand.get("wrist"),ref);
  if(!pose||!w){h.valid=false;visible(h.ray,false);return null}
  const t=pose.transform;h.proxy.object3D.position.set(t.position.x,t.position.y,t.position.z);
  h.proxy.object3D.quaternion.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);
  h.proxy.object3D.updateMatrixWorld(true);
  h.wrist.copy(rig.object3D.localToWorld(new T.Vector3(w.transform.position.x,w.transform.position.y,w.transform.position.z)));
  h.valid=true;if(!h.ray.object3D.visible)visible(h.ray,true);return h
 }catch(e){h.valid=false;return null}
}
function findRayHit(origin,dir){
 nativeRay.set(origin,dir);let best=null,near=nativeRay.far;
 for(const e of scene.querySelectorAll(".hit")){
  if(!isVisibleHit(e))continue;
  const hits=nativeRay.intersectObject(e.object3D,true);
  if(hits.length&&hits[0].distance<near){near=hits[0].distance;best=e}
 }
 return best
}
function rayHit(proxy){return findRayHit(worldPos(proxy),new T.Vector3(0,0,-1).applyQuaternion(proxy.object3D.getWorldQuaternion(new T.Quaternion())))}
function activateHit(hit){if(!hit||!isVisibleHit(hit))return;hit.emit("click",{input:"hand-or-gaze"},false)}
function handleHandStart(e){
 const input=e.inputSource;if(!input?.hand||!roomReady)return;const h=handPose(e.frame,input);if(!h)return;
 wakeAudio();h.down=true;h.pending=rayHit(h.proxy);const hit=h.pending;
 if(hit===practiceOrb){h.pending=null;pickPractice(h.proxy)}
 else if(hit?.hasAttribute("data-tile")){h.pending=null;grabTile(h.proxy,Number(hit.getAttribute("data-tile")))}
 else if(hit===trophyTarget||hit===tossHit){h.pending=null;grabTrophy(h.proxy)}
 else if(!hit&&input.handedness==="left"){handWalk=true;handWalkSince=performance.now()}
}
function handleHandEnd(e){
 const h=handInputs[e.inputSource?.handedness];if(!h||!e.inputSource?.hand)return;
 if(e.inputSource.handedness==="left")handWalk=false;
 handPose(e.frame,e.inputSource);h.down=false;
 if(practiceHold===h.proxy)finishPractice(h.proxy);
 else if(grabState?.controller===h.proxy)releaseTile(h.proxy);
 else if(trophyHold===h.proxy)releaseTrophy();
 else if(h.pending&&h.pending===rayHit(h.proxy))activateHit(h.pending);
 h.pending=null
}
let boundSession=null;
function bindXRInputs(){
 const sess=xrSession();if(!sess||sess===boundSession)return;boundSession=sess;
 sess.addEventListener("selectstart",handleHandStart);sess.addEventListener("selectend",handleHandEnd);
 sess.addEventListener("end",()=>{handWalk=false;boundSession=null;for(const h of Object.values(handInputs)){h.valid=false;h.pending=null;h.down=false;visible(h.ray,false)}});
}
const gazeDot=el("a-ring",{position:"0 0 -1.1",radiusInner:.007,radiusOuter:.011,material:"shader:flat;color:#e6cc84;depthTest:false;side:double"},head);visible(gazeDot,false);
let gazeTarget=null,gazeSince=0,gazeLatched=false,lastRayTime=0;
function updateHands(time){
 const sess=xrSession();if(!sess){if(gazeDot.object3D.visible)visible(gazeDot,false);return}
 bindXRInputs();const frame=scene.renderer?.xr?.getFrame?.(),sources=[...sess.inputSources];
 for(const [hand,h] of Object.entries(handInputs)){
  const input=sources.find(i=>i.handedness===hand&&i.hand);
  if(input&&frame)handPose(frame,input);
  else {if(h.valid){if(practiceHold===h.proxy)finishPractice(h.proxy,true);if(grabState?.controller===h.proxy)releaseTile(h.proxy,true);if(trophyHold===h.proxy)releaseTrophy(true)}h.valid=false;h.pending=null;h.down=false;if(h.ray.object3D.visible)visible(h.ray,false);if(hand==="left")handWalk=false}
 }
 if(!gazeMode||!started||!roomReady){if(gazeDot.object3D.visible)visible(gazeDot,false);gazeTarget=null;return}
 if(!gazeDot.object3D.visible)visible(gazeDot,true);
 if(time-lastRayTime<100)return;lastRayTime=time;
 const hit=rayHit(head);
 if(hit!==gazeTarget){gazeTarget=hit;gazeSince=time;gazeLatched=false}
 const elapsed=time-gazeSince;gazeDot.setAttribute("material","color",hit?(elapsed>900?"#52d19a":"#e6cc84"):"#fffdf7");
 if(hit&&!gazeLatched&&elapsed>=1500){gazeLatched=true;
  if(hit.hasAttribute("data-tile"))chooseTile(Number(hit.getAttribute("data-tile")));
  else if(hit===trophyTarget||hit===tossHit)desktopTrophy();
  else activateHit(hit);
 }
}
function desktopTrophy(){
 if(trophyHold===head){releaseTrophy(true);return}
 if(!unlocked||!escaped)return;
 grabTrophy(head);if(trophyHold===head){carriedByDesktop=true;info("Carrying trophy. Select DROP to release.")}
}
click(trophyTarget,()=>{if(!xrSession()||gazeMode)desktopTrophy()});click(tossHit,()=>{if(!xrSession()||gazeMode)desktopTrophy()});
const dropBtn=button(0,-.787,.025,1.00,.12,"DROP TROPHY",()=>{if(trophyHold)releaseTrophy(true)},guideRoot,R,16);visible(dropBtn,false);
$("drop-trophy").onclick=()=>{if(trophyHold)releaseTrophy(true);else desktopTrophy()};

// Thumbstick walking and comfortable snap turns. The head never bobs or auto-turns.
function canWalk(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x,z)>MAP_LIMIT)return false;
 // Archive facade, side and rear walls. The middle doorway is passable only when unlocked.
 if(z>=16.88&&z<=18.25&&Math.abs(x)<8.85)return unlocked&&Math.abs(x)<1.38;
 if(z>18.25&&z<27.74&&Math.abs(x)<6.68){
  if(!unlocked||Math.abs(x)>6.10||z>27.15)return false;
  return Math.hypot(x,z-24.3)>1.76
 }
 for(let i=0;i<3;i++){const [lx,lz]=localSpot(i,{x,z});if(lz>=-11.10&&lz<=-10.35&&Math.abs(lx)<5.12)return false;
  if(lz>-10.35&&lz< -1.35&&Math.abs(lx)>4.45&&Math.abs(lx)<5.05)return false;
  if(lz< -1.1&&lz> -10.35&&Math.abs(lx)<4.45){
   if(Math.abs(lx)<2.36&&lz< -5.68&&lz> -6.42)return false;
   if(Math.abs(lx+2.22)<1.50&&Math.abs(lz+8.65)<1.18)return false;
   if(Math.abs(lx-3.45)<.95&&Math.abs(lz+6.65)<.30)return false;
  }
 }
 if(Math.abs(x+7.6)<2.1&&Math.abs(z+6.05)<.35)return false;
 if(Math.hypot(x-2.8,z+2.8)<1.72)return false;
 return true
}
function moveWorld(dx,dz,dt){
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return false;
 const h=worldPos(head);let nx=h.x,nz=h.z;
 // Test axes separately to permit sliding along walls. No vertical movement.
 if(canWalk(nx+dx,nz))nx+=dx;
 if(canWalk(nx,nz+dz))nz+=dz;
 const ax=nx-h.x,az=nz-h.z;rig.object3D.position.x+=ax;rig.object3D.position.z+=az;
 localVelocity.set(ax/Math.max(.001,dt),0,az/Math.max(.001,dt));return Math.hypot(ax,az)>.001;
}
function snapTurn(degrees){
 if(!Number.isFinite(degrees))return;
 const old=worldPos(head);rig.object3D.rotateY(degrees*Math.PI/180);rig.object3D.updateMatrixWorld(true);
 const after=worldPos(head);rig.object3D.position.x+=old.x-after.x;rig.object3D.position.z+=old.z-after.z;
}
function stick(input){const a=input?.gamepad?.axes||[];return a.length>=4?[a[2]||0,a[3]||0]:[a[0]||0,a[1]||0]}
function comfortToggle(){comfortMode=!comfortMode;$("comfort").textContent=comfortMode?"Movement: teleport":"Movement: walk";info(comfortMode?"Teleport-only mode.":"Walk and teleport enabled.");textPanel(comfortBtn,comfortMode?"TELEPORT ONLY":"WALK + TELEPORT");textPanel(wristComfort,comfortMode?"TELEPORT ONLY":"WALK + TELEPORT")}
function updateMotion(time,dt){
 if(!started||!roomReady&&!qaMode||comfortMode||grabState||practiceHold||!$("intro").hidden){moveMode=0;localVelocity.set(0,0,0);return}
 const session=xrSession(),inputs=[...(session?.inputSources||[])],l=inputs.find(i=>i.handedness==="left"&&!i.hand),r=inputs.find(i=>i.handedness==="right"&&!i.hand);
 let [x,y]=session?stick(l):[(keysDown.has("d")?1:0)-(keysDown.has("a")?1:0),(keysDown.has("s")?1:0)-(keysDown.has("w")?1:0)];
 let run=session?!!l?.gamepad?.buttons?.[3]?.pressed:keysDown.has("shift");if(session&&handWalk&&performance.now()-handWalkSince>420&&!l){x=0;y=-.58;run=false}
 if(session){const [turn]=stick(r);if(Math.abs(turn)<.35)snapReady=true;else if(snapReady&&Math.abs(turn)>.75){snapReady=false;snapTurn(turn>0?-30:30);buzz(right,.13,40)}}
 const m=Math.hypot(x,y);if(m<.18){moveMode=0;localVelocity.set(0,0,0);return}
 if(m>1){x/=m;y/=m}const magnitude=Math.min(1,Math.max(0,(m-.18)/.82));
 const q=head.object3D.getWorldQuaternion(new T.Quaternion()),f=new T.Vector3(0,0,-1).applyQuaternion(q);f.y=0;if(f.lengthSq()<.001)f.set(0,0,-1);f.normalize();const side=new T.Vector3(-f.z,0,f.x);
 const desired=f.multiplyScalar(-y).add(side.multiplyScalar(x));if(desired.lengthSq()>1)desired.normalize();
 if(trophyHold)run=false;const seconds=Math.min(.05,Math.max(.001,(dt||16)/1000)),speed=(trophyHold?.90:run?2.55:1.35)*magnitude;
 const moving=moveWorld(desired.x*speed*seconds,desired.z*speed*seconds,seconds);moveMode=moving?(run?2:1):0;
 if(moveMode){movePhase+=seconds*(run?8.5:5.0);if(time-stepClock>(run?340:540)){stepClock=time;if(!narrationActive)tone(run?105:84,.10,0,.020,"triangle")}}
}
const accessBoard=group(-9,1.68,9,world,"0 90 0");box(0,-.14,-.06,3.48,2.96,.13,NAVY,accessBoard);label(0,1.12,.025,3.32,.34,"EXPLORER SETTINGS",accessBoard,R,W,22);
const qualityButton=button(0,.70,.04,3.14,.34,"GRAPHICS: ADAPTIVE",()=>{const modes=["auto","light","standard"];setQuality(modes[(modes.indexOf(perf.quality)+1)%modes.length])},accessBoard,N,20);
const comfortBtn=button(0,.27,.04,3.25,.34,"WALK + TELEPORT",comfortToggle,accessBoard,N,20);
function updateAdmission(){const ready=qaMode||(roomReady&&audioAuthorized);$("start").disabled=!ready;$("vr2").disabled=!ready;$("vr").disabled=!ready;$("permission-status").textContent=qaMode?"QA preview":audioAuthorized?"Audio and microphone authorized.":"Enable audio and microphone to join the experience."}
async function authorizeAudio(){connectRoom();if(!roomNet&&!qaMode){$("permission-status").textContent="Connecting to room. Retry when ready.";return}const btn=$("enable-voice");btn.disabled=true;$("permission-status").textContent="Allow microphone access in your browser.";
 try{const audio=wakeAudio(),voice=roomNet?roomNet.enableVoice():Promise.resolve(true);const [ok,granted]=await Promise.all([audio,voice]);audioAuthorized=!!ok&&!!granted;updateAdmission();if(audioAuthorized){$("permission-status").textContent="Audio and microphone ready. Enter the world.";playVoice("test")}else $("permission-status").textContent="Permission or audio unavailable. Allow microphone access and retry."}catch(e){audioAuthorized=false;updateAdmission();$("permission-status").textContent="Audio permission failed. Retry."}finally{btn.disabled=false}}
function localVoiceStatus(message,enabled,muted,connections,hasMic){
 const e=$("voice-status");if(e)e.textContent=message+" | "+connections+" voice peers";const i=$("voice-status-intro");if(i)i.textContent=message+" | "+connections+" voice peers";const eb=$("enable-voice");if(eb)eb.textContent=audioAuthorized?"Audio and microphone ready":"Enable audio + microphone";
 const b=$("voice-chat");if(b)b.textContent=!hasMic?"Enable microphone":muted?"Unmute mic":"Mute mic";
 const off=$("voice-off");if(off)off.disabled=!enabled;
 for(const item of voiceControls)textPanel(item,hasMic?(muted?"UNMUTE":"MUTE MIC"):"MIC ON");guideSignature="";
}
function toggleVoice(){connectRoom();if(roomNet){roomNet.toggleMute();guideSignature=""}else info("Voice chat requires a connected room.")}
function stopVoice(){roomNet?.disableVoice();if(!started){audioAuthorized=false;updateAdmission()}info("Voice chat off. Use MIC ON to reconnect.")}
const voiceWorldBtn=button(-.80,-.16,.04,1.47,.34,"ENABLE VOICE",toggleVoice,accessBoard,R,16);voiceControls.push(voiceWorldBtn);
const voiceOffBtn=button(.80,-.16,.04,1.47,.34,"VOICE OFF",stopVoice,accessBoard,N,16);
const listenOnlyBtn=button(0,-.59,.04,3.14,.34,"LISTEN TO TEAM",()=>roomNet?.listen(),accessBoard,N,19);
const gazeBtn=button(0,-1.02,.04,3.14,.34,"GAZE SELECT: OFF",()=>{gazeMode=!gazeMode;$("gaze-mode").checked=gazeMode;textPanel(gazeBtn,gazeMode?"GAZE SELECT: ON":"GAZE SELECT: OFF")},accessBoard,N,20);
const frameLabel=label(0,-1.40,.04,3.14,.27,"FPS | Measuring…",accessBoard,NAVY,G,27);
function setQuality(value){perf.quality=["auto","light","standard"].includes(value)?value:"auto";$("quality").value=perf.quality;applyQuality(perf.quality==="light"?0:1);textPanel(qualityButton,"GRAPHICS: "+(perf.quality==="auto"?"ADAPTIVE":perf.quality.toUpperCase()));}
const wristMic=button(-.255,-.507,.025,.48,.12,"MIC ON",toggleVoice,guideRoot,N,12);voiceControls.push(wristMic);
button(.255,-.507,.025,.48,.12,"VOICE OFF",stopVoice,guideRoot,R,12);
const wristComfort=button(0,-.647,.025,1.00,.12,"WALK + TELEPORT",comfortToggle,guideRoot,N,16);
window.addEventListener("keydown",e=>{if(!["INPUT","TEXTAREA","SELECT"].includes(e.target?.tagName)){const k=e.key.toLowerCase();if(["w","a","s","d","shift"].includes(k))keysDown.add(k);if(k==="arrowleft")snapTurn(30);if(k==="arrowright")snapTurn(-30)}});
window.addEventListener("keyup",e=>keysDown.delete(e.key.toLowerCase()));window.addEventListener("blur",()=>keysDown.clear());

// Optional experiential onboarding: practice a movement, a selection and a physical pickup.
const training=group(6,0,-6.0),trainingSign=group(0,2.37,0,training);
box(0,0,-.10,4.20,1.0,.22,NAVY,trainingSign);label(0,.24,.03,4.0,.40,"EXPLORER ACADEMY",trainingSign,R,W,22);
const trainStatus=label(0,-.25,.04,4.0,.43,"1 | MOVE TO THE GREEN RING",trainingSign,NAVY,W,27);
for(const x of [-1.9,1.9])box(x,.9,-.1,.18,1.8,.20,G,training);
const greenRing=el("a-ring",{position:"6 .042 -4.2",rotation:"-90 0 0",radiusInner:.55,radiusOuter:.68,material:"shader:flat;color:#35b67f;side:double"});
greenRing.setAttribute("animation__pulse",{property:"scale",from:"1 1 1",to:"1.10 1.10 1.10",dir:"alternate",loop:true,dur:1200,easing:"easeInOutSine"});
const orbOrigin=new T.Vector3(5.15,1.18,-5.65),orbGoal=new T.Vector3(6.85,1.18,-5.65);
for(const x of [orbOrigin.x,orbGoal.x]){cyl(x,.49,-5.65,.36,.96,NAVY);cyl(x,.99,-5.65,.39,.10,G)}
const practiceOrb=ball(orbOrigin.x,orbOrigin.y,orbOrigin.z,.21,"#f5d37a");
practiceOrb.id="training-orb";practiceOrb.setAttribute("material",{color:"#f5d37a",emissive:"#9c620e",emissiveIntensity:.38,roughness:.3});
const practiceSlot=cyl(orbGoal.x,1.055,orbGoal.z,.28,.04,"#146443",world,.28,24);
practiceSlot.id="training-drop";
const slotLabel=group(orbGoal.x,.69,-5.18);label(0,0,0,.75,.24,"PLACE HERE",slotLabel,NAVY,W,11);
const trainSkip=button(0,1.34,.03,1.60,.33,"SKIP PRACTICE",()=>{trainingSkipped=true;guideSignature="";info("Practice skipped. Explore the galleries.")},training,R,16);
const trainDone=button(0,1.34,.03,1.60,.33,"EXPLORE",()=>{trainingSkipped=true;travel(...spot(0,0,-4.05))},training,GREEN,15);visible(trainDone,false);
let trainingStart=0;
function trainingProgress(n){if(n<=trainingStep)return;trainingStep=n;guideSignature="";sfx("good");bothBuzz(.24,65);
 textPanel(trainStatus,n===1?"2 | TOUCH THE GOLD ORB":n===2?"3 | GRAB AND PLACE":"READY! EXPLORE THE MUSEUM");
 if(n===3){visible(trainSkip,false);visible(trainDone,true);telemetry("heartbeat",{detail:"Training complete",elapsed:trainingStart?Math.round((performance.now()-trainingStart)/1000):0});info("Training complete! You are ready to explore.")}
}
function pickPractice(controller){if(trainingStep===0&&at(...trainingSpot,2.6))trainingProgress(1);
 if(!at(...trainingSpot,3.2)||trainingStep>=3||trainingSkipped||practiceHold||grabState||trophyHold)return false;
 if(trainingStep===1){trainingProgress(2);suppressClickUntil=performance.now()+240;return true}
 if(trainingStep!==2)return false;practiceHold=controller;practiceSelected=false;buzz(controller,.30,75);info("Move the orb to the green stand. Release.");return true
}
function finishPractice(controller,cancel=false){if(practiceHold!==controller)return;practiceHold=null;suppressClickUntil=performance.now()+240;
 const current=worldPos(practiceOrb),hit=rayHit(controller);
 if(!cancel&&(current.distanceTo(orbGoal)<.58||hit===practiceSlot)){practiceOrb.object3D.position.copy(orbGoal);trainingProgress(3)}
 else{practiceOrb.object3D.position.copy(orbOrigin);info("Try again. Release over the green stand.")}
}
click(practiceOrb,()=>{if(!at(...trainingSpot,3.2)||trainingSkipped||trainingStep>=3)return;if(trainingStep===0)trainingProgress(1);if(trainingStep===1){trainingProgress(2);return}
 if(!xrSession()||gazeMode){practiceSelected=true;practiceOrb.setAttribute("material","emissiveIntensity",.9);info("Select the green stand.")}});
click(practiceSlot,()=>{if(trainingStep===2&&practiceSelected){practiceSelected=false;practiceOrb.object3D.position.copy(orbGoal);trainingProgress(3)}});
function updateTraining(time,cam){if(trainingSkipped||trainingStep>=3)return;
 if(started&&trainingStep===0&&Math.hypot(cam.x-trainingSpot[0],cam.z-trainingSpot[1])<1.0){trainingStart=performance.now();trainingProgress(1)}
 if(practiceHold){const q=practiceHold.object3D.getWorldQuaternion(new T.Quaternion()),pos=worldPos(practiceHold).add(new T.Vector3(0,0,-.24).applyQuaternion(q));practiceOrb.object3D.position.copy(pos)}
 else if(!practiceSelected)practiceOrb.object3D.position.y=orbOrigin.y+Math.sin(time*.002)*.035;
}
// Avatar studio: genuine planar reflection, rendered only close to the mirror.
const studio=group(-7.6,0,-6.05);
box(0,1.53,-.13,4.0,3.06,.26,NAVY,studio);box(0,1.53,.02,3.62,2.72,.10,G,studio);
const mirrorHolder=group(0,1.53,.085,studio);mirrorHolder.id="avatar-mirror";
let mirrorMesh=null;
if(window.HeritageReflector){mirrorMesh=new window.HeritageReflector(new T.PlaneGeometry(3.39,2.48),{textureWidth:512,textureHeight:384,multisample:0,color:0xaaaaaa,clipBias:.003});mirrorHolder.setObject3D("mesh",mirrorMesh)}
else plane(0,0,0,3.39,2.48,"#8fa7c6",mirrorHolder);
label(0,3.31,.09,3.95,.41,"AVATAR STUDIO",studio,R,W,21);
const mirrorName=label(0,.15,.09,3.47,.26,"LOOK IN THE MIRROR",studio,NAVY,W,19);
for(const x of [-2.1,2.1]){box(x,1.4,-.05,.12,2.8,.18,G,studio);ball(x,2.95,.07,.10,"#e8d6a0",studio)}
// Optional chronological sound challenge, reinforcing the final code logic.
const garden=group(9,0,8.0,world,"0 180 0");
box(0,2.2,-.11,4.9,.84,.22,NAVY,garden);label(0,2.36,.025,4.7,.37,"HERITAGE CHIMES",garden,R,W,24);
const chimeStatus=label(0,1.98,.03,4.7,.30,"RING THE YEARS: OLDEST FIRST",garden,NAVY,W,30);
let chimeStep=0;const chimeYears=[1886,1922,1885],chimeTones=[523.25,659.25,392.0],chimeMeshes=[],chimeButtons=[];
function ringChime(i){if(!at(9,8,5.4)){info("Move closer to the chimes.");return}const correct=[2,0,1];if(correct[chimeStep]!==i){chimeStep=0;textPanel(chimeStatus,"TRY AGAIN | OLDEST FIRST");sfx("bad");return}
 chimeStep++;const b=chimeMeshes[i];b.setAttribute("animation__chime",{property:"rotation",from:"0 0 -8",to:"0 0 8",dir:"alternate",loop:3,dur:180,easing:"easeInOutSine"});tone(chimeTones[i],.55,0,.065,"sine");bothBuzz(.28,70);chimeButtons[i].face.setAttribute("material","color",GREEN);
 if(chimeStep===3){textPanel(chimeStatus,"EXCELLENT! CHRONOLOGY MASTER");sfx("win");telemetry("heartbeat",{detail:"Bonus chronology challenge complete"});setTimeout(()=>{chimeStep=0;textPanel(chimeStatus,"RING THE YEARS: OLDEST FIRST");chimeButtons.forEach(x=>x.face.setAttribute("material","color",N))},3000)}else textPanel(chimeStatus,chimeStep+"/3 | NEXT YEAR")
}
for(let i=0;i<3;i++){const x=(i-1)*1.55;box(x,1.22,-.08,.10,1.20,.16,G,garden);const bell=group(x,1.27,.15,garden);cone(0,0,0,.40,.19,.53,"#d6b66e",bell,24);cyl(0,-.27,0,.41,.07,"#efcf81",bell,.41,24);ball(0,-.35,0,.082,NAVY,bell);chimeMeshes.push(bell);click(bell,()=>ringChime(i));chimeButtons.push(button(x,.56,.06,1.38,.40,String(chimeYears[i]),()=>ringChime(i),garden,N,6))}
for(const x of [-2.4,2.4])box(x,.75,-.12,.15,1.5,.23,G,garden);
// Ambient fountain sculpture and garden benches. Static geometry, restrained animation.
staticBuild=true;const fountain=group(2.8,0,-2.8);
cyl(0,.13,0,1.62,.26,STONE,fountain,1.62,40);cyl(0,.29,0,1.45,.08,"#427fb2",fountain,1.45,40);
cyl(0,.63,0,.18,.70,G,fountain,.18,16);cyl(0,1.03,0,.62,.12,STONE,fountain,.62,32);cyl(0,1.14,0,.51,.07,"#427fb2",fountain,.51,32);
staticBuild=false;for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*.40,z=Math.sin(a)*.40;const d=ball(x,1.23,z,.045,"#b2def4",fountain);d.setAttribute("animation__water",{property:"position",from:p(x,1.23,z),to:p(x*2.9,.40,z*2.9),dur:1250+i*63,loop:true,easing:"easeInQuad"})}
staticBuild=true;for(const side of [-1,1])for(const z of [-9,5,11]){const bench=group(side*10,0,z,world,p(0,side*90,0));box(0,.50,0,1.85,.15,.48,"#cab89d",bench);box(0,.87,.22,1.85,.54,.11,"#a18d71",bench);for(const x of [-.68,.68])box(x,.24,0,.13,.48,.38,NAVY,bench)}
// Live wayfinding map: update at 2 Hz, no camera render cost.
staticBuild=false;const mapBoard=group(-4.7,1.74,7.8,world,"0 180 0");box(0,0,-.10,4.35,3.10,.22,NAVY,mapBoard);
const mapCanvas=document.createElement("canvas");mapCanvas.width=1024;mapCanvas.height=760;const mapTex=new T.CanvasTexture(mapCanvas);mapTex.colorSpace=T.SRGBColorSpace;mapTex.minFilter=T.LinearFilter;
layoutTag(imagePlane(0,.10,.035,4.13,2.80,mapTex,mapBoard),4.13,2.80,"live map graphic");label(0,1.76,.035,4.20,.37,"HERITAGE PARK | LIVE MAP",mapBoard,R,W,26);
function updateWorldMap(){const c=mapCanvas.getContext("2d"),cx=512,cy=335,scale=9.05;c.fillStyle="#18254a";c.fillRect(0,0,1024,760);c.fillStyle="#e3d6bb";c.beginPath();c.arc(cx,cy,scale*31,0,Math.PI*2);c.fill();
 function pt(x,z){return [cx+x*scale,cy+z*scale]}function room(x,z,name,color){const [u,v]=pt(x,z);c.fillStyle=color;const w=name==="MIRROR"||name==="TRAINING"?128:150;c.fillRect(u-w/2,v-25,w,50);c.fillStyle=W;c.font="bold 22px Arial";c.textAlign="center";c.textBaseline="middle";c.fillText(name,u,v)}
 c.strokeStyle="#a49b88";c.lineWidth=30;c.beginPath();c.moveTo(cx-24*scale,cy);c.lineTo(cx+24*scale,cy);c.moveTo(cx,cy-24*scale);c.lineTo(cx,cy+25*scale);c.stroke();
 room(-19,0,"LIBERTY","#276a67");room(0,-19,"WASHINGTON","#273591");room(19,0,"LINCOLN","#a81739");room(0,23,"ARCHIVE",NAVY);room(-8,-6,"MIRROR","#426799");room(8,-6,"TRAINING","#146443");room(10,9,"CHIMES","#735522");
 c.fillStyle="#273591";c.font="bold 26px Arial";c.textAlign="center";c.fillText("PLAZA",cx,cy+58);
 const dots=[];function dot(pos,color,name,num){const [u,v]=pt(pos[0],pos[2]);let x=u,y=v;for(let i=0;i<12&&dots.some(d=>Math.hypot(d.x-x,d.y-y)<24);i++){const a=(i+1)*2.4;x=u+Math.cos(a)*29;y=v+Math.sin(a)*29}dots.push({x,y,name,color,num});c.strokeStyle="#18254a";c.lineWidth=2;c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.stroke();c.fillStyle=color;c.beginPath();c.arc(x,y,13,0,Math.PI*2);c.fill();c.strokeStyle=W;c.lineWidth=3;c.stroke();c.fillStyle=W;c.font="bold 16px Arial";c.textAlign="center";c.textBaseline="middle";c.fillText(String(num),x,y)}
 for(const [n,a] of avatarMap)dot(a.target.h,avatars[n-1]?.color||R,avatars[n-1]?.name||String(n),n);dot(readPos(head),R,"YOU",slot||1);
 c.fillStyle=G;c.font="bold 25px Arial";c.textAlign="center";c.fillText("NORTH  •  "+players+"/6 EXPLORERS",512,29);
 dots.sort((a,b)=>a.num-b.num).forEach((d,i)=>{const x=62+(i%3)*325,y=659+Math.floor(i/3)*37;c.fillStyle=d.color;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();c.strokeStyle=W;c.stroke();c.fillStyle=W;c.font="bold 22px Arial";c.textAlign="left";c.fillText(d.num+" · "+d.name,x+20,y,290)});c.fillStyle="#cad9f7";c.font="20px Arial";c.textAlign="center";c.fillText("Follow gold markers. Explore at your own pace.",512,734);mapTex.needsUpdate=true
}

// Shared anonymous avatars. Network data is limited to positions, orientation, wave and progress.
const v3=()=>new T.Vector3(),q4=()=>new T.Quaternion();
function readPos(e){const a=worldPos(e);return [a.x,a.y,a.z].map(x=>Math.round(x*100)/100)}
function pose(){const pos=readPos(head),rot=head.object3D.getWorldQuaternion(q4()),euler=new T.Euler().setFromQuaternion(rot,"YXZ"),vr=scene.is("vr-mode");
 const fallback=(s)=>{const offset=new T.Vector3(s*.28,-.48,.08).applyAxisAngle(new T.Vector3(0,1,0),euler.y);return [pos[0]+offset.x,pos[1]+offset.y,pos[2]+offset.z]};
 const bounded=(value,side)=>validVec(value)&&Math.hypot(value[0]-pos[0],value[1]-pos[1],value[2]-pos[2])<2.6?value:fallback(side);return {h:pos,yaw:Math.round(euler.y*100)/100,pitch:Math.round(euler.x*100)/100,l:bounded(vr&&hasHand("left")&&handInputs.left.valid?handInputs.left.wrist.toArray():vr&&hasController("left")?readPos(left):fallback(-1),-1),r:bounded(vr&&hasHand("right")&&handInputs.right.valid?handInputs.right.wrist.toArray():vr&&hasController("right")?readPos(right):fallback(1),1),mode:moveMode,phase:Math.round(movePhase*100)/100,vr:!!xrSession()}}
function validVec(a){return Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.abs(a[0])<=35&&a[1]>=-2&&a[1]<=6&&Math.abs(a[2])<=35}
function validPose(o){return !!o&&validVec(o.h)&&validVec(o.l)&&validVec(o.r)&&Number.isFinite(o.yaw)&&Math.abs(o.yaw)<=7&&(o.pitch===undefined||Number.isFinite(o.pitch)&&Math.abs(o.pitch)<=2)&&(o.mode===undefined||[0,1,2].includes(o.mode))}
function makeAvatar(n,initial){
 const profile=avatars[n-1]||avatars[0],g=group(0,0,0),body=group(0,0,0,g),skull=group(0,0,0,g),hands=[group(0,0,0,g),group(0,0,0,g)],color=profile.color;g.id="explorer-"+n;
 cyl(0,-.44,0,.225,.49,color,body,.185,16);ball(0,-.20,0,.235,color,body,"1 .75 .66");
 box(0,-.32,-.157,.30,.23,.04,color,body);box(0,-.48,-.161,.032,.36,.034,"#ece7d9",body);box(0,-.64,0,.40,.075,.28,NAVY,body);
 const legs=[-1,1].map(side=>{const hip=group(side*.112,-.66,0,body),knee=group(0,-.39,0,hip);cyl(0,-.18,0,.088,.37,NAVY,hip,.10,10);ball(0,0,0,.09,NAVY,knee);cyl(0,-.17,0,.075,.34,color,knee,.083,10);box(0,-.36,-.045,.17,.13,.26,"#e3e9f4",knee);return {hip,knee}});
 const shoulderBadge=label(0,-.34,-.227,.22,.13,"HQ",body,N,W,3);shoulderBadge.setAttribute("rotation","0 180 0");
 ball(0,0,0,.15,profile.skin,skull,"1 1.12 .94");
 ball(0,.085,.018,.151,profile.hair,skull,"1 .75 .96");
 for(const side of [-1,1]){ball(side*.147,-.015,0,.038,profile.skin,skull,".65 1.2 .75");ball(side*.055,.010,-.137,.025,W,skull,"1 .66 .43");ball(side*.055,.010,-.149,.012,"#202438",skull,"1 .80 .42")}
 ball(0,-.019,-.144,.034,profile.skin,skull,".68 .90 1");box(0,-.073,-.129,.074,.012,.015,"#6b4035",skull);
 if(n===2||n===5){ball(0,.13,.008,.156,color,skull,"1 .42 1");box(0,.105,-.127,.22,.024,.17,color,skull)}
 if(n===4){for(const side of [-1,1])ball(side*.143,.010,.036,.074,profile.hair,skull,".8 1.35 .78")}
 if(n===6){box(0,.012,-.146,.21,.045,.018,NAVY,skull);box(0,.012,-.157,.018,.019,.012,G,skull)}

 for(let hand of hands){ball(0,0,0,.076,profile.skin,hand,".82 1.1 1");box(0,0,.055,.12,.11,.075,color,hand);ball(.06,-.015,-.015,.029,profile.skin,hand)}
 const arms=[-1,1].map(side=>{const upper=group(0,0,0,g),fore=group(0,0,0,g);cyl(0,0,0,.072,1,color,upper,.078,10);cyl(0,0,0,.060,1,color,fore,.067,10);return {upper,fore,side}});
 const tag=label(0,.32,0,.86,.19,profile.name.toUpperCase()+" · "+n,g,N,W,16);const name=tag;const state={g,body,skull,hands,name,legs,arms,target:initial,wave:0,phase:0,voice:false,muted:false};avatarMap.set(n,state);
 g.object3D.position.fromArray(initial.h);skull.object3D.rotation.y=initial.yaw;body.object3D.rotation.y=initial.yaw;
 loadAvatarGLB(n,state,profile);
 for(let i=0;i<2;i++)hands[i].object3D.position.fromArray((i===0?initial.l:initial.r).map((x,j)=>x-initial.h[j]));
 return state;
}
// Kenney Mini Characters (CC0) — cached GLBs, animated at runtime. Procedural fallback remains visible until a successful load.
function setReflectionLayer(a){a.g.object3D.traverse(o=>o.layers.set(2));a.name.object3D.visible=false}
function ensureLocalAvatar(n){if(!n||localAvatarSlot===n)return;if(localAvatar)disposeAvatar(localAvatar);localAvatar=makeAvatar(n,pose());avatarMap.delete(n);localAvatarSlot=n;localAvatar.local=true;localAvatar.g.id="local-reflection-avatar";setReflectionLayer(localAvatar);localAvatar.g.object3D.visible=false;textPanel(mirrorName,"YOU ARE "+avatars[n-1].name.toUpperCase())}
function loadAvatarGLB(n,a,profile){
 const holder=group(0,-1.53,0,a.g);holder.object3D.rotation.y=a.target.yaw+Math.PI;holder.id="avatar-model-"+n;
 holder.addEventListener("model-loaded",event=>{
  const model=event.detail?.model||holder.getObject3D("mesh");if(!model)return;
  try{
   holder.object3D.updateMatrixWorld(true);let bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y;
   if(!Number.isFinite(height)||height<=.01||height>10)throw Error("invalid avatar height");
   model.scale.multiplyScalar(1.53/height);holder.object3D.updateMatrixWorld(true);
   bounds=new T.Box3().setFromObject(model);const origin=worldPos(holder);model.position.y+=origin.y-bounds.min.y;
   holder.object3D.updateMatrixWorld(true);
   const clips=model.animations||event.detail?.model?.animations||[];
   const mixer=new T.AnimationMixer(model),actions={};for(const name of ["idle","walk","sprint"]){const clip=clips.find(x=>x.name.toLowerCase()===name);if(!clip)throw Error("Missing "+name+" animation");actions[name]=mixer.clipAction(clip)}
   a.glb={holder,model,mixer,actions,active:"idle",headBone:model.getObjectByName("head"),armBones:[model.getObjectByName("arm-left"),model.getObjectByName("arm-right")]};
   actions.idle.play();for(const e of [a.body,a.skull,...a.hands,...a.arms.flatMap(x=>[x.upper,x.fore])])visible(e,false);
   const badge=label(0,-.25,-.22,.20,.105,"HQ",holder,profile.color,W,3);badge.setAttribute("rotation","0 180 0");badge.object3D.position.y=1.08;
   a.g.setAttribute("data-model-ready","true");holder.setAttribute("data-animation","idle");if(a.local)setReflectionLayer(a);
  }catch(err){console.warn("Avatar fallback",n,err);holder.remove()}
 });
 holder.addEventListener("model-error",()=>{holder.remove();console.warn("Avatar GLB unavailable; procedural fallback",n)});
 holder.setAttribute("gltf-model","assets/avatars/explorer-"+n+".glb");
}
function animateAvatarGLB(a,dt){
 if(!a.glb)return;const g=a.glb,q=a.target,mode=q.mode||0,next=mode===2?"sprint":mode===1?"walk":"idle";
 g.holder.object3D.rotation.y=q.yaw+Math.PI;g.holder.object3D.position.y=-Math.min(1.53,Math.max(.85,q.h[1]-.06));
 if(g.active!==next){g.actions[g.active].fadeOut(.18);g.actions[next].reset().fadeIn(.18).play();g.active=next;g.holder.setAttribute("data-animation",next)}
 g.mixer.update(Math.min(.12,Math.max(.001,(dt||16)/1000)));
 if(q.vr){
  if(g.headBone&&Number.isFinite(q.pitch))g.headBone.rotation.x=q.pitch;
  g.holder.object3D.updateMatrixWorld(true);
  for(let i=0;i<2;i++){const bone=g.armBones[i];if(!bone?.parent)continue;const at=bone.getWorldPosition(new T.Vector3()),target=new T.Vector3(...(i===0?q.l:q.r));const d=target.sub(at);
   if(d.lengthSq()<.006)continue;
   const inv=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();d.normalize().applyQuaternion(inv);bone.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),d)}
 }
}

function receive(n,o,remoteMask,wave,puzzle,trophy,voice,muted){
 if(!Number.isInteger(n)||n<1||n>6||n===slot||!validPose(o))return;
 let a=avatarMap.get(n)||makeAvatar(n,o);a.target=o;a.wave=Math.min(Date.now()+3000,Math.max(0,wave));if(a.voice!==voice||a.muted!==muted){a.voice=voice;a.muted=muted;textPanel(a.name,(avatars[n-1]?.name||"Explorer "+n).toUpperCase()+(voice?(muted?" | LISTEN":" | MIC"):""))}mergeMask(remoteMask);acceptPuzzle(n,puzzle);receiveTrophy(n,trophy);
}
function disposeAvatar(a){a.glb?.mixer.stopAllAction();if(a.glb)a.glb.mixer.uncacheRoot(a.glb.model);a.g.remove()}
function remove(n){if(trophyState?.owner===n&&trophyState.mode!=="rest"&&slot>0&&slot===Math.min(slot,...[...avatarMap.keys()].filter(k=>k!==n))){trophyState={...trophyState,rev:trophyState.rev+1,seq:0,author:puzzleAuthor,owner:slot,mode:"flight",v:[0,0,0]};trophySeq=0;if(roomNet)roomNet.broadcast()}const a=avatarMap.get(n);if(a){disposeAvatar(a);avatarMap.delete(n)}const ghost=remoteHeld.get(n);if(ghost){ghost.remove();remoteHeld.delete(n)}}
function networkStatus(message,count,id,room,peers=[]){
 const before=roomReady;players=count;slot=id;netMessage=message;roster=peers;roomReady=qaMode||id>0;
 const full=/ROOM FULL/.test(message),identity=id?avatars[id-1]?.name||"Explorer "+id:"";
 const status=full?"ROOM FULL | 6/6":message+" | "+count+"/6 connected"+(identity?" | You: "+identity:"");
 $("network").textContent=status;$("room-status").textContent=status;$("room-status").classList.toggle("full",full);
 $("room-roster").textContent=identity?["You: "+identity,...peers.map(n=>avatars[n-1]?.name||"Explorer "+n)].join(" · "):"No slot reserved.";
 textPanel(teamPanel,full?"ROOM FULL":count+"/6 | "+(identity||"Joining"));
  $("room").textContent=room;$("retry-room").hidden=roomReady&&peers.length>0;updateAdmission();
 if(id>0){ensureLocalAvatar(id)}
 if(id>0&&!spawned){spawned=true;const sp=[[0,3.8],[0,.5],[-2.3,1.5],[2.3,1.5],[-2.3,4.5],[2.3,4.5]][id-1];travel(...sp);const angle=Math.atan2(-sp[0],-(2.2-sp[1]));rig.object3D.rotation.y=-angle;rig.object3D.updateMatrixWorld(true)}
 if(before&&!roomReady&&started){audioAuthorized=false;updateAdmission();started=false;$("intro").hidden=false;if(xrSession())scene.exitVR();info("Connection lost. Rejoin the room.")}
 guideSignature="";
}
function updateTimers(){for(let i=0;i<3;i++){const b=badgePanels[i],done=!!(mask&(1<<i));if(done){if(challengeClock[i]){challengeElapsed[i]=Math.floor((performance.now()-challengeClock[i])/1000);challengeClock[i]=0}textPanel(b.timer,challengeElapsed[i]?"DONE "+formatTime(challengeElapsed[i]):"DONE")}else if(challengeClock[i]){const remain=challengeLimit[i]-Math.floor((performance.now()-challengeClock[i])/1000);textPanel(b.timer,remain>=0?formatTime(remain):"+"+formatTime(-remain));b.timer.children[0].setAttribute("material","color",remain<0?R:N)}else textPanel(b.timer,formatTime(challengeLimit[i]))}}
function formatTime(sec){return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")}
function tick(time,dt){
 samplePerformance(dt);if(!started&&!qaMode)return;updateHands(time);updateMotion(time,dt);const alpha=1-Math.exp(-Math.min(dt||16,100)/100),cam=worldPos(head);
 wristUpdate(cam);dragTile();updateTrophy(dt);updateReward(time,cam);if(dropBtn.object3D.visible!==!!trophyHold)visible(dropBtn,!!trophyHold);
 if(localAvatar){const near=cam.distanceToSquared(new T.Vector3(-7.6,1.53,-6.05))<(perf.level?64:21);if(near&&!localAvatar.g.object3D.visible)setReflectionLayer(localAvatar);localAvatar.g.object3D.visible=near;if(near){localAvatar.target=pose();localAvatar.g.object3D.position.fromArray(localAvatar.target.h)}}
 updateTraining(time,cam);
 const activeAvatars=[...avatarMap.values(),...(localAvatar?.g.object3D.visible?[localAvatar]:[])];for(const a of activeAvatars){
  const q=a.target,root=a.g.object3D,tar=new T.Vector3(...q.h);if(root.position.distanceToSquared(tar)>25)root.position.copy(tar);else root.position.lerp(tar,alpha);if(!a.local)a.name.object3D.lookAt(new T.Vector3(cam.x,root.position.y+.32,cam.z));if(a.glb){a.animationDt=(a.animationDt||0)+(dt||16);if(a.animationDt>=(root.position.distanceToSquared(cam)>100?80:perf.level?22:33)){animateAvatarGLB(a,a.animationDt);a.animationDt=0}continue}a.skull.object3D.rotation.y=q.yaw;a.body.object3D.rotation.y=q.yaw;
  a.hands.forEach((hand,i)=>{let t=new T.Vector3(...(i===0?q.l:q.r)).sub(root.position);
   if(i===1&&a.wave>Date.now()){t.x+=.13*Math.sin(time*.012);t.y+=.35}
   hand.object3D.position.lerp(t,alpha);
  });
  const yaxis=new T.Vector3(0,1,0);a.arms.forEach((arm,i)=>{const shoulder=new T.Vector3(arm.side*.225,-.24,0).applyAxisAngle(yaxis,q.yaw),hand=a.hands[i].object3D.position.clone(),elbow=shoulder.clone().lerp(hand,.52);elbow.y-=.13;function limb(node,p1,p2){const d=p2.clone().sub(p1),len=d.length();node.object3D.position.copy(p1).lerp(p2,.5);node.object3D.scale.set(1,Math.max(.03,len),1);if(len>.001)node.object3D.quaternion.setFromUnitVectors(yaxis,d.normalize())}limb(arm.upper,shoulder,elbow);limb(arm.fore,elbow,hand)});
  if(!a.local){const target=new T.Vector3(cam.x,root.position.y+.32,cam.z);a.name.object3D.lookAt(target)}
  // A soft bob only for the floating torso; never rotate the viewer.
  const mode=q.mode||0;a.phase+=(dt||16)/1000*(mode===2?10:5.2);const amp=mode===2?.85:mode===1?.48:0;
  a.legs.forEach((leg,i)=>{const cycle=a.phase+i*Math.PI,hip=Math.sin(cycle)*amp;leg.hip.object3D.rotation.x+=(hip-leg.hip.object3D.rotation.x)*alpha;const knee=Math.max(0,-Math.cos(cycle))*amp*.7;leg.knee.object3D.rotation.x+=(knee-leg.knee.object3D.rotation.x)*alpha});
  a.body.object3D.position.y=mode?.018*Math.sin(a.phase*2):0;
 }
 if(Math.floor(time/250)!==Math.floor((time-(dt||16))/250)){
  updateTimers();if(Math.floor(time/500)!==Math.floor((time-(dt||16))/500))updateWorldMap();
  routeUpdate(time,cam);updateListener();
  for(const item of nearControls){const near=nearExhibit(item.i);if(item.wasNear!==near){item.wasNear=near;textPanel(item.instruction,near?"START CHALLENGE":"Follow the gold path.")}const active=near&&badgePanels[item.i].kiosk.object3D.visible;if(item.start.object3D.visible!==active)visible(item.start,active);const bp=badgePanels[item.i];for(const control of [bp.detail,bp.listen,bp.back])if(control.object3D.visible!==near)visible(control,near);if(!near&&bp.challenge.object3D.visible)closeChallenge(item.i)}
  if(unlocked&&cam.z>18.3&&cam.z<27.4&&Math.abs(cam.x)<6.2)celebrate();
  refreshGuide();
 }
}
AFRAME.registerComponent("heritage-loop",{tick});
scene.setAttribute("heritage-loop","");
function start(){
 if(started||(!qaMode&&(!roomReady||!audioAuthorized)))return;started=true;wakeAudio().then(ok=>{if(ok){musicStep();prefetch()}});$("intro").hidden=true;info("Follow the gold lights. Look around. Press A for the next objective.");if(narrators[narrator]?.kind!=="legacy")playVoice("welcome");
 connectRoom();roomNet?.listen();telemetry("start");
}
function connectRoom(){if(roomNet)return;
 if(qaMode){networkStatus("QA offline",1,1,"qa");return}
 if(window.startMuseumRoom)roomNet=window.startMuseumRoom({pose,validPose,mask:()=>mask,wave:()=>waveUntil,puzzle:localPuzzle,trophy:trophyPacket,receive,remove,status:networkStatus,voiceStatus:localVoiceStatus,diagnostics:d=>{const e=$("network-details"),v=$("network-summary"),label=r=>{const transport=r.data?.local==="relay"||r.data?.remote==="relay"?"TURN":r.route==="local"?"local tab":r.route==="relayed"?"peer relay":"WebRTC";return avatars[r.slot-1].name+": "+r.route+" / "+r.ice+" ("+transport+")"};if(e)e.textContent=d.routes.length?d.routes.map(label).join(" · "):"No remote players yet. Share this exact room link.";if(v)v.textContent=(d.hasTurn?"TURN configured":"Direct mode · no TURN configured")+" | "+d.roster.length+" remote | "+d.voice+" voice | "+(d.pending.length?"connecting "+d.pending.length+" | ":"")+(d.lastFailure||"");const r=$("network-quick");if(r)r.textContent=d.roster.length+" live · "+d.voice+" voice"+(d.hasTurn?" · TURN ready":" · direct mode");},event:telemetry});
 else networkStatus("Network library unavailable | reload",0,0,"");
}
$("start").onclick=start;$("retry-room").onclick=()=>roomNet?roomNet.retry():connectRoom();$("listen-team").onclick=()=>{connectRoom();roomNet?.listen()};$("download-logs").onclick=()=>window.HeritageTelemetry?.download();setInterval(()=>{if(roomReady)telemetry("heartbeat")},30000);$("gaze-mode").onchange=e=>{gazeMode=e.target.checked};
let enteringVR=false;
function enterImmersive(){
 if(enteringVR||xrSession()||(!qaMode&&(!roomReady||!audioAuthorized)))return;
 roomNet?.listen();
 if(!navigator.xr){$("xr-status").textContent="Immersive VR unavailable. Open in Meta Quest Browser over HTTPS.";return}
 enteringVR=true;$("xr-status").textContent="Starting immersive VR...";try{scene.renderer?.xr?.setFramebufferScaleFactor?.(perf.quality==="light"?.82:perf.quality==="standard"?1:.95)}catch(e){}
 wakeAudio();
 // The XR request is made in the original click handler, before networking or asynchronous work.
 try{Promise.resolve(scene.enterVR()).then(()=>{
  enteringVR=false;
  if(!xrSession()){if(scene.is("vr-mode"))scene.exitVR();$("xr-status").textContent="This is a flat preview. Use Meta Quest Browser and allow immersive VR.";return}
  start();document.body.classList.add("in-vr");$("mouse").setAttribute("raycaster","enabled",false);$("xr-status").textContent="Immersive VR active.";
 }).catch(e=>{enteringVR=false;$("intro").hidden=false;$("xr-status").textContent="VR could not start. Allow immersive VR and try again.";console.warn(e)})}
 catch(e){enteringVR=false;$("xr-status").textContent="VR could not start. Reload and try again.";console.warn(e)}
}
$("vr").onclick=enterImmersive;
$("music").onclick=musicToggle;
$("next-objective").onclick=nextObjective;
$("home").onclick=()=>travel(...plaza);$("voice-chat").onclick=toggleVoice;$("voice-off").onclick=stopVoice;$("comfort").onclick=comfortToggle;$("enable-voice").onclick=authorizeAudio;
$("replay-clue").onclick=()=>playVoice(lastCue);
$("test-audio").onclick=testSound;
$("test-audio-small").onclick=testSound;
$("narrator").onchange=e=>chooseVoice(e.target.value,true);
$("narrator-small").onchange=e=>chooseVoice(e.target.value,true);
$("voice-volume").oninput=e=>{voiceVolume=Number(e.target.value);if(activeAudio)activeAudio.volume=voiceVolume};
initVoicePool();
$("reconnect").onclick=()=>roomNet&&roomNet.retry();
// One shared room per link; no random per-device room switching.
$("copy").onclick=()=>{const u=new URL(location.href);if(roomNet)u.searchParams.set("room",roomNet.room);u.searchParams.delete("qa");u.searchParams.delete("netqa");u.searchParams.delete("relay-test");navigator.clipboard?.writeText(u.toString()).then(()=>info("Room link copied.")).catch(()=>info("Copy this page address from the browser."))};
scene.addEventListener("enter-vr",()=>{if(!xrSession())return;start();document.body.classList.add("in-vr");$("mouse").setAttribute("raycaster","enabled",false);visible(guideRoot,false);refreshGuide(true)});
scene.addEventListener("exit-vr",()=>{if(grabState)releaseTile(grabState.controller,true);releaseTrophy(true);if(practiceHold)finishPractice(practiceHold,true);document.body.classList.remove("in-vr");$("mouse").setAttribute("raycaster","enabled",true);visible(guideRoot,false);refreshGuide(true)});
function readyForXR(){if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(ok=>{$("vr").hidden=!ok;$("vr2").hidden=!ok;$("xr-status").textContent=ok?"Immersive VR supported. Enter when ready.":"Flat preview only on this device."}).catch(()=>$("xr-status").textContent="Unable to verify immersive VR.");else $("xr-status").textContent="Flat preview only. Use Meta Quest Browser for VR."}
if(scene.hasLoaded)readyForXR();else scene.addEventListener("loaded",readyForXR,{once:true});
$("vr2").onclick=enterImmersive;
window.addEventListener("keydown",e=>{if(scene.is("vr-mode")||e.repeat||["INPUT","TEXTAREA"].includes(e.target.tagName))return;const targets=[plaza,spot(0,0,-4.05),spot(1,0,-4.05),spot(2,0,-4.05),keypad];if(/^[1-5]$/.test(e.key))travel(...targets[Number(e.key)-1]);if(e.key.toLowerCase()==="m")musicToggle();if(e.key.toLowerCase()==="n")nextObjective();if(e.key.toLowerCase()==="h")playVoice(lastCue);if(e.key.toLowerCase()==="v"){waveUntil=Date.now()+2500;if(roomNet)roomNet.broadcast()}});
badgePanels.forEach(b=>visible(b.challenge,false));
nearControls.forEach(b=>{visible(b.start,false);const p=badgePanels[b.i];visible(p.detail,false);visible(p.listen,false);visible(p.back,false)});
progress();
networkStatus("Joining room",0,0,"");
function onWorldLoaded(){setTimeout(()=>{try{batchStatic()}catch(e){console.warn("Static optimization unavailable; scene fallback retained",e);batchReady=true}},450);connectRoom()}if(scene.hasLoaded)onWorldLoaded();else scene.addEventListener("loaded",onWorldLoaded,{once:true});
refreshGuide(true);
$("quality").onchange=e=>setQuality(e.target.value);$("hud-toggle").onclick=()=>{const hud=document.querySelector(".hud"),collapsed=hud.classList.toggle("collapsed");$("hud-toggle").textContent=collapsed?"Show guide":"Hide guide";$("hud-toggle").setAttribute("aria-expanded",String(!collapsed))};
if(qaMode)window.HeritageQA={layoutAudit,performance:()=>({...perf,ready:batchReady,draws:scene.renderer?.info.render.calls||0}),trainingProgress,updateTraining,canWalk,mirror:()=>mirrorMesh,spot,travelGallery,travel,nextObjective,guidePlan,openChallenge,chooseTile,swapTiles,key,acceptPuzzle,localPuzzle,validPuzzle,mergeMask,celebrate,moveWorld,snapTurn,hitSeal,openSealChallenge,phrase:(word)=>phraseSelect(word,phraseBtns[["HAVE","A DREAM","I"].indexOf(word)]),validTrophy,receiveTrophy,trophyPacket,desktopTrophy,updateTrophy,dropTrophy:()=>releaseTrophy(true),get state(){return {mask,unlocked,escaped,code,order:[...order],routeCount,wristVisible:guideRoot.object3D.visible,position:worldPos(head).toArray(),photos:art.map(x=>x.loaded),gallery:galleryIndex(worldPos(head)),trainingStep,localAvatarReady:!!localAvatar,logoReady:brandImage.getAttribute("data-logo-ready")==="true",timers:[...challengeClock],elapsed:[...challengeElapsed],sealStep,phraseOrder}}};
})();
