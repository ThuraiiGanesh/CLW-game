import type { MissionId } from '../data/missions';
import { PALETTE } from './palette';
import { bakeMatrix, createCanvas } from './pixelArt';

export type Facing = 'down' | 'up' | 'left' | 'right';

export interface PlayerSprites {
  down: HTMLCanvasElement[];
  up: HTMLCanvasElement[];
  left: HTMLCanvasElement[];
  right: HTMLCanvasElement[];
  blinkDown: HTMLCanvasElement;
}

export interface NpcSpriteSet {
  idle: HTMLCanvasElement[];
  cleared: HTMLCanvasElement[];
  portrait: HTMLCanvasElement[];
  portraitCleared: HTMLCanvasElement;
}

const SKIN_LIGHT = '#F6C79F';
const SKIN_SHADE = '#DF9E72';
const SKIN_DARK = '#C6875D';
const SKIN_DEEP = '#A66A43';
const HAIR_DARK = '#262238';
const HAIR_HIGHLIGHT = '#4A436B';
const HAIR_BROWN = '#69402B';
const HAIR_BROWN_HI = '#915C3F';

// Player: CLW Student — 16x22 matrix (padded into 16x24 for bobbing headroom)
const PLAYER_COLORS: Record<string, string> = {
  o: PALETTE.ink,
  h: HAIR_DARK,
  H: HAIR_HIGHLIGHT,
  s: SKIN_LIGHT,
  d: SKIN_SHADE,
  e: '#1D2233',
  r: '#E87373',
  w: '#FFFFFF',
  b: PALETTE.cobalt,
  B: PALETTE.cobaltLight,
  D: PALETTE.cobaltDark,
  g: PALETTE.gold,
  p: '#2B334D',
  P: '#434E73',
  k: '#F0F3F8',
  a: '#D9383A',
};

const PLAYER_DOWN_BASE = [
  '.....oooooo.....',
  '....oHHHHhho....',
  '...oHHhhhhhho...',
  '...ohhhhhhhho...',
  '...ohsHHHHsho...',
  '...oshsssssho...',
  '...osewssweso...',
  '...orsdssdsor...',
  '....osssssso....',
  '.....ooaaoo.....',
  '...ooBBwwBBoo...',
  '..oBBDbggbDBBo..',
  '..oBBDbwwbDBBo..',
  '..osDbBBBBbDso..',
  '...oDDbbbbDDo...',
  '....oPPPPPPo....',
  '....oppDDppo....',
  '....oppooppo....',
  '....oppooppo....',
  '....oppooppo....',
  '....owwoowwo....',
  '.....oo..oo.....',
];

const PLAYER_DOWN_BLINK = [...PLAYER_DOWN_BASE];
PLAYER_DOWN_BLINK[6] = '...osooSSooso...'.replace(/S/g, 's');

const PLAYER_DOWN_STEP_L = [...PLAYER_DOWN_BASE];
PLAYER_DOWN_STEP_L[17] = '...ooppooppo....';
PLAYER_DOWN_STEP_L[18] = '...opoo.oppo....';
PLAYER_DOWN_STEP_L[19] = '...owwo.oppo....';
PLAYER_DOWN_STEP_L[20] = '....oo..owwo....';
PLAYER_DOWN_STEP_L[21] = '.........oo.....';

const PLAYER_DOWN_STEP_R = [...PLAYER_DOWN_BASE];
PLAYER_DOWN_STEP_R[17] = '....oppooppoo...';
PLAYER_DOWN_STEP_R[18] = '....oppo.oopo...';
PLAYER_DOWN_STEP_R[19] = '....oppo.owwo...';
PLAYER_DOWN_STEP_R[20] = '....owwo..oo....';
PLAYER_DOWN_STEP_R[21] = '.....oo.........';

const PLAYER_UP_BASE = [
  '.....oooooo.....',
  '....oHHHHhho....',
  '...oHHhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...ohdhhhhdho...',
  '....oohhhhoo....',
  '.....oooooo.....',
  '...ooBBBBBBoo...',
  '..oBBbbbbbbBBo..',
  '..oBBbggggbBBo..',
  '..osDbbbbbbDso..',
  '...oDDbbbbDDo...',
  '....oPPPPPPo....',
  '....oppDDppo....',
  '....oppooppo....',
  '....oppooppo....',
  '....oppooppo....',
  '....owwoowwo....',
  '.....oo..oo.....',
];

