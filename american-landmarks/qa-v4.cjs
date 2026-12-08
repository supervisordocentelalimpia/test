const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});page.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text().slice(0,450))});
 try{
  await page.goto('http://127.0.0.1:8091/american-landmarks/v4.html?qa=1',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.HeritageQA&&document.getElementById('scene')?.hasLoaded&&document.getElementById('scene')?.renderer,{timeout:60000});
  await page.waitForFunction(()=>document.getElementById('scene').renderer.info.render.frame>0,{timeout:30000});
  await page.click('#start');
  await page.waitForFunction(()=>window.HeritageQA.state.photos.every(Boolean),{timeout:30000});
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>document.getElementById('wrist-guide').object3D.parent===document.getElementById('head').object3D),false);
  const initial=await page.evaluate(()=>window.HeritageQA.state);
  assert.equal(initial.mask,0);assert.equal(initial.wristVisible,false);assert(initial.routeCount>0);
  await page.screenshot({path:'/tmp/heritage-v4-plaza.png'});
  const result=await page.evaluate(()=>{
   const q=window.HeritageQA, checks=[];
   const test=(name,fn)=>{const pass=!!fn();checks.push({name,pass});if(!pass)throw Error(name)};
   const dirs=[q.spot(0,0,-4.05),q.spot(1,0,-4.05),q.spot(2,0,-4.05)];
   test('Cardinal geography',()=>dirs[0][0]<-8&&dirs[1][1]<-8&&dirs[2][0]>8);
   q.nextObjective();test('Guided first gallery',()=>q.state.gallery===0);
   q.nextObjective();test('Open challenge',()=>q.guidePlan().action==='HELP');
   let order=q.state.order.slice();for(let i=0;i<6;i++){if(order[i]!==i){let j=order.indexOf(i);q.chooseTile(i);q.chooseTile(j);order=q.state.order.slice()}}
   test('Restore six photo tiles',()=>q.state.mask===1&&q.state.order.every((n,i)=>n===i));
   q.acceptPuzzle(2,{order:[5,4,3,2,1,0],clock:500,author:'remote',hold:null});
   test('Completed shared puzzle cannot be overwritten',()=>q.state.order.every((n,i)=>n===i));
   q.mergeMask(2);q.mergeMask(4);test('Share three digits',()=>q.state.mask===7);
   q.nextObjective();test('Reach archive keypad',()=>q.guidePlan().step==='FINAL CODE');
   ['1','2','3','ENTER'].forEach(v=>q.key(v));test('Reject wrong code',()=>!q.state.unlocked&&q.state.code==='');
   ['4','7','9','ENTER'].forEach(v=>q.key(v));test('Unlock archive',()=>q.state.unlocked);
   q.nextObjective();if(!q.state.escaped)q.nextObjective();test('Escape and celebrate',()=>q.state.escaped);
   return checks;
  });
  console.log(JSON.stringify({initial,result,errors},null,2));
  await page.waitForTimeout(750);
  await page.screenshot({path:'/tmp/heritage-v4-reward.png'});
  assert.deepEqual(errors,[]);console.log('PASS: Chromium/WebGL, local photos, guided game state. Physical headset and live WebRTC not exercised.');
 }catch(e){await page.screenshot({path:'/tmp/heritage-v4-error.png'}).catch(()=>{});throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
