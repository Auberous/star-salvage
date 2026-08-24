import {
  Cell,
  Grid,
  GravityDir,
  Position,
  Tile,
  TileKind,
  TILE_KINDS,
} from '../types/game';

let nextTileId = 1;
function freshId(): number {
  return nextTileId++;
}

function randomKind(): TileKind {
  return TILE_KINDS[Math.floor(Math.random() * TILE_KINDS.length)];
}

function makeTile(kind?: TileKind): Tile {
  return { id: freshId(), kind: kind ?? randomKind() };
}

/** Would placing `kind` at (row, col) complete a run of 3+? Used only during
 * initial board generation so the starting board has no free matches. */
function createsMatch(grid: Grid, row: number, col: number, kind: TileKind): boolean {
  // horizontal
  if (
    col >= 2 &&
    grid[row][col - 1]?.kind === kind &&
    grid[row][col - 2]?.kind === kind
  ) {
    return true;
  }
  // vertical
  if (
    row >= 2 &&
    grid[row - 1][col]?.kind === kind &&
    grid[row - 2][col]?.kind === kind
  ) {
    return true;
  }
  return false;
}

export function createBoard(rows: number, cols: number): Grid {
  const grid: Grid = Array.from({ length: rows }, () => new Array<Cell>(cols).fill(null));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let kind = randomKind();
      let guard = 0;
      while (createsMatch(grid, row, col, kind) && guard < 20) {
        kind = randomKind();
        guard++;
      }
      grid[row][col] = makeTile(kind);
    }
  }
  return grid;
}

export function seedHazards(
  grid: Grid,
  plasmaCount: number,
  iceCount: number,
  debrisCount = 0
): Grid {
  const rows = grid.length;
  const cols = grid[0].length;
  const next: Grid = grid.map((r) => r.slice());
  const positions: Position[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) positions.push({ row, col });
  }
  shuffle(positions);

  let i = 0;
  for (let p = 0; p < plasmaCount && i < positions.length; p++, i++) {
    const { row, col } = positions[i];
    const tile = next[row][col];
    if (tile) next[row][col] = { ...tile, hazard: { type: 'plasma', hp: 1 } };
  }
  for (let p = 0; p < iceCount && i < positions.length; p++, i++) {
    const { row, col } = positions[i];
    const tile = next[row][col];
    if (tile) next[row][col] = { ...tile, hazard: { type: 'ice', hp: 2 } };
  }
  for (let p = 0; p < debrisCount && i < positions.length; p++, i++) {
    const { row, col } = positions[i];
    const tile = next[row][col];
    if (tile) next[row][col] = { ...tile, hazard: { type: 'debris', hp: 2 } };
  }
  return next;
}

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export function isAdjacent(a: Position, b: Position): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
}

export function swapCells(grid: Grid, a: Position, b: Position): Grid {
  const next = grid.map((r) => r.slice());
  const tmp = next[a.row][a.col];
  next[a.row][a.col] = next[b.row][b.col];
  next[b.row][b.col] = tmp;
  return next;
}

/** Returns the set of "row,col" keys that are part of a 3-in-a-row+ run. */
export function findMatches(grid: Grid): Set<string> {
  const rows = grid.length;
  const cols = grid[0].length;
  const matched = new Set<string>();

  // horizontal runs
  for (let row = 0; row < rows; row++) {
    let runStart = 0;
    for (let col = 1; col <= cols; col++) {
      const prevKind = grid[row][col - 1]?.kind;
      const curKind = col < cols ? grid[row][col]?.kind : undefined;
      if (curKind !== prevKind || curKind === undefined) {
        const runLen = col - runStart;
        if (runLen >= 3 && prevKind !== undefined) {
          for (let c = runStart; c < col; c++) matched.add(`${row},${c}`);
        }
        runStart = col;
      }
    }
  }

  // vertical runs
  for (let col = 0; col < cols; col++) {
    let runStart = 0;
    for (let row = 1; row <= rows; row++) {
      const prevKind = grid[row - 1][col]?.kind;
      const curKind = row < rows ? grid[row][col]?.kind : undefined;
      if (curKind !== prevKind || curKind === undefined) {
        const runLen = row - runStart;
        if (runLen >= 3 && prevKind !== undefined) {
          for (let r = runStart; r < row; r++) matched.add(`${r},${col}`);
        }
        runStart = row;
      }
    }
  }

  return matched;
}