const PLAYER_UP_STEP_L = [...PLAYER_UP_BASE];
PLAYER_UP_STEP_L[18] = '...oppo.oppo....';
PLAYER_UP_STEP_L[19] = '...owwo.oppo....';
PLAYER_UP_STEP_L[20] = '....oo..owwo....';
PLAYER_UP_STEP_L[21] = '.........oo.....';

const PLAYER_UP_STEP_R = [...PLAYER_UP_BASE];
PLAYER_UP_STEP_R[18] = '....oppo.oppo...';
PLAYER_UP_STEP_R[19] = '....oppo.owwo...';
PLAYER_UP_STEP_R[20] = '....owwo..oo....';
PLAYER_UP_STEP_R[21] = '.....oo.........';

const PLAYER_SIDE_BASE = [
  '.....oooooo.....',
  '....oHHHHhho....',
  '...oHHhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhHHssho...',
  '...ohhhhssssso..',
  '...ohhhssweeso..',
  '...ohhhssrsso...',
  '....oossssso....',
  '.....ooaaao.....',
  '....oBBwwBBo....',
  '....oBbbgBBo....',
  '....oBbbwBDo....',
  '....oDBbsbDo....',
  '....oDDbbDDo....',
  '.....oPPPPo.....',
  '.....oppppo.....',
  '.....oppppo.....',
  '.....oppppo.....',
  '.....oppppo.....',
  '.....owwwwo.....',
  '......oooo......',
];

const PLAYER_SIDE_STEP_L = [...PLAYER_SIDE_BASE];
PLAYER_SIDE_STEP_L[17] = '....oppopppo....';
PLAYER_SIDE_STEP_L[18] = '...oppo..oppo...';
PLAYER_SIDE_STEP_L[19] = '...owwo..oppo...';
PLAYER_SIDE_STEP_L[20] = '....oo...owwo...';
PLAYER_SIDE_STEP_L[21] = '..........oo....';

const PLAYER_SIDE_STEP_R = [...PLAYER_SIDE_BASE];
PLAYER_SIDE_STEP_R[17] = '....oppopppo....';
PLAYER_SIDE_STEP_R[18] = '...oppo..oppo...';
PLAYER_SIDE_STEP_R[19] = '...oppo..owwo...';
PLAYER_SIDE_STEP_R[20] = '...owwo...oo....';
PLAYER_SIDE_STEP_R[21] = '....oo..........';

function buildNpcFrames(
  rows0: string[],
  rows1: string[],
  rowsCleared: string[],
  colors: Record<string, string>,
): NpcSpriteSet {
  const f0 = bakeMatrix(rows0, colors, { width: 16, height: 24, offsetY: 2 });
  const f1 = bakeMatrix(rows1, colors, { width: 16, height: 24, offsetY: 2 });
  const fc = bakeMatrix(rowsCleared, colors, { width: 16, height: 24, offsetY: 2 });

  const makePortrait = (src: HTMLCanvasElement, tintJade = false) => {
    const p = createCanvas(16, 16);
    const ctx = p.getContext('2d')!;
    if (tintJade) {
      ctx.fillStyle = '#D4F5E5';
      ctx.fillRect(0, 0, 16, 16);
    }
    ctx.drawImage(src, 0, 1, 16, 15, 0, 1, 16, 15);
    return p;
  };

  return {
    idle: [f0, f1],
    cleared: [fc, f0],
    portrait: [makePortrait(f0), makePortrait(f1)],
    portraitCleared: makePortrait(fc, true),
  };
}

