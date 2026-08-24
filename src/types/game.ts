export type TileKind =
  | 'energy'
  | 'repairkit'
  | 'dronecore'
  | 'wiring'
  | 'coolant'
  | 'plasmavial';

export const TILE_KINDS: TileKind[] = [
  'energy',
  'repairkit',
  'dronecore',
  'wiring',
  'coolant',
  'plasmavial',
];

export type GravityDir = 'down' | 'left' | 'up' | 'right';

// Gravity rotates through this order every GRAVITY_SHIFT_INTERVAL moves.
export const GRAVITY_ORDER: GravityDir[] = ['down', 'left', 'up', 'right'];

export type HazardType = 'plasma' | 'ice' | 'debris';

export interface Hazard {
  type: HazardType;
  hp: number; // hits remaining to fully clear
}

export interface Tile {
  id: number;
  kind: TileKind;
  hazard?: Hazard;
}

export type Cell = Tile | null;
export type Grid = Cell[][]; // grid[row][col]

export interface Position {
  row: number;
  col: number;
}

export interface SectorLevel {
  id: string;
  sectorId: string;
  rows: number;
  cols: number;
  moveLimit: number;

  /** Rex is pinned under a pile of debris. Every cell a match clears opens a
   * gap the pile can slump into, so clearing tiles is what takes weight off
   * him — while the ceiling keeps shedding more onto his back. */
  startLoad: number;
  /** Crush threshold: reaching this loses the level. */
  capacity: number;
  /** Weight added by the ceiling on every move. */
  dripPerMove: number;
  /** A heavier collapse lands every N moves. */
  surgeEvery: number;
  surgeAmount: number;
  /** Debris chunks knocked loose onto the board by each surge. */
  surgeDebris: number;

  plasmaSeeds: number;
  iceSeeds: number;
  debrisSeeds: number;
  pulseHammerCharges: number;
  techPointReward: number;
}

export interface Sector {
  id: string;
  name: string;
  blurb: string;
  unlockCost: number; // total Tech Points required to unlock
  level: SectorLevel;
}
