// Room credentials stay in same-origin HttpOnly cookies. The single-use invite travels in a fragment.
export const hosted=document.documentElement.classList.contains('hosted');
export const online=new EventTarget();
Object.assign(online,{id:null,state:null,connected:false,message:'',invite:null});
let ws=null,version=null,retry=0,timer=null,submittedAt=null;
const change=()=>online.dispatchEvent(new Event('change'));
async function post(path,data){
 const r=await fetch(path,{method:'POST',body:JSON.stringify(data)});
 const result=await r.json();if(!r.ok)throw Error(result.error||'Connection failed');return result;
}
export async function connectRoom(id){
 if(!/^[0-9a-f]{48}$/.test(id))throw Error('Invalid room invitation');
 version??=(await (await fetch('/api/release')).json()).version;
 clearTimeout(timer);online.id=id;sessionStorage.setItem('golf.room',id);
 if(ws){ws.onclose=null;ws.close();}
 const target=new URL('/api/rooms/'+id+'/socket',location.href);target.protocol=location.protocol==='https:'?'wss:':'ws:';target.searchParams.set('v',version);
 ws=new WebSocket(target);online.connected=false;online.message='Connecting…';change();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='error'){online.message=m.message;online.dispatchEvent(new Event('rejected'));change();return;}
  if(m.type!=='state'||m.version!==version)return;
  if(submittedAt!==null&&m.pending){online.lastAckMs=performance.now()-submittedAt;submittedAt=null;}
  retry=0;online.connected=true;online.state=m;online.message=m.disputed?'The ball positions disagree. Play is paused.':!m.online.every(Boolean)?'Waiting for the other player to connect.':m.round?'Both players connected.':'Choose your golfer and confirm ready.';change();};
 ws.onclose=e=>{online.connected=false;online.message='Connection lost. Reconnecting…';change();if(e.reason==='Seat reconnected'){online.message='This seat is open in another tab.';change();return;}if(online.id===id&&retry<7)timer=setTimeout(()=>connectRoom(id).catch(showError),Math.min(16000,650*2**retry++));};
}
export function showError(e){online.message=e.message;change();}
export async function createRoom(){const r=await post('/api/rooms',{});online.invite=location.origin+'/#room='+r.id+'&invite='+r.invite;sessionStorage.setItem('golf.invite',online.invite);await connectRoom(r.id);}
export async function joinRoom(input){
 const raw=input.includes('#')?input.split('#').pop():input,params=new URLSearchParams(raw),id=params.get('room');
 if(!/^[0-9a-f]{48}$/.test(id)||!/^[0-9a-f]{48}$/.test(params.get('invite')))throw Error('Paste the complete room invitation.');
 await post('/api/rooms/'+id+'/join',{invite:params.get('invite')});await connectRoom(id);
}
export function sendRoom(type,payload={}){
 if(!online.connected||!online.state||ws?.readyState!==WebSocket.OPEN)return false;
 if(type==='shot')submittedAt=performance.now();
 ws.send(JSON.stringify({type,epoch:online.state.epoch,...payload}));return true;
}
export function leaveRoom(){clearTimeout(timer);online.id=null;online.state=null;online.invite=null;online.connected=false;online.message='';sessionStorage.removeItem('golf.room');sessionStorage.removeItem('golf.invite');if(ws){ws.onclose=null;ws.close();ws=null;}}
