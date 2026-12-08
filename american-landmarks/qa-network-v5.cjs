const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const room="qa-"+Date.now().toString(36);
 const pages=[];
 try{
  const html='<html><head><script src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js"></script><script src="/american-landmarks/room-v5.js"></script></head><body><script>window.got={};window.mask=0;window.puzzle={order:[4,0,3,5,1,2],clock:0,author:"",hold:null};const pos={h:[0,1.65,0],l:[-.2,1.1,0],r:[.2,1.1,0],yaw:0};window.net=startMuseumRoom({pose:()=>pos,validPose:p=>!!p&&p.h?.length===3,mask:()=>window.mask,wave:()=>0,puzzle:()=>window.puzzle,trophy:()=>window.trophy||null,receive:(n,p,m,w,z,t,voice,muted)=>{window.got[n]={m,z,t,voice,muted};window.mask|=m},remove:n=>delete window.got[n],status:(message,count,id)=>window.state={message,count,id}})</script></body></html>';
  for(let i=0;i<6;i++){
   const page=await browser.newPage();pages.push(page);
   await page.route('**/network-test?*',r=>r.fulfill({contentType:'text/html',body:html}));
   await page.goto('http://127.0.0.1:8091/network-test?room='+room,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>window.state?.id>0,{timeout:30000});
  }
  await Promise.all(pages.map(p=>p.waitForFunction(()=>Object.keys(window.got).length===5,{timeout:70000})));
  const ids=await Promise.all(pages.map(p=>p.evaluate(()=>window.state.id)));assert.equal(new Set(ids).size,6);
  await pages[0].evaluate(()=>{window.mask=3;window.trophy={author:'qa',rev:1,seq:1,mode:'flight',p:[0,1,12],v:[1,1,0]};window.puzzle={order:[0,1,2,3,4,5],clock:4,author:'qa',hold:{piece:1,x:.8,y:.2}};window.net.broadcast()});
  await Promise.all(pages.slice(1).map(p=>p.waitForFunction(()=>Object.values(window.got).some(x=>x.m===3&&x.z?.clock===4&&x.z?.hold?.piece===1&&x.t?.mode==='flight'),{timeout:15000})));
  console.log('PASS: Six independent browser clients and shared digits, puzzle and trophy state.');
  for(const p of pages)assert.equal(await p.evaluate(()=>window.net.voiceState().enabled),false);
  const enabled=await Promise.all(pages.map(p=>p.evaluate(()=>window.net.enableVoice())));assert(enabled.every(Boolean));
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.net.voiceState().connections===5,{timeout:65000})));
  console.log('PASS: Six opted-in clients received five WebRTC media streams each, using synthetic test microphones.');
  await pages[0].evaluate(()=>window.net.toggleMute());
  await Promise.all(pages.slice(1).map(p=>p.waitForFunction(id=>window.got[id]?.muted===true,ids[0],{timeout:15000})));
  assert.equal(await pages[0].evaluate(()=>window.net.voiceState().muted),true);
  await pages[0].evaluate(()=>window.net.disableVoice());
  await Promise.all(pages.slice(1).map(p=>p.waitForFunction(()=>window.net.voiceState().connections===4,{timeout:15000})));
  console.log('PASS: Muting and disconnecting voice update all peers.');
 }catch(e){for(let i=0;i<pages.length;i++)console.error('client '+i,await pages[i].evaluate(()=>({state:window.state,peers:Object.keys(window.got||{})})).catch(()=>null));throw e}
 finally{await Promise.all(pages.map(p=>p.evaluate(()=>window.net?.close()).catch(()=>{})));await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
