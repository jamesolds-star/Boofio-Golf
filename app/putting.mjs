// On a level native green, speed 8 and rolling deceleration .8 give a 40-unit
// stopping distance. The reference short-putt gauge expresses distance linearly.
export const puttRange=distance=>distance<=10 ? 10 : 40;
export const puttPower=(fraction,range)=>Math.sqrt(Math.max(0,Math.min(1,fraction))*range/40);
export const puttFraction=(power,range)=>Math.min(1,power*power*40/range);
