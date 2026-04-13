// Maze generation — Recursive Backtracker (DFS)
// Two-page system: bridge exits at maze edges auto-trigger page crossings.

export interface CellData {
  visited: boolean;
  walls: [boolean, boolean, boolean, boolean]; // top, right, bottom, left
}

export type Direction = 'up' | 'down' | 'left' | 'right';
export type DifficultyKey = 'easy' | 'medium' | 'hard' | 'mazzle';

export const DIFFICULTY_CONFIG: Record<DifficultyKey, {
  cols: number; rows: number;
  wallRemovalMin: number; wallRemovalRange: number;
}> = {
  easy:   { cols: 13, rows: 13, wallRemovalMin: 0.32, wallRemovalRange: 0.15 },
  medium: { cols: 19, rows: 19, wallRemovalMin: 0.26, wallRemovalRange: 0.12 },
  hard:   { cols: 25, rows: 25, wallRemovalMin: 0.20, wallRemovalRange: 0.10 },
  mazzle: { cols: 31, rows: 31, wallRemovalMin: 0.14, wallRemovalRange: 0.08 },
};

export interface BridgePair {
  p1Edge: 'top' | 'bottom' | 'left' | 'right';
  p1Pos: number;  // row for left/right edges, col for top/bottom edges
  p2Edge: 'top' | 'bottom' | 'left' | 'right';
  p2Pos: number;
}

// Organic barrier: a connected jagged path across the full width of the page.
// dualPath is a sequence of [dualX, dualY] corner coordinates.
// Pixel coord: (dualX * cellSize, dualY * cellSize).
// Always spans from dualX=0 to dualX=cols.
export interface OrganicBarrier {
  page: 0 | 1;
  index: number; // 1-based label per page
  dualPath: [number, number][]; // dual graph vertices
}

export interface DualMazeData {
  gridA: CellData[][];        // Page 1
  gridB: CellData[][];        // Page 2
  bridges: BridgePair[];      // 3–5 bridge exit pairs (left/right only)
  barriers: OrganicBarrier[]; // organic jagged seams
  cols: number;
  rows: number;
  // Start and exit positions (CHANGE 2: randomised per puzzle)
  startPage: 0 | 1;
  startX: number;
  startY: number;
  exitPage: 0 | 1;
  exitX: number;
  exitY: number;
}

// ── Mulberry32 PRNG ───────────────────────────────────────────
function createRNG(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodaySeed(): number {
  const now = new Date();
  return parseInt(
    `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`,
    10
  );
}

// ── Core DFS maze generation ───────────────────────────────────
function dfsMaze(cols: number, rows: number, rng: () => number): CellData[][] {
  const grid: CellData[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      visited: false,
      walls: [true, true, true, true] as [boolean, boolean, boolean, boolean],
    }))
  );

  const DIRS = [
    [0, -1, 0, 2],
    [1,  0, 1, 3],
    [0,  1, 2, 0],
    [-1, 0, 3, 1],
  ];

  const stack: [number, number][] = [[0, 0]];
  grid[0][0].visited = true;

  while (stack.length > 0) {
    const [x, y] = stack[stack.length - 1];
    const neighbors: [number, number, number, number][] = [];
    for (const [dx, dy, w1, w2] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !grid[ny][nx].visited) {
        neighbors.push([nx, ny, w1, w2]);
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const [nx, ny, w1, w2] = neighbors[Math.floor(rng() * neighbors.length)];
      grid[y][x].walls[w1] = false;
      grid[ny][nx].walls[w2] = false;
      grid[ny][nx].visited = true;
      stack.push([nx, ny]);
    }
  }

  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      grid[y][x].visited = false;

  return grid;
}

// ── Wall removal (no barrier protection — applied before barriers) ─
function applyWallRemoval(
  grid: CellData[][], cols: number, rows: number,
  rate: number, rng: () => number
) {
  const interior: [number, number, number, number, number, number][] = [];

  for (let y = 1; y < rows; y++)
    for (let x = 0; x < cols; x++)
      if (grid[y][x].walls[0]) interior.push([x, y, 0, x, y - 1, 2]);

  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols - 1; x++)
      if (grid[y][x].walls[1]) interior.push([x, y, 1, x + 1, y, 3]);

  for (let i = interior.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [interior[i], interior[j]] = [interior[j], interior[i]];
  }
  for (let i = 0; i < Math.floor(interior.length * rate); i++) {
    const [x1, y1, w1, x2, y2, w2] = interior[i];
    grid[y1][x1].walls[w1] = false;
    grid[y2][x2].walls[w2] = false;
  }
}

