import {puttSetting} from './putting.mjs';
import {specialShots,shapeSections,currentRatings,standardBag,additionalClubBases,supportsHalfShot} from './standard_ratings.mjs';
// A transport-neutral contract for settled positions and owner-issued shot commands.
const legacyAssets='super-rush-4.0.0/terrain-physics-v2';
const fieldsVersion='super-rush-4.0.0/traditional-fields-v4';
const rosterVersion='super-rush-4.0.0/standard-roster-v5';
const fruitVersion='super-rush-4.0.0/fruit-flight-v6';
const rangeVersion='super-rush-4.0.0/putt-range-v7';
export const greenVersion='super-rush-4.0.0/green-putt-v8';
export const wedgeVersion='super-rush-4.0.0/wedge-range-v9';
export const standardBagVersion='super-rush-4.0.0/standard-bags-v10';
export const assetVersion='super-rush-4.0.0/lie-launch-v11';
export const usesStandardBag=version=>version===assetVersion || version===standardBagVersion;
export const usesWedgeRange=version=>usesStandardBag(version) || version===wedgeVersion;
const hasRatings=state=>[assetVersion,standardBagVersion,wedgeVersion,greenVersion,rangeVersion,fruitVersion,rosterVersion].includes(state.assetVersion);
// Rated rooms saved before the field was persisted used the v2 section map.
export const roundRatings=state=>state.ratingVersion??2;
export const schemaVersion=2;

export function snapshot({course,hole,tee,pin=0,cup,honour,active,sequence,seed,weather,format,firstHole,lastHole,players,golfers,bags,scores,phase,ratingVersion=currentRatings,specialRules=false,energy=[0,0],zones=[]}){
  return {
    version:schemaVersion,assetVersion,ratingVersion,course,hole,tee,pin,cup:{x:cup.x,z:cup.z},honour,active,sequence,
    seed:seed>>>0,weather:typeof weather==='number'?{crosswind:weather}:{...weather},format,firstHole,lastHole,phase,
    specialRules,zones:zones.map(zone=>({...zone})),
    players:players.map((ball,seat)=>({seat,golfer:golfers[seat],energy:energy[seat],equipment:bags[seat],
      ball:{x:ball.x,y:ball.y,z:ball.z,...(ball.nextEffect?{nextEffect:ball.nextEffect}:{}),holed:ball.mode==='holed'},strokes:ball.strokes})),
    scores:Array.from(scores,([hole,strokes])=>({hole,strokes:[...strokes]}))
  };
}

export function shotCommand(state,input){
  return {version:state.version,assetVersion:state.assetVersion,course:state.course,hole:state.hole,tee:state.tee,pin:state.pin??0,sequence:state.sequence,
    player:state.active,equipment:state.players[state.active].equipment,seed:state.seed,
    ...(input.puttRange!=null?{puttRange:input.puttRange}:{}),
    ...(input.halfShot?{halfShot:true}:{}),
    club:input.club,aim:input.aim,power:input.power,spin:input.spin,shape:input.shape,loft:input.loft??0,
    ...(input.rated?{rated:true,...(hasRatings(state)?{ratingVersion:roundRatings(state)}:{})}:{}),...(input.sections?{sections:input.sections.map(v=>[...v])}:{}),...(input.special?{special:input.special}:{})};
}

// The future room assigns authenticated seats. Only the authority owns the seed,
// active seat, wind, club availability, physics, terrain and resulting score.
export function acceptsShot(state,command,seat,clubs){
  if(!command || !state || state.phase!=='ready' || command.version!==state.version || command.assetVersion!==state.assetVersion)return false;
  const legacy=state.version===1 && state.assetVersion===legacyAssets;
  if(legacy){
    if(command.rated!==undefined || command.sections!==undefined || command.special!==undefined)return false;
  }else if(state.version!==schemaVersion || ![fieldsVersion,rosterVersion,fruitVersion,rangeVersion,greenVersion,wedgeVersion,standardBagVersion,assetVersion].includes(state.assetVersion))return false;
  if(command.ratingVersion!==undefined && (!command.rated || !hasRatings(state) || ![1,2,currentRatings].includes(command.ratingVersion)))return false;
  if(command.rated && hasRatings(state) && command.ratingVersion!==roundRatings(state))return false;
  if(command.puttRange!==undefined && (![assetVersion,standardBagVersion,wedgeVersion,greenVersion,rangeVersion].includes(state.assetVersion) || command.club!=='putter' || !puttSetting(command.puttRange)))return false;
  if(command.halfShot!==undefined && (!usesWedgeRange(command.assetVersion) || command.halfShot!==true || !supportsHalfShot(command.club)))return false;
  const player=state.players[seat];
  if(usesStandardBag(state.assetVersion)){
    if(!standardBag(player?.golfer).includes(command.club))return false;
  }else if(Object.hasOwn(additionalClubBases,command.club))return false;
  if(command.rated!==undefined && command.rated!==true)return false;
  if(command.sections!==undefined && (!Array.isArray(command.sections) || command.special!==undefined || command.club==='putter' ||
      command.sections.length!==shapeSections(player?.golfer,command.power,command.ratingVersion??1) ||
      !command.sections.every(v=>Array.isArray(v) && v.length===2 && v.every(n=>Number.isFinite(n) && Math.abs(n)<=1))))return false;
  if(command.special!==undefined && (!state.specialRules || player?.energy!==100 || command.special!==player.golfer ||
      !Object.hasOwn(specialShots,command.special) || command.club==='putter'))return false;
  return !!player && !player.ball.holed && state.active===seat && command.player===seat &&
    command.course===state.course && command.hole===state.hole && (command.tee??0)===state.tee && (command.pin??0)===(state.pin??0) && command.sequence===state.sequence &&
    command.seed===state.seed && command.equipment===player.equipment && Object.hasOwn(clubs,command.club) &&
    Number.isFinite(command.aim) && Number.isFinite(command.power) && command.power>=.02 && command.power<=1 &&
    Number.isFinite(command.shape) && Math.abs(command.shape)<=1 && Number.isFinite(command.loft??0) && Math.abs(command.loft??0)<=1 && [-2,-1,0,1].includes(command.spin);
}
