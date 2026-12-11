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
import {cleanName,normalizeRoom,roomName} from '../private-access.mjs';
import {GolfRoom} from '../game-worker.mjs';
import {initialRound} from '../room.mjs';
import {shotCommand} from '../app/round_state.mjs';
import {createHash} from 'node:crypto';
import hole from '../hole.json' with {type:'json'};

test('room and display names have bounded, distinct identities',()=>{
 assert.equal(normalizeRoom(' Sunny  Pine-K3AZ '),'sunny-pine-k3az');
 assert.equal(normalizeRoom('a/b'),null);assert.equal(cleanName('  楓\u0000  '),'楓');assert.equal(cleanName('a'.repeat(25)),null);
 assert.equal(new Set(Array.from({length:100},roomName)).size,100);
});
test('disagreement expires without strokes and a disconnected resolver can be replaced',()=>{
 const object=Object.create(GolfRoom.prototype);
 object.data={members:[{id:'a',online:true},{id:'b',online:true},{id:'c',online:true}],hostId:'a',phase:'playing',
  round:initialRound(['mario','luigi','peach']),holes:[hole]};
 object.connected=m=>m.online&&!m.withdrawn;
 const d=object.data,command=shotCommand(d.round,{aim:1,club:'driver',power:.72,loft:0,spin:0,shape:0});
 const initial={...d.round.players[0].ball,mode:'rest'},other={...initial,x:initial.x+2};
 d.pending={command,reports:[initial,other,null],resolver:0,deadline:48000,confirmAt:null};
 object.settle(1000);assert.equal(d.pending.disputed,true);assert.equal(d.pending.confirmAt,null);
 object.settle(47999);assert.equal(d.phase,'playing');assert.deepEqual(d.round.players.map(p=>p.strokes),[0,0,0]);
 object.settle(48000);assert.equal(d.phase,'results');assert.equal(d.pending,null);
 assert.match(d.endReason,/disagreed/);assert.equal(d.round.sequence,0);
 d.phase='playing';d.round.phase='ready';d.members[0].online=false;
 d.pending={command,reports:[null,other,other],resolver:0,deadline:98000,confirmAt:null};
 object.settle(50000);assert.equal(d.lastResult.resolver,1);assert.equal(d.lastResult.corroborated,true);
 assert.equal(d.round.sequence,1);assert.deepEqual(d.round.players.map(p=>p.strokes),[1,0,0]);
});
test('named rooms isolate origins, retain seats, and settle one shot for four people in workerd',async()=>{
 const origin='https://golf.test',sockets=[];
 const course={tee:Array(90).fill({position:hole.tee}),cup:Array(72).fill({position:hole.cup}),pars:Array(18).fill(4)};
 const bytes=JSON.stringify(course),key='m15/'+createHash('sha256').update(bytes).digest('hex');
 const url='/assets/game_terrain_library/course01/course.json';
 const fixture={...build,routes:{...build.routes,[url]:[key,Buffer.byteLength(bytes),'application/json']}};
 const bundled=await bundle({entryPoints:[new URL('../game-worker.mjs',import.meta.url).pathname],format:'esm',bundle:true,write:false,
  plugins:[{name:'test-course',setup(b){b.onLoad({filter:/routes\.json$/},()=>({contents:JSON.stringify(fixture),loader:'json'}));}}]});
 const mf=new Miniflare(convertV4MiniflareOptions({name:'public-rooms',cf:false,modules:true,script:bundled.outputFiles[0].text,
  compatibilityDate:'2026-12-09',durableObjects:{ROOMS:{className:'GolfRoom',useSQLite:true}},r2Buckets:['ASSETS_BUCKET']}));
 const req=(path,cookie='',body={},extra={})=>mf.dispatchFetch(origin+path,{method:'POST',headers:{Origin:origin,Cookie:cookie,...extra},body:JSON.stringify(body)});
 const session=async name=>{const r=await req('/api/session','',{displayName:name});assert.equal(r.status,200);assert.equal((await r.json()).displayName,name);
  const c=r.headers.get('set-cookie');assert.match(c,/^golf_participant=[a-f0-9]{48};.*HttpOnly; Secure; SameSite=Strict/);return c.split(';')[0];};
 const wsResponse=(name,cookie,version=build.version,extra={})=>mf.dispatchFetch(origin+'/api/rooms/'+name+'/socket?v='+version,
  {headers:{Origin:origin,Cookie:cookie,Upgrade:'websocket',...extra}});
 async function connect(name,cookie,headers={}){
  const r=await wsResponse(name,cookie,build.version,headers);assert.equal(r.status,101);const ws=r.webSocket,events=[];let recent;
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);events.push(m);if(m.type==='state')recent=m;});ws.accept();sockets.push(ws);
  const peer={ws,send:(type,fields={})=>ws.send(JSON.stringify({type,epoch:recent?.epoch??0,...fields})),
   async next(matches){for(let i=0;i<650;i++){const j=events.findIndex(matches);if(j>=0)return events.splice(j,1)[0];await new Promise(done=>setTimeout(done,15));}
    throw Error('Missing room update '+JSON.stringify(recent));}};
  await peer.next(m=>m.type==='state');return peer;
 }
 try{
  await (await mf.getR2Bucket('ASSETS_BUCKET')).put(key,bytes);
  assert.equal((await req('/api/session','',{displayName:'Ada'},{Origin:'https://elsewhere.test'})).status,403);
  assert.equal((await req('/api/rooms','',{version:build.version})).status,401);
  const [host,guest,third,fourth,fifth,other]=await Promise.all(['楓','Taylor','Taylor','Luca','Kat','Mia'].map(session));
  const create=await req('/api/rooms',host,{version:build.version});assert.equal(create.status,201);const {id}=await create.json();
  assert.equal((await(await req('/api/rooms',host,{version:build.version})).json()).id,id);
  const second=(await(await req('/api/rooms',other,{version:build.version})).json()).id;assert.notEqual(second,id);
  const path='/api/rooms/'+id,join=token=>req(path+'/join',token,{version:build.version});
  assert.equal((await join(guest)).status,200);assert.equal((await join(third)).status,200);
  const claims=await Promise.all([join(fourth),join(fifth)]);assert.deepEqual(claims.map(r=>r.status).sort(),[200,409]);
  const last=claims[0].ok?fourth:fifth,denied=claims[0].ok?fifth:fourth;
  assert.equal((await wsResponse(id,denied)).status,403);
  assert.equal((await wsResponse(id,guest,'old')).status,409);
  assert.equal((await req(path+'/close',guest)).status,403);
  const a=await connect(id,host);a.send('start');await a.next(m=>m.type==='error');
  const b=await connect(id,guest),c=await connect(id,third),d=await connect(id,last);
  b.send('start');await b.next(m=>m.type==='error');
  a.send('rules',{rules:{holes:3}});await a.next(m=>m.rules?.holes===3);
  d.send('select',{golfer:'waluigi'});await a.next(m=>m.golfers?.includes('waluigi'));
  a.send('start');const loading=await a.next(m=>m.phase==='loading');
  assert.equal(loading.round.players.length,4);assert.equal(loading.round.firstHole,0);assert.equal(loading.round.lastHole,2);
  assert.ok(loading.online.every(Boolean));assert.deepEqual(loading.ready,[false,false,false,false]);
  const acks={version:build.version,assetVersion:loading.assetVersion,epoch:loading.epoch};
  b.send('loaded',{...acks,version:'old'});await b.next(m=>m.type==='error');
  for(const p of [a,b,c,d])p.send('loaded',acks);
  const state=await a.next(m=>m.phase==='playing'),round=state.round;
  const command=shotCommand(round,{aim:1,club:'driver',power:.75,shape:0,loft:0,spin:0});
  b.send('shot',{command,epoch:state.epoch});await b.next(m=>m.type==='error');
  a.send('shot',{command});await a.next(m=>!!m.pending);
  a.send('shot',{command});await a.next(m=>!!m.pending);
  const rejoined=await connect(id,guest,{'cf-connecting-ip':'2001:db8::5'});
  assert.equal((await(await req('/api/session',guest,{displayName:'Taylor'},{'cf-connecting-ip':'192.0.2.10'})).json()).room,id);
  const settled={sequence:command.sequence,result:{...round.players[0].ball,mode:'rest',z:round.players[0].ball.z-15}};
  a.send('settled',settled);rejoined.send('settled',{...settled,epoch:state.epoch});
  const next=await a.next(m=>m.round?.sequence===1);
  assert.equal(next.round.active,1);assert.deepEqual(next.round.players.map(p=>p.strokes),[1,0,0,0]);assert.equal(next.lastResult.corroborated,true);
  a.send('shot',{command});assert.equal((await a.next(m=>m.round?.sequence===1)).pending,null);
  const nextCommand=shotCommand(next.round,{aim:1,club:'driver',power:.72,shape:0,loft:0,spin:0});
  rejoined.send('shot',{command:nextCommand});await a.next(m=>m.pending?.sequence===1);
  a.send('settled',{sequence:1,result:{...next.round.players[1].ball,mode:'rest'}});
  const soloReport=await a.next(m=>m.round?.sequence===2);
  assert.equal(soloReport.lastResult.resolver,0);assert.equal(soloReport.lastResult.corroborated,false);
  assert.equal((await req('/api/rooms/'+second+'/close',other)).status,200);
  assert.equal((await req(path+'/leave',host)).status,200);
  const transferred=await rejoined.next(m=>m.host===1&&m.participants[0].withdrawn);assert.equal(transferred.round.players[0].withdrawn,true);
  assert.equal((await req(path+'/close',guest)).status,200);
  assert.equal((await(await req('/api/session',third,{displayName:'Taylor'})).json()).room,null);
 }finally{for(const s of sockets)try{s.close();}catch{}await mf.dispose();}
});