function makeAllNpcs(): Record<MissionId, NpcSpriteSet> {
  // 1. Barista Mei — coral visor cap, cream apron, shaking boba cup
  const bobaColors: Record<string, string> = {
    o: PALETTE.ink,
    c: PALETTE.coral,
    C: PALETTE.coralLight,
    h: HAIR_BROWN,
    H: HAIR_BROWN_HI,
    s: SKIN_LIGHT,
    e: PALETTE.ink,
    w: '#FFFFFF',
    a: '#FAF3E3',
    d: '#D9CBB0',
    b: '#7A4B2A',
    t: '#EAB979',
    g: PALETTE.jadeLight,
    p: '#3D374A',
    k: PALETTE.coralDark,
  };
  const boba0 = [
    '....oooooooo....',
    '...oCCCCCCCCo...',
    '..oCCccccccCCo..',
    '..oohhhhhhhhoo..',
    '...ohsHsssHho...',
    '...osssssssso...',
    '...osewssweso...',
    '...osssddssso...',
    '....osssssso.oo.',
    '...ooaaaaaaaoow.',
    '..occwaaaawcotto',
    '..occwaaaawcobbo',
    '..osdaaaaaadsoo.',
    '...odaaaaaaao...',
    '....oaaaaaaao...',
    '....oppppppao...',
    '....oppooppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....okkoowwo....',
    '.....oo..oo.....',
  ];
  const boba1 = [...boba0];
  boba1[8] = '....osssssso....';
  boba1[9] = '...ooaaaaaaaaoo.';
  boba1[10] = '..occwaaaawcottw';
  boba1[11] = '..occwaaaawcobbw';
  const bobaClear = [...boba0];
  bobaClear[8] = '....osssssso.oo.';
  bobaClear[9] = '...ooaaaaaaaoow.';
  bobaClear[10] = '..occwaaaawcotto';

  // 2. Dev Kai — cyan hoodie, headphones, gesturing
  const arcadeColors: Record<string, string> = {
    o: PALETTE.ink,
    h: '#1E2A4A',
    H: '#3C548A',
    s: SKIN_LIGHT,
    e: PALETTE.ink,
    w: '#FFFFFF',
    c: PALETTE.cyan,
    C: PALETTE.cyanLight,
    d: PALETTE.cyanDark,
    y: PALETTE.gold,
    p: '#2E3548',
    g: PALETTE.jadeLight,
    r: '#E85D52',
  };
  const arcade0 = [
    '....oooooooo....',
    '...oHhhhhhhHo...',
    '..ohHhhhhhhHho..',
    '..oyhsssssshyo..',
    '..oyossssssoyo..',
    '...osewssweso...',
    '...osssddssso...',
    '....osssssso....',
    '...ooyyyyyyoo...',
    '..oCCccccccCCo..',
    '..oCCcdCCdcCCo..',
    '..oCCccccccCCo..',
    '..osdcCCCCcdso..',
    '...odccccccdo...',
    '....oddddddo....',
    '....oppppppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....orroorro....',
    '.....oo..oo.....',
  ];
  const arcade1 = [...arcade0];
  arcade1[11] = '.oCCccccccCCo...';
  arcade1[12] = '.osdcCCCCcdsso..';
  const arcadeClear = [...arcade0];
  arcadeClear[9] = '..oCCccccccCCo..';
  arcadeClear[12] = '..osdcCCCCcdso..';

  // 3. Promoter Vance — slick hair, dark shades, gold blazer, clipboard
  const esportsColors: Record<string, string> = {
    o: PALETTE.ink,
    h: '#2C2426',
    H: '#5C4A4E',
    s: SKIN_SHADE,
    d: SKIN_DARK,
    g: PALETTE.gold,
    G: PALETTE.goldLight,
    b: '#2A2F45',
    B: '#485075',
    w: '#FFFFFF',
    r: '#D9383A',
    c: '#B98C56',
    p: '#1F2433',
    j: PALETTE.jadeLight,
  };
  const esports0 = [
    '....oooooooo....',
    '...oHHHHHHHho...',
    '..oHHhhhhhhhho..',
    '...ohssssssho...',
    '...osooooooso...',
    '...osooooowso...',
    '...ossddddsso...',
    '....osssssso....',
    '...oobBwwBboo...',
    '..oBGbBrrBbGBo..',
    '..oBbbBwwBbbBo..',
    '..osbBBggBBbso..',
    '...obbBbbBbcc...',
    '....obBBBBbcwo..',
    '....oppppppcwo..',
    '....oppooppcoo..',
    '....oppooppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....owwoowwo....',
    '.....oo..oo.....',
  ];
  const esports1 = [...esports0];
  esports1[12] = '...obbBbbBbo.oo.';
  esports1[13] = '....obBBBBbcwwo.';
  const esportsClear = [...esports0];
  esportsClear[8] = '...oobBwwBboo...';

  // 4. SysAdmin Priya — glasses, teal polo, laptop, animated sweatdrop
  const serverColors: Record<string, string> = {
    o: PALETTE.ink,
    h: '#1E1B26',
    H: '#3F3752',
    s: SKIN_DARK,
    d: SKIN_DEEP,
    w: '#FFFFFF',
    t: '#1A8C82',
    T: '#35C2B2',
    D: '#115E58',
    g: '#8C9AB0',
    G: '#CAD4E3',
    q: '#4FC3F7',
    p: '#2A3347',
    j: PALETTE.jadeLight,
  };
  const server0 = [
    '....oooooooo....',
    '...ohHHHHHHho...',
    '..ohhHHHHhhhho..',
    '..ohossssssoho..',
    '..ohoowsswooho..',
    '..ohowosswowho..',
    '..ohossddsswho..',
    '..ooossssssooo..',
    '..q.ooTTTTToo...',
    '...oTTttttTTo...',
    '..oTDtwttwtDTo..',
    '..oTDttttttDTo..',
    '..osDGGGGGGDso..',
    '...oDggggggDo...',
    '....oDDDDDDo....',
    '....oppppppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....owwoowwo....',
    '.....oo..oo.....',
  ];
  const server1 = [...server0];
  server1[8] = '....ooTTTTToo...';
  server1[9] = '..qoTTttttTTo...';
  const serverClear = [...server0];
  serverClear[8] = '....ooTTTTToo...';
  serverClear[9] = '...oTTttttTTo...';

  // 5. LexiBot v2 — hovering white/cobalt AI robot with thruster & LED screen
  const aiColors: Record<string, string> = {
    o: PALETTE.ink,
    w: '#F2F6FC',
    s: '#C9D6E8',
    b: PALETTE.cobalt,
    B: PALETTE.cobaltLight,
    c: PALETTE.cyan,
    C: PALETTE.cyanLight,
    r: PALETTE.redBright,
    g: PALETTE.jadeLight,
    k: '#172133',
    y: PALETTE.gold,
  };
  const ai0 = [
    '.......oo.......',
    '......oCCo......',
    '.......oo.......',
    '...oooooooooo...',
    '..oBBBBBBBBBBoo.',
    '..oBkkkkkkkkkBo.',
    '..oBkrrkkrkkoBo.',
    '..oBkkkrkkkrkBo.',
    '..oBkkkrrkkoBo..',
    '..oBkkkkkkkkkBo.',
    '...ossssssssso..',
    '....ooBBBBoo....',
    '..ooBwwwwwwBoo..',
    '.oBBwswCCwswBBo.',
    '.oBBwswccwswBBo.',
    '..osowsssswoso..',
    '...oosBBBBsoo...',
    '.....oBBBBoo....',
    '......oCCo......',
    '.......cc.......',
    '................',
  ];
  const ai1 = [...ai0];
  ai1[1] = '......oYYo......'.replace(/Y/g, 'y');
  ai1[18] = '......oCCo......';
  ai1[19] = '.....oCCCCo.....';
  const aiClear = [
    '.......oo.......',
    '......oCCo......',
    '.......oo.......',
    '...oooooooooo...',
    '..oBBBBBBBBBBoo.',
    '..oBkkkkkkkkkBo.',
    '..oBkggkkkggkBo.',
    '..oBgkkgkgkkgBo.',
    '..oBkkkkkkkkkBo.',
    '..oBkkggggkkkBo.',
    '...ossssssssso..',
    '....ooBBBBoo....',
    '..ooBwwwwwwBoo..',
    '.oBBwswggwswBBo.',
    '.oBBwswggwswBBo.',
    '..osowsssswoso..',
    '...oosBBBBsoo...',
    '.....oBBBBoo....',
    '......oCCo......',
    '.....oCCCCo.....',
    '................',
  ];

  // 6. Prof. Tan — smart navy blazer, silver hair accent, glowing tablet
  const hqColors: Record<string, string> = {
    o: PALETTE.ink,
    h: '#353B4F',
    H: '#7A85A3',
    s: SKIN_LIGHT,
    d: SKIN_SHADE,
    w: '#FFFFFF',
    n: '#18335E',
    N: '#2D599C',
    g: PALETTE.gold,
    c: PALETTE.cyan,
    C: PALETTE.cyanLight,
    p: '#262C3B',
    r: '#C94444',
    j: PALETTE.jadeLight,
  };
  const hq0 = [
    '....oooooooo....',
    '...oHHhhhhHHo...',
    '..oHHhhhhhhHHo..',
    '..ohHssssssHho..',
    '...oswossowso...',
    '...osewssweso...',
    '...osssddssso...',
    '....osssssso....',
    '...ooNNwwNNoo...',
    '..oNNnNrrNnNNo..',
    '..oNNnNwwNnNNo..',
    '..osNnNggNnNso..',
    '...onNnNNnCCCo..',
    '....oNNNNnCcCo..',
    '....opppppooCo..',
    '....oppooppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....oppooppo....',
    '....owwoowwo....',
    '.....oo..oo.....',
  ];
  const hq1 = [...hq0];
  hq1[12] = '...onNnNNncCCo..';
  hq1[13] = '....oNNNNnccCo..';
  const hqClear = [...hq0];
  hqClear[8] = '...ooNNwwNNoo...';

  return {
    boba: buildNpcFrames(boba0, boba1, bobaClear, bobaColors),
    arcade: buildNpcFrames(arcade0, arcade1, arcadeClear, arcadeColors),
    esports: buildNpcFrames(esports0, esports1, esportsClear, esportsColors),
    server: buildNpcFrames(server0, server1, serverClear, serverColors),
    ai: buildNpcFrames(ai0, ai1, aiClear, aiColors),
    hq: buildNpcFrames(hq0, hq1, hqClear, hqColors),
  };
}

