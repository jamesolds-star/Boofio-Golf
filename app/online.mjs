// A local round never opens an online session. The Online Multiplayer tile and
// the room's explicit actions enter this same-origin anonymous service.
export const hosted=document.documentElement.classList.contains('hosted');
export const online=new EventTarget();
function read(store,key){try{return store.getItem(key)||'';}catch{return '';}}
function save(store,key,value){try{if(value)store.setItem(key,value);else store.removeItem(key);}catch{}}
Object.assign(online,{id:null,state:null,connected:false,message:'',busy:false,returnRoom:null,
 connection:0,displayName:read(localStorage,'golf.displayName')});
let ws=null,build=null,retry=0,timer=null,generation=0,submitted=null;
const change=()=>online.dispatchEvent(new Event('change'));
export const normalRoom=name=>String(name??'').trim().toLowerCase().replace(/[\s-]+/g,'-');
async function request(path,body){
 const response=await fetch(path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',
  ...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 const data=await response.json();
 if(!response.ok)throw Object.assign(Error(data.error||'The room service could not finish this request.'),{status:response.status});
 return data;
}
function end(message){leaveRoom();online.message=message;online.dispatchEvent(new Event('ended'));change();}
function detach(){
 clearTimeout(timer);timer=null;
 if(ws){const old=ws;ws=null;old.onmessage=old.onerror=old.onclose=null;old.close();}
}
export function leaveRoom(){
 generation++;detach();retry=0;submitted=null;
 Object.assign(online,{id:null,state:null,connected:false,message:'',returnRoom:null,busy:false});
 save(sessionStorage,'golf.room','');save(sessionStorage,'golf.viewed','');
}
export function showError(error){online.message=error.message;online.busy=false;change();}
async function session(displayName,current){
 const name=String(displayName??'').trim();if(!name)throw Error('Enter your display name.');
 if([...name.normalize('NFC')].length>24)throw Error('Use a display name of up to 24 characters.');
 const identity=await request('/api/session',{displayName:name});
 if(current===generation){online.displayName=identity.displayName;online.returnRoom=identity.room||null;save(localStorage,'golf.displayName',identity.displayName);}
 return identity;
}
async function connectRoom(name,current){
 const id=normalRoom(name);
 if(!id||current!==generation)return;
 build??=await request('/api/release');
 if(current!==generation)return;
 detach();online.id=id;online.returnRoom=id;save(sessionStorage,'golf.room',id);
 const target=new URL('/api/rooms/'+encodeURIComponent(id)+'/socket',location.href);
 target.protocol=location.protocol==='https:'?'wss:':'ws:';target.searchParams.set('v',build.version);
 const socket=ws=new WebSocket(target);
 online.connected=false;online.message='Connecting to '+id+'…';change();
 socket.onmessage=event=>{
  if(current!==generation||socket!==ws)return;
  let m;try{m=JSON.parse(event.data);}catch{return;}
  if(m.type==='error'){online.message=m.message||m.error||'Room action declined.';online.busy=false;online.dispatchEvent(new Event('rejected'));change();return;}
  if(m.type!=='state'||m.id!==id||m.version!==build.version||m.protocol!==1)return;
  if(online.state?.id===id&&m.revision<online.state.revision)return;
  if(submitted&&m.pending?.sequence===submitted.sequence){online.lastAckMs=performance.now()-submitted.time;submitted=null;}
  retry=0;if(!online.connected)online.connection++;online.connected=true;online.busy=false;online.state=m;
  online.message=m.disputed?'The shot results disagree. Play is paused.':'';change();
 };
 socket.onclose=event=>{
  if(current!==generation||ws!==socket)return;
  ws=null;online.connected=false;online.busy=false;
  if(event.code===1008||/closed|left room|expired|sign(ed)? out|sign in|replaced|seat reconnected|withdraw|version|incompatible/i.test(event.reason)){
   end(event.reason||'The room has closed.');return;
  }
  online.message='Connection lost. Reconnecting to '+id+'…';change();
  timer=setTimeout(()=>void reconnect(current),Math.min(16000,650*2**Math.min(5,retry++)));
 };
}
async function reconnect(current){
 if(current!==generation||!online.id||ws)return;
 try{
  const identity=await session(online.displayName,current);if(current!==generation)return;
  if(normalRoom(identity.room)!==online.id){end('This room is no longer available.');return;}
  await request('/api/rooms/'+encodeURIComponent(online.id)+'/join',{version:build.version});
  await connectRoom(online.id,current);
 }catch(error){if(current!==generation)return;if([401,403,404,409].includes(error.status)){end(error.message);return;}showError(error);timer=setTimeout(()=>void reconnect(current),8000);}
}
export async function identify(){
 if(!hosted||!online.displayName||online.id)return;
 const current=++generation;
 try{
  const identity=await session(online.displayName,current);if(current!==generation)return;
  if(identity.room&&normalRoom(identity.room)===read(sessionStorage,'golf.room'))await connectRoom(identity.room,current);
  else change();
 }catch(error){if(current===generation)showError(error);}
}
async function claim(displayName,name,rejoining=false){
 if(online.busy)return;
 const current=++generation;online.busy=true;online.message='Opening room…';change();
 try{
  const identity=await session(displayName,current);if(current!==generation)return;
  build??=await request('/api/release');if(current!==generation)return;
  const normalized=normalRoom(name);
  if(name!==null&&!normalized)throw Error('Enter the room name.');
  const same=normalized&&normalized===normalRoom(identity.room);
  if(rejoining&&!same)throw Error('This room is no longer available.');
  const result=await request(name===null?'/api/rooms':'/api/rooms/'+encodeURIComponent(normalized)+'/join',{version:build.version});
  if(current===generation)await connectRoom(result.id,current);
 }catch(error){if(current===generation)showError(error);}
}
export const createRoom=displayName=>claim(displayName,null);
export const joinRoom=(displayName,name)=>claim(displayName,name);
export const resumeRoom=()=>claim(online.displayName,online.returnRoom,true);
async function exitRoom(action){
 const current=generation,id=online.id;
 if(id)await request('/api/rooms/'+encodeURIComponent(id)+'/'+action,{});
 if(current===generation){leaveRoom();change();}
}
export const closeRoom=()=>exitRoom('close');
export const leaveSeat=()=>exitRoom('leave');
export function sendRoom(type,payload={}){
 if(!online.connected||!online.state||ws?.readyState!==WebSocket.OPEN)return false;
 if(type==='shot')submitted={time:performance.now(),sequence:payload.command?.sequence};
 ws.send(JSON.stringify({type,epoch:online.state.epoch,...payload}));return true;
}
addEventListener('online',()=>{if(online.id&&!ws){clearTimeout(timer);void reconnect(generation);}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&online.id&&!ws){clearTimeout(timer);void reconnect(generation);}});
