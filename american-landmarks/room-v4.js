/* CEVAZ American Landmarks v4 — anonymous WebRTC mesh, no accounts or microphone. */
window.startMuseumRoom=function(api){
 const raw=new URLSearchParams(location.search).get("room")||"heritage-ll-26-k9w4";
 const room=raw.toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,40)||"heritage-ll-26-k9w4";
 const prefix="cevaz-landmarks-v4-"+room+"-";
 const MAX=6, conns=new Map(), received=new Map();
 let peer=null,slot=0,ready=false,attempt=0,closed=false,retryTimer=null,scanTimer=null,sendTimer=null;
 const id=n=>prefix+n;
 function count(){return [...conns.values()].filter(c=>c.open).length}
 function show(message){api.status(message,count()+1,slot,room)}
 function clearConnection(n,c){if(conns.get(n)!==c)return;conns.delete(n);received.delete(n);api.remove(n);if(ready)show("Online")}
 function send(c,data){if(c.open){try{c.send(data)}catch(e){console.warn("Museum peer send",e)}}}
 function packet(){return {v:4,type:"state",pose:api.pose(),mask:api.mask()&15,wave:api.wave()||0,puzzle:api.puzzle?.()||null}}
 function broadcast(){const data=packet();for(const c of conns.values())send(c,data)}
 function bind(c,n){
  if(n<1||n>MAX||n===slot||conns.has(n)){c.close();return}
  conns.set(n,c);
  let timeout=setTimeout(()=>{if(!c.open){clearConnection(n,c);c.close()}},8500);
  c.on("open",()=>{clearTimeout(timeout);show("Online");send(c,packet())});
  c.on("data",d=>{
   if(!d||d.v!==4||d.type!=="state"||!api.validPose(d.pose)||!Number.isInteger(d.mask)||d.mask<0||d.mask>15)return;
   received.set(n,Date.now());api.receive(n,d.pose,d.mask,Number.isFinite(d.wave)?d.wave:0,d.puzzle);
  });
  const cleanup=()=>{clearTimeout(timeout);clearConnection(n,c)};
  c.on("close",cleanup);c.on("error",cleanup);
 }
 function scan(){
  if(!ready||!peer||peer.destroyed||peer.disconnected)return;
  for(let n=1;n<slot;n++){if(!conns.has(n)){try{bind(peer.connect(id(n),{serialization:"json",reliable:true,metadata:{v:4,room}}),n)}catch(e){console.warn("Connect",e)}}}
  for(const [n,t] of received){if(Date.now()-t>18000){let c=conns.get(n);if(c){clearConnection(n,c);c.close()}}}
 }
 function cleanup(){
  ready=false;clearInterval(scanTimer);clearInterval(sendTimer);
  for(const [n,c] of [...conns]){conns.delete(n);api.remove(n);try{c.close()}catch(e){}}
  received.clear();if(peer){const old=peer;peer=null;try{old.destroy()}catch(e){}}
 }
 function schedule(n,ms){clearTimeout(retryTimer);if(!closed)retryTimer=setTimeout(()=>claim(n),ms)}
 function claim(n){
  cleanup();slot=0;show("Connecting...");
  if(!window.Peer){show("Network library unavailable. Solo mode.");return}
  if(n>MAX){show("Room full. Try a new room link.");return}
  attempt=n;let local;
  try{local=new Peer(id(n),{secure:true,debug:1});peer=local}catch(e){show("Network unavailable. Solo mode.");return}
  const startup=setTimeout(()=>{if(peer===local&&!ready){cleanup();show("Connection timed out. Retry network.");}},15000);
  local.on("open",()=>{
   if(peer!==local)return;clearTimeout(startup);slot=n;ready=true;show("Online");
   scan();scanTimer=setInterval(scan,4500);sendTimer=setInterval(broadcast,100);
  });
  local.on("connection",c=>{
   if(peer!==local||!ready||typeof c.peer!=="string"||!c.peer.startsWith(prefix)||!c.metadata||c.metadata.v!==4||c.metadata.room!==room){c.close();return}
   let other=Number(c.peer.slice(prefix.length));if(!Number.isInteger(other)||other<=slot||other>MAX){c.close();return}bind(c,other);
  });
  local.on("error",err=>{
   if(peer!==local)return;
   if(err.type==="unavailable-id"&&!ready){clearTimeout(startup);schedule(n+1,180+Math.random()*350);return}
   if(err.type==="peer-unavailable"){
    // A lower slot may be vacant; do not interrupt the other players.
    for(const [k,c] of [...conns])if(!c.open){clearConnection(k,c);try{c.close()}catch(e){}}
    return
   }
   if(!ready){clearTimeout(startup);cleanup();show("Network unavailable. Retry network.");return}
   show("Connection issue. Retrying...");
   if(local.disconnected&&!local.destroyed){setTimeout(()=>{if(peer===local&&local.disconnected&&!local.destroyed){try{local.reconnect()}catch(e){schedule(1,1000)}}},1800)}
  });
  local.on("disconnected",()=>{
   if(peer!==local||closed)return;show("Reconnecting...");
   setTimeout(()=>{if(peer===local&&!local.destroyed&&local.disconnected){try{local.reconnect()}catch(e){schedule(1,1000)}}},1500)
  });
  local.on("close",()=>{clearTimeout(startup);if(peer===local&&!closed){cleanup();show("Disconnected. Retry network.")}});
 }
 const controller={retry(){closed=false;schedule(1,0)},broadcast,online:()=>count(),slot:()=>slot,room,close(){closed=true;clearTimeout(retryTimer);cleanup()}};
 window.addEventListener("pagehide",()=>controller.close());
 window.addEventListener("pageshow",e=>{if(e.persisted)controller.retry()});
 claim(1);return controller;
};
