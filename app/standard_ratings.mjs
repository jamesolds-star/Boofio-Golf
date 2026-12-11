// Standard Club Set. Source seconds in the local All Characters & Special Moves recording.
// Yardage is the displayed rating. No shot-speed coefficient has been recovered.
const filmedRatings={
  mario:{seconds:1,yards:220,speed:9,control:6,spin:3},
  luigi:{seconds:3,yards:211,speed:9,control:7,spin:3},
  wario:{seconds:5,yards:223,speed:6,control:6,spin:2},
  daisy:{seconds:7,yards:218,speed:9,control:7,spin:3},
  peach:{seconds:10,yards:209,speed:8,control:8,spin:3},
  waluigi:{seconds:12,yards:213,speed:8,control:7,spin:3},
  yoshi:{seconds:14,yards:213,speed:10,control:7,spin:3},
  koopa:{seconds:16,yards:228,speed:6,control:6,spin:2},
  koopa_jr:{seconds:19,yards:215,speed:8,control:7,spin:3},
  rosetta:{seconds:21,yards:223,speed:8,control:6,spin:2},
  donkey:{seconds:23,yards:225,speed:6,control:6,spin:2},
  teresa:{seconds:26,yards:210,speed:6,control:7,spin:3},
  pauline:{seconds:28,yards:210,speed:8,control:8,spin:3},
  kinopio:{seconds:31,yards:208,speed:9,control:8,spin:3},
  udon:{seconds:34,yards:224,speed:6,control:6,spin:1},
  soba:{seconds:38,yards:230,speed:3,control:5,spin:1},
};

// The five additions agree across published normal-set transcriptions.
// research/roster-ratings.md records their provenance separately from the filmed panels.
export const standardRatings={...filmedRatings,
  kinopico:{yards:206,speed:9,control:9,spin:2},
  hakkun:{yards:210,speed:10,control:6,spin:3},
  nokonoko:{yards:212,speed:8,control:7,spin:3},
  hanachan:{yards:226,speed:4,control:6,spin:2},
  heyho:{yards:212,speed:4,control:7,spin:3}
};
export const currentRatings=3;
const shotRatings=version=>version===1?filmedRatings:standardRatings;

// v4 club codes, standard power ratios (0xb08598) and loft entries (0x9387c8).
export const standardClubs={
  driver:['D',1,12],wood3:['3W',.941,14.3],wood5:['5W',.902,16.38],
  wood7:['7W',.863,19.13],wood9:['9W',.824,22],
  hybrid3:['3H',.849,18.3],hybrid4:['4H',.810,18.58],hybrid5:['5H',.771,18.5],hybrid6:['6H',.732,18.6],
  iron3:['3I',.844,20.24],iron4:['4I',.800,20.3],iron5:['5I',.756,20.36],iron6:['6I',.712,21.32],
  iron:['7I',.668,22.95],iron8:['8I',.615,25.45],iron9:['9I',.556,29.15],
  pitch:['PW',.493,34.52],approach:['AW',.424,36.27],wedge:['SW',.361,43.38],putter:['P',0,0]
};
// The v4 standard set lookup at 0x1b5130 reads 13 club IDs per golfer
// from 0xb0860c. All sets share the putter and differ only in slots 4–7.
const bagPatterns=[
  ['hybrid3','hybrid4','hybrid5','iron6'],['wood7','hybrid4','hybrid5','iron6'],
  ['hybrid3','hybrid4','iron5','iron6'],['wood7','wood9','hybrid5','hybrid6'],
  ['wood7','hybrid4','hybrid5','hybrid6'],['hybrid3','iron4','iron5','iron6'],
  ['iron3','iron4','iron5','iron6']
].map(middle=>Object.freeze(['driver','wood3','wood5',...middle,'iron','iron8','iron9','pitch','approach','wedge','putter']));
const bagPattern={
  mario:0,luigi:1,wario:2,waluigi:1,peach:3,daisy:2,yoshi:4,koopa:2,koopa_jr:4,teresa:0,
  donkey:5,rosetta:0,pauline:1,kinopio:3,udon:6,soba:2,kinopico:3,nokonoko:4,hakkun:4,hanachan:5,heyho:1
};
export const standardBag=golfer=>bagPatterns[bagPattern[golfer]]??bagPatterns[0];
// The preserved simulator initializes the common ball fields with these
// existing clubs. The production launch solver then installs the selected
// club's own velocity and keeps its identity throughout flight and replay.
export const additionalClubBases={wood7:'wood5',wood9:'wood5',hybrid6:'hybrid5',iron3:'iron6',iron4:'iron6',iron5:'iron6'};
export const supportsHalfShot=club=>club==='pitch'||club==='approach'||club==='wedge';
export function standardClubRange(golfer,club,halfShot=false){
  const yards=standardRatings[golfer]?.yards??standardRatings.mario.yards;
  const modeScale=halfShot && supportsHalfShot(club) ? .5 : 1;
  return yards*.9144*(standardClubs[club==='utility'?'hybrid3':club]?.[1]??0)*modeScale;
}

