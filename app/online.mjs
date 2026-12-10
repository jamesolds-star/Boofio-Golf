// Room credentials stay in same-origin HttpOnly cookies. The normal entry URL carries no access information.
export const hosted=document.documentElement.classList.contains('hosted');
export const online=new EventTarget();
Object.assign(online,{id:null,state:null,connected:false,message:'',role:null});
let ws=null,version=null,retry=0,timer=null,submittedAt=null;
const change=()=>online.dispatchEvent(new Event('change'));
async function post(path,data){
 const r=await fetch(path,{method:'POST',body:JSON.stringify(data)});
 const result=await r.json();if(!r.ok)throw Error(result.error||'Connection failed');return result;
}
export async function connectRoom(id){
 if(!/^[0-9a-f]{48}$/.test(id))throw Error('Room expired');
 version??=(await (await fetch('/api/release')).json()).version;
 clearTimeout(timer);online.id=id;sessionStorage.setItem('golf.room',id);
 if(ws){ws.onclose=null;ws.close();}
 const target=new URL('/api/rooms/'+id+'/socket',location.href);target.protocol=location.protocol==='https:'?'wss:':'ws:';target.searchParams.set('v',version);
 ws=new WebSocket(target);online.connected=false;online.message='Connecting…';change();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='error'){online.message=m.message;online.dispatchEvent(new Event('rejected'));change();return;}
  if(m.type!=='state'||m.version!==version)return;
  if(submittedAt!==null&&m.pending){online.lastAckMs=performance.now()-submittedAt;submittedAt=null;}
  retry=0;online.connected=true;online.state=m;online.message=m.disputed?'The ball positions disagree. Play is paused.':!m.online.every(Boolean)?'Waiting for the other player to connect.':m.round?'Both players connected.':'Choose your golfer and confirm ready.';change();};
 ws.onclose=e=>{online.connected=false;if(['Room expired','Signed out','Sign in again'].includes(e.reason)){leaveRoom();online.message=e.reason;change();location.replace('/');return;}online.message='Connection lost. Reconnecting…';change();if(e.reason==='Seat reconnected'){online.message='This seat is open in another tab.';change();return;}if(online.id===id&&retry<7)timer=setTimeout(()=>connectRoom(id).catch(showError),Math.min(16000,650*2**retry++));};
}
export function showError(e){online.message=e.message;change();}
let waitId=0;
export async function identify(){
 const response=await fetch('/api/session');
 if(!response.ok){location.replace('/');return;}
 online.role=(await response.json()).role;
}
export async function createRoom(){const r=await post('/api/rooms',{});await connectRoom(r.id);}
export async function joinRoom(){
 const current=++waitId;clearTimeout(timer);
 const r=await fetch('/api/active',{method:'POST',body:'{}'});
 if(current!==waitId)return;
 if(r.status===401){location.replace('/');return;}
 const result=await r.json();
 if(result.id){await connectRoom(result.id);return;}
 sessionStorage.removeItem('golf.room');online.id=null;
 online.message=result.waiting?'Waiting for the host to open the private room.':result.error;
 change();
 if(result.waiting||r.status===409)timer=setTimeout(()=>joinRoom().catch(showError),3500);
}
export async function closeRoom(){await post('/api/rooms/close',{});leaveRoom();}
export async function signOut(){await post('/api/logout',{});leaveRoom();location.replace('/');}
export function sendRoom(type,payload={}){
 if(!online.connected||!online.state||ws?.readyState!==WebSocket.OPEN)return false;
 if(type==='shot')submittedAt=performance.now();
 ws.send(JSON.stringify({type,epoch:online.state.epoch,...payload}));return true;
}
export function leaveRoom(){++waitId;clearTimeout(timer);online.id=null;online.state=null;online.connected=false;online.message='';sessionStorage.removeItem('golf.room');sessionStorage.removeItem('golf.invite');if(ws){ws.onclose=null;ws.close();ws=null;}}
