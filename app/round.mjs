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
