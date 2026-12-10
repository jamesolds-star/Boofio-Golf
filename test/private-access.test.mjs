import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../game-worker.mjs';
import build from '../routes.json' with {type:'json'};
import {gzipSync} from 'node:zlib';
test('anonymous start is independent of room bindings, legacy cookies and access credentials', async()=>{
 const env={STATIC:{fetch:()=>new Response('public golf')}};
 const request=p=>new Request('https://golf.test'+p,{headers:{Cookie:'golf_access=expired'}});
 assert.equal(await (await worker.fetch(request('/'),env)).text(),'public golf');
 assert.equal((await worker.fetch(request('/api/release'),env)).status,200);
 assert.equal((await worker.fetch(request('/api/access'),env)).status,404);
});
test('compressed-only terrain preserves identity, byte ranges and representation validators',async()=>{
 const text=new TextEncoder().encode('original terrain array');const compressed=gzipSync(text);
 const path='/test-terrain',id='a'.repeat(64),gz='b'.repeat(64);
 build.routes[path]=['m15/'+id,text.length,'application/octet-stream','m15/'+gz,compressed.length,'gzip'];
 const env={ASSETS_BUCKET:{async get(key){
  assert.equal(key,'m15/'+gz);return {size:compressed.length,body:new Response(compressed).body};
 }}};
 const get=headers=>worker.fetch(new Request('https://golf.test'+path,{headers}),env);
 try{
  assert.equal(await (await get({})).text(),'original terrain array');
  const partial=await get({Range:'bytes=3-6'});assert.equal(partial.status,206);assert.equal(await partial.text(),'gina');
  assert.equal((await get({'If-None-Match':'"'+id+'"'})).status,304);
  const packed=await get({'Accept-Encoding':'gzip'});assert.equal(packed.headers.get('etag'),'"'+gz+'"');assert.deepEqual(Buffer.from(await packed.arrayBuffer()),compressed);
 }finally{delete build.routes[path];}
});

import {build as bundle} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {canonicalIP,clientAddress,networkRole} from '../private-access.mjs';
import {GolfRoom} from '../game-worker.mjs';
import {shotCommand} from '../app/round_state.mjs';
import {createHash} from 'node:crypto';

const bindings={MULTIPLAYER_HOST_IPS:'192.0.2.10, 2001:db8::10',MULTIPLAYER_GUEST_IPS:'159.196.107.59'};
const host='192.0.2.10',guest='159.196.107.59',outsider='192.0.2.99';
test('direct Cloudflare addresses, exact lists, forwarding and configuration failure',()=>{
 const peer=headers=>clientAddress(new Request('https://game.test/',{headers}));
 const addr=(ip,extra={})=>peer({'cf-connecting-ip':ip,...extra});
 assert.equal(networkRole(addr(guest),bindings),'guest');assert.equal(networkRole(addr(host),bindings),'host');
 assert.equal(networkRole(addr('2001:0db8:0000::0010'),bindings),'host');
 assert.equal(networkRole(addr('2001:db8::11'),bindings),null);
 assert.equal(networkRole(addr('240.0.0.9',{'cf-connecting-ipv6':'2001:db8::10'}),bindings),'host');
 assert.equal(addr('240.0.0.9'),null);
 assert.equal(addr('2a06:98c0:3600::103'),null);assert.equal(addr(host,{'cf-worker':'third-party.example'}),null);
 assert.equal(peer({'x-forwarded-for':host,'x-real-ip':host}),null);
 assert.equal(networkRole(addr(outsider,{'cf-connecting-ipv6':'2001:db8::10'}),bindings),null);
 for(const invalid of ['','127.01.0.1','1.2.3.999','1.2.3.4/24','1.2.3.4:80','[::1]','fe80::1%en0'])assert.equal(canonicalIP(invalid),null);
 for(const bad of ['',guest,host+',','malformed'])assert.equal(networkRole(guest,{...bindings,MULTIPLAYER_HOST_IPS:bad}),null);
});

