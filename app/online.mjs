// Only an explicit Online Golf action contacts the same-origin room service.
export const hosted=document.documentElement.classList.contains('hosted');
export const online=new EventTarget();
Object.assign(online,{id:null,state:null,connected:false,message:'',role:null,checked:false,busy:false});
let ws=null,version=null,retry=0,timer=null,submittedAt=null,generation=0;
const change=()=>online.dispatchEvent(new Event('change'));
async function request(path,method='POST'){
 const r=await fetch(path,{method,cache:'no-store'});
 const result=await r.json();
 if(!r.ok)throw Error(result.error||'Connection failed');
 return result;
}
function detach(){
 clearTimeout(timer);
 if(ws){ws.onmessage=ws.onerror=ws.onclose=null;ws.close();ws=null;}
}
export function leaveRoom(){
 generation++;detach();retry=0;submittedAt=null;
 Object.assign(online,{id:null,state:null,connected:false,message:'',role:null,checked:false,busy:false});
 sessionStorage.removeItem('golf.room');sessionStorage.removeItem('golf.invite');
}
export function showError(e){online.message=e.message;online.busy=false;change();}
export async function identify(){
 const current=++generation;detach();online.checked=false;online.role=null;online.message='Checking this network…';change();
 try{const result=await request('/api/network','GET');if(current!==generation)return;
  online.role=result.role;online.checked=true;online.message=result.role?'':'Online Golf is unavailable on this network.';
 }catch{if(current!==generation)return;online.checked=true;online.message='The room service is unavailable.';}
 change();
}
async function connectRoom(id,current){
 if(current!==generation)return;
 if(!/^[0-9a-f]{48}$/.test(id))throw Error('Room expired');
 version??=(await request('/api/release','GET')).version;
 if(current!==generation)return;
 detach();online.id=id;sessionStorage.setItem('golf.room',id);
 const target=new URL('/api/rooms/'+id+'/socket',location.href);
 target.protocol=location.protocol==='https:'?'wss:':'ws:';target.searchParams.set('v',version);
 const socket=ws=new WebSocket(target);
 online.connected=false;online.message='Connecting…';change();
 socket.onmessage=e=>{
  if(current!==generation||ws!==socket)return;
  const m=JSON.parse(e.data);
  if(m.type==='error'){online.message=m.message;online.dispatchEvent(new Event('rejected'));change();return;}
  if(m.type!=='state'||m.version!==version)return;
  if(submittedAt!==null&&m.pending){online.lastAckMs=performance.now()-submittedAt;submittedAt=null;}
  retry=0;online.connected=true;online.busy=false;online.state=m;
  online.message=m.disputed?'The ball positions disagree. Play is paused.':!m.online.every(Boolean)?'Waiting for the other player to connect.':m.round?'Both players connected.':'Choose your golfer and confirm ready.';change();
 };
 socket.onclose=e=>{
  if(current!==generation||ws!==socket)return;
  online.connected=false;
  if(['Room expired','Signed out','Sign in again','Seat reconnected'].includes(e.reason)){
   const priorRole=online.role;
   const expired=e.reason==='Room expired',moved=e.reason==='Seat reconnected';
   leaveRoom();online.checked=true;online.role=expired||moved?priorRole:null;
   online.message=expired?'The room has closed.':moved?'This seat is open in another tab.':'Open Online Golf again to check this network.';
   online.dispatchEvent(new Event('ended'));return;
  }
  online.message='Connection lost. Reconnecting…';change();
  if(retry<7)timer=setTimeout(()=>connectRoom(id,current).catch(err=>{if(current===generation)showError(err);}),Math.min(16000,650*2**retry++));
 };
}
async function claim(path){
 if(online.busy)return;
 const current=++generation;clearTimeout(timer);
 online.busy=true;online.message='Opening room…';change();
 try{
  await request('/api/admit');if(current!==generation)return;
  const result=await request(path);if(current!==generation)return;
  if(result.id){await connectRoom(result.id,current);return;}
  online.busy=false;online.message='Waiting for the owner to open a room.';change();
  if(result.waiting)timer=setTimeout(()=>{if(current===generation)void claim(path);},3500);
 }catch(e){if(current===generation)showError(e);}
}
export const createRoom=()=>claim('/api/rooms');
export const joinRoom=()=>claim('/api/active');
export async function closeRoom(){const current=generation;await request('/api/rooms/close');if(current===generation)leaveRoom();}
export async function signOut(){const current=generation;await request('/api/logout');if(current===generation)leaveRoom();}
export function sendRoom(type,payload={}){
 if(!online.connected||!online.state||ws?.readyState!==WebSocket.OPEN)return false;
 if(type==='shot')submittedAt=performance.now();
 ws.send(JSON.stringify({type,epoch:online.state.epoch,...payload}));return true;
}
