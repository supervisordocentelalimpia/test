const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const url=process.env.HQ_TEST_TURN;if(!url)throw Error("HQ_TEST_TURN must point to the controlled test relay");
 const args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'];
 const browsers=[],pages=[],room="qa-relay71-"+Date.now().toString(36);
 const config={iceServers:[{urls:[url,url+'?transport=tcp'],username:'hq-ci',credential:'ephemeral-ci-test-only'}],iceTransportPolicy:'relay',disableLocal:true};
 const harness='<html><head><script src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js"></script><script src="/american-landmarks/room-v7.1.js"></script></head><body><button id="mic" onclick="window.net.enableVoice()">Mic</button><script>window.got={};window.mask=0;window.pos={h:[0,1.65,0],l:[-.3,1,0],r:[.3,1,0],yaw:0};window.net=startMuseumRoom({pose:()=>window.pos,validPose:p=>!!p&&p.h?.length===3,mask:()=>window.mask,wave:()=>0,receive:(n,p,m)=>{window.got[n]={p,m};window.mask|=m},remove:n=>delete window.got[n],status:(m,c,s)=>window.state={m,c,s}})</script></body></html>';
 try{
  // Independent browser processes; local-tab transport disabled; ICE is strictly relay-only.
  for(let i=0;i<2;i++){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args});browsers.push(b);const p=await b.newPage();pages.push(p);p.on('pageerror',e=>console.error('PAGE ERROR',e.message));await p.addInitScript(c=>{window.HeritageNetworkConfig=c},config);await p.route('**/network-test?*',r=>r.fulfill({contentType:'text/html',body:harness}));await p.goto('http://127.0.0.1:8091/network-test?room='+room);await p.waitForFunction(()=>window.net?.admitted(),null,{timeout:60000});await p.click('#mic')}
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.net.diagnostics().routes.some(x=>x.route==='direct'&&x.data?.local==='relay'&&x.data?.remote==='relay'&&x.data?.received>0),null,{timeout:65000})));
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.net.voiceState().connections===1&&window.net.diagnostics().routes.some(x=>x.media?.local==='relay'&&x.media?.remote==='relay'&&x.media?.received>0),null,{timeout:65000})));
  await pages[0].evaluate(()=>{window.pos.h[0]=6;window.mask=3;window.net.broadcast()});
  await pages[1].waitForFunction(()=>Object.values(window.got).some(v=>v.p.h[0]===6&&v.m===3),null,{timeout:10000});
  for(const p of pages)console.log(JSON.stringify(await p.evaluate(()=>window.net.diagnostics())));
  console.log('PASS: two independent browser processes, forced relay-only ICE, selected relay candidates for data AND audio, media bytes received, and shared movement/progress.');
 }catch(e){for(const p of pages)console.error('diagnostics',await p.evaluate(()=>({state:window.state,diag:window.net?.diagnostics(),voice:window.net?.voiceState()})).catch(()=>null));throw e}
 finally{for(const b of browsers)await b.close().catch(()=>{})}
})().catch(e=>{console.error(e);process.exit(1)});
