let context, master;
const buses={}, tracks=new Map(), sounds=new Map(), armed=new Map();
const preference=name=>Number(localStorage.getItem('boofio.volume.'+name)??.75);
export function activateAudio(){
  if(!context){
    context=new AudioContext();
    master=context.createGain();master.connect(context.destination);
    for(const name of ['ambience','effects','music']){
      buses[name]=context.createGain();buses[name].gain.value=preference(name);buses[name].connect(master);
    }
    document.dispatchEvent(new CustomEvent('golf-audio',{detail:{master,context}}));
  }
  if(context.state!=='running')void context.resume();
}
export function setVolume(name,value){
  localStorage.setItem('boofio.volume.'+name,String(value));
  if(buses[name])buses[name].gain.value=value;
}
export function connectOpening(media){
  activateAudio();
  context.createMediaElementSource(media).connect(buses.music);
}
function stop(channel){
  const track=tracks.get(channel);
  tracks.delete(channel);
  track?.source?.stop();
}
function sample(name){
  if(!sounds.has(name))sounds.set(name,fetch('/audio/'+name+'.flac').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)));
  return sounds.get(name);
}
async function play(channel,name,level,loop){
  if(tracks.get(channel)?.name===name && loop)return;
  stop(channel);activateAudio();
  const track={name};tracks.set(channel,track);
  try{
    const buffer=await sample(name);
    if(tracks.get(channel)!==track)return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;source.loop=loop;gain.gain.value=level;
    source.connect(gain).connect(buses[channel]??buses.effects);track.source=source;source.start(context.currentTime+(name==='event-driver'?.130:0));
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }catch(e){sounds.delete(name);if(tracks.get(channel)===track)tracks.delete(channel);console.warn(e);}
}
export function menuMusic(active){if(active)void play('music','song_menu',.42,true);else stop('music');}
export function courseAmbience(){
  void play('ambience','env_wind',.12,true);
  for(const cue of ['driver','iron','wood','putt','cup','sand','rough','heavyrough','plan','clubchange','gauge','nice','shape','topspin','backspin','smoke','special'])sample('event-'+cue).catch(()=>sounds.delete('event-'+cue));
}
// Connect the next contact source during the swing. Only start() runs on impact.
export function prepareContact(name){
  if(!context || armed.has(name))return;
  const loading=sample('event-'+name).then(buffer=>{
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;gain.gain.value=name==='driver'?.30:.60;source.connect(gain).connect(buses.effects);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    return source;
  });
  armed.set(name,loading);
  loading.catch(()=>{if(armed.get(name)===loading)armed.delete(name);});
}
export function eventSound(name){
  const pending=armed.get(name);
  if(!pending){void play('effects','event-'+name,name==='driver'?.30:.60,false);return;}
  armed.delete(name);stop('effects');
  const track={name:'event-'+name};tracks.set('effects',track);
  pending.then(source=>{
    if(tracks.get('effects')!==track){source.onended();return;}
    track.source=source;source.start(context.currentTime+(name==='driver'?.130:0));
  }).catch(console.warn);
}

// Native character stream prefixes retained for the identified roster entries.
const selectVoices={mario:'mr',luigi:'lg',wario:'wr',waluigi:'wl',daisy:'dy',peach:'pc',yoshi:'ys',donkey:'dk',pauline:'pl',koopa_jr:'kj',nokonoko:'nk',rosetta:'rt',soba:'bk',udon:'bl',kinopio:'ki',kinopico:'kc',koopa:'kp',teresa:'tr',heyho:'hh',hakkun:'hk',hanachan:'hc'};
// Independent voices and ball cues may overlap the club contact on the effects bus.
export function shotCue(name,level=.50){
  if(!context)return;
  const expected=context;
  sample('event-'+name).then(buffer=>{
    if(context!==expected)return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;gain.gain.value=level;source.connect(gain).connect(buses.effects);
    source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
  }).catch(console.warn);
}
export function stopSpecialVoice(){stop('specialVoice');}
export function specialVoice(id,phase){
  const code=id==='hanachan'?'hca':selectVoices[id];
  if(code)void play('specialVoice','event-'+code+'-'+phase,.55,false);
}
export function selectionVoice(id){
 const code=selectVoices[id];
 if(code)void play('effects','sec'+code+'_select00',.65,false);
}
export function scoreTheme(delta){void play('music',delta<=-2?'song_eagle':delta===-1?'song_birdie':delta===0?'song_par':'song_bogey',.42,false);}
export function stopCourseAudio(){stop('ambience');stop('music');stopSpecialVoice();}
document.addEventListener('pointerdown',activateAudio,{once:true});
document.addEventListener('keydown',activateAudio,{once:true});
