import {courseSelector,ruleSelector,loadingTip,scoreDetails,clearMenuSurfaces,titlePrompt,settingsPanel,pauseHeader,nativeGuide,playLayoutEvent,mainMenuPanels,nativeButtonIcon,clubInfoPanel} from './native_layout.mjs';
import {online,hosted,identify,leaveSeat,closeRoom,createRoom,joinRoom,resumeRoom,leaveRoom,sendRoom,showError} from './online.mjs';
import {windStrengths,windPresets,windText} from './round.mjs';
import {formatGolfDistance} from './hole_distance.mjs';
import {gameFrame} from './render_resolution.mjs';
import {standardRatings} from './standard_ratings.mjs';
import {assetVersion as roomAssets} from './round_state.mjs';
import {samplePads,rawPads,assigned,mode,setMode,independent,ownerIndex,commands,profile,buttonIndex,buttonName,assign,saveProfile,resetProfile,vibrate} from './pad_profiles.mjs';
import {touchPreferences,cycleTouchPreference} from './touch_controller.mjs';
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
export const setup={players:['mario'],bags:['mario'],course:'course01',format:'stroke',holes:18,start:1,tee:1,pin:0,wind:'normal',specialShots:true,headerUnit:'yd',totalCount:1,humanCount:1,cpuCount:0,cpuSkill:'Champ',cpuSeats:[false]};
const courseIds=['course01','course02','course03','course04','course05','course08'];
const names=['Bonny Greens','Ridgerock Lake','Balmy Dunes','Wildweather Woods','Bowser Highlands','All-Star Summit'];
const cname=id=>names[courseIds.indexOf(id)]||id;
const titleCase=s=>s[0].toUpperCase()+s.slice(1);
let titleReleased=false;
let api,state='opening',slot=0,focus=0,origin='main',confirmAction='',roundData;
let clubInfo;
let owner=0,last=new Map(),repeats=new Map(),priorConnected=[],openingAction=null,openingAttempt=0,openingAttempting=false;
const views={};
if(production)fetch('/shell/panes.json').then(r=>r.json()).then(panes=>{
 const width=panes.prt_s2_1.x-panes.prt_s2_0.x,left=panes.prt_s2_0.x-width/2;
 root.style.setProperty('--roster',(left*100)+'%');root.style.setProperty('--pane',(width*100)+'%');
 root.style.setProperty('--announcer-left',((panes.p_chara_icon.x-panes.p_chara_icon.width/2)*100)+'%');
 root.style.setProperty('--announcer-flip',panes.p_chara_icon.mirrorX?-1:1);
 root.style.setProperty('--main-card',(panes.prt_panel_l_00.width*100)+'cqw');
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
 const scale=Math.min(gameFrame.width/1920,gameFrame.height/1080);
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
 if(state==='opening'&&next!=='opening'){
  openingAttempt++;openingAttempting=false;openingAction=null;
  video.onended=video.onerror=video.onplaying=null;video.pause();
  root.removeAttribute('data-opening-playing');
 }
 if(changed)for(const animation of video.getAnimations())animation.cancel();
 if(next==='title')titleReleased=false;
 state=next;focus=index;root.dataset.state=next;
 root.hidden=next==='play';if(root.hidden){video.pause();return;}
 const scenery=['opening','title','main','setup','assignment','characters','equipment','courses','rules','settings','progress','online','lobby','roomGolfer','roomRules','closeRoom'];
 root.classList.toggle('scenic',scenery.includes(next));
 const movie=next==='opening'?'/shell/promo.mp4':scenery.includes(next)&&next!=='title'&&next!=='rules'?'/shell/mainmenu.webm':'';
 const holdEnding=next==='title'&&!stillReady&&video.getAttribute('src')==='/shell/promo.mp4';
 video.hidden=!movie&&!holdEnding;
 if(movie){if(video.getAttribute('src')!==movie)video.src=movie;video.loop=next!=='opening';if(next!=='opening')video.play().catch(()=>{});}else video.pause();
 page.replaceChildren();views[next]();if(next==='settings')settingsPanel(page);else if(next==='pause'||next==='pauseRules'||origin==='pause'&&['controls','settings'].includes(next))pauseHeader(page,({pause:'give',pauseRules:'rule',scorecard:'score',controls:'tut',settings:'tut'})[next]);select(index);if(next==='opening')beginOpening(false);if(changed&&!['result','scorecard','rules'].includes(next))void openTransition(next);
}
function showOpeningAction(label,detail=''){
 if(!openingAction?.isConnected)return;
 openingAction.disabled=false;openingAction.hidden=false;
 openingAction.querySelector('span').textContent=label;
 const note=openingAction.querySelector('small');
 if(note){note.textContent=detail;note.hidden=!detail;}
 select(buttons().indexOf(openingAction));
}
function failOpening(attempt,error){
 if(state!=='opening'||attempt!==openingAttempt)return;
 openingAttempting=false;video.pause();root.removeAttribute('data-opening-playing');
 try{video.currentTime=0;}catch{}
 const mediaFailed=!!video.error;
 showOpeningAction(mediaFailed?'Tap / click to retry':'Tap / click to begin',mediaFailed?'The intro could not load. Select to retry playback.':'Start the complete intro with sound.');
 if(error&&error.name!=='NotAllowedError')console.warn('Intro playback',error);
}
function beginOpening(fromGesture){
 if(state!=='opening'||openingAttempting)return;
 openingAttempting=true;
 const attempt=++openingAttempt;
 if(openingAction){openingAction.hidden=true;openingAction.disabled=true;}
 root.removeAttribute('data-opening-playing');
 video.onplaying=()=>{if(state==='opening'&&attempt===openingAttempt)root.dataset.openingPlaying='true';};
 video.onerror=()=>failOpening(attempt);
 video.onended=()=>{if(state==='opening'&&attempt===openingAttempt)go('title');};
 if(fromGesture){
  try{activateAudio();connectOpening(video);}catch(error){console.warn('Intro audio routing unavailable; using native media audio',error);}
 }
 video.muted=false;video.volume=1;video.loop=false;
 if(video.error){video.load();}
 try{if(video.currentTime!==0)video.currentTime=0;}catch{}
 let playback;
 try{playback=video.play();}catch(error){failOpening(attempt,error);return;}
 Promise.resolve(playback).then(()=>{
  if(state==='opening'&&attempt===openingAttempt){root.dataset.openingPlaying='true';openingAttempting=false;}
 }).catch(error=>failOpening(attempt,error));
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
function back(){if(state==='opening')return;eventSound('cancel');switch(state){
 case 'loading':case 'result':break;case 'title':break;case 'main':go('title');break;
 case 'characters':go('setup');break;
 case 'equipment':if(slot){slot=0;go('equipment');}else{beginCharacters();}break;
 case 'closeRoom':case 'roomGolfer':case 'roomRules':go('lobby');break;case 'online':leaveRoom();go('main');break;case 'lobby':void leaveLobby();break;case 'courses':beginCharacters();break;
 case 'rules':if(page.inert)break;if(advancedRules){advancedRules=false;go('rules');}else go('courses',courseIds.indexOf(setup.course));break;case 'assignment':go('setup');break;
 case 'pause':api.resume();go('play');break;case 'padCentre':binding=null;go(centreOrigin);break;case 'settings':case 'scorecard':case 'controls':go(origin);break;
 case 'pauseRules':case 'confirm':go('pause');break;case 'intro':api.skip();break;case 'clubInfo':go('play');break;
 case 'progress':case 'setup':case 'error':go('main');break;
 }}
function footer(){const b=el('button','Back','back'),icon=new Image();icon.alt='';icon.className='nativeMenuKey';void nativeButtonIcon('icon_b').then(src=>{if(icon.isConnected)icon.src=src;});b.prepend(icon);b.onclick=back;page.append(b);nativeGuide(b);}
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
 openingAttempting=false;
 const action=button('Tap / click to begin',()=>beginOpening(true),'Start the complete intro with sound.');
 action.classList.add('openingAction');action.hidden=true;action.disabled=true;
 openingAction=action;
};
views.title=()=>{
 page.append(el('h1','Mario Golf: Super Rush','srOnly'));
 const start=button('Press A to start',()=>{menuMusic(true);go('main');});
 start.setAttribute('aria-label','Press A to start');start.firstChild.textContent='Press Ⓐ to start';
 titlePrompt(start);
};
views.main=()=>{
 page.append(el('h1','Main Menu','srOnly'));
 const play=button('Play Golf',()=>{
  if(online.id)leaveRoom();
  launchedRoom=preparedRoom=null;networkLabel.hidden=true;
  setup.humanCount=Math.max(1,Math.min(4,rawPads().length));
  setup.totalCount=setup.humanCount;
  go('setup');
 });
 const onlineGame=button('Online Multiplayer',()=>{go('online');void identify();});
 const options=button('Options',()=>{origin='main';go('settings');});
 mainMenuPanels(page,[play,onlineGame,options]);
};
views.progress=()=>{header('Course records');const records=JSON.parse(localStorage.getItem('boofio.progress.v1')||'{}');const entries=Object.entries(records);if(!entries.length)note('Complete a hole to record your first score.');else for(const [key,v] of entries){const [c,h]=key.split('/');note(cname(c)+' · Hole '+h+' · '+v+' strokes');}footer();};
function localGame(solo){
 leaveRoom();launchedRoom=preparedRoom=null;networkLabel.hidden=true;
 const first=setup.players[0]??'mario';
 setup.totalCount=solo?1:2;setup.humanCount=solo?1:2;setup.cpuCount=0;
 setup.players=solo?[first]:[first,setup.players[1]??'luigi'];setup.cpuSeats=setup.players.map(()=>false);
 setup.bags=[...setup.players];setup.format='stroke';setup.start=1;setup.holes=solo?18:3;
 setup.specialShots=true;
 if(solo)beginCharacters();else go('assignment');
}
const defaultGolferOrder=['mario','luigi','peach','yoshi'];
let claimedSeats=new Set();
function applyLocalRoster(){
 const prior=setup.players??[];
 const total=Math.max(1,Math.min(4,Number(setup.totalCount)||1));
 const humans=Math.max(1,Math.min(total,Number(setup.humanCount)||1));
 const cpus=total-humans;
 setup.totalCount=total;
 setup.humanCount=humans;setup.cpuCount=cpus;
 setup.players=Array.from({length:humans+cpus},(_,i)=>prior[i]??defaultGolferOrder[i]);
 setup.cpuSeats=setup.players.map((_,i)=>i>=humans);setup.bags=[...setup.players];
 if(setup.players.length!==2&&setup.format==='match')setup.format='stroke';
}
function refreshPlayerSetup(){
 const total=setup.humanCount+setup.cpuCount,seatGrid=page.querySelector('.playerSeatGrid');
 if(!seatGrid)return;
 seatGrid.replaceChildren();
 for(let i=0;i<4;i++){
  const seat=el('article','','playerSeat'),human=i<setup.humanCount,cpu=!human&&i<total;
  seat.dataset.occupied=String(human);seat.dataset.seat=String(i+1);seat.dataset.role=human?'human':cpu?'cpu':'available';
  seat.setAttribute('aria-label',human?'Human player '+(i+1):cpu?'CPU · '+setup.cpuSkill+' · player '+(i+1):'Available player seat '+(i+1));
  const avatar=document.createElementNS('http://www.w3.org/2000/svg','svg');avatar.classList.add('seatAvatar');avatar.setAttribute('viewBox','0 0 192 304');avatar.setAttribute('aria-hidden','true');
  const head=document.createElementNS(avatar.namespaceURI,'circle');head.classList.add('personFill');head.setAttribute('cx','96');head.setAttribute('cy','78');head.setAttribute('r','76');avatar.append(head);
  const body=document.createElementNS(avatar.namespaceURI,'path');body.classList.add('personFill');body.setAttribute('d','M40 151 Q96 170 152 151 L180 285 Q184 302 166 302 H26 Q8 302 12 285 Z');avatar.append(body);
  if(human){
   for(const x of [67,109]){const eye=document.createElementNS(avatar.namespaceURI,'rect');eye.classList.add('personEye');eye.setAttribute('x',String(x));eye.setAttribute('y','56');eye.setAttribute('width','16');eye.setAttribute('height','46');eye.setAttribute('rx','8');avatar.append(eye);}
   const smile=document.createElementNS(avatar.namespaceURI,'path');smile.classList.add('personSmile');smile.setAttribute('d','M58 119 Q96 158 134 119');avatar.append(smile);
  }
  seat.append(avatar);
  seatGrid.append(seat);
 }
 const caption=page.querySelector('.playerSetupCaption'),pads=rawPads();
 if(caption)caption.textContent=`Total players (human + CPU).\nControllers: ${pads.length}`+(pads.length?'':' · Keyboard / touch ready');
}
function setupChoice(label,key,values,format=String){
 const b=el('button','','choice playerSetupOption');b.type='button';
 b.append(el('span',label,'setupChoiceLabel'));
 const line=el('span','','setupChoiceValue'),left=el('i','◀','setupChoiceArrow'),value=el('strong',''),right=el('i','▶','setupChoiceArrow');
 left.setAttribute('aria-hidden','true');right.setAttribute('aria-hidden','true');line.append(left,value,right);b.append(line);
 const update=()=>{value.textContent=format(setup[key]);b.dataset.value=String(setup[key]);b.disabled=key==='cpuSkill'&&!setup.cpuCount;b.setAttribute('aria-label',label+' '+format(setup[key]));};
 const adjust=direction=>{
  const list=typeof values==='function'?values():values;
  setup[key]=list[(list.indexOf(setup[key])+direction+list.length)%list.length];
  if(key==='totalCount'&&setup.humanCount>setup.totalCount)setup.humanCount=setup.totalCount;
  if(key==='humanCount'&&claimedSeats.size)setup.humanCount=Math.max(setup.humanCount,Math.min(setup.totalCount,claimedSeats.size));
  applyLocalRoster();update();refreshPlayerSetup();
  for(const choice of page.querySelectorAll('.playerSetupOption'))choice.refresh?.();
 };
 b.adjust=adjust;b.refresh=update;
 b.onclick=e=>{b.focus({preventScroll:true});activateAudio();eventSound('cursor');const r=line.getBoundingClientRect();adjust(e.detail&&e.clientX<r.left+r.width*.25?-1:1);};
 update();return b;
}
function claimSetupPad(pad){
 let seat=assigned.findIndex(p=>p?.index===pad.index);
 if(seat<0||claimedSeats.has(seat))return;
 const logicalSeat=claimedSeats.size;
 if(seat!==logicalSeat){assign(pad.index,logicalSeat);seat=logicalSeat;}
 claimedSeats.add(seat);
 setup.totalCount=Math.max(setup.totalCount,claimedSeats.size);
 setup.humanCount=Math.max(setup.humanCount,claimedSeats.size);
 applyLocalRoster();refreshPlayerSetup();
 for(const choice of page.querySelectorAll('.playerSetupOption'))choice.refresh?.();
 awaitRelease=true;eventSound('confirm');
}
views.setup=()=>{
 applyLocalRoster();page.append(el('h1','Player setup','srOnly'));
 claimedSeats=new Set();
 const layout=el('div','','playerSetupLayout'),panel=el('section','','playerSetupPanel');
 panel.append(el('h2','Players'));
 const total=setupChoice('Total (with CPU)','totalCount',[1,2,3,4],String);panel.append(total);
 panel.append(setupChoice('Human','humanCount',()=>Array.from({length:setup.totalCount},(_,i)=>i+1),String));
 const skills=['Amateur','Pro','Champ'];panel.append(setupChoice('CPU Skill','cpuSkill',skills,String));
 const frame=el('section','','playerSetupFrame');frame.append(el('h2','Choose your golfers','srOnly'));
 const seatGrid=el('div','','playerSeatGrid'),caption=el('p','','playerSetupCaption');frame.append(seatGrid,caption);layout.append(panel,frame);page.append(layout);
 const actions=el('div','','playerSetupActions'),backAction=el('button','','setupPrompt'),backIcon=new Image();backAction.type='button';backAction.setAttribute('aria-label','Back');backIcon.alt='';backIcon.className='nativeMenuKey';void nativeButtonIcon('icon_b').then(src=>{if(backIcon.isConnected)backIcon.src=src;});backAction.append(backIcon,el('span','Back'));backAction.onclick=()=>{activateAudio();eventSound('cancel');back();};backAction.onfocus=()=>{focus=buttons().indexOf(backAction);};
 const choose=button('OK',()=>{applyLocalRoster();beginCharacters();}),icon=new Image();icon.alt='';icon.className='nativeMenuKey';void nativeButtonIcon('icon_a').then(src=>{if(icon.isConnected)icon.src=src;});choose.prepend(icon);choose.setAttribute('aria-label','Choose golfers');actions.append(backAction,choose);page.append(actions);refreshPlayerSetup();
};
let launchedRoom=null,preparedRoom=null,waitingRoomIntro=false,loadedSent=false;
let nameDraft=online.displayName,roomDraft='';
const roomKey=m=>m.id+'/'+m.epoch+'/'+m.round.hole;
function roomAction(parent,label,act,detail='',image=''){
 const control=button(label,act,detail,image);parent.append(control);return control;
}
function roomField(parent,label,id,value,onInput){
 const wrap=el('label','','roomField'),input=document.createElement('input');
 input.id=id;input.value=value;input.type='text';input.spellcheck=false;input.autocomplete=id==='roomDisplayName'?'nickname':'off';
 input.autocapitalize=id==='roomDisplayName'?'words':'none';input.maxLength=id==='roomDisplayName'?64:48;
 input.oninput=()=>onInput(input.value);wrap.append(el('span',label),input);parent.append(wrap);return input;
}
function roomPanel(parent,title){
 const panel=el('section','','roomPanel');if(title)panel.append(el('h2',title));parent.append(panel);return panel;
}
function roomColumns(){const wrap=el('div','','roomColumns');page.append(wrap);return wrap;}
async function leaveLobby(){
 try{await leaveSeat();launchedRoom=preparedRoom=null;networkLabel.hidden=true;go('main');}catch(error){showError(error);}
}
views.online=()=>{
 header('Online Multiplayer','Standard Golf');
 if(!hosted){note('Named rooms are available on the hosted game.');button('Open online game',()=>location.assign('https://boofio-golf.jamesolds-279.workers.dev/'));footer();return;}
 const wrap=roomColumns(),identity=roomPanel(wrap,'Player'),actions=roomPanel(wrap,'Room');
 const name=roomField(identity,'Display name','roomDisplayName',nameDraft,value=>{nameDraft=value;refresh();});
 const create=roomAction(actions,'Create Room',()=>void createRoom(name.value));
 const field=roomField(actions,'Room name','roomName',roomDraft,value=>{roomDraft=value;refresh();});
 const join=roomAction(actions,'Join Room',()=>void joinRoom(name.value,field.value));
 if(online.returnRoom)roomAction(identity,'Rejoin '+online.returnRoom,()=>void resumeRoom());
 function refresh(){create.disabled=online.busy||!name.value.trim();join.disabled=create.disabled||!field.value.trim();}
 field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!join.disabled){e.preventDefault();join.click();}});
 name.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();(field.value.trim()?join:create).focus();}});
 refresh();if(online.message)note(online.message);footer();
};
views.closeRoom=()=>{header('Close this room?',online.id||'Online Multiplayer');note('Everyone in the room will return to Online Multiplayer.');button('Keep room',()=>go('lobby'));button('Close room',()=>closeRoom().then(()=>go('main')).catch(showError));footer();};
views.roomGolfer=()=>{
 header('Choose your golfer',online.id);const grid=el('div','','roomGolfers');page.append(grid);
 for(const [id,label] of Object.entries(roster)){
  const option=roomAction(grid,label,()=>{if(sendRoom('select',{golfer:id}))go('lobby');},'',portrait(id));option.setAttribute('aria-pressed',String(online.state?.golfers[online.state?.seat]===id));
 }
 footer();
};
let roomRuleDraft=null;
views.roomRules=()=>{
 const m=online.state;if(!m||!roomRuleDraft)return;
 header('Room rules',m.id);const wrap=roomColumns(),course=roomPanel(wrap,'Course'),rules=roomPanel(wrap,'Round');
 function choice(parent,label,key,items){
  const control=roomAction(parent,label,()=>adjust(1)),value=el('small','');control.append(value);
  const show=()=>{const values=items();value.textContent=(values.find(([v])=>v===roomRuleDraft[key])||values[0])[1];};
  function adjust(d){const values=items(),i=values.findIndex(([v])=>v===roomRuleDraft[key]);roomRuleDraft[key]=values[(i+d+values.length)%values.length][0];
   if(key==='start')roomRuleDraft.holes=Math.min(roomRuleDraft.holes,19-roomRuleDraft.start);
   if(key==='course')roomRuleDraft.tee=Math.min(roomRuleDraft.tee,roomRuleDraft.course==='course01'?4:3);
   for(const update of refresh)update();}
  refresh.push(show);control.adjust=adjust;show();
 }
 const refresh=[],numbers=(start,count,format=String)=>Array.from({length:count},(_,i)=>[start+i,format(start+i)]);
 choice(course,'Course','course',()=>courseIds.map((id,i)=>[id,names[i]]));
 choice(course,'Starting hole','start',()=>numbers(1,18));choice(course,'Round length','holes',()=>numbers(1,19-roomRuleDraft.start,n=>n+' '+(n===1?'hole':'holes')));
 choice(rules,'Tee','tee',()=>numbers(0,roomRuleDraft.course==='course01'?5:4,n=>'Tee '+(n+1)));
 choice(rules,'Pin','pin',()=>numbers(0,4,n=>'Pin '+(n+1)));
 choice(course,'Wind','wind',()=>Object.entries(windStrengths));
 choice(rules,'Special Shots','specialShots',()=>[[true,'On'],[false,'Off']]);
 if(m.participants.length===2)choice(rules,'Format','format',()=>[['stroke','Stroke play'],['match','Match play']]);
 roomAction(rules,'Apply rules',()=>{if(sendRoom('rules',{rules:roomRuleDraft}))go('lobby');});footer();
};
views.lobby=()=>{
 const m=online.state;header('Room lobby',online.id||'Online Multiplayer');
 if(!m){note(online.message||'Connecting…');footer();return;}
 const wrap=roomColumns(),members=roomPanel(wrap,'Players'),config=roomPanel(wrap,'Room');
 const cards=el('div','','roomMembers');members.append(cards);
 m.participants.forEach((person,i)=>{
  if(!person)return;
  const card=el('div','','roomMember'),pic=new Image();pic.src=portrait(m.golfers[i]);pic.alt=roster[m.golfers[i]]||'';
  card.append(pic,el('strong',person.name),el('span','P'+(i+1)+(i===m.host?' · Host':'')),el('small',person.withdrawn?'Withdrawn':m.online[i]?'Connected':'Reconnecting'));cards.append(card);
 });
 if(m.phase==='lobby')roomAction(members,'Choose golfer',()=>go('roomGolfer'),roster[m.golfers[m.seat]]);
 const id=el('strong',m.id,'roomCode');config.append(id);
 const copy=roomAction(config,'Copy room name',async()=>{
  try{await navigator.clipboard.writeText(m.id);copy.firstElementChild.textContent='Copied';}
  catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(id);selection.removeAllRanges();selection.addRange(range);id.focus();}
 });
 const rule=m.rules;config.append(el('p',cname(rule.course)+' · '+rule.holes+' '+(rule.holes===1?'hole':'holes')+' · Tee '+(rule.tee+1)+' · Pin '+(rule.pin+1)+' · '+(windStrengths[rule.wind]||windText(rule.wind))+' · '+(rule.format==='match'?'Match play':'Stroke play')+' · Special Shots '+(rule.specialShots?'On':'Off'),'roomRulesSummary'));
 const host=m.host===m.seat;
 if(host&&m.phase==='lobby')roomAction(config,'Room rules',()=>{roomRuleDraft={...m.rules};go('roomRules');});
 if(m.phase==='lobby'&&m.online.filter(Boolean).length>=2){
  if(host){const start=roomAction(members,'Start Game',()=>sendRoom('start'));start.disabled=!online.connected;}
  else members.append(el('p','Waiting for the host to start.','detail'));
 }
 if(online.message)note(online.message);
 if(host)roomAction(config,'Close room',()=>go('closeRoom'));roomAction(config,'Leave room',()=>void leaveLobby());footer();
};
const networkLabel=el('output','','networkStatus');networkLabel.hidden=true;document.body.append(networkLabel);
online.addEventListener('ended',()=>{
 const wasPlaying=launchedRoom!==null;
 launchedRoom=preparedRoom=null;loadedSent=waitingRoomIntro=false;networkLabel.hidden=true;
 if(wasPlaying){api.leave();stopCourseAudio();menuMusic(true);}
 go('online');
});
function roomLoaded(){
 const m=online.state;if(!online.connected||!m?.round||preparedRoom!==roomKey(m))return;
 if(m.phase==='loading'){
  if(!loadedSent&&!m.ready[m.seat])loadedSent=sendRoom('loaded',{version:m.version,assetVersion:roomAssets});
  shell.loadingProgress('Waiting for players · '+m.ready.filter(Boolean).length+' / '+m.golfers.length);
 }else if(waitingRoomIntro&&['playing','results'].includes(m.phase)){waitingRoomIntro=false;go('intro');}
}
online.addEventListener('change',()=>{
 const m=online.state;
 if(!online.connected)loadedSent=false;
 if(online.id&&m?.round&&(launchedRoom||['online','lobby','roomGolfer','roomRules','closeRoom'].includes(state))&&launchedRoom!==roomKey(m)){
  launchedRoom=roomKey(m);preparedRoom=null;loadedSent=waitingRoomIntro=false;
  Object.assign(setup,{...m.rules,players:[...m.golfers],bags:[...m.golfers],totalCount:m.golfers.length,humanCount:m.golfers.length,cpuCount:0,cpuSeats:m.golfers.map(()=>false)});
  void launch();return;
 }
 if(state==='result'&&m?.phase==='results')go('result',focus);
 else if(state==='lobby'||state==='online'&&online.id)go('lobby',focus);
 else if(state==='online')go('online',focus);
 else if(['roomGolfer','roomRules','closeRoom'].includes(state)&&(!m||m.phase!=='lobby'||state!=='roomGolfer'&&m.host!==m.seat))go('lobby');
 if(m?.round){roomLoaded();const actor=m.participants[m.round.active];
  networkLabel.textContent=online.message||(m.phase==='results'?'Round complete':m.phase==='loading'?'Loading':m.round.active===m.seat?'Your turn':'Watching '+(actor?.name||roster[m.golfers[m.round.active]]));
 }
 networkLabel.hidden=!m?.round||m.phase==='loading';
});
views.assignment=()=>{header('Controllers');note('Player 1 and Player 2');const info=el('p','','detail');info.id='assignmentInfo';page.append(info);button('Choose golfers',beginCharacters);button('Controller centre',()=>openCentre('assignment'));footer();};
export const roster={mario:'Mario',luigi:'Luigi',wario:'Wario',waluigi:'Waluigi',peach:'Peach',daisy:'Daisy',yoshi:'Yoshi',koopa:'Bowser',koopa_jr:'Bowser Jr.',teresa:'Boo',donkey:'Donkey Kong',rosetta:'Rosalina',pauline:'Pauline',kinopio:'Toad',kinopico:'Toadette',nokonoko:'Koopa Troopa',heyho:'Shy Guy',hakkun:'Ninji',hanachan:'Wiggler',soba:'King Bob-omb',udon:"Chargin' Chuck"};
const portrait=id=>'/shell/'+id+'.png';
const ids=Object.keys(roster);
let cursors=[0,1],locked=[false,false];
function beginCharacters(){cursors=setup.players.map(id=>Math.max(0,ids.indexOf(id)));locked=setup.players.map((_,i)=>i>=setup.humanCount);slot=Math.max(0,locked.findIndex(value=>!value));go('characters',cursors[slot]);}
function reconcileCpuGolfers(){
 const used=new Set(setup.players.slice(0,setup.humanCount));
 for(let i=setup.humanCount;i<setup.players.length;i++){
  if(used.has(setup.players[i])){
   const replacement=[...defaultGolferOrder,...ids].find(id=>!used.has(id));
   setup.players[i]=replacement;setup.bags[i]=replacement;cursors[i]=Math.max(0,ids.indexOf(replacement));
  }
  used.add(setup.players[i]);
 }
}
function updateSelection(){
 root.dataset.participants=String(cursors.length);
 root.dataset.preview=cursors.map(n=>ids[n]).join(',');
 const grid=page.querySelector('.rosterGrid');
 for(const [i,btn] of [...grid.children].entries())btn.dataset.players=cursors.map((v,k)=>v===i?(k>=setup.humanCount?'CPU':'P'+(k+1)):'').filter(Boolean).join(' ');
 for(const [i,panel] of [...page.querySelectorAll('.selectionPane')].entries()){
  const id=ids[cursors[i]];
  panel.querySelector('h2').textContent=roster[id];
  panel.querySelector('small').textContent=i>=setup.humanCount?'CPU · '+setup.cpuSkill:'P'+(i+1)+(locked[i]?'   Ready':'   Selecting');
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
 if(i<setup.humanCount&&setup.players.some((id,seat)=>seat!==i&&seat<setup.humanCount&&locked[seat]&&id===ids[index])){eventSound('cancel');return;}
 cursors[i]=index;locked[i]=true;const id=ids[index];setup.players[i]=id;setup.bags[i]=id;
 reconcileCpuGolfers();
 selectionVoice(id);
 if(locked.every(Boolean)){setup.bags=[...setup.players];slot=0;advancedRules=false;go('courses');return;}
 slot=locked.findIndex(value=>!value);updateSelection();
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
  ruleChoice('Wind','Wind','wind',Object.keys(windStrengths),v=>windStrengths[v]);
  ruleChoice('Special Shots','Special Shots','specialShots',[true,false],v=>v?'On':'Off');
  if(setup.players.length===2)ruleChoice('Format','Format','format',['stroke','match'],v=>v==='stroke'?'Stroke play':'Match play');
 }
 const options=button(advancedRules?'Round rules':'More rules',()=>{advancedRules=!advancedRules;go('rules');});
 const tee=button('Tee off',()=>confirm());tee.setAttribute('aria-label','Tee off');tee.firstChild.textContent='Ⓐ  Tee off';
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
 const windLabel=windText(roundData.wind,setup.headerUnit,roundData.windSpeed).replace(/^Wind:\s*/,'');
 const elevationUnit=setup.headerUnit==='yd'?'ft':'m';
 const elevationSign=roundData.elevation>0?'+':roundData.elevation<0?'−':'';
 callout.append(portrait,el('span',windArrow+windLabel+'   ·   Elevation '+elevationSign+formatGolfDistance(Math.abs(roundData.elevation),elevationUnit)));page.append(callout);
 button('Skip flyover',()=>api.skip());
 // Reconnect to the same already-viewed round at its current lie.
 if(online.id&&sessionStorage.getItem('golf.viewed')===roomKey(online.state))
  requestAnimationFrame(()=>{if(state==='intro')api.skip();});
};
views.pause=()=>{header('Paused',cname(setup.course));button('Resume',back);for(const [name,id] of [['Scorecard','scorecard'],['Controls','controls'],['Audio & display','settings']])button(name,()=>{origin='pause';go(id);});for(const name of (online.id?['Return to main menu']:['Restart round','Return to main menu']))button(name,()=>{confirmAction=name;go('confirm');});button('Rules of Play',()=>go('pauseRules'));if(!online.id)for(const name of ['Change golfers','Change course'])button(name,()=>{confirmAction=name;go('confirm');});footer();};
views.pauseRules=()=>{header('Rules of Play','');note('Get the ball into the hole using as few strokes as\npossible. The standard, traditional style of golf.');footer();};
views.clubInfo=()=>{
 const holder=el('div','','clubInfoPanel');
 holder.setAttribute('role','dialog');holder.setAttribute('aria-modal','true');holder.setAttribute('aria-label',clubInfo.name+' Club Info');
 const summary=el('p',clubInfo.rows.map(row=>row.join(' ')).join(', '),'clubInfoDescription');
 const current=el('output',clubInfo.rows[clubInfo.selected].join(' '),'clubInfoDescription');
 const close=el('button','Close Club Info','clubInfoDismiss'),change=el('button','Change Distance','clubInfoChange');
 close.onclick=back;
 change.onclick=()=>{
  clubInfo.selected=api.changeClubType();
  current.textContent=clubInfo.rows[clubInfo.selected].join(' ');eventSound('cursor');
 };
 holder.append(summary,current,close,change);page.append(holder);clubInfoPanel(holder,clubInfo,change);
};
views.confirm=()=>{header(confirmAction+'?');note('Current round progress will be lost.');button('Keep playing',()=>go('pause'));button('Confirm',()=>{if(confirmAction==='Restart round')launch();else if(confirmAction==='Change golfers'||confirmAction==='Change course'){api.leave();stopCourseAudio();menuMusic(true);if(confirmAction==='Change golfers')beginCharacters();else go('courses');}else leave();});};
async function leave(){
 if(online.id){try{await leaveSeat();}catch(error){showError(error);return;}launchedRoom=preparedRoom=null;networkLabel.hidden=true;}
 api.leave();stopCourseAudio();menuMusic(true);go('main');
}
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
   displayed=(displayed+1)%setup.players.length;
   choosePlayer(displayed);other.querySelector('span').textContent='View '+roster[setup.players[(displayed+1)%setup.players.length]];
  });
  other.dataset.scorePlayer='true';
 }
}
views.scorecard=()=>{header('Scorecard');scores();footer();};
views.controls=()=>{
 header('Controls');button('Controller centre',()=>openCentre('controls'));
 const pads=samplePads(),p=pads.find(p=>p.index===ownerIndex(owner,pads)),mapping=p?profile(p.raw).buttons:{};
 for(const logical of Object.keys(commands).map(Number))note((p?buttonName(p.raw,buttonIndex(p.raw,logical)):'Button '+(mapping[logical]??logical))+'   '+commands[logical]);
 note('At power lock, tap Confirm twice for topspin. Tap Back once for backspin or twice for super backspin.');
 note('Aim within each lit gauge section to shape that part of the flight. With full energy, press Special Shot (L) to ready your golfer’s special.');
 note('Hold Back (B) during flight to fast-forward.');
 note('Touch: drag the course to aim and tap a club to select it. Tap the minimap for Top View or hold it for Range Finder. Tap the course to return.');
 note('Y changes the wedge shot or putt range at address. On other clubs, and during wedge power, Y cycles spin. Press A once to lock the selection.');
 note('Press up or down on the D-pad or left stick to change clubs. X opens Top View, R opens Range Finder, and ZL / ZR zoom.');footer();
};
views.settings=()=>{header('Settings');button('Controller centre',()=>openCentre('settings'));for(const name of ['music','effects','ambience']){const i=buttons().length;const current=Number(localStorage.getItem('boofio.volume.'+name)??.75);button(titleCase(name),()=>{setVolume(name,(Math.round(current*4)+1)%5/4);go('settings',i);},Math.round(current*100)+'%');}button('Terrain filtering',()=>{
 const current=localStorage.getItem('golf.terrain.filter');
 localStorage.setItem('golf.terrain.filter',current==='maximum'?'balanced':'maximum');
 dispatchEvent(new Event('golf-terrain-filter'));go('settings',buttons().findIndex(b=>b.textContent.includes('Terrain filtering')));
},localStorage.getItem('golf.terrain.filter')==='maximum'?'Device maximum':'Up to 4×');button('Toggle fullscreen',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});});footer();};
views.result=()=>{
 const m=online.state;
 header(roundData.final?'Round complete':'Hole '+roundData.hole+' complete',cname(setup.course));scores();
 if(online.id&&m){
  if(m.endReason)note(m.endReason);
  const present=m.participants.flatMap((p,i)=>p.withdrawn?[]:[i]),votes=present.filter(i=>m.rematch[i]).length;
  if(!m.rematch[m.seat]&&!m.participants[m.seat].withdrawn)button('Rematch',()=>sendRoom('rematch'));
  if(votes)note(votes+' / '+present.length+' players chose Rematch.');
  if(m.seat===m.host&&votes===present.length&&present.filter(i=>m.online[i]).length>=2)button('Start Game',()=>sendRoom('start'));
 }else if(!roundData.final)button('Next hole',()=>launch(true));
 else button('Rematch',()=>launch());
 button('Main menu',leave);const detail=page.querySelector('[data-score-player]');if(detail)page.append(detail);
};
views.error=()=>{header('Hole unavailable');note(roundData.message);button('Choose course',()=>{api.leave();go('courses');});};
export const shell={
 clubInfo(data,player){clubInfo=data;owner=player;awaitRelease=true;go('clubInfo');},
 loadingProgress(message){if(state==='loading'){const status=page.querySelector('.loadingStatus');if(status)status.textContent=message;}},get state(){return state;},attach(a){api=a;ready();},intro(data){roundData=data;if(online.id&&online.state?.round){preparedRoom=roomKey(online.state);waitingRoomIntro=true;roomLoaded();}else go('intro');},play(){if(online.id&&online.state?.round)sessionStorage.setItem('golf.viewed',roomKey(online.state));go('play');},pause(player){owner=setup.cpuSeats?.[player]?Math.max(0,setup.cpuSeats.findIndex(cpu=>!cpu)):player;go('pause');},result(data){roundData=data;owner=0;go('result');},error(message){roundData={message};go('error');}};