test('workerd sessions bind to the allowed network and an atomic seat through reconnect',async()=>{
 const bundled=await bundle({entryPoints:[new URL('../game-worker.mjs',import.meta.url).pathname],format:'esm',bundle:true,write:false});
 const opts={name:'network-rooms',cf:false,modules:true,script:bundled.outputFiles[0].text,compatibilityDate:'2026-12-09',bindings,
 durableObjects:{ROOMS:{className:'GolfRoom',useSQLite:true}}};
 const mf=new Miniflare(convertV4MiniflareOptions(opts)),origin='https://fixture.local';
 const req=(ip,p,method='POST',cookie='',extra={})=>mf.dispatchFetch(origin+p,{method,headers:{Origin:origin,...(ip?{'cf-connecting-ip':ip}:{}),Cookie:cookie,...extra}});
 async function grant(ip){const r=await req(ip,'/api/admit');assert.equal(r.status,200);const value=r.headers.get('set-cookie');assert.match(value,/^golf_network_seat=[a-f0-9]{48};.*HttpOnly; Secure; SameSite=Strict/);return value.split(';')[0];}
 const socket=(ip,path,cookie,version=build.version)=>req(ip,path+'?v='+version,'GET',cookie,{Upgrade:'websocket'});
 const watchers=[];
 async function listen(ip,path,cookie){
  const r=await socket(ip,path,cookie);assert.equal(r.status,101);const ws=r.webSocket,events=[];
  ws.addEventListener('message',e=>events.push(JSON.parse(e.data)));ws.accept();watchers.push(ws);
  return {ws,send:m=>ws.send(JSON.stringify({epoch:0,...m})),async next(match){for(let i=0;i<150;i++){const j=events.findIndex(match);if(j>=0)return events.splice(j,1)[0];await new Promise(r=>setTimeout(r,20));}throw Error('Expected room event');}};
 }
 try{
  for(const peer of [null,outsider,'2001:db8::20'])assert.equal((await req(peer,'/api/admit')).status,403);
  assert.equal((await req(guest,'/api/admit','POST','',{Origin:'https://other.example'})).status,403);
  assert.equal((await req(guest,'/api/access')).status,404);
  assert.equal((await req(outsider,'/api/release','GET')).status,200);
  assert.equal((await req(outsider,'/api/network','GET')).headers.get('cache-control'),'private, no-store');
  const owner=await grant(host),g1=await grant(guest),g2=await grant(guest);
  assert.equal((await req(host,'/api/admit','POST',owner)).headers.get('set-cookie'),null);
  assert.equal((await req(guest,'/api/active','POST','golf_access=legacy')).status,401);
  assert.equal((await req(guest,'/api/rooms','POST',g1)).status,403);assert.equal((await req(guest,'/api/rooms/close','POST',g1)).status,403);
  assert.equal((await (await req(guest,'/api/active','POST',g1)).json()).waiting,true);
  const opened=await req(host,'/api/rooms','POST',owner);assert.equal(opened.status,201);
  const id=(await opened.json()).id,path='/api/rooms/'+id+'/socket';
  const joined=await Promise.all([g1,g2].map(c=>req(guest,'/api/active','POST',c)));
  assert.deepEqual(joined.map(r=>r.status).sort(),[200,409]);const seat=[g1,g2][joined.findIndex(r=>r.ok)];
  assert.equal((await(await req(guest,'/api/active','POST',seat)).json()).id,id);
  assert.equal((await req(host,'/api/rooms','POST',await grant(host))).status,409);
  assert.equal((await socket(outsider,path,seat)).status,403);assert.equal((await socket(host,path,seat)).status,401);assert.equal((await socket(guest,path,seat,'stale')).status,403);
  const a=await listen(host,path,owner),b=await listen(guest,path,seat);
  a.send({type:'ready',golfer:'mario'});b.send({type:'ready',golfer:'luigi'});
  const round=(await a.next(e=>e.round?.phase==='ready')).round;
  const command=shotCommand(round,{aim:1,club:'driver',power:.75,shape:0,loft:0,spin:0});
  b.send({type:'shot',command});await b.next(e=>e.type==='error');
  a.send({type:'shot',command});await a.next(e=>!!e.pending);
  a.send({type:'shot',command});await a.next(e=>e.type==='error');
  b.ws.close(1000,'Reload');const rejoined=await listen(guest,path,seat);
  assert.equal((await rejoined.next(e=>e.type==='state')).seat,1);
  assert.equal((await req(guest,'/api/logout','POST',seat)).status,200);
  assert.equal((await req(guest,'/api/active','POST',seat)).status,401);
  assert.equal((await req(host,'/api/rooms/close','POST',owner)).status,200);
  assert.equal((await(await req(guest,'/api/active','POST',await grant(guest))).json()).waiting,true);
  const ns=await mf.getDurableObjectNamespace('ROOMS'),sid=createHash('sha256').update(owner.split('=')[1]).digest('hex');
  const stub=ns.get(ns.idFromName('network-session-v1:'+sid));
  await stub.fetch('https://private/issue',{method:'POST',body:JSON.stringify({role:'host',peer:host,expires:Date.now()-1000})});
  assert.equal((await req(host,'/api/rooms','POST',owner)).status,401);
 }finally{for(const ws of watchers)try{ws.close();}catch{}await mf.dispose();}
});

test('an established socket must renew its edge admission within five minutes',async()=>{
 let closed;const s={deserializeAttachment:()=>({seat:0,renewAt:Date.now()-1}),close:(code,reason)=>{closed={code,reason};}};
 await GolfRoom.prototype.message.call({data:{}},s,'{}');
 assert.deepEqual(closed,{code:1000,reason:'Recheck network'});
});
