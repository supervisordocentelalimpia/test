/* Only approved TURN credentials. Never put a provider API key or shared secret here. */
(function(){
 const config={iceServers:[],...(window.HeritageNetworkConfig||{})};
 const fragment=new URLSearchParams(location.hash.slice(1));
 function validIce(value){if(!Array.isArray(value)||!value.length||value.length>8)throw Error("Expected 1–8 ICE servers");
  return value.map(s=>{if(!s||typeof s!=="object")throw Error("Invalid server");const urls=[s.urls].flat();if(!urls.length||urls.length>8||urls.some(u=>typeof u!=="string"||u.length>300||!/^(stun|stuns|turn|turns):[A-Za-z0-9.[\]:-]+(?:\?transport=(udp|tcp))?$/.test(u)))throw Error("Invalid ICE URL");
   const isTurn=urls.some(u=>/^turns?:/.test(u));if(isTurn&&(typeof s.username!=="string"||!s.username||s.username.length>300||typeof s.credential!=="string"||!s.credential||s.credential.length>500))throw Error("TURN needs temporary username and password");return isTurn?{urls,username:s.username,credential:s.credential}:{urls};
  })
 }
 try{if(fragment.has("turn")){const raw=fragment.get("turn");if(raw.length>14000)throw Error("Configuration too long");config.iceServers=validIce(JSON.parse(raw));if(fragment.get("mode")==="relay")config.iceTransportPolicy="relay"}}catch(e){config.iceError=e.message}
 window.HeritageNetworkConfig=config;window.HeritageValidateIce=validIce;
})();