// ── Movement ──────────────────────────────────────────────────
export function canMove(
  grid: CellData[][], x: number, y: number, dir: Direction,
  cols: number, rows: number
): boolean {
  if (dir === 'up'    && (y <= 0      || grid[y][x].walls[0])) return false;
  if (dir === 'right' && (x >= cols-1 || grid[y][x].walls[1])) return false;
  if (dir === 'down'  && (y >= rows-1 || grid[y][x].walls[2])) return false;
  if (dir === 'left'  && (x <= 0      || grid[y][x].walls[3])) return false;
  return true;
}

export function applyMove(x: number, y: number, dir: Direction): [number, number] {
  if (dir === 'up')    return [x, y - 1];
  if (dir === 'right') return [x + 1, y];
  if (dir === 'down')  return [x, y + 1];
  if (dir === 'left')  return [x - 1, y];
  return [x, y];
}

// ── Bridge exit system ────────────────────────────────────────
const MIRROR_EDGE: Record<BridgePair['p1Edge'], BridgePair['p2Edge']> = {
  right: 'left', left: 'right', top: 'bottom', bottom: 'top',
};

function openBridgeWall(grid: CellData[][], edge: BridgePair['p1Edge'], pos: number, cols: number, rows: number) {
  switch (edge) {
    case 'right':  grid[pos][cols-1].walls[1] = false; break;
    case 'left':   grid[pos][0].walls[3] = false; break;
    case 'top':    grid[0][pos].walls[0] = false; break;
    case 'bottom': grid[rows-1][pos].walls[2] = false; break;
  }
}

export function getBridgeTransition(
  bridges: BridgePair[],
  page: 0 | 1,
  x: number, y: number,
  dir: Direction,
  cols: number, rows: number
): { newPage: 0|1; newX: number; newY: number } | null {
  for (const b of bridges) {
    if (page === 0) {
      if (dir === 'right' && x === cols-1 && b.p1Edge === 'right' && b.p1Pos === y)
        return { newPage: 1, newX: 0, newY: b.p1Pos };
      if (dir === 'left'  && x === 0      && b.p1Edge === 'left'  && b.p1Pos === y)
        return { newPage: 1, newX: cols-1, newY: b.p1Pos };
      if (dir === 'up'    && y === 0      && b.p1Edge === 'top'    && b.p1Pos === x)
        return { newPage: 1, newX: b.p1Pos, newY: rows-1 };
      if (dir === 'down'  && y === rows-1 && b.p1Edge === 'bottom' && b.p1Pos === x)
        return { newPage: 1, newX: b.p1Pos, newY: 0 };
    } else {
      if (dir === 'left'  && x === 0      && b.p2Edge === 'left'   && b.p2Pos === y)
        return { newPage: 0, newX: cols-1, newY: b.p2Pos };
      if (dir === 'right' && x === cols-1 && b.p2Edge === 'right'  && b.p2Pos === y)
        return { newPage: 0, newX: 0, newY: b.p2Pos };
      if (dir === 'up'    && y === 0      && b.p2Edge === 'top'    && b.p2Pos === x)
        return { newPage: 0, newX: b.p2Pos, newY: rows-1 };
      if (dir === 'down'  && y === rows-1 && b.p2Edge === 'bottom' && b.p2Pos === x)
        return { newPage: 0, newX: b.p2Pos, newY: 0 };
    }
  }
  return null;
}

