import build from './routes.json' with {type:'json'};
import {json,fail,publicMultiplayer,handleSession,protocol} from './private-access.mjs';
import {roster,defaultRules,validRules,freezeHoles,token,initialRound,commandAllowed,validResult,resultPayload,sameResult,finishShot,advanceTurn} from './room.mjs';
import {assetVersion} from './app/round_state.mjs';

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
 if(p.startsWith('/api/'))return publicMultiplayer(req,env,u,build);
 if(u.searchParams.has('dev'))return fail('Unknown route',404);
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

const day=86400000,grace=90000,loadTimeout=120000,shotTimeout=45000,confirmWindow=3500;
const publicMember=m=>({id:m.id,name:m.name,golfer:m.golfer,withdrawn:m.withdrawn});
export class GolfRoom{
 constructor(ctx,env){
  this.ctx=ctx;this.env=env;
  ctx.blockConcurrencyWhile(async()=>{const record=await ctx.storage.get('room');this.data=record?.protocol===protocol?record:null;});
 }
 activeSocket(m){return this.ctx.getWebSockets(m.id).find(s=>s.readyState===1&&s.deserializeAttachment()?.connection===m.connection);}
 connected(m){return !m.withdrawn&&!!this.activeSocket(m);}
 closeMember(m,reason){for(const s of this.ctx.getWebSockets(m.id))if(s.readyState===1)s.close(1000,reason);}
 async removeRoom(reason){
  for(const m of this.data?.members??[])this.closeMember(m,reason);
  this.data=null;await this.ctx.storage.delete('room');await this.ctx.storage.deleteAlarm();
 }
 async save(touch=true){
  const d=this.data;if(!d)return;
  if(touch)d.until=Date.now()+day;
  d.revision++;await this.ctx.storage.put('room',d);
  const deadlines=[d.until];
  for(const m of d.members)if(!m.withdrawn){
   deadlines.push(m.expires);if(m.offlineSince!==null)deadlines.push(m.offlineSince+grace);
  }
  if(d.phase==='loading')deadlines.push(d.loadUntil);
  if(d.pending){deadlines.push(d.pending.deadline);if(d.pending.confirmAt)deadlines.push(d.pending.confirmAt);}
  await this.ctx.storage.setAlarm(Math.min(...deadlines));
 }
 status(){
  const d=this.data,online=d.members.map(m=>this.connected(m));
  return {type:'state',id:d.id,protocol:d.protocol,version:d.version,manifest:d.manifest,assetVersion:d.assetVersion,epoch:d.epoch,
   revision:d.revision,phase:d.phase,host:d.members.findIndex(m=>m.id===d.hostId),
   participants:d.members.map(publicMember),online,golfers:d.members.map(m=>m.golfer),
   ready:d.members.map(m=>d.phase==='lobby'?!!m.golfer:m.loaded),rematch:d.members.map(m=>m.rematch),
   rules:d.rules,round:d.round,pending:d.pending?.command??null,resolver:d.pending?.resolver??null,
   disputed:!!d.pending?.disputed,endReason:d.endReason??null,lastResult:d.lastResult??null};
 }
 broadcast(){
  if(!this.data)return;
  const state=this.status();
  this.data.members.forEach((m,seat)=>{const s=this.activeSocket(m);if(s)s.send(JSON.stringify({...state,seat}));});
 }
 async geometry(rules){
  const url='/assets/game_terrain_library/'+rules.course+'/course.json',route=build.routes[url];
  if(!route)return null;
  const r=await asset(new Request('https://internal'+url),this.env,route);
  if(!r.ok)return null;
  return freezeHoles(await r.json(),rules);
 }
 electHost(){
  const d=this.data;
  if(d.members.some(m=>m.id===d.hostId&&!m.withdrawn))return;
  const next=d.members.find(m=>this.connected(m));d.hostId=next?.id??null;
 }
 end(reason){
  const d=this.data;d.phase='results';d.endReason=reason;d.pending=null;
  if(d.round)d.round.phase='complete';
 }
 withdraw(index,reason){
  const d=this.data,m=d.members[index];if(!m||m.withdrawn)return;
  this.closeMember(m,reason);m.connection=null;
  if(d.phase==='lobby'){
   d.members.splice(index,1);if(d.rules.format==='match'&&d.members.length!==2)d.rules.format='stroke';
  }else{
   m.withdrawn=true;m.offlineSince=null;
   if(d.round)d.round.players[index].withdrawn=true;
   if(d.pending?.command.player===index){d.pending=null;d.round.sequence++;d.epoch++;}
   if(d.phase!=='results'&&d.members.filter(v=>!v.withdrawn).length<2)this.end('A participant withdrew. The round ended without assigning further strokes.');
   else if(d.phase!=='results'&&d.round?.active===index){
    const before=d.round.hole;advanceTurn(d.round,d.holes);this.holeProgress(before);
   }
  }
  this.electHost();
 }
 beginLoading(){
  const d=this.data;d.phase='loading';d.epoch++;d.loadUntil=Date.now()+loadTimeout;
  d.members.forEach(m=>{m.loaded=false;m.rematch=false;});d.endReason=null;
 }
 holeProgress(before){
  const d=this.data;
  if(d.round.phase==='complete')d.phase='results';
  else if(d.round.hole!==before)this.beginLoading();
 }
 loaded(){
  const d=this.data;
  if(d.phase==='loading'&&d.members.every(m=>m.withdrawn||m.loaded)&&d.members.filter(m=>!m.withdrawn).length>=2)d.phase='playing';
 }
 resolver(){
  const d=this.data,host=d.members.findIndex(m=>m.id===d.hostId);
  if(host>=0&&this.connected(d.members[host]))return host;
  return d.members.findIndex(m=>this.connected(m));
 }
 settle(now){
  const d=this.data,p=d.pending;if(!p)return false;
  const prior=p.resolver;
  if(prior<0||!this.connected(d.members[prior]))p.resolver=this.resolver();
  const primary=p.reports[p.resolver],other=p.reports.filter((v,i)=>v&&i!==p.resolver&&!d.members[i].withdrawn);
  if(primary){
   const agreeing=other.find(v=>sameResult(primary,v));
   if(agreeing||!other.length&&p.confirmAt&&now>=p.confirmAt){
    const before=d.round.hole;
    if(finishShot(d.round,p.command,primary,agreeing,d.holes)){
     d.lastResult={sequence:p.command.sequence,seat:p.command.player,resolver:p.resolver,corroborated:!!agreeing,result:primary};
     d.lastCommand=p.command;d.pending=null;
     this.holeProgress(before);
     return true;
    }
   }
   p.disputed=other.length>0&&!agreeing;
   if(p.disputed)p.confirmAt=null;
   else if(!p.confirmAt)p.confirmAt=now+confirmWindow;
  }else p.confirmAt=null;
  if(now>=p.deadline){this.end(p.disputed?'The replay results disagreed. The shot was not scored.':'The shot could not be resolved before timeout. The shot was not scored.');return true;}
  return prior!==p.resolver;
 }
 async timers(){
  const d=this.data;if(!d)return false;const now=Date.now();
  if(d.until<=now){await this.removeRoom('Room expired');return true;}
  let changed=false;
  for(let i=d.members.length-1;i>=0;i--){const m=d.members[i];
   if(!m.withdrawn&&(m.expires<=now||m.offlineSince!==null&&m.offlineSince+grace<=now)){this.withdraw(i,'Seat expired');changed=true;}
  }
  if(!d.members.length){await this.removeRoom('Room expired');return true;}
  if(d.phase==='loading'&&d.loadUntil<=now){
   for(let i=0;i<d.members.length;i++)if(!d.members[i].loaded)this.withdraw(i,'Loading timed out');
   this.loaded();changed=true;
  }
  return this.settle(now)||changed;
 }
 async alarm(){return this.ctx.blockConcurrencyWhile(async()=>{
  if(!this.data){const s=await this.ctx.storage.get('session');if(s&&s.expires<=Date.now())await this.ctx.storage.delete('session');return;}
  await this.timers();if(this.data){await this.save(false);this.broadcast();}
 });}
 async fetch(req){return this.ctx.blockConcurrencyWhile(()=>this.handle(req));}
 async handle(req){
  const path=new URL(req.url).pathname;
  if(path.startsWith('/session/'))return handleSession(this.ctx,this.env,path.slice(9),req);
  if(await this.timers()&&this.data){await this.save(false);this.broadcast();}
  const identity=path==='/socket'?JSON.parse(req.headers.get('x-identity')):await req.json(),now=Date.now();
  if(identity.expires<=now)return fail('Enter a display name to reconnect.',401);
  if(path==='/create'&&!this.data){
   this.data={id:identity.id,version:build.version,manifest:build.manifest,protocol,assetVersion,created:now,until:now+day,
    phase:'lobby',epoch:0,revision:0,hostId:null,members:[],rules:{...defaultRules},round:null,pending:null};
  }
  const d=this.data;if(!d)return fail('This room is unknown or has expired.',404);
  let seat=d.members.findIndex(m=>m.sid===identity.sid),m=d.members[seat];
  if(path==='/leave'||path==='/close'){
   if(path==='/close'){if(!m||m.id!==d.hostId)return fail('Only the room host can close it.',403);await this.removeRoom('Room closed');}
   else if(m){this.withdraw(seat,'Left room');if(!d.members.length)await this.removeRoom('Room closed');else{await this.save();this.broadcast();}}
   return json({ok:true});
  }
  if(d.version!==build.version||d.assetVersion!==assetVersion)return fail('This room uses an earlier release. Leave it to create a new one.',409);
  if(path==='/create'||path==='/join'){
   if(path==='/create'&&d.members.length&&m?.id!==d.hostId)return fail('Room name already in use.',409);
   if(!m){
    if(d.phase!=='lobby')return fail('This room has already started.',409);
    if(d.members.length>=4)return fail('This room is full.',409);
    const golfer=['mario','luigi','peach','yoshi'].find(g=>!d.members.some(p=>p.golfer===g))??'mario';
    m={id:token().slice(0,16),sid:identity.sid,name:identity.name,expires:identity.expires,golfer,withdrawn:false,loaded:false,rematch:false,offlineSince:now,connection:null};
    d.members.push(m);if(!d.hostId)d.hostId=m.id;
    if(d.members.length>2&&d.rules.format==='match')d.rules.format='stroke';
   }
   if(m.withdrawn)return fail('This seat has withdrawn from the round.',403);
   await this.save();this.broadcast();return json({id:d.id},path==='/create'?201:200);
  }
  if(!m||m.withdrawn)return fail('Join this room first.',403);
  if(path==='/member'){
   if(m.name!==identity.name||m.expires!==identity.expires){m.name=identity.name;m.expires=identity.expires;await this.save(false);this.broadcast();}
   return json({id:d.id,host:d.hostId===m.id});
  }
  if(path!=='/socket')return fail('Unknown room action',404);
  this.closeMember(m,'Seat reconnected');
  const [client,s]=Object.values(new WebSocketPair());m.connection=token();m.offlineSince=null;
  this.ctx.acceptWebSocket(s,[m.id]);s.serializeAttachment({id:m.id,sid:m.sid,connection:m.connection,count:0,since:now});
  this.electHost();await this.save();this.broadcast();return new Response(null,{status:101,webSocket:client});
 }
 async webSocketMessage(s,msg){return this.ctx.blockConcurrencyWhile(()=>this.message(s,msg));}
 async message(s,msg){
  if(await this.timers()&&this.data){await this.save(false);this.broadcast();}
  const d=this.data,a=s.deserializeAttachment(),seat=d?.members.findIndex(p=>p.id===a.id),member=d?.members[seat],now=Date.now();
  if(!member||member.withdrawn||member.sid!==a.sid||member.connection!==a.connection||member.expires<=now){s.close(1008,'Seat expired');return;}
  if(d.version!==build.version){s.close(1000,'Game version changed');return;}
  if(now-a.since>=1000){a.count=0;a.since=now;}
  if(++a.count>18||typeof msg!=='string'||msg.length>4096){s.close(1008,'Invalid room message');return;}s.serializeAttachment(a);
  let m;try{m=JSON.parse(msg);}catch{s.close(1008,'Invalid room message');return;}
  const reject=message=>s.send(JSON.stringify({type:'error',message:message??'Command rejected. Check your turn and connection.'}));
  const replay=()=>s.send(JSON.stringify({...this.status(),seat}));
  if(!m||typeof m!=='object'||m.protocol!==undefined&&m.protocol!==protocol)return reject('Reload to use the current room protocol.');
  if(m.epoch!==d.epoch){
   if(m.type==='start'&&member.id===d.hostId&&d.phase!=='lobby'&&m.epoch===d.epoch-1)return replay();
   return reject('The room changed. Use the latest turn.');
  }
  if(m.type==='select'&&d.phase==='lobby'&&roster.includes(m.golfer))member.golfer=m.golfer;
  else if(m.type==='rules'&&d.phase==='lobby'&&d.hostId===member.id){
   if(!m.rules||typeof m.rules!=='object')return reject('Choose valid Standard Golf rules.');
   const rules={...d.rules,...m.rules};if(!validRules(rules,d.members.length))return reject('Choose valid Standard Golf rules.');
   d.rules=rules;
  }else if(m.type==='start'&&d.hostId===member.id){
   if(d.phase==='loading'||d.phase==='playing')return replay();
   if(!['lobby','results'].includes(d.phase)||d.members.filter(p=>this.connected(p)).length<2)return reject('Two connected players are required.');
   if(d.phase==='results'&&d.members.some(p=>!p.withdrawn&&!p.rematch))return reject('All remaining players must choose Rematch.');
   if(d.phase==='results')d.members=d.members.filter(p=>!p.withdrawn);
   if(!validRules(d.rules,d.members.length))return reject('Choose valid Standard Golf rules.');
   let holes;try{holes=await this.geometry(d.rules);}catch{}
   if(!holes)return reject('The course could not load these tees and pins. Check the course setup and try again.');
   d.holes=holes;d.round=initialRound(d.members.map(p=>p.golfer),d.rules,holes);d.lastResult=null;d.lastCommand=null;this.beginLoading();
  }else if(m.type==='loaded'&&d.phase==='loading'){
   if(m.version!==d.version||m.assetVersion!==d.assetVersion)return reject('Reload to use the same course and physics version.');
   member.loaded=true;this.loaded();
  }else if(m.type==='shot'&&d.phase==='playing'){
   if((d.pending?.command?.player===seat&&JSON.stringify(d.pending.command)===JSON.stringify(m.command))||
      (d.lastCommand?.player===seat&&JSON.stringify(d.lastCommand)===JSON.stringify(m.command)))return replay();
   if(d.pending||!commandAllowed(d.round,m.command,seat))return reject();
   d.pending={command:m.command,reports:d.members.map(()=>null),resolver:this.resolver(),disputed:false,deadline:now+shotTimeout,confirmAt:null};
  }else if(m.type==='settled'&&d.phase==='playing'){
   if(!d.pending&&d.lastResult?.sequence===m.sequence)return replay();
   const p=d.pending;
   if(!p||p.command.sequence!==m.sequence||!validResult(d.round,p.command,m.result))return reject();
   if(p.reports[seat])return replay();
   p.reports[seat]=resultPayload(m.result);this.settle(now);
  }else if(m.type==='rematch'&&d.phase==='results')member.rematch=true;
  else return reject();
  await this.save();this.broadcast();
 }
 async webSocketClose(s,code,reason){
  try{s.close(code,reason);}catch{}
  return this.ctx.blockConcurrencyWhile(async()=>{
   const a=s.deserializeAttachment(),m=this.data?.members.find(p=>p.id===a?.id);
   if(!m||m.connection!==a.connection||m.withdrawn)return;
   m.offlineSince=Date.now();this.settle(Date.now());await this.save(false);this.broadcast();
  });
 }
 webSocketError(s){return this.webSocketClose(s,1001,'Connection lost');}
}
