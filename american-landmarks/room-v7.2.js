/* Heritage Quest 7 — six admission slots, reliable room presence, receive-only or microphone voice. */
window.startMuseumRoom=function(api){
 const params=new URLSearchParams(location.search), room=(params.get("room")||"cevaz-ll-heritage").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,40)||"cevaz-ll-heritage",prefix="cevaz-landmarks-v7-"+room+"-";
 const MAX=6, conns=new Map(), calls=new Map(), speakers=new Map(), states=new Map(), tried=new Map(), callTried=new Map();
 const token=crypto.randomUUID?.()||Math.random().toString(36).slice(2);
 let seq=0,bus=null,statsBusy=false,statsAt=0,stats=new Map(),attempts=new Map(),lastFailure="";
 const settings=window.HeritageNetworkConfig||{};
 // Only explicitly configured, authorized TURN servers. PeerJS retired its public TURN service.
 const relayOnly=settings.iceTransportPolicy==="relay"||(params.get("relay-test")==="1"&&params.get("netqa")==="1");
 const iceServers=[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun.cloudflare.com:3478"},...(Array.isArray(settings.iceServers)?settings.iceServers:[])];
 const hasTurn=iceServers.some(x=>[x.urls].flat().some(u=>typeof u==="string"&&/^turns?:/i.test(u)));
 function noteFailure(message){lastFailure=String(message).slice(0,160)}

 let peer=null,slot=0,admitted=false,closed=false,claimTimer,scanTimer,sendTimer,epoch=0,voiceWanted=false,mic=null,muted=true,silent=null,ctx=null,silentOsc=null,voicePending=false,micRequest=0,voiceMessage="Voice off",lastStatus="";
 const id=n=>prefix+n, peerNum=p=>typeof p==="string"&&p.startsWith(prefix)?Number(p.slice(prefix.length)):0;
 function connected(){return [...states].filter(([n,s])=>Date.now()-s.at<18000).map(([n])=>n).sort((a,b)=>a-b)}
 function show(message){const roster=connected();if(admitted&&message!=="Signaling reconnecting"&&message!=="Network issue | retrying")message=roster.length?"LIVE | "+roster.length+" remote":"Waiting for teammates";const signature=[message,slot,roster.join(",")].join("|");if(signature!==lastStatus){lastStatus=signature;api.status(message,admitted?roster.length+1:0,admitted?slot:0,room,roster)}}
 function showVoice(msg=voiceMessage){voiceMessage=msg;api.voiceStatus?.(msg,voiceWanted,muted,speakers.size,!!mic)}
 function packet(){return {v:7,type:"state",origin:slot,token,seq:++seq,hop:0,links:[...conns].filter(([n,c])=>c.open).map(([n])=>n),pose:api.pose(),mask:api.mask()&15,wave:api.wave()||0,puzzle:api.puzzle?.()||null,trophy:api.trophy?.()||null,voice:voiceWanted,muted:!mic||muted}}
 function send(c,d){if(c.open&&((c.dataChannel?.bufferedAmount||0)<65536))try{c.send(d)}catch(e){}}
 function broadcast(){if(!admitted)return;let d;try{d=packet()}catch(e){return}if(!api.validPose(d.pose))return;for(const c of conns.values())send(c,d);try{bus?.postMessage(d)}catch(e){}}
 function ingest(d,via,source){if(!admitted||!d||d.v!==7||d.type!=="state"||!api.validPose(d.pose)||!Number.isInteger(d.mask)||d.mask<0||d.mask>15||!Number.isInteger(d.origin)||d.origin<1||d.origin>MAX||d.origin===slot||typeof d.token!=="string"||d.token.length>80||!Number.isSafeInteger(d.seq)||d.seq<1||!Number.isInteger(d.hop)||d.hop<0||d.hop>3)return;
  const n=d.origin;if(!d.token||d.seq>Number.MAX_SAFE_INTEGER||source==="rtc"&&d.hop===0&&n!==via)return;if(source==="local"&&d.hop!==0)return;const old=states.get(n),now=Date.now();if(old&&old.token===d.token&&old.seq>=d.seq){if(d.hop===0&&source==="rtc"){old.directAt=now;old.route="direct"}return}if(old&&old.token!==d.token&&now-old.at<3500&&d.hop>0)return;
  const route=source==="local"?"local":d.hop===0?"direct":"relayed";const state={at:now,token:d.token,seq:d.seq,voice:d.voice===true,muted:d.muted===true,links:Array.isArray(d.links)?d.links.filter(x=>Number.isInteger(x)&&x>=1&&x<=MAX).slice(0,MAX):[],route:old?.token===d.token&&old.directAt&&now-old.directAt<3500?"direct":route,directAt:source==="rtc"&&d.hop===0?now:old?.directAt||0};states.set(n,state);
  if(!d.voice)closeCall(n);try{api.receive(n,d.pose,d.mask,Number.isFinite(d.wave)?d.wave:0,d.puzzle,d.trophy,d.voice===true,d.muted===true)}catch(e){console.error("Remote state",e)}
  if(!old){show("Live");api.event?.("peer_join",{detail:"Remote explorer "+n})}
  if(d.hop<2){const relay={...d,hop:d.hop+1};for(const [k,c] of conns){if(k===via||k===n)continue;const known=states.get(k);if(known?.links?.includes(n))continue;send(c,relay)}}
 }
 function openLocal(){if(settings.disableLocal||relayOnly||bus||typeof BroadcastChannel!=="function")return;try{bus=new BroadcastChannel(prefix+"local");bus.onmessage=e=>ingest(e.data,0,"local")}catch(e){}}
 async function pairType(pc){
  if(!pc?.getStats)return null;
  const report=await pc.getStats();let pair=null;
  for(const r of report.values()){if(r.type==="transport"&&r.selectedCandidatePairId)pair=report.get(r.selectedCandidatePairId)}
  if(!pair)for(const r of report.values())if(r.type==="candidate-pair"&&r.state==="succeeded"&&r.nominated)pair=r;
  if(!pair)return null;const l=report.get(pair.localCandidateId),r=report.get(pair.remoteCandidateId);
  return {local:l?.candidateType||"unknown",remote:r?.candidateType||"unknown",protocol:l?.protocol||"unknown",relay:l?.relayProtocol||"",rtt:Math.round((pair.currentRoundTripTime||0)*1000),received:pair.bytesReceived||0,sent:pair.bytesSent||0};
 }
 async function sampleStats(){if(statsBusy||Date.now()-statsAt<2200)return;statsBusy=true;statsAt=Date.now();
  try{const next=new Map();await Promise.all([...new Set([...conns.keys(),...calls.keys()])].map(async n=>{
   try{const data=await pairType(conns.get(n)?.peerConnection),media=await pairType(calls.get(n)?.peerConnection);next.set(n,{data,media})}catch(e){}
  }));stats=next}finally{statsBusy=false}
 }
 function diagnostics(){return {slot,admitted,roster:connected(),hasTurn,relayOnly,lastFailure,pending:[...conns].filter(([n,c])=>!c.open).map(([n])=>n),routes:connected().map(n=>({slot:n,route:states.get(n).route,age:Date.now()-states.get(n).at,rtc:conns.get(n)?.peerConnection?.connectionState||"none",ice:conns.get(n)?.peerConnection?.iceConnectionState||"none",data:stats.get(n)?.data||null,media:stats.get(n)?.media||null})),voice:speakers.size,signal:peer?.disconnected?"disconnected":admitted?"ready":"joining"}}

 function stopAudio(n){const a=speakers.get(n);if(a){try{a.source?.disconnect()}catch(e){}if(a.el){a.el.pause();a.el.srcObject=null;a.el.remove()}speakers.delete(n)}}
 function closeCall(n){const c=calls.get(n);calls.delete(n);if(c)try{c.close()}catch(e){}stopAudio(n);if(c&&voiceWanted)showVoice()}
 function drop(n,c){if(conns.get(n)!==c)return;conns.delete(n);if(admitted)show(connected().length?"Live | reconnecting":"Waiting for explorers");}
 function bind(c,n){if(!Number.isInteger(n)||n<1||n>MAX||n===slot){c.close();return}
  const prev=conns.get(n);if(prev){if(prev.open){c.close();return}drop(n,prev);try{prev.close()}catch(e){}}
  conns.set(n,c);const timer=setTimeout(()=>{if(!c.open){noteFailure("Peer "+n+" channel timeout"+(hasTurn?"":" | TURN not configured"));drop(n,c);c.close()}},hasTurn?25000:14000);
  c.on("open",()=>{clearTimeout(timer);send(c,packet());show("Connecting to explorers...")});
  c.on("data",d=>ingest(d,n,"rtc"));
  const pc=c.peerConnection;function monitor(){if(conns.get(n)!==c)return;const state=pc?.connectionState,ice=pc?.iceConnectionState;if(["failed","closed"].includes(state)||ice==="failed"){noteFailure("Peer "+n+" ICE failed"+(hasTurn?"":" | TURN not configured"));drop(n,c);try{c.close()}catch(e){}}else if(ice==="disconnected"){setTimeout(()=>{if(conns.get(n)===c&&pc.iceConnectionState==="disconnected"){noteFailure("Peer "+n+" disconnected");drop(n,c);try{c.close()}catch(e){}}},5000)}}
  pc?.addEventListener("connectionstatechange",monitor);pc?.addEventListener("iceconnectionstatechange",monitor);
  const done=()=>{clearTimeout(timer);drop(n,c)};c.on("close",done);c.on("error",done)
 }
 // Every admitted explorer may listen without granting microphone permission.
 function unlockAudio(){
  try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();const dst=ctx.createMediaStreamDestination(),gain=ctx.createGain();gain.gain.value=0;silentOsc=ctx.createOscillator();silentOsc.connect(gain);gain.connect(dst);silentOsc.start();silent=dst.stream}
   ctx.resume().catch(()=>{});for(const a of speakers.values())a.el?.play().catch(()=>{});return !!silent
  }catch(e){return false}
 }
 function stream(){return mic||silent}
 function setSendTrack(){
  const track=stream()?.getAudioTracks()[0];if(!track)return;
  if(mic)track.enabled=!muted;
  for(const c of calls.values()){try{const sender=c.peerConnection?.getSenders()?.find(s=>s.track?.kind==="audio");if(sender)sender.replaceTrack(track).catch(()=>{const n=peerNum(c.peer);closeCall(n)})}catch(e){}}
 }
 function listen(){if(!unlockAudio()){showVoice("Audio unavailable");return false}voiceWanted=true;showVoice(mic?(muted?"Mic muted":"Mic on"):"Listen only");broadcast();return true}
 async function enableVoice(){listen();if(voicePending)return false;
  if(mic){muted=false;setSendTrack();showVoice("Mic on");broadcast();return true}
  if(!navigator.mediaDevices?.getUserMedia){showVoice("Mic unavailable | listening");return false}
  voicePending=true;const req=++micRequest;showVoice("Allow microphone access");
  try{const m=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});if(closed||req!==micRequest){m.getTracks().forEach(t=>t.stop());return false}
   mic=m;muted=false;for(const track of m.getAudioTracks())track.addEventListener("ended",()=>{if(mic!==m)return;mic=null;muted=true;setSendTrack();showVoice("Microphone disconnected | listen only");broadcast();api.event?.("voice_off",{detail:"Microphone disconnected"})},{once:true});setSendTrack();showVoice("Mic on");broadcast();api.event?.("voice_on",{});return true
  }catch(e){showVoice("Mic blocked | listening only");api.event?.("voice_denied",{});return false}finally{voicePending=false}
 }
 function disableVoice(){micRequest++;voiceWanted=false;muted=true;const old=mic;mic=null;if(old)old.getTracks().forEach(t=>t.stop());for(const n of [...calls.keys()])closeCall(n);showVoice("Voice off");broadcast();api.event?.("voice_off",{})}
 function toggleMute(){if(!mic||!voiceWanted)return enableVoice();muted=!muted;setSendTrack();showVoice(muted?"Mic muted":"Mic on");broadcast();api.event?.(muted?"voice_muted":"voice_on",{});return Promise.resolve(true)}
 function bindCall(c,n){calls.set(n,c);c._created=Date.now();
  c.on("stream",str=>{if(calls.get(n)!==c||!voiceWanted)return;stopAudio(n);let source=null,el=null;
   try{if(ctx&&ctx.state==="running"){source=ctx.createMediaStreamSource(str);source.connect(ctx.destination)}else throw Error("audio context not running")}catch(e){el=document.createElement("audio");el.autoplay=true;el.playsInline=true;el.hidden=true;el.srcObject=str;document.body.appendChild(el);el.play().catch(()=>showVoice("Tap microphone button to unlock sound"))}
   speakers.set(n,{source,el});showVoice(mic?(muted?"Mic muted":"Mic on"):"Listen only");sampleStats()
  });
  const end=()=>{if(calls.get(n)===c){closeCall(n);showVoice()}};c.on("close",end);c.on("error",end);const pc=c.peerConnection;pc?.addEventListener("iceconnectionstatechange",()=>{if(pc.iceConnectionState==="failed"){noteFailure("Voice ICE failed for peer "+n);end()}else if(pc.iceConnectionState==="disconnected")setTimeout(()=>{if(calls.get(n)===c&&pc.iceConnectionState==="disconnected")end()},5000)})
 }
 function scanVoice(){if(!voiceWanted||!stream())return;for(const [n,s] of states){
  if(!s.voice)continue;const c=calls.get(n);if(c&&(["failed","closed"].includes(c.peerConnection?.connectionState)||(!speakers.has(n)&&Date.now()-c._created>20000)))closeCall(n);
  if(n<slot&&!calls.has(n)&&Date.now()-(callTried.get(n)||0)>5000){callTried.set(n,Date.now());try{const v=peer.call(id(n),stream(),{metadata:{v:7,room,voice:true}});if(v)bindCall(v,n)}catch(e){}}
 }}
 function scan(){
  if(!admitted||!peer||peer.destroyed||peer.disconnected)return;
  // Higher-numbered peers initiate. Retry missing slots individually; never close unrelated pending offers.
  for(let n=1;n<slot;n++){if(!conns.has(n)&&Date.now()-(tried.get(n)||0)>5500){tried.set(n,Date.now());try{bind(peer.connect(id(n),{serialization:"json",reliable:true,metadata:{v:7,room}}),n)}catch(e){}}}
  for(const [n,s] of states){if(Date.now()-s.at>18000){states.delete(n);closeCall(n);api.remove(n);const c=conns.get(n);if(c){drop(n,c);try{c.close()}catch(e){}}continue}const c=conns.get(n);if(c&&c.open&&s.route!=="direct"&&Date.now()-s.directAt>18000){drop(n,c);try{c.close()}catch(e){}}}
  scanVoice();sampleStats();show("Connected to room");api.diagnostics?.(diagnostics())
 }
 function teardown(){admitted=false;clearInterval(scanTimer);clearInterval(sendTimer);for(const [n,c] of [...conns]){drop(n,c);try{c.close()}catch(e){}}for(const n of states.keys())api.remove(n);for(const n of [...calls.keys()])closeCall(n);states.clear();tried.clear();callTried.clear();stats.clear();attempts.clear();if(bus){bus.close();bus=null}const old=peer;peer=null;slot=0;if(old)try{old.destroy()}catch(e){}}
 function schedule(n,delay){clearTimeout(claimTimer);if(!closed)claimTimer=setTimeout(()=>claim(n),delay)}
 function claim(n){
  teardown();const run=++epoch;
  if(n>MAX){show("ROOM FULL | 6/6 reserved");api.event?.("room_full",{});return}
  show("Joining room | slot "+n+" of 6");
  if(!window.Peer){show("Network library unavailable | retry");return}
  let p;try{p=new Peer(id(n),{host:settings.host||"0.peerjs.com",port:settings.port||443,path:settings.path||"/",secure:settings.secure!==false,debug:1,pingInterval:5000,config:{iceServers,iceTransportPolicy:relayOnly?"relay":"all",sdpSemantics:"unified-plan"}});peer=p}catch(e){show("Network unavailable | retry");return}
  const timer=setTimeout(()=>{if(peer===p&&!admitted){teardown();show("Signaling timeout | retry")}},18000);
  p.on("open",()=>{if(peer!==p||epoch!==run)return;clearTimeout(timer);slot=n;admitted=true;openLocal();show("Connected to room");api.event?.("join",{});scan();broadcast();scanTimer=setInterval(scan,1600);sendTimer=setInterval(broadcast,90)});
  p.on("connection",c=>{const k=peerNum(c.peer);if(peer!==p||!admitted||!c.metadata||c.metadata.room!==room||c.metadata.v!==7||k<=slot||k>MAX){c.close();return}bind(c,k)});
  p.on("call",c=>{const k=peerNum(c.peer);if(peer!==p||!admitted||!voiceWanted||!stream()||!c.metadata||c.metadata.v!==7||c.metadata.room!==room||k<=slot||k>MAX||!states.has(k)||calls.has(k)){c.close();return}bindCall(c,k);try{c.answer(stream())}catch(e){closeCall(k)}});
  p.on("error",err=>{
   if(peer!==p)return;
   if(!admitted&&err.type==="unavailable-id"){clearTimeout(timer);schedule(n+1,220+Math.random()*250);return}
   if(err.type==="peer-unavailable"){const match=String(err.message||"").match(new RegExp(prefix+"([1-6])(?:\\D|$)"));if(match){const k=Number(match[1]),c=conns.get(k);if(c&&!c.open){drop(k,c);try{c.close()}catch(e){}}}return;} // missing lower slots are normal
   if(!admitted){clearTimeout(timer);teardown();show("Signaling failed | retry");return}
   show("Network issue | retrying");
   if(p.disconnected&&!p.destroyed)setTimeout(()=>{if(peer===p&&p.disconnected)try{p.reconnect()}catch(e){schedule(1,1000)}},1800)
  });
  p.on("disconnected",()=>{if(peer!==p||closed)return;show("Signaling reconnecting");setTimeout(()=>{if(peer===p&&p.disconnected&&!p.destroyed)try{p.reconnect()}catch(e){schedule(1,1000)}},1400)});
  p.on("close",()=>{clearTimeout(timer);if(peer===p&&!closed){teardown();show("Connection lost | rejoin")}});
 }
 const controller={room,slot:()=>slot,admitted:()=>admitted,online:()=>connected().length,roster:()=>connected(),listen,enableVoice,disableVoice,toggleMute,broadcast,retry(){closed=false;lastStatus="";lastFailure="";if(admitted&&peer&&!peer.destroyed){for(const [n,c] of [...conns]){drop(n,c);try{c.close()}catch(e){}}tried.clear();callTried.clear();for(const n of [...calls.keys()])closeCall(n);if(peer.disconnected)try{peer.reconnect()}catch(e){schedule(1,0)}else scan()}else schedule(1,0)},diagnostics,voiceState:()=>({enabled:voiceWanted,muted:!mic||muted,hasMic:!!mic,connections:speakers.size,message:voiceMessage}),close(){closed=true;api.event?.("leave",{});clearTimeout(claimTimer);disableVoice();teardown();if(ctx){try{silentOsc?.stop();ctx.close()}catch(e){}ctx=null;silent=null}}};
 window.addEventListener("pagehide",()=>controller.close());window.addEventListener("pageshow",e=>{if(e.persisted)controller.retry()});
 if(relayOnly&&!hasTurn){noteFailure("Relay mode requires configured TURN");show("TURN configuration missing");api.diagnostics?.(diagnostics())}else claim(1);return controller
};