// ── BFS utilities ─────────────────────────────────────────────
// Cross-page BFS that returns ALL reachable (page,x,y) states as a Set<string>
function bfsCrossPageAllReachable(
  gridA: CellData[][], gridB: CellData[][],
  bridges: BridgePair[],
  cols: number, rows: number,
  startPage: 0|1, startX: number, startY: number
): Set<string> {
  type State = [number, number, number];
  const startKey = `${startPage},${startX},${startY}`;
  const queue: State[] = [[startPage, startX, startY]];
  const seen = new Set<string>([startKey]);
  const DIRS: [Direction, number, number][] = [['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];

  while (queue.length > 0) {
    const [page, x, y] = queue.shift()!;
    const grid = page === 0 ? gridA : gridB;

    for (const [d, dx, dy] of DIRS) {
      const bridge = getBridgeTransition(bridges, page as 0|1, x, y, d, cols, rows);
      if (bridge) {
        const k = `${bridge.newPage},${bridge.newX},${bridge.newY}`;
        if (!seen.has(k)) { seen.add(k); queue.push([bridge.newPage, bridge.newX, bridge.newY]); }
        continue;
      }
      if (!canMove(grid, x, y, d, cols, rows)) continue;
      const nx = x+dx, ny = y+dy;
      const k = `${page},${nx},${ny}`;
      if (!seen.has(k)) { seen.add(k); queue.push([page, nx, ny]); }
    }
  }
  return seen;
}

function bfsReachable(grid: CellData[][], startX: number, startY: number, cols: number, rows: number): Set<string> {
  const seen = new Set<string>([`${startX},${startY}`]);
  const queue: [number, number][] = [[startX, startY]];
  const DIRS: [Direction, number, number][] = [['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];
  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    for (const [d, dx, dy] of DIRS) {
      if (!canMove(grid, cx, cy, d, cols, rows)) continue;
      const nx = cx+dx, ny = cy+dy;
      const k = `${nx},${ny}`;
      if (!seen.has(k)) { seen.add(k); queue.push([nx, ny]); }
    }
  }
  return seen;
}

// Cross-page BFS with dynamic start/exit
function bfsCrossPage(
  gridA: CellData[][], gridB: CellData[][],
  bridges: BridgePair[],
  cols: number, rows: number,
  startPage: 0|1, startX: number, startY: number,
  exitPage: 0|1, exitX: number, exitY: number
): boolean {
  type State = [number, number, number];
  const startKey = `${startPage},${startX},${startY}`;
  const queue: State[] = [[startPage, startX, startY]];
  const seen = new Set<string>([startKey]);
  const DIRS: [Direction, number, number][] = [['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];

  while (queue.length > 0) {
    const [page, x, y] = queue.shift()!;
    const grid = page === 0 ? gridA : gridB;

    for (const [d, dx, dy] of DIRS) {
      const bridge = getBridgeTransition(bridges, page as 0|1, x, y, d, cols, rows);
      if (bridge) {
        if (bridge.newPage === exitPage && bridge.newX === exitX && bridge.newY === exitY) return true;
        const k = `${bridge.newPage},${bridge.newX},${bridge.newY}`;
        if (!seen.has(k)) { seen.add(k); queue.push([bridge.newPage, bridge.newX, bridge.newY]); }
        continue;
      }
      if (!canMove(grid, x, y, d, cols, rows)) continue;
      const nx = x+dx, ny = y+dy;
      if (page === exitPage && nx === exitX && ny === exitY) return true;
      const k = `${page},${nx},${ny}`;
      if (!seen.has(k)) { seen.add(k); queue.push([page, nx, ny]); }
    }
  }
  return false;
}

// ── Organic barrier generation ────────────────────────────────
// Generates a dual-graph path from left (dualX=0) to right (dualX=cols).
// Each step can optionally jog up or down one unit, creating a jagged barrier.
function generateOrganicBarrierPath(
  cols: number,
  startSeam: number,     // initial dual Y (between cell rows seam-1 and seam)
  rng: () => number,
  minSeam: number,
  maxSeam: number
): [number, number][] {
  let vy = Math.max(minSeam, Math.min(maxSeam, startSeam));
  const path: [number, number][] = [[0, vy]];

  for (let vx = 0; vx < cols; vx++) {
    // Horizontal step: advance one column at current height
    path.push([vx + 1, vy]);

    // Optional vertical jog — 92% chance of jogging each step for very organic shape
    if (vx < cols - 1) {
      const r = rng();
      if (r < 0.46 && vy > minSeam) {
        vy--;
        path.push([vx + 1, vy]);
        // Extra double-jog: 40% chance to jog again
        if (rng() < 0.40 && vy > minSeam) {
          vy--;
          path.push([vx + 1, vy]);
        }
      } else if (r < 0.92 && vy < maxSeam) {
        vy++;
        path.push([vx + 1, vy]);
        // Extra double-jog: 40% chance to jog again
        if (rng() < 0.40 && vy < maxSeam) {
          vy++;
          path.push([vx + 1, vy]);
        }
      }
    }
  }

  return path;
}

// Applies a dual-graph barrier path by closing the primal walls it crosses.
function applyOrganicBarrierPath(grid: CellData[][], path: [number, number][], cols: number, rows: number) {
  for (let i = 0; i < path.length - 1; i++) {
    const [vx1, vy1] = path[i];
    const [, vy2] = path[i + 1];

    if (vy1 === vy2) {
      // Horizontal dual edge (vx1,vy1)→(vx1+1,vy1):
      // closes primal horizontal wall at column vx1, between rows vy1-1 and vy1
      const cx = vx1, cy = vy1;
      if (cy > 0 && cy < rows && cx >= 0 && cx < cols) {
        grid[cy - 1][cx].walls[2] = true;
        grid[cy][cx].walls[0] = true;
      }
    } else {
      // Vertical dual edge (vx1,vy1)→(vx1,vy2):
      // closes primal vertical wall between cols vx1-1 and vx1, at row min(vy1,vy2)
      const cx_left = vx1 - 1;
      const cx_right = vx1;
      const row = Math.min(vy1, vy2);
      if (cx_left >= 0 && cx_right < cols && row >= 0 && row < rows) {
        grid[row][cx_left].walls[1] = true;
        grid[row][cx_right].walls[3] = true;
      }
    }
  }
}

// Places organic barriers evenly across the page.
const BARRIER_COUNTS: Record<DifficultyKey, { pageA: number; pageB: number }> = {
  easy:   { pageA: 2, pageB: 2 },
  medium: { pageA: 3, pageB: 3 },
  hard:   { pageA: 4, pageB: 3 },
  mazzle: { pageA: 5, pageB: 4 },
};

function placeOrganicBarriers(
  grid: CellData[][], cols: number, rows: number,
  count: number, rng: () => number, page: 0|1
): OrganicBarrier[] {
  if (count === 0 || rows < 7) return [];
  const minRow = 3, maxRow = rows - 5;
  const range = maxRow - minRow;
  if (range < count * 3) return [];

  const sectionSize = Math.floor(range / count);
  const barriers: OrganicBarrier[] = [];

  for (let i = 0; i < count; i++) {
    const sStart = minRow + i * sectionSize;
    const sEnd = i === count - 1 ? maxRow : sStart + sectionSize - 1;
    const rowPick = sStart + Math.floor(rng() * (sEnd - sStart + 1));

    // dual y = rowPick + 1 (seam is between row rowPick and rowPick+1)
    const startSeam = rowPick + 1;
    const minSeam = minRow + 1;
    const maxSeam = maxRow + 1;

    const dualPath = generateOrganicBarrierPath(cols, startSeam, rng, minSeam, maxSeam);
    applyOrganicBarrierPath(grid, dualPath, cols, rows);
    barriers.push({ page, index: i + 1, dualPath });
  }

  return barriers;
}

// Get approximate row zones between barriers (for bridge placement checks)
function barrierZoneRows(barriers: OrganicBarrier[]): number[] {
  return barriers.map(b => {
    // Average seam row from the dual path: dualY - 1 = primal row
    const sum = b.dualPath.reduce((acc, [, vy]) => acc + (vy - 1), 0);
    return Math.round(sum / b.dualPath.length);
  }).sort((a, b) => a - b);
}

function getZoneRanges(seamRows: number[], rows: number): [number, number][] {
  const zones: [number, number][] = [];
  let start = 0;
  for (const r of seamRows) { zones.push([start, r]); start = r + 1; }
  zones.push([start, rows - 1]);
  return zones;
}

function ensureZoneBridges(
  gridA: CellData[][], gridB: CellData[][],
  bridges: BridgePair[],
  zonesA: [number, number][], zonesB: [number, number][],
  cols: number, rows: number,
  rng: () => number
) {
  const hasBridgeInZone = (
    zones: [number, number][],
    side: 'p1' | 'p2'
  ): [number, number] | null => {
    for (const [zStart, zEnd] of zones) {
      const posField = side === 'p1' ? 'p1Pos' : 'p2Pos';
      const edgeField = side === 'p1' ? 'p1Edge' : 'p2Edge';
      const found = bridges.some(b => {
        const e = b[edgeField], p = b[posField];
        return (e === 'left' || e === 'right') && p >= zStart && p <= zEnd;
      });
      if (!found) return [zStart, zEnd];
    }
    return null;
  };

  // Helper: exhaustively find a free (edge, row) slot in a zone
  const forcePlaceBridgeInZone = (
    zS: number, zE: number,
    side: 'p1' | 'p2'
  ): boolean => {
    const rowList: number[] = [];
    for (let r = Math.max(1, zS); r <= Math.min(rows - 2, zE); r++) rowList.push(r);
    // Shuffle for variety
    for (let i = rowList.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [rowList[i], rowList[j]] = [rowList[j], rowList[i]];
    }
    for (const row of rowList) {
      for (const edge of (['right', 'left'] as const)) {
        const dup = side === 'p1'
          ? bridges.some(b => b.p1Edge === edge && b.p1Pos === row)
          : bridges.some(b => b.p2Edge === edge && b.p2Pos === row);
        if (!dup) {
          const b: BridgePair = { p1Edge: edge, p1Pos: row, p2Edge: MIRROR_EDGE[edge], p2Pos: row };
          bridges.push(b);
          openBridgeWall(gridA, b.p1Edge, b.p1Pos, cols, rows);
          openBridgeWall(gridB, b.p2Edge, b.p2Pos, cols, rows);
          return true;
        }
      }
    }
    return false; // zone is fully packed — skip
  };

  let missing = hasBridgeInZone(zonesA, 'p1');
  while (missing) {
    const [zS, zE] = missing;
    forcePlaceBridgeInZone(zS, zE, 'p1');
    const next = hasBridgeInZone(zonesA, 'p1');
    if (next && next[0] === missing[0] && next[1] === missing[1]) break; // can't fill
    missing = next;
  }

  missing = hasBridgeInZone(zonesB, 'p2');
  while (missing) {
    const [zS, zE] = missing;
    forcePlaceBridgeInZone(zS, zE, 'p2');
    const next = hasBridgeInZone(zonesB, 'p2');
    if (next && next[0] === missing[0] && next[1] === missing[1]) break; // can't fill
    missing = next;
  }

}

// ── Single generation attempt ─────────────────────────────────
function attemptGeneration(
  cols: number, rows: number, seed: number,
  difficulty: DifficultyKey, wallRemovalRate?: number
): DualMazeData {
  const rngA   = createRNG(seed);
  const rngB   = createRNG(seed + 97331);
  const rngBr  = createRNG(seed + 31337);  // bridges
  const rngBar = createRNG(seed + 55441);  // barriers
  const rngRm  = createRNG(seed + 12345);  // wall removal
  const rngPos = createRNG(seed + 77777);  // start/exit positions

  // Step 1: DFS spanning trees
  const gridA = dfsMaze(cols, rows, rngA);
  const gridB = dfsMaze(cols, rows, rngB);

  // Step 2: Randomise start and exit from ALL edge cells with min-distance constraint
  const edgeCells: [number, number][] = [];
  for (let x = 0; x < cols; x++) {
    edgeCells.push([x, 0]);
    edgeCells.push([x, rows - 1]);
  }
  for (let y = 1; y < rows - 1; y++) {
    edgeCells.push([0, y]);
    edgeCells.push([cols - 1, y]);
  }

  const si = Math.floor(rngPos() * edgeCells.length);
  const [startX, startY] = edgeCells[si];

  // Exit must be reasonably far from start (Manhattan distance)
  const minDist = Math.floor(Math.min(cols, rows) * 0.25);
  const farCells = edgeCells.filter(([x, y], idx) => {
    if (idx === si) return false;
    return Math.abs(x - startX) + Math.abs(y - startY) >= minDist;
  });
  const exitPool = farCells.length > 0 ? farCells : edgeCells.filter((_, i) => i !== si);
  const ei = Math.floor(rngPos() * exitPool.length);
  const [exitX, exitY] = exitPool[ei];

  const exitPage: 0|1 = rngPos() < 0.5 ? 0 : 1;
  const startPage: 0|1 = exitPage === 0 ? 1 : 0;

  // Step 3: Wall removal (before barriers so barriers override)
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const rateA = wallRemovalRate ?? (cfg.wallRemovalMin + rngRm() * cfg.wallRemovalRange);
  const rateB = wallRemovalRate ?? (cfg.wallRemovalMin + rngRm() * cfg.wallRemovalRange);
  applyWallRemoval(gridA, cols, rows, rateA, rngRm);
  applyWallRemoval(gridB, cols, rows, rateB, rngRm);

  // Step 4: Place bridges — left/right edges only, nearly full height range
  const minBridgeRow = Math.floor(rows * 0.05);
  const maxBridgeRow = Math.floor(rows * 0.95);
  const bridges: BridgePair[] = [];
  const usedKeys = new Set<string>();
  const targetCount = 8 + Math.floor(rngBr() * 9); // 8–16

  for (let att = 0; att < targetCount * 8 && bridges.length < targetCount; att++) {
    const edge: 'left' | 'right' = rngBr() < 0.5 ? 'left' : 'right';
    const pos = minBridgeRow + Math.floor(rngBr() * (maxBridgeRow - minBridgeRow + 1));
    const key = `${edge},${pos}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    const b: BridgePair = { p1Edge: edge, p1Pos: pos, p2Edge: MIRROR_EDGE[edge], p2Pos: pos };
    bridges.push(b);
    openBridgeWall(gridA, b.p1Edge, b.p1Pos, cols, rows);
    openBridgeWall(gridB, b.p2Edge, b.p2Pos, cols, rows);
  }

  // Step 5: Place organic barriers (after wall removal so they override it)
  const counts = BARRIER_COUNTS[difficulty];
  const barA = placeOrganicBarriers(gridA, cols, rows, counts.pageA, rngBar, 0);
  const barB = placeOrganicBarriers(gridB, cols, rows, counts.pageB, rngBar, 1);
  const barriers = [...barA, ...barB];

  // Step 6: Ensure each zone has a bridge
  const zonesA = getZoneRanges(barrierZoneRows(barA), rows);
  const zonesB = getZoneRanges(barrierZoneRows(barB), rows);
  ensureZoneBridges(gridA, gridB, bridges, zonesA, zonesB, cols, rows, rngBr);

  // Step 7: Remove bridges whose trigger cell is unreachable from BOTH pages
  // (prevents bridge dots appearing in cells the player can never enter)
  const reachableAll = bfsCrossPageAllReachable(gridA, gridB, bridges, cols, rows, startPage, startX, startY);
  const filteredBridges = bridges.filter(b => {
    // p1 trigger cell
    const [p1x, p1y] = b.p1Edge === 'right'  ? [cols-1, b.p1Pos]
                     : b.p1Edge === 'left'   ? [0, b.p1Pos]
                     : b.p1Edge === 'top'    ? [b.p1Pos, 0]
                     : [b.p1Pos, rows-1];
    // p2 trigger cell
    const [p2x, p2y] = b.p2Edge === 'right'  ? [cols-1, b.p2Pos]
                     : b.p2Edge === 'left'   ? [0, b.p2Pos]
                     : b.p2Edge === 'top'    ? [b.p2Pos, 0]
                     : [b.p2Pos, rows-1];
    return reachableAll.has(`0,${p1x},${p1y}`) || reachableAll.has(`1,${p2x},${p2y}`);
  });
  bridges.length = 0;
  bridges.push(...filteredBridges);

  // Step 8: Fallback bridge if BFS fails
  if (!bfsCrossPage(gridA, gridB, bridges, cols, rows, startPage, startX, startY, exitPage, exitX, exitY)) {
    const startGrid = startPage === 0 ? gridA : gridB;
    const reachable = bfsReachable(startGrid, startX, startY, cols, rows);
    let fallbackRow = Math.floor(rows / 2);
    for (let y = minBridgeRow; y <= maxBridgeRow; y++) {
      if (reachable.has(`${cols-1},${y}`) || reachable.has(`0,${y}`)) {
        fallbackRow = y; break;
      }
    }
    const fb: BridgePair = { p1Edge: 'right', p1Pos: fallbackRow, p2Edge: 'left', p2Pos: fallbackRow };
    bridges.push(fb);
    openBridgeWall(gridA, 'right', fallbackRow, cols, rows);
    openBridgeWall(gridB, 'left', fallbackRow, cols, rows);
  }

  return { gridA, gridB, bridges, barriers, cols, rows, startPage, startX, startY, exitPage, exitX, exitY };
}

// ── Dual maze generation with BFS retry ──────────────────────
export function generateDualMaze(
  cols: number, rows: number, seed: number,
  difficulty: DifficultyKey = 'hard',
  wallRemovalRate?: number
): DualMazeData {
  for (let attempt = 0; attempt < 10; attempt++) {
    const trialSeed = attempt === 0 ? seed : seed + 7919 * attempt;
    const result = attemptGeneration(cols, rows, trialSeed, difficulty, wallRemovalRate);
    if (bfsCrossPage(
      result.gridA, result.gridB, result.bridges, cols, rows,
      result.startPage, result.startX, result.startY,
      result.exitPage, result.exitX, result.exitY
    )) {
      return result;
    }
    if (typeof console !== 'undefined')
      console.warn(`[Mazzle] BFS failed attempt ${attempt + 1} seed=${trialSeed} — retrying`);
  }
  console.warn('[Mazzle] All 10 BFS attempts failed — returning best effort');
  return attemptGeneration(cols, rows, seed + 997 * 10, difficulty, wallRemovalRate);
}

// ── Standard single maze (for replay/practice) ────────────────
export function generateMaze(cols: number, rows: number, seed: number, removalRate?: number): CellData[][] {
  const rng = createRNG(seed);
  const grid = dfsMaze(cols, rows, rng);
  applyWallRemoval(grid, cols, rows, removalRate ?? 0.06, rng);
  return grid;
}

// ── BFS hint — cross-page aware ───────────────────────────────
export function findHint(
  gridA: CellData[][], gridB: CellData[][],
  currentPage: 0|1, x: number, y: number,
  cols: number, rows: number,
  bridges: BridgePair[],
  exitPage: 0|1, exitX: number, exitY: number
): [number, number] | null {
  if (currentPage === exitPage && x === exitX && y === exitY) return null;

  type State = { page: number; x: number; y: number; first: [number,number]|null };
  const queue: State[] = [{ page: currentPage, x, y, first: null }];
  const seen = new Set<string>([`${currentPage},${x},${y}`]);
  const DIRS: [Direction, number, number][] = [['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const grid = cur.page === 0 ? gridA : gridB;

    for (const [d, dx, dy] of DIRS) {
      const bridge = getBridgeTransition(bridges, cur.page as 0|1, cur.x, cur.y, d, cols, rows);
      if (bridge) {
        if (bridge.newPage === exitPage && bridge.newX === exitX && bridge.newY === exitY)
          return cur.first ?? [cur.x, cur.y];
        const k = `${bridge.newPage},${bridge.newX},${bridge.newY}`;
        if (!seen.has(k)) {
          seen.add(k);
          const firstStep: [number,number] = cur.first ?? [cur.x, cur.y];
          queue.push({ page: bridge.newPage, x: bridge.newX, y: bridge.newY, first: firstStep });
        }
        continue;
      }
      if (!canMove(grid, cur.x, cur.y, d, cols, rows)) continue;
      const nx = cur.x+dx, ny = cur.y+dy;
      if (cur.page === exitPage && nx === exitX && ny === exitY) return cur.first ?? [nx, ny];
      const k = `${cur.page},${nx},${ny}`;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push({ page: cur.page, x: nx, y: ny, first: cur.first ?? [nx, ny] });
      }
    }
  }
  return null;
}
