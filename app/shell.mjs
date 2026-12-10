import {courseSelector,ruleSelector,loadingTip,scoreDetails,clearMenuSurfaces,titlePrompt,settingsPanel,pauseHeader,nativeGuide,playLayoutEvent,mainMenuPanels} from './native_layout.mjs';
import {online,hosted,identify,signOut,closeRoom,createRoom,joinRoom,leaveRoom,sendRoom,showError} from './online.mjs';
import {windPresets,windText} from './round.mjs';
import {formatGolfDistance} from './hole_distance.mjs';
import {standardRatings} from './standard_ratings.mjs';
import {samplePads,rawPads,assigned,mode,setMode,independent,ownerIndex,commands,profile,assign,saveProfile,resetProfile,vibrate} from './pad_profiles.mjs';
import {activateAudio,eventSound,menuMusic,selectionVoice,connectOpening,setVolume,stopCourseAudio} from './golf_audio.mjs';

export const production=document.documentElement.classList.contains('production');
const root=document.querySelector('#console'),page=document.querySelector('#consolePage'),video=document.querySelector('#panorama');
// Keep the decoded last frame in the document underneath the movie. Switching
// to a CSS URL here forces some browsers to revalidate it on the title frame.
const promoStill=new Image();
let stillReady=false;
if(production){
 promoStill.id='promoStill';promoStill.alt='';promoStill.decoding='sync';
 promoStill.src='/shell/promo-title.png';video.before(promoStill);
 promoStill.decode().then(()=>{stillReady=true;if(state==='title')video.hidden=true;}).catch(()=>{});
}
export const setup={players:['mario','luigi'],bags:['mario','luigi'],course:'course01',format:'stroke',holes:3,start:1,tee:0,pin:0,wind:0,specialShots:true,headerUnit:'yd'};
const courseIds=['course01','course02','course03','course04','course05','course08'];
const names=['Bonny Greens','Ridgerock Lake','Balmy Dunes','Wildweather Woods','Bowser Highlands','All-Star Summit'];
const cname=id=>names[courseIds.indexOf(id)]||id;
const titleCase=s=>s[0].toUpperCase()+s.slice(1);
let titleReleased=false;
let api,state='opening',slot=0,focus=0,origin='main',confirmAction='',roundData;
let owner=0,last=new Map(),repeats=new Map(),priorConnected=[];
const views={};
if(production)fetch('/shell/panes.json').then(r=>r.json()).then(panes=>{
 const width=panes.prt_s2_1.x-panes.prt_s2_0.x,left=panes.prt_s2_0.x-width/2;
 root.style.setProperty('--roster',(left*100)+'%');root.style.setProperty('--pane',(width*100)+'%');
 root.style.setProperty('--announcer-left',((panes.p_chara_icon.x-panes.p_chara_icon.width/2)*100)+'%');
 root.style.setProperty('--announcer-flip',panes.p_chara_icon.mirrorX?-1:1);
 root.style.setProperty('--main-card',(panes.prt_panel_l_00.width*100)+'vw');
}).catch(e=>console.warn('Native pane geometry',e));
const menuMotion=production?fetch('/shell/menu-motion.json').then(r=>r.json()).catch(()=>({})):null;
function sampleTrack(keys,frame){
 if(frame<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++){
  const [a,v,s]=keys[i-1],[b,w,t]=keys[i];
  if(frame>b||b<=a)continue;
  const f=(frame-a)/(b-a),g=1-f;
  return g*g*(1+2*f)*v+f*f*(3-2*f)*w+(b-a)*f*g*(g*s-f*t);
 }
 return keys.at(-1)[1];
}
export async function shotCallout(kind){
 const target=document.getElementById('shotCallout');
 const sequence=(await menuMotion)?.[kind];
 if(!sequence || state!=='play')return;
 const label=kind==='nice'?'NICE SHOT!':'NICE ON!';
 target.textContent=label;target.dataset.kind=kind;
 const isNice=kind==='nice';
 playLayoutEvent(isNice?'mt_glf_nice':'mt_glf_shotres','motion',
  isNice?{t_text:{text:label,outline:3}}:{t_shot_res:{text:label,outline:3}},[['playside_1p'],['hand_righty'],['scale_m']]);
}
async function openTransition(next){
 const sequence=(await menuMotion)?.[next];
 if(!sequence||state!==next)return;
 const scale=Math.min(innerWidth/1920,innerHeight/1080);
 for(const {selector,prop,keys} of sequence.tracks){
  const target=root.querySelector(selector);if(!target)continue;
  const frames=Array.from({length:sequence.frames+1},(_,i)=>{
   const v=sampleTrack(keys,i);
   return prop==='opacity'?{opacity:Math.max(0,Math.min(1,v/255))}:{transform:prop==='x'?'translateX('+v*scale+'px)':'translateY('+(-v*scale)+'px)'};
  });
  target.animate(frames,{duration:sequence.frames*1000/60});
 }
}
function go(next,index=0){
 clearMenuSurfaces();
 page.inert=false;
 const changed=next!==state;
 if(changed)for(const animation of video.getAnimations())animation.cancel();
 if(next==='title')titleReleased=false;
 state=next;focus=index;root.dataset.state=next;
 root.hidden=next==='play';if(root.hidden){video.pause();return;}
 const scenery=['opening','title','main','setup','assignment','characters','equipment','courses','rules','settings','progress'];
 root.classList.toggle('scenic',scenery.includes(next));
 const movie=next==='opening'?'/shell/promo.mp4':scenery.includes(next)&&next!=='title'&&next!=='rules'?'/shell/mainmenu.webm':'';
 const holdEnding=next==='title'&&!stillReady&&video.getAttribute('src')==='/shell/promo.mp4';
 video.hidden=!movie&&!holdEnding;
 if(movie){if(video.getAttribute('src')!==movie)video.src=movie;video.loop=next!=='opening';video.play().catch(()=>{});}else video.pause();
 page.replaceChildren();views[next]();if(next==='settings')settingsPanel(page);else if(next==='pause'||next==='pauseRules'||origin==='pause'&&['controls','settings'].includes(next))pauseHeader(page,({pause:'give',pauseRules:'rule',scorecard:'score',controls:'tut',settings:'tut'})[next]);select(index);if(changed&&!['result','scorecard','rules'].includes(next))void openTransition(next);
}
function el(tag,text,cls){const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e;}
function header(title,context='Local golf'){page.append(el('small',context,'context'),el('h1',title));}
function note(text){page.append(el('p',text,'detail'));}
function button(text,fn,detail='',image=''){
 const b=el('button','','choice');if(image){const im=new Image();im.src=image;im.alt='';b.append(im);}
 b.append(el('span',text));if(detail)b.append(el('small',detail));b.onclick=()=>{activateAudio();eventSound('confirm');fn();};
 b.onfocus=()=>{focus=buttons().indexOf(b);};page.append(b);return b;
}
function buttons(){return [...page.querySelectorAll('button:not([disabled]):not([hidden])')];}
function select(i){const list=buttons();if(!list.length)return;focus=(i+list.length)%list.length;list[focus].focus({preventScroll:true});list[focus].scrollIntoView({block:'nearest'});}
function back(){eventSound('cancel');switch(state){
 case 'loading':case 'result':break;case 'opening':go('title');break;case 'title':break;case 'main':go('title');break;
 case 'characters':go(setup.players.length===1?'setup':'assignment');break;
 case 'equipment':if(slot){slot=0;go('equipment');}else{beginCharacters();}break;
 case 'closeRoom':go('lobby');break;case 'online':leaveRoom();go('setup');break;case 'lobby':leaveRoom();go('setup');break;case 'courses':slot=setup.players.length-1;go('equipment');break;
 case 'rules':if(page.inert)break;if(advancedRules){advancedRules=false;go('rules');}else go('courses',courseIds.indexOf(setup.course));break;case 'assignment':go('setup');break;
 case 'pause':api.resume();go('play');break;case 'padCentre':binding=null;go(centreOrigin);break;case 'settings':case 'scorecard':case 'controls':go(origin);break;
 case 'pauseRules':case 'confirm':go('pause');break;case 'intro':api.skip();break;
 case 'progress':case 'setup':case 'error':go('main');break;
 }}
