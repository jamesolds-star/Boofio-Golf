// Distances are nominal simulation ranges. The three grid periods are tied to
// the registered short putt and three same-lie Y cycles in imperial mode.
export const puttRanges = [
  { range: 10, spacing: .606, feet: 30, label: 'Short putt' },
  { range: 30, spacing: 2.02, feet: 100, label: 'Medium putt' },
  { range: 60, spacing: 4.04, feet: 200, label: 'Long putt' }
];

export const puttSetting = range => puttRanges.find(setting => setting.range === range);
export const puttRange = distance => puttRanges.find(setting => distance <= setting.range)?.range ?? 60;
export const nextPuttRange = range => puttRanges[(puttRanges.findIndex(setting => setting.range === range) + 1) % puttRanges.length].range;

// Keep the established short-range lock and legacy command powers. The long
// putter uses its own full-scale launch speed with the same rolling solver.
export const puttLaunchScale = range => Math.sqrt(Math.max(40, range) / 40);
export const puttPower = (fraction, range) => Math.sqrt(Math.max(0,Math.min(1,fraction))*range/Math.max(40,range));
export const puttFraction = (power, range) => Math.min(1,power*power*Math.max(40,range)/range);