// v4 0x31b400 chooses the club and initial shot type when a ball is
// addressed. Distance is to the aim target in three dimensions. Native
// green/green-edge and bunker correspond to runtime lie codes 1/4 and 19.
export function addressClub(golfer,distance,lie,onTee=false){
  if(!onTee && (lie===1 || lie===4))return {club:'putter',halfShot:false};
  const halfShot=distance<.9*standardClubRange(golfer,'wedge',true);
  if(halfShot || lie===19 && !onTee)return {club:'wedge',halfShot};
  const bag=standardBag(golfer);
  for(let i=bag.length-2;i>=0;i--){
    if(standardClubRange(golfer,bag[i])>distance)return {club:bag[i],halfShot:false};
  }
  // Out of reach, 0x31b8f8 maximizes nominal range × mean lie power^1.5.
  // The native driver has a five-point off-tee penalty (0x2befc4).
  // Evaluating all 27 lies and four control groups gives these two outcomes.
  return {club:onTee || lie===0?'driver':'wood3',halfShot:false};
}

// Normal button shots share their standard and half-shot loft. The v4
// calculation at 0x1b4d20 interpolates the authored club entry (0x9387c8)
// using the first club in the standard bag, the driver.
export function standardClubAngle(golfer,club){
  const driverTerm=-.0005726145464*standardClubRange(golfer,'driver');
  return Math.PI/8+driverTerm+(standardClubs[club][2]-12)/33*(17.5*Math.PI/180-driverTerm);
}

// Names and effect classes follow the original character roster. The renderer
// and fixed-step simulation implement the supported parts of each effect.
export const specialShots={
  mario:['Super Star Strike','strike'],luigi:['Ice Flower Freeze','ice'],
  wario:['Lightning Blast','lightning'],waluigi:['Slim Stinger','stinger'],
  peach:['Spiral Stinger','stinger'],daisy:['Blossom Strike','strike'],
  yoshi:['Eggschanger','egg'],koopa:['Meteor Strike','strike'],
  koopa_jr:['Smokeball','smoke'],teresa:['Mischief Twister','haunt'],
  donkey:['Burly Strike','strike'],rosetta:['Shooting Star','star'],
  pauline:['Songbird Stinger','stinger'],kinopio:['Super Toad Strike','strike'],
  udon:['Scrimmage Stinger','stinger'],soba:['Bob-ombs Away','bomb'],
  kinopico:['Super Pickax Stinger','stinger'],nokonoko:['Shell Skipper','skipper'],
  hakkun:['Hop Skipper','skipper'],hanachan:['Angry Strike','fruit'],heyho:['Spin Strike','strike']
};
export function shapeSections(golfer,power,version=currentRatings){
  // The standard bag has one shaping interval. The left stick sets one to
  // three arrowheads within it. Old recordings used the golfer's stat bars.
  if(version>=3)return 1;
  const bars=shotRatings(version)[golfer]?.spin??1;
  return Math.max(1,Math.ceil(power*bars-1e-8));
}

// A provisional mapping from displayed control to the width of the automatic
// impact shift. Never consume a second random sample to draw the meter.
export function controlScale(golfer,version=currentRatings){
  const bars=shotRatings(version)[golfer]?.control;
  return bars===undefined?1:1+(7-bars)*.1;
}

// Relative driver carry estimate only. The source panel supplies yardages,
// while the terrain and simulation continue to use provisional world units.
export function driverRangeRatio(golfer,version=currentRatings){
  return (shotRatings(version)[golfer]?.yards??standardRatings.mario.yards)/standardRatings.mario.yards;
}
