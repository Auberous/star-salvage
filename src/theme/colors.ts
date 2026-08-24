// Star Salvage — sci-fi neon palette
export const colors = {
  background: '#0B0F1A',
  backgroundAlt: '#111827',
  panel: '#151E2E',
  panelBorder: '#26374F',
  textPrimary: '#EAF2FF',
  textSecondary: '#8FA3C4',
  accent: '#38E1FF',
  accentWarm: '#FF9F43',
  success: '#4ADE80',
  danger: '#FF5D6C',
  gold: '#FFD166',

  // Tile kinds
  tileEnergy: '#38E1FF', // cyan
  tileRepairKit: '#4ADE80', // green
  tileDroneCore: '#B084F5', // violet
  tileWiring: '#FFD166', // amber
  tileCoolant: '#7DD3FC', // pale blue
  tilePlasmaVial: '#FF6FA5', // pink

  // Hazards
  hazardPlasma: '#FF3B57',
  hazardIce: '#A5E8FF',
} as const;

export type ColorKey = keyof typeof colors;
