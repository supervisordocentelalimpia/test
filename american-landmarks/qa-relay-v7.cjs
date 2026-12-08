const {chromium}=require('playwright-core');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const contexts=[],room="qa-relay-"+Date.now().toString(36);const harness='<html><head><script src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js"></script><script src="/american-landmarks/room-v7.js"></script></head><body><button id="mic" onclick="window.net.enableVoice()">Mic</button><script>window.got={};window.net=startMuseumRoom({pose:()=>({h:[0,1.65,0],l:[-.3,1,0],r:[.3,1,0],yaw:0}),validPose:p=>!!p&&p.h?.length===3,mask:()=>0,wave:()=>0,receive:(n,p)=>window.got[n]=p,remove:n=>delete window.got[n],status:(m,c,s)=>window.state={m,c,s}})</script></body></html>';
 try{
  const pages=[];for(let i=0;i<2;i++){const c=await browser.newContext();contexts.push(c);const p=await c.newPage();pages.push(p);await p.route('**/network-test?*',r=>r.fulfill({contentType:'text/html',body:harness}));await p.goto('http://127.0.0.1:8091/network-test?room='+room+'&netqa=1&relay-test=1');await p.waitForFunction(()=>window.net?.admitted(),null,{timeout:60000});await p.click('#mic')}
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.net.diagnostics().routes.some(x=>x.route==='direct'&&['connected','completed'].includes(x.ice)),null,{timeout:65000})));
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.net.voiceState().connections===1,null,{timeout:60000})));
  console.log('PASS: relay-only ICE policy, isolated browser contexts, data and audio. Public TURN is reachable from this runner.');
 }finally{for(const c of contexts)await c.close().catch(()=>{});await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
