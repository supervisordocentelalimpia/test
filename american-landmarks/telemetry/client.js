/* Anonymous, best-effort session telemetry. No Google credentials in this static site. */
(function(){
 const build="6.0",session=(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g,"");
 let serial=0,events=[],pending=[],busy=false,enabled=true;
 const config=window.HeritageTelemetryConfig||{},endpoint=typeof config.endpoint==="string"&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(config.endpoint)?config.endpoint:"";
 if(new URLSearchParams(location.search).get("qa")==="1")enabled=false;
 function record(event,data){
  if(!enabled)return;const e={id:session+"-"+(++serial),session,build,event,room:String(data.room||"").slice(0,40),explorer:Number(data.explorer)||0,device:data.device==="VR"?"VR":"Desktop",gallery:String(data.gallery||"").toUpperCase().slice(0,15),elapsed:Number.isFinite(data.elapsed)?Math.round(data.elapsed):null,connected:Number(data.connected)||0,detail:String(data.detail||"").replace(/[^A-Za-z0-9 _.,:|/-]/g,"").slice(0,60)};
  events.push(e);pending.push(e);if(events.length>500)events.shift();if(pending.length>500)pending.shift();
  try{sessionStorage.setItem("heritage-v6-events",JSON.stringify(events))}catch(err){}
  if(endpoint&&["join","leave","escape","room_full"].includes(event))flush();
 }
 async function flush(){
  if(!enabled||!endpoint||busy||!pending.length)return;busy=true;const batch=pending.slice(0,40);
  try{await fetch(endpoint,{method:"POST",mode:"no-cors",credentials:"omit",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({events:batch}),keepalive:true});pending=pending.filter(x=>!batch.some(y=>y.id===x.id));}
  catch(e){}finally{busy=false}
 }
 function download(){const blob=new Blob([JSON.stringify({build,session,events},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="heritage-session-"+session+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 window.HeritageTelemetry={record,flush,download,status:()=>endpoint?"Receiver configured (delivery not acknowledged)":"Local logs only — Sheets receiver not deployed"};
 setInterval(flush,10000);
 window.addEventListener("pagehide",()=>{if(endpoint&&pending.length){try{navigator.sendBeacon(endpoint,new Blob([JSON.stringify({events:pending.slice(0,40)})],{type:"text/plain;charset=UTF-8"}))}catch(e){}}});
})();
