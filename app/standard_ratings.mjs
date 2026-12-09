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
export const currentRatings=2;
const shotRatings=version=>version===1?filmedRatings:standardRatings;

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
