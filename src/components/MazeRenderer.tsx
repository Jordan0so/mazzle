'use client';

import { useMemo, useEffect, useRef, useState } from 'react';
import type { CellData, OrganicBarrier, BridgePair } from '@/lib/maze';
import type { UtensilConfig } from '@/lib/utensils';

interface MazeRendererProps {
  grid: CellData[][];
  cols: number;
  rows: number;
  path: [number, number][];
  hintCell: [number, number] | null;
  wallHit: boolean;
  completed: boolean;
  currentPage?: 0 | 1;
  bridges?: BridgePair[];
  barriers?: OrganicBarrier[];
  utensil?: UtensilConfig;
  cellSize?: number;
  startX?: number;
  startY?: number;
  exitX?: number;
  exitY?: number;
  exitPage?: 0 | 1;
}

const WALL_COLOR    = '#1a1a2e';
const BARRIER_COLOR = '#411900';

const DEFAULT_UTENSIL: UtensilConfig = {
  id: 'pen', name: 'Pen', description: '', locked: false,
  filterBaseFreq: 0.02, filterOctaves: 3, filterDisplace: 2.5,
  strokeWidthFactor: 0.28, // CHANGE 4: was 0.55
  strokeLinecap: 'round', opacity: 1.0,
};

// Mulberry32 PRNG — same as maze.ts
function createLCG(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getTodayDateSeed(): number {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

// ── Shared: polyline with quadratic bezier corners ────────────
// Used for player path AND zigzag wall bends.
function polylineWithBezierCorners(
  pts: [number, number][], r: number
): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = i < pts.length - 1 ? pts[i + 1] : null;
    if (next) {
      const inDx = curr[0] - prev[0], inDy = curr[1] - prev[1];
      const inLen = Math.sqrt(inDx * inDx + inDy * inDy);
      const inNx = inDx / inLen, inNy = inDy / inLen;
      const inR = Math.min(r, inLen * 0.42);
      const outDx = next[0] - curr[0], outDy = next[1] - curr[1];
      const outLen = Math.sqrt(outDx * outDx + outDy * outDy);
      const outNx = outDx / outLen, outNy = outDy / outLen;
      const outR = Math.min(r, outLen * 0.42);
      d += ` L${curr[0] - inNx * inR},${curr[1] - inNy * inR}`;
      d += ` Q${curr[0]},${curr[1]} ${curr[0] + outNx * outR},${curr[1] + outNy * outR}`;
    } else {
      d += ` L${curr[0]},${curr[1]}`;
    }
  }
  return d;
}

// ── Wall chain builder ─────────────────────────────────────────
// Groups collinear adjacent wall segments into maximal straight runs.
function buildWallChains(
  grid: CellData[][], cols: number, rows: number, cellSize: number
): [number, number, number, number][] {
  const hByY = new Map<number, Set<number>>();
  const vByX = new Map<number, Set<number>>();

  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const cell = grid[cy]?.[cx];
      if (!cell) continue;
      const px = cx * cellSize, py = cy * cellSize;

      if (cy === 0 && cell.walls[0]) {
        if (!hByY.has(py)) hByY.set(py, new Set());
        hByY.get(py)!.add(px);
      }
      if (cell.walls[2]) {
        const wy = py + cellSize;
        if (!hByY.has(wy)) hByY.set(wy, new Set());
        hByY.get(wy)!.add(px);
      }
      if (cx === 0 && cell.walls[3]) {
        if (!vByX.has(px)) vByX.set(px, new Set());
        vByX.get(px)!.add(py);
      }
      if (cell.walls[1]) {
        const wx = px + cellSize;
        if (!vByX.has(wx)) vByX.set(wx, new Set());
        vByX.get(wx)!.add(py);
      }
    }
  }

  const chains: [number, number, number, number][] = [];

  hByY.forEach((xSet, y) => {
    const sorted = Array.from(xSet).sort((a, b) => a - b);
    let start = sorted[0];
    for (let i = 1; i <= sorted.length; i++) {
      if (i === sorted.length || sorted[i] !== sorted[i - 1] + cellSize) {
        chains.push([start, y, sorted[i - 1] + cellSize, y]);
        if (i < sorted.length) start = sorted[i];
      }
    }
  });

  vByX.forEach((ySet, x) => {
    const sorted = Array.from(ySet).sort((a, b) => a - b);
    let start = sorted[0];
    for (let i = 1; i <= sorted.length; i++) {
      if (i === sorted.length || sorted[i] !== sorted[i - 1] + cellSize) {
        chains.push([x, start, x, sorted[i - 1] + cellSize]);
        if (i < sorted.length) start = sorted[i];
      }
    }
  });

  chains.sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    if (a[0] !== b[0]) return a[0] - b[0];
    if (a[3] !== b[3]) return a[3] - b[3];
    return a[2] - b[2];
  });

  return chains;
}