export interface ClearResult {
  grid: Grid;
  clearedByKind: Partial<Record<TileKind, number>>;
  hazardHits: {
    plasmaCleared: number;
    iceHit: number;
    iceCleared: number;
    debrisHit: number;
    debrisCleared: number;
  };
  /** Debris tiles hit by splash (adjacent to a match, not matched directly) —
   * exposed so the UI can flash them alongside the match itself. */
  splashedPositions: Position[];
}

/** Clears matched cells. A hazard on a matched cell absorbs one hit instead
 * of the tile clearing outright (ice needs hp hits; plasma clears in one).
 * Debris is different: it is damaged by matches made *next to* it, which is
 * what makes it clear steadily as the player works the board. */
export function clearMatches(grid: Grid, matched: Set<string>): ClearResult {
  const next = grid.map((r) => r.slice());
  const rows = grid.length;
  const cols = grid[0].length;
  const clearedByKind: Partial<Record<TileKind, number>> = {};
  const hazardHits = {
    plasmaCleared: 0,
    iceHit: 0,
    iceCleared: 0,
    debrisHit: 0,
    debrisCleared: 0,
  };

  // Splash pass: debris orthogonally adjacent to any matched cell takes a
  // hit. Debris sitting on a matched cell is handled by the main loop below.
  const splashed = new Set<string>();
  for (const key of matched) {
    const [r, c] = key.split(',').map(Number);
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nkey = `${nr},${nc}`;
      if (matched.has(nkey) || splashed.has(nkey)) continue;
      if (next[nr][nc]?.hazard?.type === 'debris') splashed.add(nkey);
    }
  }
  for (const key of splashed) {
    const [r, c] = key.split(',').map(Number);
    const tile = next[r][c]!;
    const hp = tile.hazard!.hp - 1;
    hazardHits.debrisHit++;
    if (hp <= 0) {
      hazardHits.debrisCleared++;
      // The tile survives — only the debris covering it is removed.
      const { hazard, ...rest } = tile;
      next[r][c] = rest;
    } else {
      next[r][c] = { ...tile, hazard: { type: 'debris', hp } };
    }
  }

  for (const key of matched) {
    const [rowStr, colStr] = key.split(',');
    const row = Number(rowStr);
    const col = Number(colStr);
    const tile = next[row][col];
    if (!tile) continue;

    clearedByKind[tile.kind] = (clearedByKind[tile.kind] ?? 0) + 1;

    if (tile.hazard?.type === 'ice') {
      const hp = tile.hazard.hp - 1;
      hazardHits.iceHit++;
      if (hp <= 0) {
        hazardHits.iceCleared++;
        next[row][col] = null;
      } else {
        // Ice cracked but not fully cleared: tile stays, hazard weakened.
        next[row][col] = { ...tile, hazard: { type: 'ice', hp } };
      }
      continue;
    }

    if (tile.hazard?.type === 'debris') {
      const hp = tile.hazard.hp - 1;
      hazardHits.debrisHit++;
      if (hp <= 0) {
        hazardHits.debrisCleared++;
        next[row][col] = null;
      } else {
        next[row][col] = { ...tile, hazard: { type: 'debris', hp } };
      }
      continue;
    }

    if (tile.hazard?.type === 'plasma') {
      hazardHits.plasmaCleared++;
    }

    next[row][col] = null;
  }

  const splashedPositions: Position[] = [...splashed].map((key) => {
    const [row, col] = key.split(',').map(Number);
    return { row, col };
  });

  return { grid: next, clearedByKind, hazardHits, splashedPositions };
}

/** Drops remaining tiles in the gravity direction and refills empty cells
 * with fresh tiles spawned from the opposite edge. */
export function applyGravity(grid: Grid, dir: GravityDir): Grid {
  const rows = grid.length;
  const cols = grid[0].length;
  const next: Grid = Array.from({ length: rows }, () => new Array<Cell>(cols).fill(null));

  if (dir === 'down' || dir === 'up') {
    for (let col = 0; col < cols; col++) {
      const colTiles: Tile[] = [];
      for (let row = 0; row < rows; row++) {
        const tile = grid[row][col];
        if (tile) colTiles.push(tile);
      }
      const missing = rows - colTiles.length;
      const filled: Cell[] =
        dir === 'down'
          ? [...Array.from({ length: missing }, () => makeTile()), ...colTiles]
          : [...colTiles, ...Array.from({ length: missing }, () => makeTile())];
      for (let row = 0; row < rows; row++) next[row][col] = filled[row];
    }
  } else {
    for (let row = 0; row < rows; row++) {
      const rowTiles: Tile[] = [];
      for (let col = 0; col < cols; col++) {
        const tile = grid[row][col];
        if (tile) rowTiles.push(tile);
      }
      const missing = cols - rowTiles.length;
      const filled: Cell[] =
        dir === 'right'
          ? [...Array.from({ length: missing }, () => makeTile()), ...rowTiles]
          : [...rowTiles, ...Array.from({ length: missing }, () => makeTile())];
      for (let col = 0; col < cols; col++) next[row][col] = filled[col];
    }
  }

  return next;
}

