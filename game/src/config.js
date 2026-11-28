// Turkey Run: every tuning number, stage and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Distances are metres; one metre is 4 scrolled pixels.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels the world scrolls for one metre of distance. */
export const PX_PER_METRE = 4;

export const TURKEY = {
  x: 280,
  width: 62,
  height: 66,
  duckHeight: 36,
  jumpSpeed: 980,
  gravity: 2800,
  /** Seconds of mercy after a stumble, during which the turkey flashes and cannot be hit. */
  invulnerable: 1.5,
};

export const FARMER = {
  /** Gap in pixels behind the turkey when the run starts. */
  startGap: 180,
  /** The widest the gap ever grows: a clean run cannot outrun the farmer for good,
   *  and the farmer always stays on screen (the turkey is at x 280, the farmer is
   *  58 wide, so a gap of 200 puts him at x 22). */
  maxGap: 200,
  /** Pixels the farmer gains on every stumble. */
  stumbleGain: 70,
  /** Pixels the farmer loses for every corn the turkey eats. */
  cornLoss: 6,
  /** Pixels the farmer loses per clean second of running. */
  cleanLossPerSecond: 2,
  width: 58,
  height: 96,
};

export const LIVES = 3;

/** The three stages of the escape: farmyard, barn, kitchen. Each names its distance in
 *  metres, its scroll speed and the hazards it introduces. */
export const STAGES = [
  {
    name: 'Farmyard',
    from: 0,
    to: 600,
    speed: 400,
    sky: ['#f7c873', '#f2a65a'],
    hazards: ['fence', 'hay'],
  },
  {
    name: 'Barn',
    from: 600,
    to: 1400,
    speed: 500,
    sky: ['#e8896b', '#8f5a72'],
    hazards: ['fence', 'hay', 'branch'],
  },
  {
    name: 'Kitchen',
    from: 1400,
    to: 2200,
    speed: 600,
    sky: ['#2c2a4a', '#1a1830'],
    hazards: ['fence', 'hay', 'branch', 'knife', 'oven'],
  },
];

/** The finish line, in metres: crossing it is the escape. */
export const FINISH_METRES = 2200;

export const HAZARD = {
  fence: { width: 26, height: 58, clear: 'jump' },
  hay: { width: 56, height: 52, clear: 'jump' },
  branch: { width: 46, height: 34, hangs: true, clear: 'duck' },
  knife: { width: 34, height: 12, falls: true, clear: 'jump' },
  oven: { width: 110, height: 74, clear: 'jump' },
};

export const PICKUP = {
  corn: { size: 26, points: 10 },
  feather: { size: 22, points: 50 },
};

export const SCORE = {
  /** Points per 10 metres of distance. */
  perTenMetres: 1,
  stageBonus: 200,
  escapeBonus: 500,
};

/** Spawn pacing: seconds of travel between one hazard's arrival and the next, so
 *  the turkey always lands from one jump before the next hazard needs one. */
export const SPAWN = {
  minGapSeconds: 1.15,
  maxGapSeconds: 1.7,
  /** A corn line appears this often, in seconds of running. */
  cornEverySeconds: 2.2,
  /** A golden feather appears this often, in seconds of running. */
  featherEverySeconds: 11,
};

export const PALETTE = {
  backdrop: '#2b1d12',
  ground: '#7a5230',
  groundDark: '#5d3d22',
  path: '#c89b62',
  grass: '#7fae4e',
  grassDark: '#5d8a38',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3f24',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#8f4a1f'],
  turkeyHead: '#e8e4da',
  turkeyBeak: '#e8821e',
  turkeyWattle: '#e5534b',
  turkeyLeg: '#e8821e',
  farmerHat: '#d9b23c',
  farmerShirt: '#b8452e',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#e8b98a',
  farmerBeard: '#f2ede4',
  fence: '#8a6a42',
  hay: '#e0b64f',
  hayDark: '#b98f2e',
  branch: '#4a7a3a',
  leaf: '#5d9a45',
  knifeBlade: '#d7dde6',
  knifeHandle: '#7a4a26',
  oven: '#2e2a28',
  ovenGlow: '#ff7a2e',
  corn: '#f2c94c',
  cornHusk: '#5d9a45',
  feather: '#ffd94d',
  panel: '#241a10',
  panelEdge: '#d9a45b',
  text: '#fdf6e3',
  muted: '#d8c49a',
  danger: '#ff5a3c',
  hudBar: '#3a2a18',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
