import build from './routes.json' with {type:'json'};
import {token,digest,initialRound,commandAllowed,validResult,finishShot} from './room.mjs';
const privateHeaders={'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{...privateHeaders,...headers}});
const fail=(message,status=400)=>json({error:message},status);
const cookie=(req,name)=>(req.headers.get('cookie')||'').split('; ').find(v=>v.startsWith(name+'='))?.slice(name.length+1);
const secure='; HttpOnly; Secure; SameSite=Strict';
const day=86400000;
async function body(req){
 const reader=req.body?.getReader();if(!reader)return {};
 const text=new TextDecoder();let size=0,value='';
 for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>2048){await reader.cancel();return {};}value+=text.decode(part.value,{stream:true});}
 try{const obj=JSON.parse(value+text.decode());return obj&&typeof obj==='object'?obj:{};}catch{return {};}
}
async function ticket(env,role,expires){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.ACCESS_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(role+'.'+expires));return role+'.'+expires+'.'+Array.from(new Uint8Array(sig),v=>v.toString(16).padStart(2,'0')).join('');}
async function access(req,env){
 const t=cookie(req,'golf_access')||'', [role,exp]=t.split('.');
 return /^(host|guest)$/.test(role)&&Number(exp)>Date.now()&&t===await ticket(env,role,exp)?role:null;
}
async function grant(env,role){return 'golf_access='+await ticket(env,role,Date.now()+7*day)+'; Path=/; Max-Age=604800'+secure;}
export function parseRange(input,size){
 if(!input)return null;const m=/^bytes=(\d*)-(\d*)$/.exec(input);if(!m||!m[1]&&!m[2])return false;
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<size?{offset:start,length:end-start+1}:false;
}
async function asset(req,env,[key,size,mime,gzipKey,gzipBytes],open){
 const offers=(req.cf?.clientAcceptEncoding??req.headers.get('accept-encoding')??'').toLowerCase().split(',');
 const useGzip=gzipKey&&!req.headers.has('range')&&offers.some(offer=>{
  const [coding,...params]=offer.trim().split(';');return coding==='gzip'&&params.every(p=>!/^q=0(?:\.0*)?$/.test(p.trim()));
 });
 if(useGzip){key=gzipKey;size=gzipBytes;}
 const etag='"'+key.slice(4)+'"',h=new Headers({'content-type':mime,'accept-ranges':'bytes',etag,'x-content-type-options':'nosniff','cache-control':open?'public, max-age=0, must-revalidate':'private, no-cache'});
 if(gzipKey)h.set('vary','Accept-Encoding');if(useGzip)h.set('content-encoding','gzip');
 if((req.headers.get('if-none-match')||'').split(/,\s*/).some(t=>t===etag||t==='W/'+etag||t==='*'))return new Response(null,{status:304,headers:h});
 const match=req.headers.get('if-range'),range=parseRange(!match||match===etag?req.headers.get('range'):null,size);
 if(range===false){h.set('content-range','bytes */'+size);return new Response(null,{status:416,headers:h});}
 const obj=req.method==='HEAD'?await env.ASSETS_BUCKET.head(key):await env.ASSETS_BUCKET.get(key,range?{range}:{});
 if(!obj||obj.size!==size)return fail('Asset unavailable',404);
 h.set('content-length',String(range?.length??size));if(range)h.set('content-range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+size);
 return new Response(req.method==='HEAD'?null:obj.body,{status:range?206:200,headers:h,encodeBody:'manual'});
}
const gate=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private golf</title><style>*{box-sizing:border-box}body{margin:0;background:#101610 url(/shell/promo-title.png) center/contain no-repeat;color:white;font:18px system-ui;min-height:100svh;display:grid;place-content:center}form{display:grid;gap:14px;padding:32px;max-width:28em;background:#101610ed}input,button{font:inherit;padding:12px}</style><form><h1>Private golf</h1><label for="key">Host access code or room invitation</label><input id="key" autocomplete="off" required><button>Enter</button><output aria-live="polite"></output></form><script>
const open=async(v)=>{try{if(v.includes('#'))v=v.split('#').pop();const p=new URLSearchParams(v);let r;if(p.has('room')&&p.has('invite')){r=await fetch('/api/rooms/'+p.get('room')+'/join',{method:'POST',body:JSON.stringify({invite:p.get('invite')})});if(r.ok)sessionStorage.setItem('golf.room',p.get('room'));}else r=await fetch('/api/access',{method:'POST',body:JSON.stringify({code:p.get('host')||v})});if(!r.ok)throw Error((await r.json()).error);location.replace('/');}catch(e){document.querySelector('output').value=e.message;}};document.forms[0].onsubmit=e=>{e.preventDefault();open(document.querySelector('input').value.trim())};if(location.hash){const v=location.hash.slice(1);history.replaceState(null,'','/');open(v);}</script></html>`;
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname,origin=req.headers.get('origin');
 if((req.method==='POST'||req.headers.get('upgrade'))&&origin!==u.origin)return fail('Origin required',403);
 if(!['GET','HEAD','POST'].includes(req.method))return fail('Method unavailable',405);
 if(!env.ACCESS_SECRET)return fail('Private access unavailable',503);
 if(p==='/api/access'&&req.method==='POST'){const {code}=await body(req);if(typeof code!=='string'||!env.HOST_CODE||await digest(code)!==await digest(env.HOST_CODE))return fail('Access code unavailable',403);return json({ok:true},200,{'set-cookie':await grant(env,'host')});}
 const role=await access(req,env);
 if(p==='/api/release')return json({version:build.version,manifest:build.manifest});
 if(p==='/api/rooms'&&req.method==='POST'){
  if(role!=='host')return fail('Host access required',403);
  const id=token(),stub=env.ROOMS.get(env.ROOMS.idFromName(id));return stub.fetch('https://room/create',{method:'POST',body:id});
 }
 const room=/^\/api\/rooms\/([0-9a-f]{48})\/(join|socket)$/.exec(p);
 if(room){const [,id,act]=room,stub=env.ROOMS.get(env.ROOMS.idFromName(id));
  if(act==='join'&&req.method==='POST'){
   const r=await stub.fetch('https://room/join',{method:'POST',body:JSON.stringify({...await body(req),id,session:cookie(req,'golf_seat')})});if(!r.ok)return r;
   const h=new Headers(r.headers);if(!role)h.append('set-cookie',await grant(env,'guest'));return new Response(r.body,{headers:h});
  }
  if(act==='socket'&&role&&req.headers.get('upgrade')?.toLowerCase()==='websocket'&&u.searchParams.get('v')===build.version)return stub.fetch('https://room/socket',{headers:{upgrade:'websocket','x-session':cookie(req,'golf_seat')||''}});
  return fail('Room session or compatible build required',403);
 }
 if(p.startsWith('/api/')||u.searchParams.has('dev'))return fail('Unknown route',404);
 if(req.method==='POST')return fail('Method unavailable',405);
 const open=p==='/shell/promo.mp4'||p==='/shell/promo-title.png';
 if(!role&&!open)return p==='/'?new Response(req.method==='HEAD'?null:gate,{headers:{...privateHeaders,'content-type':'text/html;charset=utf-8'}}):fail('Invitation required',403);
 if(Object.hasOwn(build.routes,p))return asset(req,env,build.routes[p],open);
 const r=await env.STATIC.fetch(req);const headers=new Headers(r.headers);headers.set('cache-control','private, no-cache');headers.set('referrer-policy','no-referrer');return new Response(r.body,{status:r.status,headers});
}};
export class GolfRoom{
 constructor(ctx){this.ctx=ctx;ctx.blockConcurrencyWhile(async()=>{this.data=await ctx.storage.get('room');});}
 async save(){await this.ctx.storage.put('room',this.data);await this.ctx.storage.setAlarm(Date.now()+day);}
 async alarm(){for(const s of this.ctx.getWebSockets())s.close(1000,'Room expired');this.data=null;await this.ctx.storage.deleteAll();}
 seatCookie(id,t){return 'golf_seat='+t+'; Path=/api/rooms/'+id+'/; Max-Age=86400'+secure;}
 async fetch(req){return this.ctx.blockConcurrencyWhile(()=>this.handle(req));}
 async handle(req){const p=new URL(req.url).pathname;
  if(p==='/create'&&!this.data){const id=await req.text(),s=token(),invite=token();this.data={id,version:build.version,epoch:0,seats:[await digest(s),null],invite:await digest(invite),golfers:['mario','luigi'],ready:[false,false],rematch:[false,false],round:null,pending:null};await this.save();return json({id,invite},201,{'set-cookie':this.seatCookie(id,s)});}
  const d=this.data;if(!d)return fail('Room expired',404);if(d.version!==build.version)return fail('Room belongs to a previous release',409);
  if(p==='/join'){const b=await body(req);
   if(typeof b.invite!=='string'||await digest(b.invite)!==d.invite)return fail('Invitation invalid',403);
   if(b.session&&await digest(b.session)===d.seats[0])return json({id:d.id});
   if(d.seats[1])return b.session && await digest(b.session)===d.seats[1]?json({id:d.id}):fail('Both seats taken',409);
   const s=token();d.seats[1]=await digest(s);await this.save();return json({id:d.id},200,{'set-cookie':this.seatCookie(d.id,s)});
  }
  if(p!=='/socket')return fail('Unknown room route',404);
  const seat=d.seats.indexOf(await digest(req.headers.get('x-session')||''));if(seat<0)return fail('Seat required',403);
  for(const old of this.ctx.getWebSockets(String(seat)))old.close(1000,'Seat reconnected');
  const [client,s]=Object.values(new WebSocketPair());this.ctx.acceptWebSocket(s,[String(seat)]);s.serializeAttachment({seat});this.broadcast();return new Response(null,{status:101,webSocket:client});
 }
 broadcast(){if(!this.data)return;const d=this.data,connections=this.ctx.getWebSockets().filter(s=>s.readyState===1),online=[0,1].map(i=>connections.some(s=>s.deserializeAttachment().seat===i));
  for(const s of connections)s.send(JSON.stringify({type:'state',version:d.version,epoch:d.epoch,seat:s.deserializeAttachment().seat,online,golfers:d.golfers,ready:d.ready,rematch:d.rematch,round:d.round,pending:d.pending?.command??null,disputed:!!d.pending?.disputed}));
 }
 async webSocketMessage(s,msg){
  const d=this.data,info=s.deserializeAttachment(),seat=info.seat;
  const now=Date.now();if(!info.since||now-info.since>=1000){info.since=now;info.count=0;}
  if((info.count=(info.count||0)+1)>18){s.close(1008,'Too many messages');return;}s.serializeAttachment(info);
  if(!d||typeof msg!=='string'||msg.length>4096){s.close(1008,'Invalid message');return;}
  let m;try{m=JSON.parse(msg);}catch{s.close(1008,'Invalid JSON');return;}
  const reject=()=>s.send(JSON.stringify({type:'error',message:'Command rejected. Check turn and connection.'}));
  if(!m||m.epoch!==d.epoch)return reject();
  if(m.type==='ready'&&!d.round){
   if(!['mario','luigi'].includes(m.golfer)||d.ready[1-seat]&&d.golfers[1-seat]===m.golfer)return reject();
   d.golfers[seat]=m.golfer;d.ready[seat]=true;if(d.ready.every(Boolean))d.round=initialRound(d.golfers);
  }else if(m.type==='shot'&&d.round&&!d.pending&&commandAllowed(d.round,m.command,seat)&&this.ctx.getWebSockets(String(1-seat)).some(p=>p.readyState===1)){
   d.pending={command:m.command,reports:[null,null]};
  }else if(m.type==='settled'&&d.pending&&m.sequence===d.pending.command.sequence&&validResult(d.round,d.pending.command,m.result)){
   if(d.pending.reports[seat])return;d.pending.reports[seat]=m.result;
   if(d.pending.reports.every(Boolean)){if(finishShot(d.round,d.pending.command,...d.pending.reports))d.pending=null;else d.pending.disputed=true;}
  }else if(m.type==='rematch'&&d.round?.phase==='complete'){
   d.rematch[seat]=true;if(d.rematch.every(Boolean)){d.epoch++;d.round=initialRound(d.golfers);d.rematch=[false,false];}
  }else return reject();
  await this.save();this.broadcast();
 }
 webSocketClose(s,code,reason){try{s.close(code,reason);}catch{}this.broadcast();}
 webSocketError(){this.broadcast();}
}
