/**
 * Curated sunlit Singapore campus 16-bit palette.
 * Every outline uses deep ink (#1A1E2E) rather than harsh #000000 for cohesive warmth.
 */
export const PALETTE = {
  ink: '#1A1E2E',
  inkSoft: '#343D56',
  white: '#FFFFFF',
  cream: '#FAF6EC',
  parchment: '#EFE5D0',
  parchmentDark: '#D8C9AA',

  // Foliage & ground
  grassBase: '#5FB16A',
  grassLight: '#7AC977',
  grassDark: '#479455',
  grassDeep: '#316E42',
  treeLight: '#6AC472',
  treeMid: '#3C9352',
  treeDark: '#23633A',
  bark: '#7B4F32',
  barkDark: '#52321E',

  // Paving & street
  plazaLight: '#EFE5D2',
  plazaMid: '#E2D4BA',
  plazaEdge: '#C7B697',
  sidewalk: '#D6D9DE',
  sidewalkLight: '#E8EAEE',
  sidewalkShadow: '#A7B0BF',
  asphalt: '#4A5268',
  asphaltDark: '#3A4154',
  asphaltStripe: '#F6F1E3',

  // Water
  waterDeep: '#2C7DC9',
  waterMid: '#4CA2EA',
  waterFoam: '#DDF3FF',

  // NP / CLW brand & accents
  cobalt: '#1E5AA8',
  cobaltLight: '#3C85DE',
  cobaltDark: '#123A70',
  amber: '#F4A623',
  gold: '#FFD166',
  goldLight: '#FFF0AD',
  goldDark: '#C47B10',
  red: '#D9383A',
  redBright: '#FF6163',
  redDark: '#8F1E20',
  jade: '#1F9D68',
  jadeLight: '#56D89B',
  jadeDark: '#126441',
  coral: '#E85D52',
  coralLight: '#FF8C80',
  coralDark: '#B33B32',
  cyan: '#1CC6E3',
  cyanLight: '#9CF1FF',
  cyanDark: '#0D7891',
  purple: '#6B4EAE',
  purpleLight: '#9B7CE0',
  wood: '#A97142',
  woodDark: '#6E4526',
  woodLight: '#C99562',
  metal: '#8A96AA',
  metalLight: '#BDC7D6',
  metalDark: '#566175',
} as const;
