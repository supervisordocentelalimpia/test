const {chromium}=require('playwright-core');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const results={};const errors=[];
 try{
  for(const mode of ['baseline','optimized']){
   const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8091/american-landmarks/v7.2.html?qa=1'+(mode==='baseline'?'&batch=0':''),{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>window.HeritageQA?.performance().ready&&document.getElementById('scene').renderer.info.render.frame>0,null,{timeout:45000});
   // QA disables external multiplayer and permission requests.
   await page.click('#start');await page.waitForFunction(()=>window.HeritageQA.state.photos.every(Boolean),null,{timeout:30000});
   const samples=[];
   for(const [name,x,z,rot] of [['plaza',0,3.7,0],['liberty',-17.05,0,Math.PI/2],['washington',0,-17.05,0],['lincoln',17.05,0,-Math.PI/2],['archive',0,13,Math.PI]]){
    await page.evaluate(({x,z,rot})=>{window.HeritageQA.travel(x,z);document.getElementById('rig').object3D.rotation.y=rot;const l=document.getElementById('head').components['look-controls'];if(l){l.yawObject.rotation.y=0;l.pitchObject.rotation.x=0}},{x,z,rot});
    await page.waitForTimeout(550);
    const data=await page.evaluate(()=>{const renderer=document.getElementById('scene').renderer;return {draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,stats:window.HeritageQA.performance()}});
    samples.push({name,draws:data.draws,triangles:data.triangles,fps:data.stats.fps});
   }
   const stats=await page.evaluate(()=>window.HeritageQA.performance());
   results[mode]={samples,sourceMeshes:stats.sourceMeshes,batches:stats.batches,draws:samples.reduce((a,b)=>a+b.draws,0)};
   if(mode==='optimized'){
    assert(stats.sourceMeshes>100,'static mesh batching should process at least 100 meshes');assert(stats.batches<stats.sourceMeshes/2,'batch count should be much lower than source mesh count');
    for(const [width,height] of [[320,568],[390,844],[768,600],[1280,800]]){
     await page.setViewportSize({width,height});await page.evaluate(()=>{document.getElementById('intro').hidden=false;document.getElementById('more-controls').open=false});await page.waitForTimeout(120);
     const bounds=await page.evaluate(()=>{const intro=document.getElementById('intro'),card=intro.querySelector('.intro-card'),r=card.getBoundingClientRect();return {card:[r.left,r.right],scroll:intro.scrollWidth,width:intro.clientWidth,buttons:[...card.querySelectorAll('button:not([hidden])')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return {id:b.id,left:r.left,right:r.right}})}});
     assert(bounds.card[0]>=-1&&bounds.card[1]<=width+1,JSON.stringify(bounds));assert(bounds.scroll<=bounds.width+1,JSON.stringify(bounds));
     for(const b of bounds.buttons)assert(b.left>=-1&&b.right<=width+1,JSON.stringify(b));
     await page.evaluate(()=>{document.getElementById('intro').hidden=true;document.getElementById('more-controls').open=true});
     const ui=await page.evaluate(()=>{const h=document.querySelector('.hud').getBoundingClientRect(),c=document.querySelector('.controls').getBoundingClientRect(),m=document.querySelector('.more-actions').getBoundingClientRect();return {hudBottom:h.bottom,controlsTop:c.top,settingsLeft:m.left,settingsRight:m.right,settingsTop:m.top}});
     assert(ui.hudBottom<=ui.controlsTop+1,JSON.stringify(ui));assert(ui.settingsLeft>=-1&&ui.settingsRight<=width+1,JSON.stringify(ui));assert(ui.settingsTop>=-1,JSON.stringify(ui));
     console.log('PASS: responsive interface '+width+'x'+height,JSON.stringify(ui));
     await page.evaluate(()=>{document.getElementById('more-controls').open=false});
    }
    await page.screenshot({path:'/tmp/heritage-v72-optimized.png'});
   }
   await page.close();
  }
  const reduction=(1-results.optimized.draws/results.baseline.draws)*100;console.log('PERFORMANCE',JSON.stringify({...results,reductionPercent:+reduction.toFixed(1)}));assert(reduction>=15,'expected at least 15% fewer draw calls across five camera views, got '+reduction.toFixed(1));assert.deepEqual(errors,[]);
  console.log('PASS: actual WebGL draw-call benchmark and four responsive viewport tests; FPS values are desktop software-renderer samples, not headset measurements.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
