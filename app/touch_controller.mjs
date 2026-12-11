import {gameplayButton,gameplayStick} from './controller.mjs';

const key='superrush.touch.v1';
const choices={mode:['auto','on','off'],opacity:[10,20,30,40,50,60,70,80],size:[85,100,115]};
export const touchPreferences={mode:'auto',opacity:50,size:100};
try{
  const saved=JSON.parse(globalThis.localStorage?.getItem(key)||'{}');
  for(const [name,values] of Object.entries(choices)){
    if(values.includes(saved?.[name]))touchPreferences[name]=saved[name];
  }
}catch{}
export function cycleTouchPreference(name){
  const values=choices[name];
  touchPreferences[name]=values[(values.indexOf(touchPreferences[name])+1)%values.length];
  try{localStorage.setItem(key,JSON.stringify(touchPreferences));}catch{}
  dispatchEvent(new Event('golf-touch-preferences'));
}

// Geometry and colours are transcribed from the owner's shot-view and overhead-view SVGs.
// Coordinates belong to the presented game frame. Each control owns its own hit surface.
const faces=[
  ['y',62.9,82.1,2,'Shot type'],['x',73.7,81.8,3,'Top view'],
  ['b',85.7,68.4,1,'Backspin'],['a',85.5,85.3,0,'Swing']
];
const ns='http://www.w3.org/2000/svg';
function shape(parent,name,attrs){
  const node=document.createElementNS(ns,name);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  parent.append(node);
  return node;
}
function label(svg,text,x,y,size,weight,color){
  shape(svg,'text',{x,y,'font-family':'system-ui,sans-serif','font-size':size,'font-weight':weight,
    'text-anchor':'middle','dominant-baseline':'central',fill:color}).textContent=text;
}
export function createTouchController(container,context,actions){
  const root=document.createElement('div');
  root.id='touchController';root.hidden=true;root.setAttribute('role','group');
  root.setAttribute('aria-label','Touchscreen controller');container.append(root);
  const coarse=matchMedia('(any-pointer: coarse)');
  let touched=false,physicalAt=-Infinity,shown='',turn=null,stickPointer=null;
  const pointers=new Map(),controls=[],stick=[0,0],repeat={aim:0,club:0};
  function keyButton(group,name,caption,x,y,w,h,index){
    const button=document.createElement('button');
    button.type='button';button.tabIndex=-1;button.dataset.control=name;
    button.setAttribute('aria-label',caption);
    for(const [key,value] of Object.entries({x:x+'%',y:y+'%',w,h}))button.style.setProperty('--touch-'+key,value);
    button.hidden=button.disabled=true;root.append(button);
    const control={button,group,index};controls.push(control);
    return control;
  }
  function addStick(group,x,y,h,r,fill){
    const c=keyButton(group,'stick','Left analogue stick',x,y,h,h);
    const svg=shape(c.button,'svg',{viewBox:'0 0 200 200','aria-hidden':'true'});
    shape(svg,'circle',{cx:100,cy:100,r:100,fill:'#bfc1bf'});
    c.thumb=shape(svg,'circle',{cx:100,cy:100,r,fill});
    c.travel=100-r;
  }
  addStick('shot',9.8,76.5,'31cqh',80/133.77*100,'#929692');
  for(const [name,x,y,index,caption] of faces){
    const c=keyButton('shot',name,name.toUpperCase()+' · '+caption,x,y,'16cqh','16cqh',index);
    const svg=shape(c.button,'svg',{viewBox:'0 0 138.08 138.08','aria-hidden':'true'});
    shape(svg,'circle',{cx:69.04,cy:69.04,r:69.04,fill:'#bfc1bf'});
    label(svg,name.toUpperCase(),69.04,69.04,74,400,'#171717');
  }
  addStick('overhead',14.9,75.7,'36cqh',39/74.7*100,'#dedfde');
  const back=keyButton('overhead','back','Back to shot view',6,50.8,'13cqh','13cqh',1);
  const backSvg=shape(back.button,'svg',{viewBox:'17.34 183.82 54 54','aria-hidden':'true'});
  shape(backSvg,'circle',{cx:44.34,cy:210.82,r:27,fill:'#898c89'});
  shape(backSvg,'path',{d:'M48 200 L37 211 L48 222',fill:'none',stroke:'#fff','stroke-width':4,
    'stroke-linecap':'round','stroke-linejoin':'round'});
  for(const [name,x,y,index] of [['r2',80.9,70.8,7],['l2',81.1,90.1,6]]){
    const c=keyButton('overhead',name,name.toUpperCase()+' · Zoom '+(index===7?'in':'out'),x,y,'13cqw','12.29cqh',index);
    const svg=shape(c.button,'svg',{viewBox:'0 0 96 51','aria-hidden':'true'});
    shape(svg,'rect',{width:96,height:51,rx:25.5,fill:'#999d99'});
    label(svg,name.toUpperCase(),48,25.5,27,600,'#fff');
  }
  function release(id){
    const c=pointers.get(id);
    if(!c)return;
    pointers.delete(id);delete c.button.dataset.down;
    if(id===stickPointer){
      stickPointer=null;stick[0]=stick[1]=0;repeat.aim=repeat.club=0;
      c.thumb.removeAttribute('transform');
    }
    if(c.button.hasPointerCapture(id))c.button.releasePointerCapture(id);
  }
  function reset(){for(const id of Array.from(pointers.keys()))release(id);}
  function update(now=performance.now()){
    const mode=touchPreferences.mode;
    const enabled=mode==='on'||mode==='auto' && (touched||navigator.maxTouchPoints>0||coarse.matches) && now-physicalAt>=4000;
    if(!enabled&&!shown)return '';
    const state=enabled&&!document.hidden?context():null;
    const view=state?.view||'',token=state?.turn;
    if(view!==shown||turn!==token){
      reset();shown=view;turn=token;root.hidden=!view;root.dataset.view=view;
      for(const c of controls)c.button.hidden=c.button.disabled=c.group!==view;
      if(view)document.body.classList.add('touchPlay');
    }
    return view;
  }
  function moveStick(c,e){
    const r=c.button.getBoundingClientRect(),radius=r.width/2;
    if(!radius)return;
    const dx=(e.clientX-r.left-radius)/radius,dy=(e.clientY-r.top-r.height/2)/radius;
    const length=Math.hypot(dx,dy),limit=Math.min(1,length);
    const x=length?dx/length:0,y=length?dy/length:0;
    const magnitude=Math.max(0,(limit-.16)/.84);
    stick[0]=x*magnitude;stick[1]=-y*magnitude;
    c.thumb.setAttribute('transform','translate('+x*limit*c.travel+' '+y*limit*c.travel+')');
  }
  for(const c of controls){
    const b=c.button;
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0||b.disabled||update()!==c.group||b.dataset.down)return;
      e.preventDefault();e.stopPropagation();
      b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,c);b.dataset.down='true';
      if(c.thumb){stickPointer=e.pointerId;moveStick(c,e);}
      else gameplayButton(actions,c.index);
      update();
    });
    b.addEventListener('pointermove',e=>{
      if(e.pointerId===stickPointer && pointers.get(e.pointerId)===c && update()===c.group)moveStick(c,e);
    });
    b.addEventListener('pointerup',e=>{if(pointers.has(e.pointerId)){e.preventDefault();release(e.pointerId);}});
    b.addEventListener('pointercancel',reset);
    b.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))reset();});
    b.addEventListener('contextmenu',e=>e.preventDefault());
  }
  function applyPreferences(){
    reset();root.style.setProperty('--touch-opacity',String(touchPreferences.opacity/100));
    root.style.setProperty('--touch-scale',String(touchPreferences.size/100));update();
  }
  window.addEventListener('golf-touch-preferences',applyPreferences);
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'){touched=true;physicalAt=-Infinity;update();}
  },true);
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{reset();update();});
  window.addEventListener('resize',reset);
  window.addEventListener('orientationchange',reset);
  coarse.addEventListener('change',()=>update());
  applyPreferences();
  return {
    update,reset,
    physical(pads,now){
      if(touchPreferences.mode!=='auto')return;
      if(!pads.length){physicalAt=-Infinity;return;}
      if(!touched&&!navigator.maxTouchPoints&&!coarse.matches)return;
      if(pads.some(p=>p.buttons.some(b=>b.pressed)||p.axes.some(Boolean)||p.rightAxes.some(Boolean))){
        physicalAt=now;update(now);
      }
    },
    poll(now){
      if(!update(now))return;
      if(stickPointer!==null)gameplayStick(actions,stick[0],stick[1],now,repeat);
      for(const c of pointers.values())if(c.index===1)actions.held?.(true);
    }
  };
}