export interface ResolveResult {
  grid: Grid;
  cascades: number;
  clearedByKind: Partial<Record<TileKind, number>>;
  hazardHits: ClearResult['hazardHits'];
}

/** Repeatedly clears matches and applies gravity until the board is stable
 * (no more matches), accumulating totals along the way. */
export function resolveBoard(startGrid: Grid, dir: GravityDir): ResolveResult {
  let grid = startGrid;
  let cascades = 0;
  const clearedByKind: Partial<Record<TileKind, number>> = {};
  const hazardHits = {
    plasmaCleared: 0,
    iceHit: 0,
    iceCleared: 0,
    debrisHit: 0,
    debrisCleared: 0,
  };

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const matched = findMatches(grid);
    if (matched.size === 0) break;
    cascades++;
    const result = clearMatches(grid, matched);
    grid = applyGravity(result.grid, dir);

    for (const [kind, count] of Object.entries(result.clearedByKind)) {
      clearedByKind[kind as TileKind] = (clearedByKind[kind as TileKind] ?? 0) + (count ?? 0);
    }
    hazardHits.plasmaCleared += result.hazardHits.plasmaCleared;
    hazardHits.iceHit += result.hazardHits.iceHit;
    hazardHits.iceCleared += result.hazardHits.iceCleared;
    hazardHits.debrisHit += result.hazardHits.debrisHit;
    hazardHits.debrisCleared += result.hazardHits.debrisCleared;
  }

  return { grid, cascades, clearedByKind, hazardHits };
}

export interface ResolveStep {
  /** Positions that matched this cascade — flash these before clearing. */
  matchedPositions: Position[];
  /** Debris hit by splash from this cascade's match — flash these too. */
  splashedPositions: Position[];
  /** Board state after this cascade's clear + gravity settle. */
  grid: Grid;
  clearedByKind: Partial<Record<TileKind, number>>;
  hazardHits: ClearResult['hazardHits'];
}

/** Same resolution as resolveBoard, but returns one entry per cascade instead
 * of collapsing straight to the final state — the caller can await a beat
 * between steps so each match visibly flashes before it clears. */
export function resolveBoardSteps(startGrid: Grid, dir: GravityDir): ResolveStep[] {
  const steps: ResolveStep[] = [];
  let grid = startGrid;

  // eslint-disable-next-line no-constant-condition
  for (;;) {
    const matched = findMatches(grid);
    if (matched.size === 0) break;
    const result = clearMatches(grid, matched);
    grid = applyGravity(result.grid, dir);
    steps.push({
      matchedPositions: [...matched].map((key) => {
        const [row, col] = key.split(',').map(Number);
        return { row, col };
      }),
      splashedPositions: result.splashedPositions,
      grid,
      clearedByKind: result.clearedByKind,
      hazardHits: result.hazardHits,
    });
  }

  return steps;
}

/** Drops `count` new debris chunks onto random hazard-free tiles — used when
 * a surge collapse knocks fresh rubble loose onto the board. */
export function dropSurgeDebris(grid: Grid, count: number): Grid {
  const rows = grid.length;
  const cols = grid[0].length;
  const next = grid.map((r) => r.slice());
  const candidates: Position[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (next[row][col] && !next[row][col]!.hazard) candidates.push({ row, col });
    }
  }
  shuffle(candidates);
  for (let i = 0; i < count && i < candidates.length; i++) {
    const { row, col } = candidates[i];
    next[row][col] = { ...next[row][col]!, hazard: { type: 'debris', hp: 2 } };
  }
  return next;
}

/** Clears a 3x3 area centered on (row, col) — the Pulse Hammer power-up. */
export function clearArea(grid: Grid, center: Position): ClearResult {
  const rows = grid.length;
  const cols = grid[0].length;
  const matched = new Set<string>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const row = center.row + dr;
      const col = center.col + dc;
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        matched.add(`${row},${col}`);
      }
    }
  }
  return clearMatches(grid, matched);
}
