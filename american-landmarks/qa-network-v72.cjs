const {chromium}=require('playwright-core');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const room="qa-v72-"+Date.now().toString(36),pages=[],contexts=[],errors=[];
 const base='http://127.0.0.1:8091';
 const harness='<html><head><script src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js"></script><script src="/american-landmarks/room-v7.2.js"></script></head><body><button id="mic" onclick="window.net.enableVoice()">Mic</button><script>window.got={};window.mask=0;window.pos={h:[3,1.65,2],l:[3,1.1,2],r:[3.2,1.1,2],yaw:0};window.net=startMuseumRoom({pose:()=>window.pos,validPose:p=>!!p&&p.h?.length===3,mask:()=>window.mask,wave:()=>0,puzzle:()=>null,trophy:()=>null,receive:(n,p,m,w,z,t,voice,muted)=>{window.got[n]={p,m,z,t,voice,muted};window.mask|=m},remove:n=>delete window.got[n],status:(message,count,id,room,roster)=>window.state={message,count,id,roster}})</script></body></html>';
 async function open(path,context){const c=context||await browser.newContext({viewport:{width:1024,height:700}});if(!context)contexts.push(c);const p=await c.newPage();await p.addInitScript(()=>{window.HeritageNetworkConfig={disableLocal:true}});pages.push(p);p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});await p.route('**/network-test?*',r=>r.fulfill({contentType:'text/html',body:harness}));await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});return p}
 const wait=(p,fn,arg=null,timeout=65000)=>p.waitForFunction(fn,arg,{timeout});
 async function join(p){await wait(p,()=>document.getElementById('room-status').textContent.includes('You:'));assert(await p.locator('#start').isDisabled());await p.click('#enable-voice');await wait(p,()=>!document.getElementById('start').disabled);await p.click('#start')}
 try{
  const [a,b]=await Promise.all([open('/american-landmarks/v7.2.html?room='+room),open('/american-landmarks/v7.2.html?room='+room)]);
  await Promise.all([a,b].map(join));
  await Promise.all([a,b].map(p=>wait(p,()=>document.querySelector('[id^="explorer-"][data-model-ready="true"]')&&document.getElementById('network').textContent.includes('2/6'))));
  await Promise.all([a,b].map(p=>wait(p,()=>document.getElementById('network-details').textContent.includes('direct /'))));
  console.log('PASS: two isolated browser contexts, live direct WebRTC and remote GLB avatars.');
  const before=await a.evaluate(()=>document.querySelector('[id^="explorer-"]').object3D.position.toArray());
  await b.keyboard.down('w');try{await wait(a,old=>{const p=document.querySelector('[id^="explorer-"]').object3D.position;return Math.hypot(p.x-old[0],p.z-old[2])>.35},before,15000)}finally{await b.keyboard.up('w')}
  console.log('PASS: movement from one independent browser visibly changes the remote avatar in another.');
  await Promise.all([a,b].map(p=>wait(p,()=>document.getElementById('voice-status').textContent.includes('1 voice peers'))));
  console.log('PASS: microphone permission gate and bidirectional WebRTC media negotiation with synthetic microphones.');
  for(let i=0;i<4;i++){const p=await open('/network-test?room='+room);await wait(p,()=>window.net?.admitted());await p.click('#mic')}
  await Promise.all(pages.slice(2,6).map(p=>wait(p,()=>Object.keys(window.got).length===5)));
  await Promise.all([a,b].map(p=>wait(p,()=>document.querySelectorAll('[id^="explorer-"]').length===5)));
  console.log('PASS: six isolated contexts, five remote avatars on both full museum pages.');
  await Promise.all(pages.slice(2,6).map(p=>wait(p,()=>window.net.voiceState().connections===5,null,65000)));
  await Promise.all([a,b].map(p=>wait(p,()=>document.getElementById('voice-status').textContent.includes('5 voice peers'),null,65000)));
  console.log('PASS: six-way microphone media connections, all clients receive five remote streams.');
  const seven=await open('/american-landmarks/v7.2.html?room='+room);await wait(seven,()=>document.getElementById('room-status').textContent.includes('ROOM FULL'));assert(await seven.locator('#start').isDisabled());assert(await seven.locator('#vr2').isDisabled());console.log('PASS: seventh slot refused.');
  await pages[5].evaluate(()=>window.net.close());await pages[5].close();await seven.click('#retry-room');await wait(seven,()=>document.getElementById('room-status').textContent.includes('You:'));assert(await seven.locator('#start').isDisabled());console.log('PASS: released slot reserved again; microphone still required.');
  await a.screenshot({path:'/tmp/heritage-v72-live.png'});
  assert.deepEqual(errors,[]);
 }catch(e){for(let i=0;i<pages.length;i++)console.error('client '+i,await pages[i].evaluate(()=>({state:window.state,room:document.getElementById('room-status')?.textContent,network:document.getElementById('network-details')?.textContent,voice:document.getElementById('voice-status')?.textContent,peers:Object.keys(window.got||{})})).catch(()=>null));throw e}
 finally{for(const c of contexts)await c.close().catch(()=>{});await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
