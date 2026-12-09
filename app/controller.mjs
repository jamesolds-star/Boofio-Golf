import {samplePads,ownerIndex} from './pad_profiles.mjs';
// Navigation uses the calibrated threshold as a switch. Shot shaping needs
// the full continuous range from the edge of that same dead zone to the rim.
function shapingAxis(value,deadzone){
  if(!value || deadzone>=1)return 0;
  return Math.sign(value)*(Math.abs(value)-deadzone)/(1-deadzone);
}
// A single connected pad can be passed between players. With two, retain player slots.
export function controllerInput() {
  const previous = new Map();
  let nextAim = 0;
  return function poll(active, menu, now, actions) {
    const pads=samplePads();
    document.body.classList.toggle('controller-active',pads.length>0);
    for (const index of previous.keys()) if (!pads.some(p=>p.index===index)) previous.delete(index);
    const owner = ownerIndex(active,pads);
    for (const pad of pads) {
      const prior=previous.get(pad.index),last=prior?.id===pad.id?prior.down:null, down = pad.buttons.map(b=>b.pressed);
      previous.set(pad.index,{down,id:pad.id});
      if (!actions || !last || pad.index !== owner) continue;
      const edge = i => down[i] && !last[i];
      if (edge(9)) { actions.menu(); continue; }
      if (menu) {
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
      actions.held?.(down[0]);
      if (edge(1)) actions.back?.();
      if (edge(6)) actions.plan?.();
      if (edge(7)) actions.finder?.();
      if (edge(0)) actions.shot();
      if (edge(4)||edge(5)) actions.club(edge(4)?-1:1);
      if (edge(2)) actions.spin();
      if (edge(10)) actions.special?.();
      if (edge(3)) actions.grid();
      const direction = down[14] || pad.axes[0]<0 ? -1 : down[15] || pad.axes[0]>0 ? 1 : 0;
      const vertical = down[12] || pad.axes[1]<0 ? 1 : down[13] || pad.axes[1]>0 ? -1 : 0;
      if(actions.steer?.(down[14]?-1:down[15]?1:shapingAxis(pad.axes[0],pad.deadzone),
                         down[12]?1:down[13]?-1:-shapingAxis(pad.axes[1],pad.deadzone)))continue;
      if((direction || vertical) && now>=nextAim){
        if(direction)actions.aim(direction);
        if(vertical)actions.loft?.(vertical);
        nextAim=now+75;
      }
    }
  };
}
