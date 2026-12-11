import {samplePads,ownerIndex} from './pad_profiles.mjs';
// Navigation uses the calibrated threshold as a switch. Shot shaping needs
// the full continuous range from the edge of that same dead zone to the rim.
function shapingAxis(value,deadzone){
  if(!value || deadzone>=1)return 0;
  return Math.sign(value)*(Math.abs(value)-deadzone)/(1-deadzone);
}
// Logical positions after applying the physical controller's saved profile.
// Touch buttons use these same actions directly on their press edges.
export function gameplayButton(actions,index){
  switch(index){
    case 0: actions.shot(); break;
    case 1: actions.back?.(); break;
    case 2: actions.shotType?.(); break;
    case 3: actions.plan?.(); break;
    case 4: actions.special?.(); break;
    case 5: actions.finder?.(); break;
    case 6: actions.zoom?.(-1); break;
    case 7: actions.zoom?.(1); break;
  }
}
export function gameplayStick(actions,x,y,now,repeat,horizontal=Math.sign(x),vertical=Math.sign(y)){
  if(actions.steer?.(x,y))return;
  if(horizontal && now>=repeat.aim){actions.aim(horizontal);repeat.aim=now+75;}
  if(vertical && now>=repeat.club){actions.loft?.(vertical);repeat.club=now+240;}
}
// A single connected pad can be passed between players. With two, retain player slots.
export function controllerInput(observePhysical) {
  const previous = new Map();
  const repeat={aim:0,club:0};
  return function poll(active, menu, now, actions) {
    const pads=samplePads();
    if(observePhysical)observePhysical(pads,now);
    document.body.classList.toggle('controller-active',pads.length>0);
    for (const index of previous.keys()) if (!pads.some(p=>p.index===index)) previous.delete(index);
    const owner = ownerIndex(active,pads);
    for (const pad of pads) {
      const prior=previous.get(pad.index),last=prior?.id===pad.id?prior.down:null, down = pad.buttons.map(b=>b.pressed);
      previous.set(pad.index,{down,id:pad.id});
      if(actions?.pauseOnly){
        if(last && down[9] && !last[9])actions.pauseOnly(pad.index);
        continue;
      }
      if (!actions || !last || pad.index !== owner) continue;
      const edge = i => down[i] && !last[i];
      if (edge(9)) { actions.menu(); continue; }
      if (edge(8)) {if(menu)actions.menu();else actions.clubInfo?.();continue;}
      if (menu) {
        if(edge(1)){actions.menu();continue;}
        const items = ['scenes','hole','p1','p2','mode','load','advanceHole','replay','resume','next'].map(id=>document.getElementById(id))
          .filter(el=>el && !el.disabled && el.getClientRects().length);
        let pos = items.indexOf(document.activeElement);
        if (edge(12) || edge(13)) pos = (Math.max(0,pos)+items.length+(edge(12)?-1:1))%items.length;
        const el = items[Math.max(0,pos)];
        if (!el) continue;
        if (down.some((v,i)=>v && !last[i])) el.focus();
        if (el.tagName==='SELECT' && (edge(14)||edge(15))) {
          el.selectedIndex=(el.selectedIndex+el.length+(edge(14)?-1:1))%el.length;
          el.dispatchEvent(new Event('change'));
        }
        if (edge(0)) {
          if (el.tagName==='BUTTON') el.click();
          else items[(Math.max(0,pos)+1)%items.length]?.focus();
        }
        continue;
      }
      // B is both the native backspin input and the flight fast-forward hold.
      actions.held?.(down[1]);
      for(const i of [1,6,7,0,2,3,4,5])if(edge(i))gameplayButton(actions,i);
      actions.rightStick?.(shapingAxis(pad.rightAxes?.[0]||0,pad.deadzone),
                           shapingAxis(pad.rightAxes?.[1]||0,pad.deadzone),now);
      const direction = down[14] || pad.axes[0]<0 ? -1 : down[15] || pad.axes[0]>0 ? 1 : 0;
      const vertical = down[12] || pad.axes[1]<0 ? 1 : down[13] || pad.axes[1]>0 ? -1 : 0;
      gameplayStick(actions,down[14]?-1:down[15]?1:shapingAxis(pad.axes[0],pad.deadzone),
        down[12]?1:down[13]?-1:-shapingAxis(pad.axes[1],pad.deadzone),now,repeat,direction,vertical);
    }
  };
}