let centreOrigin='settings',device=0,binding=null,awaitRelease=false;
function openCentre(from){centreOrigin=from;device=rawPads()[0]?.index??0;go('padCentre');}
function configButton(text,fn,value=''){const i=buttons().length;return button(text,()=>{fn();go('padCentre',i);},value);}
views.padCentre=()=>{
 header('Controller centre','Browser controller settings');
 const connected=rawPads(),pad=connected.find(p=>p.index===device)??connected[0];
 button('Controller',()=>{device=connected[(connected.indexOf(pad)+1)%connected.length]?.index??0;go('padCentre');},pad?.id|| (pad?'Generic controller':'Waiting for connection'));
 configButton('Play mode',()=>{const modes=['auto','shared','dual'];setMode(modes[(modes.indexOf(mode())+1)%3]);},mode());
 configButton('Touchscreen controller',()=>cycleTouchPreference('mode'),titleCase(touchPreferences.mode));
 configButton('Touch opacity',()=>cycleTouchPreference('opacity'),touchPreferences.opacity+'%');
 configButton('Touch size',()=>cycleTouchPreference('size'),touchPreferences.size+'%');
 if(pad){
  const cfg=profile(pad);device=pad.index;
  const slot=assigned.findIndex(a=>a?.index===pad.index);
  configButton('Player assignment',()=>assign(pad.index,(slot+1)%assigned.length),slot>=0?'P'+(slot+1):'Unassigned');
  configButton('Dead zone',()=>{cfg.deadzone=cfg.deadzone>=.5?.05:Math.min(.5,Math.round((cfg.deadzone+.05)*100)/100);saveProfile();},Math.round(cfg.deadzone*100)+'%');
  configButton('Calibrate neutral',()=>{cfg.centres=Array.from(pad.axes);saveProfile();},'Release sticks');
  for(const [group,labels] of [['axes',['Horizontal axis','Vertical axis']],['rightAxes',['Right-stick horizontal axis','Right-stick vertical axis']]]){
   const values=cfg[group]??(group==='rightAxes'?[2,3]:[0,1]);
   const inversion=group==='rightAxes'?(cfg.rightInvert??[false,false]):(cfg.invert??[false,false]);
   for(const [axis,label] of labels.entries()){
    configButton(label,()=>{const current=cfg[group]??(group==='rightAxes'?[2,3]:[0,1]);current[axis]=(current[axis]+1)%Math.max(1,pad.axes.length);cfg[group]=current;saveProfile();},String(values[axis]));
    configButton(label+' direction',()=>{const key=group==='rightAxes'?'rightInvert':'invert';cfg[key]??=[false,false];cfg[key][axis]=!cfg[key][axis];saveProfile();},inversion[axis]?'Reversed':'Normal');
   }
  }
  configButton('Vibration',()=>{cfg.rumble=!cfg.rumble;saveProfile();if(cfg.rumble)vibrate(pad);},(pad.vibrationActuator||pad.hapticActuators?.length)?cfg.rumble?'On':'Off':'Unavailable');
  for(const [logical,name] of Object.entries(commands)){
   const b=button(name,()=>{binding={id:pad.id,index:pad.index,logical:Number(logical),armed:false};b.lastChild.textContent='Release, then press a button';},buttonName(pad,buttonIndex(pad,logical)));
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
 if(state==='play'&&!online.id&&priorConnected.some(i=>!indices.includes(i) && assigned.some(a=>a?.index===i)))api.safePause();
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
   if(binding.armed && key>=0){const cfg=profile(raw),logical=binding.logical,old=buttonIndex(raw,logical);
    const other=Object.keys(commands).map(Number).find(i=>i!==logical&&buttonIndex(raw,i)===key);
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
 const wanted=ownerIndex(state==='equipment'?slot:paused||state==='clubInfo'?owner:0,pads);
 for(const k of last.keys())if(!indices.includes(k)){last.delete(k);repeats.delete(k);}
 const frameState=state;
 for(const p of pads){
  const previous=last.get(p.index),down=p.buttons.map(b=>b.pressed);last.set(p.index,down);
  if(!previous||root.hidden||page.inert||state!==frameState)continue;
  const edge=i=>down[i]&&!previous[i];
  const claimedSeat=assigned.findIndex(a=>a?.index===p.index);
  if(state==='setup'&&edge(0)&&claimedSeat>=0&&!claimedSeats.has(claimedSeat)){claimSetupPad(p.raw);continue;}
  const picking=state==='characters',who=independent()?assigned.findIndex(a=>a?.index===p.index):slot;
  if(picking?(who<0||who>=setup.humanCount||locked[who]||(!independent()&&p.index!==ownerIndex(0,pads))):p.index!==wanted)continue;
  if(state==='opening')continue;
  if(state==='title'){
   if(!down[0])titleReleased=true;
   if(titleReleased && edge(0))buttons()[0]?.click();
   continue;
  }
  if(state==='clubInfo'){
   if(edge(9))api.safePause();
   else if(edge(1)||edge(8))back();
   else if(edge(2))page.querySelector('.clubInfoChange').click();
   else if(edge(0))buttons()[focus]?.click();
   continue;
  }
  if(edge(1)||edge(8)||edge(9)){if(picking && locked[who]){locked[who]=false;slot=who;updateSelection();}else back();continue;}
  if(edge(0)){if(picking){eventSound('confirm');confirmGolfer(who);}else if(state==='rules'&&buttons()[focus]?.adjust){page.querySelector('[data-guide=tee]').click();}else buttons()[focus]?.click();continue;}
  const row=picking?3:1,d=down[12]||p.axes[1]<0?-row:down[13]||p.axes[1]>0?row:down[14]||p.axes[0]<0?-1:down[15]||p.axes[0]>0?1:0;
  const prev=repeats.get(p.index);
  if(d && (d!==prev?.d||t>=prev.at)){
   if(picking && !locked[who]){cursors[who]=(cursors[who]+d+ids.length)%ids.length;updateSelection();}
   else if(['rules','setup','roomRules'].includes(state)&&buttons()[focus]?.adjust&&(down[14]||down[15]||p.axes[0]))buttons()[focus].adjust(Math.sign(d));
   else if(!picking)select(focus+d);
   eventSound('cursor');repeats.set(p.index,{d,at:t+(d===prev?.d?150:350)});
  }else if(!d)repeats.delete(p.index);
 }
 requestAnimationFrame(input);
}
if(production){
 const safePause=()=>{if(state==='play'&&!online.id)api?.safePause();};
 addEventListener('blur',safePause);document.addEventListener('visibilitychange',()=>{if(document.hidden)safePause();});
 addEventListener('gamepaddisconnected',e=>{if(assigned.some(a=>a?.index===e.gamepad.index))safePause();});
 go('opening');requestAnimationFrame(input);
 addEventListener('keydown',e=>{
  if(state!=='clubInfo'||!['KeyV','Minus','NumpadSubtract','Equal','NumpadAdd'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(e.code==='KeyV')page.querySelector('.clubInfoChange').click();
  else if(e.code==='Equal'||e.code==='NumpadAdd')api.safePause();
  else back();
 },true);
 addEventListener('keydown',e=>{if(root.hidden||e.target instanceof HTMLInputElement)return;if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Escape','Enter',' '].includes(e.key)||['KeyZ','KeyX'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat||page.inert)return;if(e.key==='Escape'||e.code==='KeyX')back();else if(e.key==='Enter'||e.key===' '||e.code==='KeyZ'){if(state==='rules'&&buttons()[focus]?.adjust){page.querySelector('[data-guide=tee]').click();}else if(state==='characters'&&buttons()[focus]?.className!=='back')confirmGolfer(slot);else buttons()[focus]?.click();}else if(state==='characters'){
 const delta={ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1}[e.key];cursors[slot]=(cursors[slot]+delta+ids.length)%ids.length;select(cursors[slot]);updateSelection();
 }else if(['rules','setup','roomRules'].includes(state)&&buttons()[focus]?.adjust&&['ArrowLeft','ArrowRight'].includes(e.key)){eventSound('cursor');buttons()[focus].adjust(e.key==='ArrowLeft'?-1:1);}
 else select(focus+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1));}},true);
}