function footer(){const b=el('button','B  Back','back');b.onclick=back;page.append(b);nativeGuide(b);}
let advancedRules=false;
function ruleChoice(label,display,key,values,format=String,nativeValue=format){
 const b=button(label,()=>change(1));
 b.dataset.rule=key;b.dataset.label=display;
 const detail=el('small','');b.append(detail);
 function update(){
  detail.textContent=format(setup[key]);b.dataset.value=nativeValue(setup[key]);
 }
 function change(direction){
  const available=typeof values==='function'?values():values;
  setup[key]=available[(available.indexOf(setup[key])+direction+available.length)%available.length];
  update();
  if(key==='start'){
   setup.holes=Math.min(setup.holes,19-setup.start);
   page.querySelector('[data-rule=holes]')?.refresh();
  }
  b.dispatchEvent(new CustomEvent('rulechange',{detail:direction}));
 }
 b.refresh=update;b.adjust=change;update();
 b.onclick=e=>{
  b.focus({preventScroll:true});activateAudio();eventSound('cursor');
  const rect=b.getBoundingClientRect();change(e.detail && e.clientX<rect.left+rect.width*.2?-1:1);
 };
 return b;
}
let ready;const attached=new Promise(resolve=>ready=resolve);
async function launch(next=false){go('loading');stopCourseAudio();await attached;api.start(next);}
views.opening=()=>{
 button('Skip',()=>go('title'));
 const enable=button('Enable sound',()=>{video.muted=false;void video.play().catch(()=>{});enable.hidden=true;select(0);});enable.classList.add('soundActivation');
 video.onended=()=>{if(state==='opening')go('title');};
};
views.title=()=>{
 page.append(el('h1','Mario Golf: Super Rush','srOnly'));
 const start=button('Press A to start',()=>{menuMusic(true);go('main');});
 start.setAttribute('aria-label','Press A to start');start.firstChild.textContent='Press Ⓐ to start';
 titlePrompt(start);
};
views.main=()=>{
 page.append(el('h1','Main Menu','srOnly'));
 const play=button('Play Golf',()=>go('setup'));
 const options=button('Options',()=>{origin='main';go('settings');});
 mainMenuPanels(page,[play,options]);
};
views.progress=()=>{header('Course records');const records=JSON.parse(localStorage.getItem('boofio.progress.v1')||'{}');const entries=Object.entries(records);if(!entries.length)note('Complete a hole to record your first score.');else for(const [key,v] of entries){const [c,h]=key.split('/');note(cname(c)+' · Hole '+h+' · '+v+' strokes');}footer();};
function localGame(solo){
 leaveRoom();launchedEpoch=null;networkLabel.hidden=true;
 const first=setup.players[0]??'mario';
 setup.players=solo?[first]:[first,setup.players[1]??'luigi'];
 setup.bags=[...setup.players];setup.format='stroke';setup.start=1;setup.holes=solo?18:3;
 setup.specialShots=true;
 if(solo)beginCharacters();else go('assignment');
}
views.setup=()=>{header('Play Golf');
 button('Single Player',()=>localGame(true),'Stroke play');
 button('Local Golf',()=>localGame(false),'Two players · shared screen');
 button('Online Golf',()=>{go('online');if(hosted)void identify();},'Private room · two screens');footer();
};
let launchedEpoch=null;
views.online=()=>{header('Online Golf','Bonny Greens · Stroke play');
 if(!hosted){note('Private rooms are available on the online release.');button('Open online game',()=>location.assign('https://boofio-golf.jamesolds-279.workers.dev/'));footer();return;}
 if(online.message)note(online.message);
 if(online.role){const host=online.role==='host';
  const claim=button(host?'Create or open room':'Join',host?createRoom:joinRoom);
  claim.disabled=online.busy;
 }
 button('Single Player',()=>localGame(true));footer();};