function makeQuestMarker(): { alert: HTMLCanvasElement[]; done: HTMLCanvasElement } {
  const alertColors: Record<string, string> = {
    o: PALETTE.ink,
    g: PALETTE.gold,
    G: PALETTE.goldLight,
    a: PALETTE.amber,
    r: PALETTE.red,
  };
  const base = [
    '..oooooooo..',
    '.oGGGGGGGGoo',
    'oGGgggggggao',
    'oGggooorggao',
    'oGggoorrggao',
    'oGggooorggao',
    'oGggooorggao',
    'oGggggggggao',
    'oGggooorggao',
    'oGggooorggao',
    'oGggggggggao',
    '.oaaaaaaaaao',
    '..ooo..ooo..',
    '....oooo....',
    '.....oo.....',
  ];
  const sheen = [...base];
  sheen[1] = '.oGGGGGGGGGg'.replace('g', 'o');
  sheen[2] = 'oGGGGgggggao';
  sheen[3] = 'oGGgooorggao';

  const doneColors: Record<string, string> = {
    o: PALETTE.ink,
    j: PALETTE.jade,
    J: PALETTE.jadeLight,
    d: PALETTE.jadeDark,
    w: '#FFFFFF',
  };
  const done = [
    '..oooooooo..',
    '.oJJJJJJJJo.',
    'oJJjjjjjjjjo',
    'oJjjjjjjjwwo',
    'oJjjjjjwwjjo',
    'oJjwjjwwjjdo',
    'oJjwwwwjjjdo',
    'oJjjwwjjjjdo',
    'oJjjjjjjjddo',
    '.oddddddddo.',
    '..oooooooo..',
  ];

  return {
    alert: [bakeMatrix(base, alertColors), bakeMatrix(sheen, alertColors)],
    done: bakeMatrix(done, doneColors),
  };
}

