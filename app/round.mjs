// The two-human Bonny pin-one recording gives the breeze bearing in course
// coordinates, measured from +Z towards +X. The 4 mph preset is tee-relative.
export const windPresets={
  head4:{mph:4,label:'4 mph headwind'},
  breeze2:{mph:2,label:'2 mph breeze',bearing:198}
};

export function windText(value,unit='yd'){
  const preset=windPresets[value];
  if(preset)return 'Wind: '+preset.mph+' mph';
  if(!Number(value))return 'Calm';
  const speed=Math.abs(Number(value));
  return unit==='m'?Math.round(speed*3.6)+' km/h':Math.round(speed/.44704)+' mph';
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
