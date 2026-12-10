import build from './routes.json' with {type:'json'};
import {currentSession,activeRoom,clearCookie,signIn,stillCurrent,revoke,handleAccess} from './private-access.mjs';
import {token,initialRound,commandAllowed,validResult,finishShot} from './room.mjs';
const privateHeaders={'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{...privateHeaders,...headers}});
const fail=(message,status=400)=>json({error:message},status);
const day=86400000;
async function body(req){
 const reader=req.body?.getReader();if(!reader)return {};
 const text=new TextDecoder();let size=0,value='';
 for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>2048){await reader.cancel();return {};}value+=text.decode(part.value,{stream:true});}
 try{const obj=JSON.parse(value+text.decode());return obj&&typeof obj==='object'?obj:{};}catch{return {};}
}
export function parseRange(input,size){
 if(!input)return null;const m=/^bytes=(\d*)-(\d*)$/.exec(input);if(!m||!m[1]&&!m[2])return false;
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<size?{offset:start,length:end-start+1}:false;
}
// Only stream the requested decoded interval. The source may be a gzip-only R2 object.
function sliceStream(stream,offset,length){
 const reader=stream.getReader();let position=0,remaining=length;
 return new ReadableStream({
  async pull(controller){
   while(remaining){
    const {done,value}=await reader.read();
    if(done){controller.error(Error('Incomplete stored object'));return;}
    const start=Math.max(0,offset-position);position+=value.byteLength;
    if(start>=value.byteLength)continue;
    const chunk=value.subarray(start,start+remaining);remaining-=chunk.byteLength;
    controller.enqueue(chunk);
    if(!remaining){controller.close();void reader.cancel().catch(()=>{});}
    return;
   }
  },cancel(reason){return reader.cancel(reason);}
 });
}
async function asset(req,env,[key,size,mime,gzipKey,gzipBytes,storedEncoding]){
 const offers=(req.cf?.clientAcceptEncoding??req.headers.get('accept-encoding')??'').toLowerCase().split(',');
 const useGzip=gzipKey&&!req.headers.has('range')&&offers.some(offer=>{
  const [coding,...params]=offer.trim().split(';');return coding==='gzip'&&params.every(p=>!/^q=0(?:\.0*)?$/.test(p.trim()));
 });
 if(useGzip){key=gzipKey;size=gzipBytes;}
 const etag='"'+key.slice(4)+'"',h=new Headers({'content-type':mime,'accept-ranges':'bytes',etag,'x-content-type-options':'nosniff','cache-control':new URL(req.url).searchParams.get('v')===build.manifest?'public, max-age=31536000, immutable':'public, no-cache'});
 const vary=gzipKey?['Accept-Encoding']:[];
 if(vary.length)h.set('vary',vary.join(', '));if(useGzip)h.set('content-encoding','gzip');
 if((req.headers.get('if-none-match')||'').split(/,\s*/).some(t=>t===etag||t==='W/'+etag||t==='*'))return new Response(null,{status:304,headers:h});
 const match=req.headers.get('if-range'),range=parseRange(!match||match===etag?req.headers.get('range'):null,size);
 if(range===false){h.set('content-range','bytes */'+size);return new Response(null,{status:416,headers:h});}
 const decode=storedEncoding==='gzip'&&!useGzip;
 const storedKey=decode?gzipKey:key;
 const obj=req.method==='HEAD'?await env.ASSETS_BUCKET.head(storedKey):await env.ASSETS_BUCKET.get(storedKey,range&&!decode?{range}:{});
 if(!obj||obj.size!==(decode?gzipBytes:size))return fail('Asset unavailable',404);
 h.set('content-length',String(range?.length??size));if(range)h.set('content-range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+size);
 let content=req.method==='HEAD'?null:obj.body;
 if(content&&decode){content=content.pipeThrough(new DecompressionStream('gzip'));if(range)content=sliceStream(content,range.offset,range.length);}
 return new Response(content,{status:range?206:200,headers:h,encodeBody:'manual'});
}
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname;
 if(p==='/api/release')return json({version:build.version,manifest:build.manifest});
 if(p.startsWith('/api/')||u.searchParams.has('dev'))return fail('Unknown route',404);
 if(!['GET','HEAD'].includes(req.method))return fail('Method unavailable',405);
 if(Object.hasOwn(build.routes,p)){
  if(u.searchParams.has('v')&&u.searchParams.get('v')!==build.manifest)return fail('Reload to use the current release',409);
  return asset(req,env,build.routes[p]);
 }
 const response=await env.STATIC.fetch(req);
 const headers=new Headers(response.headers);
 headers.set('cache-control','public, no-cache');
 headers.set('referrer-policy','no-referrer');
 return new Response(response.body,{status:response.status,headers});
}};
export class GolfRoom{
 constructor(ctx,env){this.ctx=ctx;this.env=env;ctx.blockConcurrencyWhile(async()=>{this.data=await ctx.storage.get('room');});}
 async save(touch=true){
  const d=this.data;if(touch)d.until=Date.now()+day;
  await this.ctx.storage.put('room',d);
  await this.ctx.storage.setAlarm(Math.min(d.until,...d.seats.filter(Boolean).map(s=>s.expires)));
 }
 closeSeat(seat,reason){for(const s of this.ctx.getWebSockets(String(seat)))s.close(1000,reason);}
 async expire(){
  const d=this.data;if(!d)return;
  if(d.until<=Date.now()){
   this.closeSeat(0,'Room expired');this.closeSeat(1,'Room expired');this.data=null;await this.ctx.storage.delete('room');return;
  }
  for(const [index,s] of d.seats.entries())if(s&&!await stillCurrent(this.env,s)){
   this.closeSeat(index,'Sign in again');d.seats[index]=null;if(!d.round)d.ready[index]=false;
  }
 }
 async alarm(){
  if(!this.data){await this.ctx.storage.deleteAll();return;}
  await this.expire();if(this.data){await this.save(false);this.broadcast();}
 }
 async fetch(req){return this.ctx.blockConcurrencyWhile(()=>this.handle(req));}
 async handle(req){const p=new URL(req.url).pathname;
  if(['/session','/issue','/revoke','/attempt'].includes(p))return handleAccess(this.ctx,p,req);
  await this.expire();
  const identity=p==='/socket'?JSON.parse(req.headers.get('x-identity')):await req.json();
  const seat=identity.role==='host'?0:1;
  if(p==='/close'){this.closeSeat(0,'Room expired');this.closeSeat(1,'Room expired');this.data=null;await this.ctx.storage.deleteAll();return json({ok:true});}
  if(p==='/create'&&!this.data){
   this.data={id:token(),version:build.version,epoch:0,seats:[identity,null],golfers:['mario','luigi'],ready:[false,false],rematch:[false,false],round:null,pending:null};
   await this.save();return json({id:this.data.id},201);
  }
  const d=this.data;
  if(!d)return p==='/join'?json({waiting:true}):fail('Room expired',404);
  if(p==='/leave'){
   if(d.seats[seat]?.sid===identity.sid){this.closeSeat(seat,'Signed out');d.seats[seat]=null;if(!d.round)d.ready[seat]=false;await this.save(false);this.broadcast();}
   return json({ok:true});
  }
  if(p==='/join'||p==='/create'){
   if(d.seats[seat]?.sid===identity.sid)return json({id:d.id});
   if(seat===1&&d.seats[1])return fail('Both seats taken',409);
   this.closeSeat(seat,'Seat reconnected');d.seats[seat]=identity;await this.save();return json({id:d.id});
  }
  if(p!=='/socket'||d.id!==req.headers.get('x-room'))return fail('Room expired',404);
  if(d.seats[seat]?.sid!==identity.sid)return fail('Seat required',403);
  this.closeSeat(seat,'Seat reconnected');
  const [client,s]=Object.values(new WebSocketPair());this.ctx.acceptWebSocket(s,[String(seat)]);s.serializeAttachment({seat,sid:identity.sid});this.broadcast();return new Response(null,{status:101,webSocket:client});
 }
 broadcast(){if(!this.data)return;const d=this.data,connections=this.ctx.getWebSockets().filter(s=>{const a=s.deserializeAttachment();return s.readyState===1&&d.seats[a.seat]?.sid===a.sid;}),online=[0,1].map(i=>connections.some(s=>s.deserializeAttachment().seat===i));
  for(const s of connections)s.send(JSON.stringify({type:'state',version:d.version,epoch:d.epoch,seat:s.deserializeAttachment().seat,online,golfers:d.golfers,ready:d.ready,rematch:d.rematch,round:d.round,pending:d.pending?.command??null,disputed:!!d.pending?.disputed}));
 }
 async webSocketMessage(s,msg){return this.ctx.blockConcurrencyWhile(()=>this.message(s,msg));}
 async message(s,msg){
  const d=this.data,info=s.deserializeAttachment(),seat=info.seat;
  if(!d||d.until<=Date.now()||d.seats[seat]?.sid!==info.sid||!await stillCurrent(this.env,d.seats[seat])){s.close(1008,'Sign in again');return;}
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