function makeTrophyFrames(): HTMLCanvasElement[] {
  const colors: Record<string, string> = {
    o: PALETTE.ink,
    g: PALETTE.gold,
    G: PALETTE.goldLight,
    d: PALETTE.goldDark,
    w: '#FFFFFF',
    b: PALETTE.cobalt,
    B: PALETTE.cobaltLight,
  };
  const base = [
    '....oooooooooooo....',
    '..oooGGGGggggddooo..',
    '.oGooGGggggggddooGo.',
    '.oGooGGggggggddooGo.',
    '.oGooGGwwggggddooGo.',
    '..oooGGggggggddooo..',
    '...ooGGGGggggddoo...',
    '....ooGGggggddoo....',
    '.....ooGGggddoo.....',
    '......ooGggdoo......',
    '.......ooGGoo.......',
    '.......oGggdo.......',
    '......ooGggdoo......',
    '.....oBBBBBBBBo.....',
    '....oBbbbbbbbbBo....',
    '....oBbbGGGGbbBo....',
    '....oBbbbbbbbbBo....',
    '...oooooooooooooo...',
  ];
  const glint1 = [...base];
  glint1[3] = '.oGooGwwwggggddooGo.';
  glint1[4] = '.oGooGGwwggggddooGo.';
  glint1[5] = '..oooGGggwwggddooo..';
  const glint2 = [...base];
  glint2[2] = '.oGooGGggggwwddooGo.';
  glint2[6] = '...ooGGGGggwwddoo...';
  return [bakeMatrix(base, colors), bakeMatrix(glint1, colors), bakeMatrix(glint2, colors)];
}

