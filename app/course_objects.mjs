import * as T from 'three';
export function visibleCourseObjects(config, membership, state){
 const groups=config.groups.map(group=>{
  const layer=membership[group.resource];
  if(!layer)return group;
  return {...group,instances:group.instances.filter(p=>!layer[p.name] || layer[p.name]===state)};
 }).filter(group=>group.instances.length);
 return {...config,groups};
}

export function assembleCourseObjects(course,config,objects,axisOrder,radians){
 const groups=[];
 for(const group of config.groups){
  const key=group.key.split('/').at(-1);
  if(course==='course03' && key==='sambo_head_npc'){
   const heads=[],bodies=[];
   for(const instance of group.instances){
    const [count]=objects.parameters[instance.name];
    // The head placement is on the native ground. Mesh body bounds are ±0.28
    // before the authored per-instance scale. The visual and CBCOL stacks share centres.
    const height=.55*instance.scale[1];
    for(let level=0;level<count;level++)bodies.push({...instance,name:instance.name+'-body-'+level,
      position:[instance.position[0],instance.position[1]+height*(level+.5),instance.position[2]]});
    heads.push({...instance,position:[instance.position[0],instance.position[1]+height*(count+.5),instance.position[2]]});
   }
   groups.push({...group,instances:heads},{...group,key:group.key.replace('head','body'),resource:group.resource.replace('head','body'),models:[objects.bodyModel],instances:bodies});
  }else if(course==='course08' && key==='rengablock'){
   const blocks=[];
   for(const instance of group.instances){
    const [width,height,depth]=objects.parameters[instance.name];
    const rotation=new T.Euler(...instance.rotation_degrees.map(v=>v*(radians?1:Math.PI/180)),axisOrder);
    let index=0;
    for(let z=0;z<=depth;z++)for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
     const local=new T.Vector3(4*x*instance.scale[0],4*y*instance.scale[1],4*z*instance.scale[2]).applyEuler(rotation);
     local.add(new T.Vector3().fromArray(instance.position));
     const name=index===0?instance.name:instance.name+'_child_'+String(index-1).padStart(3,'0');
     if(!objects.parameters[name])throw Error('Missing native brick child '+name);
     blocks.push({...instance,name,position:local.toArray()});index++;
    }
   }
   groups.push({...group,instances:blocks});
  }else groups.push(group);
 }
 return {...config,groups,objects};
}
