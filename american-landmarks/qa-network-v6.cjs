const {chromium}=require('playwright-core');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const room="qa-"+Date.now().toString(36);const pages=[];
 async function open(path){let p=await browser.newPage({viewport:{width:1024,height:700}});pages.push(p);p.on('pageerror',e=>console.error('PAGE ERROR',e.message));await p.goto('http://127.0.0.1:8091/american-landmarks/'+path,{waitUntil:'domcontentloaded',timeout:60000});return p}
 try{
  const a=await open('v6.html?room='+room),b=await open('v6.html?room='+room);
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>!document.getElementById('start').disabled,{timeout:65000})));
  await a.click('#start');await b.click('#start');
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>document.querySelector('[id^="explorer-"]')&&document.getElementById('network').textContent.includes('2/6'),{timeout:65000})));
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>document.querySelector('[id^="explorer-"][data-model-ready="true"]'),{timeout:45000})));
  console.log('PASS: credited animated GLB avatars loaded on both actual museum pages.');
  const as=await a.evaluate(()=>({h:document.getElementById('head').object3D.getWorldPosition(new AFRAME.THREE.Vector3()).toArray(),peer:document.querySelector('[id^="explorer-"]').object3D.position.toArray()}));
  assert(Math.hypot(as.h[0]-as.peer[0],as.h[2]-as.peer[2])>.6);
  console.log('PASS: two actual WebGL museum pages render remote avatar entities and distinct spawn positions.');
  await a.screenshot({path:'/tmp/heritage-v6-peer.png'});
  await b.keyboard.down('w');try{await a.waitForFunction(()=>document.querySelector('[id^="avatar-model-"][data-animation="walk"]'),{timeout:12000});console.log('PASS: remote walk animation observed in actual museum.')}finally{await b.keyboard.up('w')}
  await a.click('#voice-chat');await a.waitForFunction(()=>document.getElementById('voice-chat').textContent.includes('Mute mic'),{timeout:20000});
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>document.getElementById('voice-status').textContent.includes('1 voice peers'),{timeout:40000})));
  console.log('PASS: microphone sender and receive-only listener negotiate audio in actual app.');
  const html='<html><head><script src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js"></script><script src="/american-landmarks/room-v6.js"></script></head><body><script>window.got={};window.mask=0;window.puzzle={order:[4,0,3,5,1,2],clock:0,author:"",hold:null};const pos={h:[3,1.65,2],l:[3,1.1,2],r:[3.2,1.1,2],yaw:0};window.net=startMuseumRoom({pose:()=>pos,validPose:p=>!!p&&p.h?.length===3,mask:()=>window.mask,wave:()=>0,puzzle:()=>window.puzzle,trophy:()=>window.trophy||null,receive:(n,p,m,w,z,t,voice,muted)=>{window.got[n]={m,z,t,voice,muted};window.mask|=m},remove:n=>delete window.got[n],status:(message,count,id,room,roster)=>window.state={message,count,id,roster}})</script></body></html>';
  for(let i=0;i<4;i++){const p=await browser.newPage();pages.push(p);await p.route('**/network-test?*',r=>r.fulfill({contentType:'text/html',body:html}));await p.goto('http://127.0.0.1:8091/network-test?room='+room,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForFunction(()=>window.net?.admitted(),{timeout:60000})}
  await Promise.all(pages.slice(2).map(p=>p.waitForFunction(()=>Object.keys(window.got).length===5,{timeout:65000})));
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>document.querySelectorAll('[id^="explorer-"]').length===5,{timeout:65000})));
  console.log('PASS: six admitted clients, both actual museums render five remote avatars.');
  const seven=await open('v6.html?room='+room);
  await seven.waitForFunction(()=>document.getElementById('room-status').textContent.includes('ROOM FULL'),{timeout:65000});
  assert(await seven.locator('#start').isDisabled());assert(await seven.locator('#vr2').isDisabled());
  console.log('PASS: seventh browser refused at entrance, both entry buttons disabled.');
  await seven.screenshot({path:'/tmp/heritage-v6-full.png'});
  await pages[5].evaluate(()=>window.net.close());await pages[5].close();await seven.click('#retry-room');
  await seven.waitForFunction(()=>!document.getElementById('start').disabled,{timeout:65000});
  console.log('PASS: released slot becomes available to waiting client.');
 }catch(e){for(let i=0;i<pages.length;i++){console.error('client '+i,await pages[i].evaluate(()=>({state:window.state,room:document.getElementById('room-status')?.textContent,voice:document.getElementById('voice-status')?.textContent,peers:Object.keys(window.got||{})})).catch(()=>null))}throw e}
 finally{await Promise.all(pages.map(p=>p.close().catch(()=>{})));await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
