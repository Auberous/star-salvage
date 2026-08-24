import { Grid, Position } from '../types/game';

function neighbors(pos: Position, rows: number, cols: number): Position[] {
  const candidates = [
    { row: pos.row - 1, col: pos.col },
    { row: pos.row + 1, col: pos.col },
    { row: pos.row, col: pos.col - 1 },
    { row: pos.row, col: pos.col + 1 },
  ];
  return candidates.filter(
    (p) => p.row >= 0 && p.row < rows && p.col >= 0 && p.col < cols
  );
}

/**
 * Plasma Leaks spread each turn: every plasma-hazard tile has a chance to
 * infect one adjacent, currently-hazard-free tile. Called once per
 * player move (after the board has settled from cascades).
 *
 * Left unchecked this is exponential — every existing source rolls
 * independently each move, so the infected count compounds turn over turn.
 * A board-size-relative cap keeps it a persistent nuisance instead of a
 * takeover.
 */
export function spreadPlasma(grid: Grid, spreadChance = 0.35): { grid: Grid; spread: number } {
  const rows = grid.length;
  const cols = grid[0].length;
  const next = grid.map((r) => r.slice());
  let spread = 0;

  const plasmaSources: Position[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (grid[row][col]?.hazard?.type === 'plasma') {
        plasmaSources.push({ row, col });
      }
    }
  }

  const cap = Math.ceil(rows * cols * 0.22);
  if (plasmaSources.length >= cap) {
    return { grid: next, spread: 0 };
  }

  for (const source of plasmaSources) {
    if (plasmaSources.length + spread >= cap) break;
    if (Math.random() > spreadChance) continue;
    const options = neighbors(source, rows, cols).filter(
      (p) => next[p.row][p.col] && !next[p.row][p.col]?.hazard
    );
    if (options.length === 0) continue;
    const target = options[Math.floor(Math.random() * options.length)];
    const tile = next[target.row][target.col]!;
    next[target.row][target.col] = { ...tile, hazard: { type: 'plasma', hp: 1 } };
    spread++;
  }

  return { grid: next, spread };
}

export function countHazard(grid: Grid, type: 'plasma' | 'ice'): number {
  let count = 0;
  for (const row of grid) {
    for (const tile of row) {
      if (tile?.hazard?.type === type) count++;
    }
  }
  return count;
}
