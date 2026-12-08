/**
 * Bound Google Apps Script. Run setupHeritageReceiver once from Extensions > Apps Script,
 * then deploy as a web app executing as the owner. This is an anonymous write-only receiver.
 * No names, microphone audio, IP addresses, identifiers from school systems or access tokens.
 */
const EVENT_TYPES = new Set(["join","leave","start","heartbeat","peer_join","room_full","challenge_start","challenge_complete","archive_unlock","escape","voice_on","voice_off","voice_muted","voice_denied","network_error","trophy_pickup","trophy_drop"]);
const HEADERS = ["Received at (Caracas)","Event ID","Room","Session ID","Explorer","Device","Event","Gallery","Elapsed (s)","Connected","Build","Detail"];
function setupHeritageReceiver(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss)throw new Error("Open the target spreadsheet, then Extensions > Apps Script.");
  let tab=ss.getSheetByName("VR Events");
  if(!tab){tab=ss.insertSheet("VR Events");tab.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);tab.setFrozenRows(1)}
  const actual=tab.getRange(1,1,1,HEADERS.length).getDisplayValues()[0];
  if(actual.join("|")!==HEADERS.join("|"))throw new Error("VR Events header mismatch. No changes made.");
  PropertiesService.getScriptProperties().setProperties({SPREADSHEET_ID:ss.getId(),ALLOWED_ROOM:"cevaz-ll-heritage",RECEIVER_ENABLED:"yes"});
  const st=ss.getSheetByName("VR Setup");if(st)st.getRange("B2").setValue("Receiver authorized; web deployment and live test required.");
}
function response_(ok,accepted=0,error=""){return ContentService.createTextOutput(JSON.stringify({ok,accepted,error})).setMimeType(ContentService.MimeType.JSON)}
function doGet(){return response_(false,0,"POST only")}
function text_(v,max,pattern){if(typeof v!=="string"||v.length>max||!pattern.test(v))return "";return v}
function row_(v,room){
  if(!v||typeof v!=="object"||v.room!==room||!EVENT_TYPES.has(v.event))return null;
  const eid=text_(v.id,90,/^[A-Za-z0-9_-]+$/),sid=text_(v.session,80,/^[A-Za-z0-9_-]+$/);
  if(!eid||!sid)return null;
  const slot=Number(v.explorer),connected=Number(v.connected),elapsed=Number(v.elapsed);
  if(!Number.isInteger(slot)||slot<0||slot>6||!Number.isInteger(connected)||connected<0||connected>6)return null;
  const device=["VR","Desktop"].includes(v.device)?v.device:"Unknown";
  const gallery=["LIBERTY","WASHINGTON","LINCOLN"].includes(v.gallery)?v.gallery:"";
  const detail=text_(v.detail,60,/^[A-Za-z0-9 _.,:|/-]*$/);
  return [Utilities.formatDate(new Date(),"America/Caracas","yyyy-MM-dd HH:mm:ss"),eid,room,sid,slot,device,v.event,gallery,Number.isFinite(elapsed)&&elapsed>=0&&elapsed<=86400?Math.round(elapsed):"",connected,"6.0",detail]
}
function doPost(e){
  const props=PropertiesService.getScriptProperties(),id=props.getProperty("SPREADSHEET_ID"),room=props.getProperty("ALLOWED_ROOM");
  if(!id||!room||props.getProperty("RECEIVER_ENABLED")!=="yes")return response_(false,0,"Disabled");
  const raw=e&&e.postData&&e.postData.contents;
  if(typeof raw!=="string"||raw.length>32000)return response_(false,0,"Invalid size");
  let body;try{body=JSON.parse(raw)}catch(err){return response_(false,0,"Invalid JSON")}
  if(!body||!Array.isArray(body.events)||body.events.length>40)return response_(false,0,"Invalid batch");
  const valid=body.events.map(v=>row_(v,room)).filter(Boolean);
  if(!valid.length)return response_(false,0,"No valid events");
  const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return response_(false,0,"Busy");
  try{
    const cache=CacheService.getScriptCache();
    const stamp="rate_"+Utilities.formatDate(new Date(),"UTC","yyyyMMddHHmm");
    const rate=Number(cache.get(stamp)||0);
    if(rate+valid.length>180)return response_(false,0,"Rate limited");
    const tab=SpreadsheetApp.openById(id).getSheetByName("VR Events");if(!tab)return response_(false,0,"Missing tab");
    const last=tab.getLastRow(),start=Math.max(2,last-1999),seen=new Set(last>=2?tab.getRange(start,2,last-start+1,1).getValues().flat().map(String):[]);
    const rows=[];for(const r of valid){if(seen.has(r[1])||cache.get("event_"+r[1]))continue;seen.add(r[1]);rows.push(r)}
    if(rows.length){const required=last+rows.length;if(required>tab.getMaxRows())tab.insertRowsAfter(tab.getMaxRows(),Math.max(200,required-tab.getMaxRows()));tab.getRange(last+1,1,rows.length,HEADERS.length).setValues(rows);rows.forEach(r=>cache.put("event_"+r[1],"1",21600))}
    cache.put(stamp,String(rate+valid.length),90);
    return response_(true,rows.length)
  }catch(err){console.error(String(err));return response_(false,0,"Receiver error")}finally{lock.releaseLock()}
}
function disableHeritageReceiver(){PropertiesService.getScriptProperties().setProperty("RECEIVER_ENABLED","no")}