// ── Wall path — perfectly straight lines, no curves, no zigzag ──
function chainToPath(x1: number, y1: number, x2: number, y2: number): string {
  return `M${x1},${y1}L${x2},${y2}`;
}

// ── CHANGE 4: Player path — bezier corners at radius 35% of cell ─
function buildPlayerPath(path: [number, number][], cellSize: number): string {
  if (path.length === 0) return '';
  const half = cellSize / 2;
  if (path.length === 1)
    return `M${path[0][0] * cellSize + half},${path[0][1] * cellSize + half}`;

  const pts = path.map(([x, y]): [number, number] => [
    x * cellSize + half, y * cellSize + half,
  ]);
  return polylineWithBezierCorners(pts, cellSize * 0.35);
}

// ─────────────────────────────────────────────────────────────
export default function MazeRenderer({
  grid, cols, rows, path, hintCell, wallHit, completed,
  currentPage = 0, bridges = [], barriers = [],
  utensil = DEFAULT_UTENSIL,
  cellSize: propCellSize,
  startX = 0, startY = 0,
  exitX: propExitX, exitY: propExitY, exitPage = 1,
}: MazeRendererProps) {
  const exitX = propExitX ?? cols - 1;
  const exitY = propExitY ?? rows - 1;

  const containerRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState(propCellSize ?? 28);
  const dateSeed = useMemo(() => getTodayDateSeed(), []);

  useEffect(() => {
    if (propCellSize) { setCellSize(propCellSize); return; }
    function update() {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      setCellSize(Math.max(Math.floor(Math.min(width / cols, height / rows)), 8));
    }
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [cols, rows, propCellSize]);

  const W = cellSize * cols;
  const H = cellSize * rows;

  // ── Wall chains — no filter, slight stroke variation for hand-drawn feel ─
  const wallPathData = useMemo(() => {
    const chains = buildWallChains(grid, cols, rows, cellSize);
    const rng = createLCG(dateSeed);
    return chains.map(([x1, y1, x2, y2]) => {
      const d = chainToPath(x1, y1, x2, y2);
      const sw = 1.5 + rng() * 1.2; // 1.5–2.7 px slight variation
      return { d, sw };
    });
  }, [grid, cols, rows, cellSize, dateSeed]);

  // ── Corner ink blobs ──────────────────────────────────────────
  const cornerBlobs = useMemo(() => {
    if (cellSize < 14) return [];
    const rng = createLCG(dateSeed + 7777);
    const blobs: [number, number][] = [];
    for (let vy = 0; vy <= rows; vy++)
      for (let vx = 0; vx <= cols; vx++)
        if (rng() < 0.55) blobs.push([vx, vy]);
    return blobs;
  }, [cols, rows, cellSize, dateSeed]);

  // ── Decorative wavy background lines ─────────────────────────
  const decorativeLines = useMemo(() => {
    if (cellSize < 12) return [];
    const rng = createLCG(dateSeed + 3333);
    const count = 7 + Math.floor(rng() * 4); // 7–10 lines
    const lines: { d: string; sw: number }[] = [];
    for (let i = 0; i < count; i++) {
      const yPos = rng() * H;
      const amp1 = rng() * 14 - 7;
      const amp2 = -(amp1 * (0.5 + rng() * 0.8));
      const midY = yPos + (amp1 + amp2) * 0.5;
      const d = `M0,${yPos} Q${W * 0.25},${yPos + amp1} ${W * 0.5},${midY} Q${W * 0.75},${yPos + amp2} ${W},${yPos}`;
      lines.push({ d, sw: 1 + rng() * 1.2 });
    }
    return lines;
  }, [W, H, cellSize, dateSeed]);

  // ── Player path ───────────────────────────────────────────────
  const pathD = useMemo(() => buildPlayerPath(path, cellSize), [path, cellSize]);

  const [ballX, ballY] = path.length > 0
    ? [path[path.length - 1][0] * cellSize + cellSize / 2,
       path[path.length - 1][1] * cellSize + cellSize / 2]
    : [startX * cellSize + cellSize / 2, startY * cellSize + cellSize / 2];

  const ballR = cellSize * 0.30;

  // ── Barriers for current page ─────────────────────────────────
  const pageBarriers = useMemo(
    () => barriers.filter(b => b.page === currentPage),
    [barriers, currentPage]
  );

  // ── Bridge dots ───────────────────────────────────────────────
  const bridgeDots = useMemo(() => {
    const dotR = Math.max(5, cellSize * 0.20);
    return bridges.map(b => {
      const edge = currentPage === 0 ? b.p1Edge : b.p2Edge;
      const pos  = currentPage === 0 ? b.p1Pos  : b.p2Pos;
      const cs   = cellSize;
      let cx: number, cy: number;
      if      (edge === 'right')  { cx = cols * cs;          cy = pos * cs + cs / 2; }
      else if (edge === 'left')   { cx = 0;                  cy = pos * cs + cs / 2; }
      else if (edge === 'top')    { cx = pos * cs + cs / 2;  cy = 0; }
      else                        { cx = pos * cs + cs / 2;  cy = rows * cs; }
      return { cx, cy, dotR };
    });
  }, [bridges, currentPage, cols, rows, cellSize]);

  // ── Completion shimmer ────────────────────────────────────────
  const [shimmerProgress, setShimmerProgress] = useState(0);
  useEffect(() => {
    if (!completed) { setShimmerProgress(0); return; }
    let frame: number;
    let start: number | null = null;
    function animate(ts: number) {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 1400, 1);
      setShimmerProgress(p);
      if (p < 1) frame = requestAnimationFrame(animate);
    }
    const delay = setTimeout(() => { frame = requestAnimationFrame(animate); }, 300);
    return () => { clearTimeout(delay); cancelAnimationFrame(frame); };
  }, [completed]);

  const pathColor = completed ? '#5abf6a' : '#004B49';

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center">
      <svg
        width={W} height={H} viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block', touchAction: 'none', borderRadius: 8 }}
      >
        <defs>
          {/* Only keep gradients and ball shadow — NO feTurbulence anywhere */}
          <linearGradient id="shimmerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5abf6a"/>
            <stop offset={`${Math.max(0, shimmerProgress * 100 - 15)}%`} stopColor="#5abf6a"/>
            <stop offset={`${shimmerProgress * 100}%`} stopColor="#ffffff" stopOpacity="0.9"/>
            <stop offset={`${Math.min(100, shimmerProgress * 100 + 15)}%`} stopColor="#5abf6a"/>
            <stop offset="100%" stopColor={completed ? '#5abf6a' : pathColor}/>
          </linearGradient>
          <radialGradient id="ballGrad" cx="38%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7"/>
            <stop offset="100%" stopColor={pathColor}/>
          </radialGradient>
          <filter id="ballShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0.5" dy="1.5" stdDeviation="1.5" floodOpacity="0.25"/>
          </filter>
        </defs>

        {/* Pure white background */}
        <rect width={W} height={H} fill="#ffffff" rx="6"/>

        {/* Decorative wavy background lines — no filter */}
        {decorativeLines.map((l, i) => (
          <path key={`dl${i}`} d={l.d}
            stroke="#004B49" strokeWidth={l.sw} fill="none" opacity="0.13"
            strokeLinecap="round"/>
        ))}

        {/* Page watermark */}
        <text
          x={W - cellSize * 0.4} y={H - cellSize * 0.3}
          fontFamily="'Fredoka One', cursive"
          fontSize={Math.max(10, cellSize * 0.65)}
          fill="#1a1a2e" opacity={0.08}
          textAnchor="end" dominantBaseline="auto"
          style={{ userSelect: 'none', pointerEvents: 'none' }}
        >
          PAGE {currentPage + 1}
        </text>

        {/* Hint cell */}
        {hintCell && (
          <rect
            x={hintCell[0] * cellSize + 3} y={hintCell[1] * cellSize + 3}
            width={cellSize - 6} height={cellSize - 6}
            fill="#f5c842" rx={4}
            style={{ animation: 'hintPulse 0.9s ease-in-out infinite alternate' }}
          />
        )}

        {/* Start marker — filled diamond */}
        {(() => {
          const cx = startX * cellSize + cellSize / 2;
          const cy = startY * cellSize + cellSize / 2;
          const r  = Math.max(4, cellSize * 0.28);
          return (
            <g>
              <circle cx={cx} cy={cy} r={r + 3} fill="#ffffff" opacity={0.9}/>
              <circle cx={cx} cy={cy} r={r} fill="#f5c842"/>
              <circle cx={cx} cy={cy} r={r * 0.45} fill="#12121e" opacity={0.5}/>
            </g>
          );
        })()}

        {/* Exit marker — only shown on the correct page */}
        {currentPage === exitPage && (() => {
          const cx = exitX * cellSize + cellSize / 2;
          const cy = exitY * cellSize + cellSize / 2;
          const r  = Math.max(5, cellSize * 0.32);
          return (
            <g style={{ animation: 'flagFloat 1.8s ease-in-out infinite' }}>
              <circle cx={cx} cy={cy} r={r + 3} fill="#ffffff" opacity={0.9}/>
              <circle cx={cx} cy={cy} r={r} fill="none" stroke="#5abf6a"
                strokeWidth={Math.max(2, cellSize * 0.10)}/>
              <circle cx={cx} cy={cy} r={r * 0.42} fill="#5abf6a"/>
            </g>
          );
        })()}

        {/* Player traced path — CHANGE 1+4: no filter, 28% width */}
        {pathD && (
          <path
            d={pathD}
            stroke={completed ? 'url(#shimmerGrad)' : pathColor}
            strokeWidth={cellSize * utensil.strokeWidthFactor}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={utensil.opacity}
            style={{
              animation: wallHit ? 'wallWiggle 0.18s ease' : 'none',
              transition: completed ? 'stroke 0.4s ease' : 'none',
            }}
          />
        )}

        {/* Player ball */}
        {!completed && (
          <circle cx={ballX} cy={ballY} r={ballR}
            fill="url(#ballGrad)" filter="url(#ballShadow)"
            style={{ transition: 'cx 0.06s ease, cy 0.06s ease' }}
          />
        )}

        {/* ── WALLS — CHANGE 1+2+3: clean crisp paths, no filter, uniform 2.2px ── */}
        <g>
          {wallPathData.map((wp, i) => (
            <path
              key={i} d={wp.d}
              stroke={WALL_COLOR}
              strokeWidth={wp.sw}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
          {/* Corner ink blobs — small dots where walls meet */}
          {cornerBlobs.map(([vx, vy], i) => (
            <circle
              key={`b${i}`}
              cx={vx * cellSize} cy={vy * cellSize}
              r={Math.max(0.7, cellSize * 0.035)}
              fill={WALL_COLOR} opacity={0.5}
            />
          ))}
        </g>

        {/* Bridge exit dots — white ring + filled green dot */}
        {bridgeDots.map((d, i) => (
          <g key={`bd${i}`}>
            <circle cx={d.cx} cy={d.cy} r={d.dotR + 2.5}
              fill="#ffffff" opacity={0.95}/>
            <circle cx={d.cx} cy={d.cy} r={d.dotR}
              fill="#004B49" opacity={1}/>
          </g>
        ))}

        {/* Organic barriers — smooth bezier curves through jog points */}
        {pageBarriers.map(barrier => {
          const cs = cellSize;
          // Convert staircase dual-path to smooth bezier through pixel coords
          const pixelPts = barrier.dualPath.map(([vx, vy]): [number, number] => [vx * cs, vy * cs]);
          const pathStr = polylineWithBezierCorners(pixelPts, cs * 0.55);
          const labelFs = Math.max(8, cs * 0.48);
          const [lx, ly] = barrier.dualPath[0];
          return (
            <g key={`br${barrier.page}${barrier.index}`}>
              <path d={pathStr}
                stroke={BARRIER_COLOR}
                strokeWidth={Math.max(5, cs * 0.22)}
                strokeLinecap="round" strokeLinejoin="round"
                fill="none" opacity={0.9}/>
              <path d={pathStr}
                stroke="#ffffff"
                strokeWidth={Math.max(2, cs * 0.07)}
                strokeLinecap="round" strokeLinejoin="round"
                fill="none" opacity={0.35}/>
              <text
                x={lx * cs + cs * 0.4} y={ly * cs - labelFs * 0.4}
                fontFamily="'Fredoka One', cursive"
                fontSize={labelFs} fill={BARRIER_COLOR} opacity={0.65}
                dominantBaseline="auto"
                style={{ userSelect: 'none', pointerEvents: 'none' }}
              >
                BARRIER {barrier.index}
              </text>
            </g>
          );
        })}

        <style>{`
          @keyframes hintPulse { from { opacity:.3; } to { opacity:.78; } }
          @keyframes flagFloat { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-3px); } }
          @keyframes wallWiggle {
            0%   { transform:translateX(0); }
            20%  { transform:translateX(-3px); }
            55%  { transform:translateX(5px); }
            80%  { transform:translateX(-3px); }
            100% { transform:translateX(0); }
          }
        `}</style>
      </svg>
    </div>
  );
}
