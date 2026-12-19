// Visual label centers (and optional leader-line callout positions) for the
// 1000 x 650 US geographic map in statePaths.ts.
// Small Northeast and Mid-Atlantic states carry callout coordinates on the
// Atlantic side so labels remain legible without overlapping neighbors.
export interface StateLabelPos {
  x: number;
  y: number;
  /** Optional external label anchor when the state polygon is too narrow. */
  calloutX?: number;
  calloutY?: number;
  /** Hide EV line on very compact polygons. */
  compact?: boolean;
}

export const US_STATE_CENTERS: Record<string, StateLabelPos> = {
  AK: { x: 122, y: 506 },
  AL: { x: 660, y: 408 },
  AR: { x: 551, y: 370 },
  AZ: { x: 201, y: 364 },
  CA: { x: 84, y: 274 },
  CO: { x: 322, y: 271 },
  CT: { x: 859, y: 179, calloutX: 932, calloutY: 186, compact: true },
  DC: { x: 805, y: 249, calloutX: 932, calloutY: 286, compact: true },
  DE: { x: 830, y: 239, calloutX: 932, calloutY: 246, compact: true },
  FL: { x: 754, y: 494 },
  GA: { x: 719, y: 400 },
  HI: { x: 304, y: 556 },
  IA: { x: 526, y: 214 },
  ID: { x: 196, y: 138 },
  IL: { x: 592, y: 259 },
  IN: { x: 646, y: 255 },
  KS: { x: 444, y: 290 },
  KY: { x: 662, y: 298 },
  LA: { x: 556, y: 442 },
  MA: { x: 870, y: 158, calloutX: 932, calloutY: 146, compact: true },
  MD: { x: 808, y: 245, calloutX: 932, calloutY: 266, compact: true },
  ME: { x: 895, y: 88 },
  MI: { x: 656, y: 168 },
  MN: { x: 518, y: 122 },
  MO: { x: 545, y: 293 },
  MS: { x: 601, y: 412 },
  MT: { x: 281, y: 87 },
  NC: { x: 774, y: 326 },
  ND: { x: 419, y: 93 },
  NE: { x: 424, y: 223 },
  NH: { x: 869, y: 122, calloutX: 932, calloutY: 124, compact: true },
  NJ: { x: 836, y: 216, calloutX: 932, calloutY: 226, compact: true },
  NM: { x: 303, y: 370 },
  NV: { x: 140, y: 248 },
  NY: { x: 808, y: 154 },
  OH: { x: 702, y: 234 },
  OK: { x: 454, y: 356 },
  OR: { x: 105, y: 118 },
  PA: { x: 785, y: 209 },
  RI: { x: 878, y: 170, calloutX: 932, calloutY: 166, compact: true },
  SC: { x: 756, y: 376 },
  SD: { x: 417, y: 164 },
  TN: { x: 660, y: 338 },
  TX: { x: 412, y: 446 },
  UT: { x: 224, y: 248 },
  VA: { x: 774, y: 280 },
  VT: { x: 847, y: 124, calloutX: 932, calloutY: 104, compact: true },
  WA: { x: 125, y: 50 },
  WI: { x: 576, y: 154 },
  WV: { x: 749, y: 264 },
  WY: { x: 300, y: 181 },
};
