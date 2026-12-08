const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});page.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text().slice(0,450))});
 try{
  await page.goto('http://127.0.0.1:8091/american-landmarks/v6.html?qa=1',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.HeritageQA&&document.getElementById('scene')?.hasLoaded&&document.getElementById('scene')?.renderer,{timeout:60000});
  await page.waitForFunction(()=>document.getElementById('scene').renderer.info.render.frame>0,{timeout:30000});
  await page.waitForFunction(()=>!document.getElementById('start').disabled,{timeout:30000});await page.click('#start');
  await page.waitForFunction(()=>window.HeritageQA.state.photos.every(Boolean),{timeout:30000});
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>document.getElementById('wrist-guide').object3D.parent===document.getElementById('head').object3D),false);
  const initial=await page.evaluate(()=>window.HeritageQA.state);
  assert.equal(initial.mask,0);assert.equal(initial.wristVisible,false);assert(initial.routeCount>0);
  await page.waitForFunction(()=>document.querySelector('.brand-header img').complete&&document.querySelector('.brand-header img').naturalWidth>0);await page.screenshot({path:'/tmp/heritage-v6-plaza.png'});
  const result=await page.evaluate(()=>{
   const q=window.HeritageQA, checks=[];
   const test=(name,fn)=>{const pass=!!fn();checks.push({name,pass});if(!pass)throw Error(name)};
   const dirs=[q.spot(0,0,-4.05),q.spot(1,0,-4.05),q.spot(2,0,-4.05)];
   test('Cardinal geography',()=>dirs[0][0]<-8&&dirs[1][1]<-8&&dirs[2][0]>8);
   test('Locked archive collision',()=>!q.canWalk(0,9.15));
   const p=q.state.position.slice();q.moveWorld(.4,0,.25);test('Walking changes world position',()=>Math.abs(q.state.position[0]-p[0]-.4)<.02);const at=q.state.position.slice();q.snapTurn(30);test('Snap turn preserves head position',()=>Math.hypot(q.state.position[0]-at[0],q.state.position[2]-at[2])<.02);
   q.travel(0,3.7);
   q.nextObjective();test('Guided first gallery',()=>q.state.gallery===0);
   q.nextObjective();test('Open challenge',()=>q.guidePlan().action==='HELP');
   let order=q.state.order.slice();for(let i=0;i<6;i++){if(order[i]!==i){let j=order.indexOf(i);q.chooseTile(i);q.chooseTile(j);order=q.state.order.slice()}}
   test('Restore six photo tiles',()=>q.state.mask===1&&q.state.order.every((n,i)=>n===i));
   q.acceptPuzzle(2,{order:[5,4,3,2,1,0],clock:500,author:'remote',hold:null});
   test('Completed shared puzzle cannot be overwritten',()=>q.state.order.every((n,i)=>n===i));
   q.nextObjective();q.nextObjective();test('Washington challenge clock running',()=>q.state.timers[1]>0);
   q.openSealChallenge();q.hitSeal(1);test('Incorrect seal sequence rejected',()=>q.state.sealStep===0);
   [0,1,2].forEach(i=>q.hitSeal(i));test('Restore three interactive seals',()=>q.state.mask===3);
   q.nextObjective();q.nextObjective();test('Lincoln timer running',()=>q.state.timers[2]>0);
   q.phrase('HAVE');test('Wrong speech sequence rejected',()=>q.state.phraseOrder===0);
   ['I','HAVE','A DREAM'].forEach(w=>q.phrase(w));test('Rebuild speech title and collect three digits',()=>q.state.mask===7);
   q.nextObjective();test('Reach archive keypad',()=>q.guidePlan().step==='FINAL CODE');
   ['1','2','3','ENTER'].forEach(v=>q.key(v));test('Reject wrong code',()=>!q.state.unlocked&&q.state.code==='');
   ['4','7','9','ENTER'].forEach(v=>q.key(v));test('Unlock archive',()=>q.state.unlocked);
   q.nextObjective();if(!q.state.escaped)q.nextObjective();test('Escape and celebrate',()=>q.state.escaped);
   test('Open archive allows passage',()=>q.canWalk(0,9.15));
   q.desktopTrophy();q.updateTrophy(16);test('Pick up trophy',()=>q.trophyPacket()?.mode==='held');q.travelGallery(0);q.updateTrophy(16);test('Carry trophy out of reward room to west gallery',()=>q.trophyPacket()?.mode==='held'&&q.trophyPacket().p[0]<-8);q.dropTrophy();test('Drop trophy outside reward room',()=>q.trophyPacket()?.mode==='flight');const trophy={author:'qa',rev:99,seq:1,mode:'flight',p:[0,1.4,12],v:[1,2,0]};test('Bounded trophy state',()=>q.validTrophy(trophy)&&!q.validTrophy({...trophy,p:[999,2,12]}));q.receiveTrophy(2,trophy);test('Remote trophy state applied',()=>q.trophyPacket()?.mode==='flight');test('Trophy may be carried in the west gallery',()=>q.validTrophy({...trophy,p:[-12,1.3,0]}));
   test('Fitted clue and digit surfaces created',()=>document.getElementById('scene').object3D.children.length>1);
   return checks;
  });
  console.log(JSON.stringify({initial,result,errors},null,2));
  await page.waitForTimeout(750);
  await page.screenshot({path:'/tmp/heritage-v6-reward.png'});
  assert.deepEqual(errors,[]);console.log('PASS: Chromium/WebGL, local photos, guided game state. Physical headset and live WebRTC not exercised.');
 }catch(e){await page.screenshot({path:'/tmp/heritage-v6-error.png'}).catch(()=>{});throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