views.closeRoom=()=>{header('Close private room?');note('Both players will leave this round.');button('Keep room',()=>go('lobby'));button('Close room',()=>closeRoom().then(()=>go('setup')).catch(showError));};
views.lobby=()=>{const m=online.state;header('Private room','Bonny Greens · Hole 1 · Specials off');
 note(online.message);if(m){note('Player '+(m.seat+1)+' · '+(m.ready[m.seat]?'Ready':'Choose a golfer'));
 for(const id of ['mario','luigi']){const b=button('Ready as '+roster[id],()=>sendRoom('ready',{golfer:id}),'Standard Club Set',portrait(id));b.disabled=m.ready[m.seat]||m.ready[1-m.seat]&&m.golfers[1-m.seat]===id;}
 }if(online.role==='host')button('Close room',()=>go('closeRoom'));
 button('Leave seat',()=>signOut().then(()=>go('setup')).catch(showError));footer();};
const networkLabel=el('output','','networkStatus');networkLabel.hidden=true;document.body.append(networkLabel);
online.addEventListener('ended',()=>{
 launchedEpoch=null;networkLabel.hidden=true;
 if(['play','loading','intro','pause','confirm','result'].includes(state)){api.leave();stopCourseAudio();menuMusic(true);}
 go('online');
});
online.addEventListener('change',()=>{
 const m=online.state;
 if(online.id&&['online','lobby','result','play','pause'].includes(state)&&m?.round&&launchedEpoch!==m.epoch){launchedEpoch=m.epoch;Object.assign(setup,{course:'course01',holes:1,start:1,tee:0,pin:0,format:'stroke',specialShots:false,wind:0,players:[...m.golfers],bags:[...m.golfers]});void launch();return;}
 if(state==='lobby'||state==='online'&&online.id)go('lobby',focus);
 else if(state==='online')go('online',focus);
 networkLabel.hidden=!m?.round;networkLabel.textContent=m?.round?(m.disputed||!m.online.every(Boolean)||!online.connected?online.message:m.round.phase==='complete'?'Round complete':(m.round.active===m.seat?'Your turn':'Watching '+roster[m.golfers[m.round.active]])):'';
});
views.assignment=()=>{header('Controllers');note('Player 1 and Player 2');const info=el('p','','detail');info.id='assignmentInfo';page.append(info);button('Choose golfers',beginCharacters);button('Controller centre',()=>openCentre('assignment'));footer();};
export const roster={mario:'Mario',luigi:'Luigi',wario:'Wario',waluigi:'Waluigi',peach:'Peach',daisy:'Daisy',yoshi:'Yoshi',koopa:'Bowser',koopa_jr:'Bowser Jr.',teresa:'Boo',donkey:'Donkey Kong',rosetta:'Rosalina',pauline:'Pauline',kinopio:'Toad',kinopico:'Toadette',nokonoko:'Koopa Troopa',heyho:'Shy Guy',hakkun:'Ninji',hanachan:'Wiggler',soba:'King Bob-omb',udon:"Chargin' Chuck"};
const portrait=id=>'/shell/'+id+'.png';
const ids=Object.keys(roster);
let cursors=[0,1],locked=[false,false];
function beginCharacters(){cursors=setup.players.map(id=>Math.max(0,ids.indexOf(id)));locked=setup.players.map(()=>false);slot=0;go('characters',cursors[0]);}
function updateSelection(){
 root.dataset.participants=String(cursors.length);
 root.dataset.preview=cursors.map(n=>ids[n]).join(',');
 const grid=page.querySelector('.rosterGrid');
 for(const [i,btn] of [...grid.children].entries())btn.dataset.players=cursors.map((v,k)=>v===i?'P'+(k+1):'').filter(Boolean).join(' ');
 for(const [i,panel] of [...page.querySelectorAll('.selectionPane')].entries()){
  const id=ids[cursors[i]];
  panel.querySelector('h2').textContent=roster[id];
  panel.querySelector('small').textContent='P'+(i+1)+(locked[i]?'   Ready':'   Selecting');
  const stats=panel.querySelector('.attributes');stats.replaceChildren();
  stats.append(el('strong','Standard Club Set'));
  const rating=standardRatings[id];
  if(rating){
   const power=el('span','Power   '+rating.yards+' yd','powerStat'),symbol=new Image();symbol.src='/shell/power.png';symbol.alt='';power.prepend(symbol);stats.append(el('span','Righty'),power);
   for(const [label,n] of [['Speed',rating.speed],['Control',rating.control],['Spin',rating.spin]]){
    const row=el('div',label);const meter=el('meter','');meter.min=0;meter.max=10;meter.value=n;row.append(meter);stats.append(row);
   }
  }
 }
}
function confirmGolfer(i,index=cursors[i]){
 if(locked[i])return;
 cursors[i]=index;locked[i]=true;const id=ids[index];setup.players[i]=id;setup.bags[i]=id;
 selectionVoice(id);
 if(locked.every(Boolean)){slot=0;go('equipment');return;}
 slot=locked[0]?1:0;updateSelection();
}
views.characters=()=>{
 const column=el('div','','roster');const logo=new Image();logo.src='/shell/menu-logo.png';logo.alt='Mario Golf: Super Rush';column.append(logo);
 const grid=el('div','','rosterGrid');column.append(grid);page.append(column);
 for(const [i,id] of ids.entries()){
  const b=button(roster[id],()=>confirmGolfer(slot,i),'',portrait(id));b.setAttribute('aria-label',roster[id]);grid.append(b);
 }
 for(const i of setup.players.keys()){
  const panel=el('section','','selectionPane');panel.dataset.player=i+1;
  panel.append(el('small',''),el('h2',''),el('div','','attributes'));page.append(panel);
 }
 page.append(el('p','A   Confirm     B   Back','selectGuide'));footer();updateSelection();
};
views.equipment=()=>{
 const id=setup.players[slot];header('Club Set','Player '+(slot+1)+' · '+roster[id]);
 button('Standard Club Set',()=>{
  setup.bags[slot]=id;
  if(slot+1<setup.players.length){slot++;go('equipment');}else go('courses');
 },roster[id],portrait(id));footer();
};
views.courses=()=>{
 header('Choose a course');
 const grid=el('div','','courseGrid'),preview=el('video','','courseMovie');preview.muted=true;preview.loop=true;preview.playsInline=true;
 for(const id of courseIds){
  const b=button(cname(id),()=>{setup.course=id;advancedRules=false;if(id!=='course01' && setup.tee===4)setup.tee=0;go('rules');},'18 holes','/previews/'+id+'.jpg');
  const original=b.onfocus;b.onfocus=()=>{original();preview.src='/shell/'+id+'.webm';preview.play().catch(()=>{});};grid.append(b);
 }
 page.append(grid,preview);footer();courseSelector(page,[...grid.children],preview,names,courseIds);
};
views.rules=()=>{
 header('Rule Details',cname(setup.course));
 const roundLengths=()=>[...new Set([1,3,6,9,18,setup.holes].map(n=>Math.min(n,19-setup.start)))].sort((a,b)=>a-b);
 if(advancedRules){
  ruleChoice('Pin position','Pin Position','pin',[0,1,2,3],v=>String(v+1));
  ruleChoice('Hole distance','Distance Units','headerUnit',['yd','m'],v=>v==='m'?'Metres':'Yards');
 }else{
  ruleChoice('Round length','Holes','holes',roundLengths,v=>v+(v===1?' hole':' holes'),v=>v+' H');
  ruleChoice('Starting hole','Starting Hole','start',Array.from({length:18},(_,i)=>i+1),String,v=>v+' H');
  // US messages 1448–1452. The first four native starts run shortest
  // to longest. Bonny has a separate shorter fifth start on every hole.
  const tees=['Front','Standard','Back','Championship','Rookie'];
  ruleChoice('Tees','Tees','tee',setup.course==='course01'?[0,1,2,3,4]:[0,1,2,3],v=>tees[v]);
  ruleChoice('Wind','Wind','wind',[0,'head4',2,-2,5,'breeze2'],v=>{
   const speed=windText(v,setup.headerUnit).replace(/^Wind:\s*/,'');
   if(v==='head4')return speed+' headwind';
   if(v==='breeze2')return speed+' breeze';
   return v?(v>0?'→  ':'←  ')+speed:speed;
  });
  ruleChoice('Special Shots','Special Shots','specialShots',[true,false],v=>v?'On':'Off');
  if(setup.players.length===2)ruleChoice('Format','Format','format',['stroke','match'],v=>v==='stroke'?'Stroke play':'Match play');
 }
 const options=button(advancedRules?'Round rules':'More rules',()=>{advancedRules=!advancedRules;go('rules');});
 const tee=button('Tee off',()=>confirm());tee.setAttribute('aria-label','Tee off');tee.firstChild.textContent='OK';
 footer();const backGuide=page.querySelector('.back');backGuide.textContent='Back';backGuide.setAttribute('aria-label','Back');
 for(const [guide,active] of [[tee,'right'],[backGuide,'bottom']]){
  const face=el('i','','guideFace');face.setAttribute('aria-hidden','true');
  for(const pos of ['left','top','right','bottom']){
   const dot=el('i','');dot.dataset.position=pos;if(pos===active)dot.className='pressed';face.append(dot);
  }
  guide.prepend(face);
 }
 const confirm=ruleSelector(page,options,tee,setup,()=>launch());
};
views.loading=()=>{loadingTip(page);const art=new Image();art.src='/shell/loading.png';art.alt='';art.className='loadingArt';page.append(art,el('output','Preparing course','loadingStatus'));};
views.intro=()=>{
 header('Hole '+roundData.hole,cname(setup.course));
 note('Par '+roundData.par+'   ·   '+roundData.distance);
 const callout=el('div','','holeCallout'),portrait=new Image();portrait.src='/shell/announcer.png';portrait.alt='';
 const windArrow=!windPresets[roundData.wind]&&Number(roundData.wind)?(Number(roundData.wind)<0?'← ':'→ '):'';
 const windLabel=windText(roundData.wind,setup.headerUnit).replace(/^Wind:\s*/,'');
 const elevationUnit=setup.headerUnit==='yd'?'ft':'m';
 const elevationSign=roundData.elevation>0?'+':roundData.elevation<0?'−':'';
 callout.append(portrait,el('span',windArrow+windLabel+'   ·   Elevation '+elevationSign+formatGolfDistance(Math.abs(roundData.elevation),elevationUnit)));page.append(callout);
 button('Skip flyover',()=>api.skip());
 // Reconnect to the same already-viewed round at its current lie.
 if(online.id&&sessionStorage.getItem('golf.viewed')===online.id+'/'+online.state?.epoch)
  requestAnimationFrame(()=>{if(state==='intro')api.skip();});
};
views.pause=()=>{header('Paused',cname(setup.course));button('Resume',back);for(const [name,id] of [['Scorecard','scorecard'],['Controls','controls'],['Audio & display','settings']])button(name,()=>{origin='pause';go(id);});for(const name of (online.id?['Return to main menu']:['Restart round','Return to main menu']))button(name,()=>{confirmAction=name;go('confirm');});button('Rules of Play',()=>go('pauseRules'));if(!online.id)for(const name of ['Change golfers','Change course'])button(name,()=>{confirmAction=name;go('confirm');});footer();};
views.pauseRules=()=>{header('Rules of Play','');note('Get the ball into the hole using as few strokes as\npossible. The standard, traditional style of golf.');footer();};
views.confirm=()=>{header(confirmAction+'?');note('Current round progress will be lost.');button('Keep playing',()=>go('pause'));button('Confirm',()=>{if(confirmAction==='Restart round')launch();else if(confirmAction==='Change golfers'||confirmAction==='Change course'){api.leave();stopCourseAudio();if(confirmAction==='Change golfers')beginCharacters();else go('courses');}else leave();});};
function leave(){if(online.id){leaveRoom();launchedEpoch=null;networkLabel.hidden=true;}api.leave();stopCourseAudio();menuMusic(true);go('main');}
function scores(){
 const info=api.scores();page.append(el('p',info.label,setup.players.length>1?'matchStanding':'standing'));
 const scroll=el('div','','scoreScroll');page.append(scroll);
 for(const start of [0,9]){
  const table=el('table','','scores');scroll.append(table);
  table.createCaption().textContent=start?'Holes 10–18 and round totals':'Holes 1–9';
  const holes=Array.from({length:9},(_,i)=>start+i);
  const add=(label,cells,total,cls)=>{
   const tr=table.insertRow();tr.className=cls;const head=el('th',label);head.scope='row';tr.append(head);
   for(const val of [...cells,total])tr.append(el('td',val??''));
   return tr;
  };
  add('HOLE',holes.map(i=>i+1),start?'IN':'OUT','holeRow');
  const pars=holes.map(i=>info.pars[i]);add('PAR',pars,pars.reduce((a,b)=>a+b,0),'parRow');
  for(const i of setup.players.keys()){
   const shots=holes.map(h=>info.rows.get(h)?.[i]||null),putts=holes.map((h,j)=>shots[j]?info.putts.get(h)?.[i]??0:null);
   const sum=vals=>vals.reduce((a,v)=>a+(v??0),0);
   const score=add(roster[setup.players[i]],shots,sum(shots),'playerRow');
   const image=new Image();image.src=portrait(setup.players[i]);image.alt='';score.firstChild.prepend(image);
   const over=shots.map((n,j)=>n? n-pars[j]:null);
   over.forEach((v,j)=>{if(v!==null)score.cells[j+1].dataset.result=shots[j]===1||v<=-3?'albatross':v===-2?'eagle':v===-1?'birdie':v>0?'bogie':'par';});
   add('Putts',putts,sum(putts),'');add('Over/Under',over,sum(over),'');
  }
 }
 const [outward,inward]=scroll.querySelectorAll('table');
 for(const row of inward.rows){
  const i=row.rowIndex;
  const total=i===0?'TOTAL':String(Number(outward.rows[i].cells[10].textContent)+Number(row.cells[10].textContent));
  row.append(el(i===0?'th':'td',total));
 }
 const choosePlayer=scoreDetails(scroll);
 if(setup.players.length>1){
  let displayed=0;
  const other=button('View '+roster[setup.players[1]],()=>{
   displayed=1-displayed;choosePlayer(displayed);other.querySelector('span').textContent='View '+roster[setup.players[1-displayed]];
  });
  other.dataset.scorePlayer='true';
 }
}
views.scorecard=()=>{header('Scorecard');scores();footer();};
views.controls=()=>{
 header('Controls');button('Controller centre',()=>openCentre('controls'));
 const pads=samplePads(),p=pads.find(p=>p.index===ownerIndex(owner,pads)),mapping=p?profile(p.raw).buttons:{};
 for(const logical of [0,4,5,2,3,6,7,10,9])note('B'+(mapping[logical]??logical)+'   '+commands[logical]);
 note('At power lock, tap Confirm twice for topspin. Tap Back once for backspin or twice for super backspin.');
 note('Aim within each lit gauge section to shape that part of the flight. With full energy, press the Special shot control or L to ready your golfer’s special.');
 note('Hold Confirm during flight to fast-forward.');
 note('Spin changes short and long putt range on the green. In Shot plan, aim left or right and zoom up or down. In Range finder, tilt up or down to read distance and height.');footer();
};
views.settings=()=>{header('Settings');button('Controller centre',()=>openCentre('settings'));for(const name of ['music','effects','ambience']){const i=buttons().length;const current=Number(localStorage.getItem('boofio.volume.'+name)??.75);button(titleCase(name),()=>{setVolume(name,(Math.round(current*4)+1)%5/4);go('settings',i);},Math.round(current*100)+'%');}button('Terrain filtering',()=>{
 const current=localStorage.getItem('golf.terrain.filter');
 localStorage.setItem('golf.terrain.filter',current==='maximum'?'balanced':'maximum');
 dispatchEvent(new Event('golf-terrain-filter'));go('settings',buttons().findIndex(b=>b.textContent.includes('Terrain filtering')));
},localStorage.getItem('golf.terrain.filter')==='maximum'?'Device maximum':'Up to 4×');button('Toggle fullscreen',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});});footer();};
views.result=()=>{header(roundData.final?'Round complete':'Hole '+roundData.hole+' complete',cname(setup.course));scores();if(!roundData.final)button('Next hole',()=>launch(true));else if(online.id)button('Rematch',()=>{sendRoom('rematch');note('Waiting for the other player.');});else button('Rematch',()=>launch());button('Main menu',leave);const detail=page.querySelector('[data-score-player]');if(detail)page.append(detail);};
views.error=()=>{header('Hole unavailable');note(roundData.message);button('Choose course',()=>{api.leave();go('courses');});};
export const shell={loadingProgress(message){if(state==='loading'){const status=page.querySelector('.loadingStatus');if(status)status.textContent=message;}},get state(){return state;},attach(a){api=a;ready();},intro(data){roundData=data;go('intro');},play(){if(online.id&&online.state?.round)sessionStorage.setItem('golf.viewed',online.id+'/'+online.state.epoch);go('play');},pause(player){owner=player;go('pause');},result(data){roundData=data;owner=0;go('result');},error(message){roundData={message};go('error');}};
let centreOrigin='settings',device=0,binding=null,awaitRelease=false;
function openCentre(from){centreOrigin=from;device=rawPads()[0]?.index??0;go('padCentre');}
function configButton(text,fn,value=''){const i=buttons().length;return button(text,()=>{fn();go('padCentre',i);},value);}
views.padCentre=()=>{
 header('Controller centre','Browser controller settings');
 const connected=rawPads(),pad=connected.find(p=>p.index===device)??connected[0];
 button('Controller',()=>{device=connected[(connected.indexOf(pad)+1)%connected.length]?.index??0;go('padCentre');},pad?.id|| (pad?'Generic controller':'Waiting for connection'));
 configButton('Play mode',()=>{const modes=['auto','shared','dual'];setMode(modes[(modes.indexOf(mode())+1)%3]);},mode());
 if(pad){
  const cfg=profile(pad);device=pad.index;
  const slot=assigned.findIndex(a=>a?.index===pad.index);
  configButton('Player assignment',()=>assign(pad.index,slot===0?1:0),slot>=0?'P'+(slot+1):'Unassigned');
  configButton('Dead zone',()=>{cfg.deadzone=cfg.deadzone>=.5?.05:Math.min(.5,Math.round((cfg.deadzone+.05)*100)/100);saveProfile();},Math.round(cfg.deadzone*100)+'%');
  configButton('Calibrate neutral',()=>{cfg.centres=Array.from(pad.axes);saveProfile();},'Release sticks');
  for(const [axis,label] of ['Horizontal axis','Vertical axis'].entries()){
   configButton(label,()=>{cfg.axes[axis]=(cfg.axes[axis]+1)%Math.max(1,pad.axes.length);saveProfile();},String(cfg.axes[axis]));
   configButton(label+' direction',()=>{cfg.invert??=[false,false];cfg.invert[axis]=!cfg.invert[axis];saveProfile();},cfg.invert?.[axis]?'Reversed':'Normal');
  }
  configButton('Vibration',()=>{cfg.rumble=!cfg.rumble;saveProfile();if(cfg.rumble)vibrate(pad);},(pad.vibrationActuator||pad.hapticActuators?.length)?cfg.rumble?'On':'Off':'Unavailable');
  for(const [logical,name] of Object.entries(commands)){
   const b=button(name,()=>{binding={id:pad.id,index:pad.index,logical:Number(logical),armed:false};b.lastChild.textContent='Release, then press a button';},'B'+(cfg.buttons[logical]??logical));
  }
  button('Export controller diagnostic',()=>{
   const devices=rawPads().map(p=>({id:p.id,mapping:p.mapping,index:p.index,buttons:p.buttons.length,axes:Array.from(p.axes),
    settings:profile(p),player:assigned.findIndex(a=>a?.index===p.index)+1,haptics:!!(p.vibrationActuator||p.hapticActuators?.length)}));
   const file=new Blob([JSON.stringify({version:1,browser:navigator.userAgent,mode:mode(),devices},null,2)],{type:'application/json'});
   const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download='controller-diagnostic.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  configButton('Restore defaults',()=>resetProfile(pad));
 }
 const live=el('output','','padLive');live.id='padLive';page.append(live);footer();
};
function input(t){
 const pads=samplePads(),indices=pads.map(p=>p.index);
 if(state==='play'&&priorConnected.some(i=>!indices.includes(i) && assigned.some(a=>a?.index===i)))api.safePause();
 const connectionsChanged=indices.join(',')!==priorConnected.join(',');priorConnected=indices;
 if(state==='padCentre'&&connectionsChanged){binding=null;go('padCentre');}
 if(state==='assignment'){
  const text=[0,1].map(i=>'P'+(i+1)+'   '+(pads.find(p=>p.index===ownerIndex(i,pads))?.id||'Keyboard')).join('     /     ');
  const output=document.querySelector('#assignmentInfo');if(output.textContent!==text)output.textContent=text;
 }
 if(state==='padCentre'){
  const raw=pads.find(p=>p.index===device)?.raw;
  const live=raw?'B '+Array.from(raw.buttons,(b,i)=>b.pressed?i:null).filter(v=>v!==null).join(' ')+'   ·   Axes '+Array.from(raw.axes,v=>v.toFixed(2)).join('   '):'Press a button on the connected controller.';
  const output=document.querySelector('#padLive');if(output.textContent!==live)output.textContent=live;
  if(binding && raw){
   const key=Array.from(raw.buttons).findIndex(b=>b.pressed);
   if(key<0)binding.armed=true;
   if(binding.armed && key>=0){const cfg=profile(raw),logical=binding.logical,old=cfg.buttons[logical]??logical;
    const other=Object.keys(commands).map(Number).find(i=>i!==logical&&(cfg.buttons[i]??i)===key);
    if(other!==undefined)cfg.buttons[other]=old;
    cfg.buttons[logical]=key;saveProfile();binding=null;awaitRelease=true;go('padCentre',focus);
   }
   for(const p of pads)last.set(p.index,p.buttons.map(b=>b.pressed));
   requestAnimationFrame(input);return;
  }
 }
 if(awaitRelease){
  for(const p of pads)last.set(p.index,p.buttons.map(b=>b.pressed));
  awaitRelease=pads.some(p=>p.raw.buttons.some(b=>b.pressed));
  requestAnimationFrame(input);return;
 }
 const paused=state==='pause'||state==='confirm'||(origin==='pause'&&['settings','controls','scorecard','padCentre'].includes(state));
 const wanted=ownerIndex(state==='equipment'?slot:paused?owner:0,pads);
 for(const k of last.keys())if(!indices.includes(k)){last.delete(k);repeats.delete(k);}
 const frameState=state;
 for(const p of pads){
  const previous=last.get(p.index),down=p.buttons.map(b=>b.pressed);last.set(p.index,down);
  if(!previous||root.hidden||page.inert||state!==frameState)continue;
  const picking=state==='characters',who=independent()?assigned.findIndex(a=>a?.index===p.index):slot;
  if(picking?(who<0||who>=setup.players.length||(!independent()&&p.index!==ownerIndex(0,pads))):p.index!==wanted)continue;
  const edge=i=>down[i]&&!previous[i];
  if(state==='title'){
   if(!down[0])titleReleased=true;
   if(titleReleased && edge(0))buttons()[0]?.click();
   continue;
  }
  if(edge(1)||edge(9)){if(picking && locked[who]){locked[who]=false;slot=who;updateSelection();}else back();continue;}
  if(edge(0)){if(picking){eventSound('confirm');confirmGolfer(who);}else if(state==='rules'&&buttons()[focus]?.adjust){page.querySelector('[data-guide=tee]').click();}else buttons()[focus]?.click();continue;}
  const row=picking?3:1,d=down[12]||p.axes[1]<0?-row:down[13]||p.axes[1]>0?row:down[14]||p.axes[0]<0?-1:down[15]||p.axes[0]>0?1:0;
  const prev=repeats.get(p.index);
  if(d && (d!==prev?.d||t>=prev.at)){
   if(picking && !locked[who]){cursors[who]=(cursors[who]+d+ids.length)%ids.length;updateSelection();}
   else if(state==='rules'&&buttons()[focus]?.adjust&&(down[14]||down[15]||p.axes[0]))buttons()[focus].adjust(Math.sign(d));
   else if(!picking)select(focus+d);
   eventSound('cursor');repeats.set(p.index,{d,at:t+(d===prev?.d?150:350)});
  }else if(!d)repeats.delete(p.index);
 }
 requestAnimationFrame(input);
}
if(production){
 let connected=false;
 const enableSound=()=>{if(!connected){connectOpening(video);connected=true;}video.muted=false;};
 document.addEventListener('pointerdown',enableSound,{once:true});document.addEventListener('keydown',enableSound,{once:true});
 const safePause=()=>{if(state==='play')api?.safePause();};
 addEventListener('blur',safePause);document.addEventListener('visibilitychange',()=>{if(document.hidden)safePause();});
 addEventListener('gamepaddisconnected',e=>{if(assigned.some(a=>a?.index===e.gamepad.index))safePause();});
 go('opening');requestAnimationFrame(input);
 addEventListener('keydown',e=>{if(root.hidden||e.target instanceof HTMLInputElement)return;if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat||page.inert)return;if(e.key==='Escape')back();else if(e.key==='Enter'||e.key===' '){if(state==='rules'&&buttons()[focus]?.adjust){page.querySelector('[data-guide=tee]').click();}else if(state==='characters'&&buttons()[focus]?.className!=='back')confirmGolfer(slot);else buttons()[focus]?.click();}else if(state==='characters'){
 const delta={ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1}[e.key];cursors[slot]=(cursors[slot]+delta+ids.length)%ids.length;select(cursors[slot]);updateSelection();
 }else if(state==='rules'&&buttons()[focus]?.adjust&&['ArrowLeft','ArrowRight'].includes(e.key)){eventSound('cursor');buttons()[focus].adjust(e.key==='ArrowLeft'?-1:1);}
 else select(focus+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1));}},true);
}