export interface SpriteBank {
  player: PlayerSprites;
  npcs: Record<MissionId, NpcSpriteSet>;
  questAlert: HTMLCanvasElement[];
  questDone: HTMLCanvasElement;
  trophy: HTMLCanvasElement[];
}

let cachedBank: SpriteBank | null = null;

export function getSpriteBank(): SpriteBank {
  if (cachedBank) return cachedBank;

  const pDown0 = bakeMatrix(PLAYER_DOWN_BASE, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pDown1 = bakeMatrix(PLAYER_DOWN_STEP_L, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pDown2 = bakeMatrix(PLAYER_DOWN_STEP_R, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pBlink = bakeMatrix(PLAYER_DOWN_BLINK, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });

  const pUp0 = bakeMatrix(PLAYER_UP_BASE, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pUp1 = bakeMatrix(PLAYER_UP_STEP_L, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pUp2 = bakeMatrix(PLAYER_UP_STEP_R, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });

  const pRight0 = bakeMatrix(PLAYER_SIDE_BASE, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pRight1 = bakeMatrix(PLAYER_SIDE_STEP_L, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });
  const pRight2 = bakeMatrix(PLAYER_SIDE_STEP_R, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2 });

  const pLeft0 = bakeMatrix(PLAYER_SIDE_BASE, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2, flipX: true });
  const pLeft1 = bakeMatrix(PLAYER_SIDE_STEP_L, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2, flipX: true });
  const pLeft2 = bakeMatrix(PLAYER_SIDE_STEP_R, PLAYER_COLORS, { width: 16, height: 24, offsetY: 2, flipX: true });

  const markers = makeQuestMarker();

  cachedBank = {
    player: {
      down: [pDown0, pDown1, pDown0, pDown2],
      up: [pUp0, pUp1, pUp0, pUp2],
      right: [pRight0, pRight1, pRight0, pRight2],
      left: [pLeft0, pLeft1, pLeft0, pLeft2],
      blinkDown: pBlink,
    },
    npcs: makeAllNpcs(),
    questAlert: markers.alert,
    questDone: markers.done,
    trophy: makeTrophyFrames(),
  };

  return cachedBank;
}

export function drawNpcPortrait(
  canvas: HTMLCanvasElement,
  id: MissionId,
  cleared: boolean,
  frame: number,
): void {
  const bank = getSpriteBank();
  const npc = bank.npcs[id];
  const src = cleared ? npc.portraitCleared : npc.portrait[frame % npc.portrait.length];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = cleared ? '#D4F5E5' : PALETTE.parchment;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
}

export function drawTrophyFrame(canvas: HTMLCanvasElement, frame: number): void {
  const bank = getSpriteBank();
  const src = bank.trophy[frame % bank.trophy.length];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(src, 2, 4, canvas.width - 4, canvas.height - 8);
}
