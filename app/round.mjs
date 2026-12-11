// Standard Golf reads the selected rule byte at game configuration +0xd02.
// The original wind generator runs once per hole (v4 text 0x5d5568).
export const windStrengths={light:'Light',normal:'Normal',strong:'Strong',veryStrong:'Very Strong'};
export const windPresets={head4:{mph:4,bearing:null},breeze2:{mph:2,bearing:198}};
const f=Math.fround;
export function sampleWind(strength,seed,hole,environment=0){
 let state=(seed^0xbc614e)>>>0;
 function sample(){
  state=(Math.imul(state,0x5d588b65)+1)>>>0;
  return (((state>>>16|state<<16)&0xffffff00)>>>0)/4294967296;
 }
 const first=sample();let base;
 if(strength==='strong'||strength==='veryStrong'){
  const paired=f(first+sample());
  base=strength==='strong'?f(f(4.4)+f(paired*f(.6))):f(f(5.2)+f(paired*f(1.4)));
 }else base=strength==='normal'?f(f(1.6)+f(first*f(2.8))):f(f(.6)+f(first*f(1.8)));
 const courseAngle=f(sample()*f(2*Math.PI)+f(-200*Math.PI/180));
 state=(state^Math.imul(hole,0x27834572))>>>0;
 const low=f(base*.5),span=f(f(base+1)-low);
 let speed=Math.min(f(9.4),f(low+span*sample()));
 if(environment===1||environment===3)speed=Math.min(f(9.4),f(speed+(environment===1?1.5:3)));
 if(speed<.5)speed=0;
 let radians=f(courseAngle+sample()*f(40*Math.PI/180));
 if(Math.abs(radians)>f(Math.PI))radians=f(radians-Math.sign(radians)*f(2*Math.PI));
 return {radians,speed,windX:speed*Math.sin(radians),windZ:speed*Math.cos(radians)};
}
// v4 0x5ddbf0 rounds the raw m/s reading first in either unit system.
export function windText(value,unit='yd',speed){
 if(speed===undefined){
  const legacy=windPresets[value];
  if(legacy)speed=legacy.mph*.44704;
  else if(Object.hasOwn(windStrengths,value))return windStrengths[value];
  else speed=Math.abs(Number(value));
 }
 const metres=Math.round(speed);
 if(!metres)return 'Calm';
 const prefix=Object.hasOwn(windPresets,value)||Object.hasOwn(windStrengths,value)?'Wind: ':'';
 return prefix+(unit==='m'?metres+' m/s':Math.round(f(metres*f(2.237)))+' mph');
}

// The native HUD rotates the up-pointing arrow from the wind vector into the
// player's current shot axis. Keep the displayed direction tied to the same
// vector that drives flight, including course-relative presets.
export function windArrowAngle(vector,aim=0){
  const windX=Number(vector?.windX)||0,windZ=Number(vector?.windZ)||0;
  if(!windX&&!windZ)return null;
  return (Math.atan2(windX,windZ)-aim)*180/Math.PI;
}

export function matchStanding(scores, hole, lastHole=17) {
  let lead=0;
  for(const [a,b] of scores.values())lead+=Math.sign(b-a);
  const remaining=lastHole-hole;
  const finished=remaining===0 || Math.abs(lead)>remaining;
  const player='Player '+(lead>0?'1':'2');
  const margin=Math.abs(lead);
  const label=lead===0?'All square':finished&&remaining>0?player+' wins · '+margin+' & '+remaining:player+(finished?' wins · ':' · ')+margin+' up';
  return {lead,finished,label};
}

export function personalBest(storage, course, hole, strokes) {
  const key='boofio.progress.v1';
  try {
    const progress=JSON.parse(storage.getItem(key)||'{}');
    const id=course+'/'+(hole+1);
    progress[id]=Math.min(...strokes, Number(progress[id]) || Infinity);
    storage.setItem(key,JSON.stringify(progress));
    return 'Course record · '+progress[id]+' strokes · '+Object.keys(progress).length+' holes completed';
  } catch {return '';}
}
