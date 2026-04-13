'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  generateDualMaze,
  getTodaySeed,
  canMove,
  applyMove,
  getBridgeTransition,
  findHint,
  DIFFICULTY_CONFIG,
  type CellData,
  type Direction,
  type DualMazeData,
  type BridgePair,
  type OrganicBarrier,
  type DifficultyKey,
} from '@/lib/maze';
import { getStorage, setStorage, updateStreak, setAchievement } from '@/lib/storage';
import { playMove, playWallHit, playFlipRotate, playCompletion } from '@/lib/sound';
import { calculateScore } from '@/lib/score';
import Toast from '@/components/Toast';
import Confetti from '@/components/Confetti';
import AdRewarded from '@/components/AdRewarded';
import { useDarkMode } from '@/hooks/useDarkMode';
import { getActiveUtensil, type UtensilConfig } from '@/lib/utensils';

const MazeRenderer = dynamic(() => import('@/components/MazeRenderer'), { ssr: false });

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
}

const HintIcon = ({ used }: { used: number }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={used >= 2 ? 'var(--text-muted)' : 'currentColor'}>
    <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/>
  </svg>
);

// Crossing animation snapshot
type CrossingData = {
  dir: Direction;
  exitGrid: CellData[][];
  exitPath: [number,number][];
  exitPage: 0|1;
};

export default function MazePage() {
  const { dark } = useDarkMode();

  // ── Difficulty + utensil ───────────────────────────────────
  const [difficulty, setDifficulty] = useState<DifficultyKey>('hard');
  const [utensil, setUtensil] = useState<UtensilConfig | null>(null);

  // ── Maze state ─────────────────────────────────────────────
  const [dualMaze, setDualMaze] = useState<DualMazeData | null>(null);
  const [currentPage, setCurrentPage] = useState<0|1>(0);
  const [activeGrid, setActiveGrid] = useState<CellData[][]>([]);
  const [cols, setCols] = useState(23);
  const [rows, setRows] = useState(23);
  const [bridges, setBridges]   = useState<BridgePair[]>([]);
  const [barriers, setBarriers] = useState<OrganicBarrier[]>([]);

  // ── Player state ───────────────────────────────────────────
  const [pathA, setPathA] = useState<[number,number][]>([[0,0]]);
  const [pathB, setPathB] = useState<[number,number][]>([[0,0]]);
  // Start/exit positions from maze generation (randomised per puzzle)
  const [startPos, setStartPos] = useState<{ x: number; y: number; page: 0|1 }>({ x: 0, y: 0, page: 0 });
  const [exitPos,  setExitPos]  = useState<{ x: number; y: number; page: 0|1 }>({ x: 22, y: 22, page: 1 });
  const [hintCell, setHintCell] = useState<[number,number]|null>(null);
  const [hintMessage, setHintMessage] = useState<string|null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [moves, setMoves] = useState(0);
  const [backtracks, setBacktracks] = useState(0);
  const [wallHits, setWallHits] = useState(0);
  const [crossings, setCrossings] = useState(0);
  const [visitedCells, setVisitedCells] = useState<Set<string>>(new Set(['0,0']));

  // ── Animation state ────────────────────────────────────────
  const [crossing, setCrossing] = useState<CrossingData | null>(null);
  const [wallHitAnim, setWallHitAnim] = useState(false);
  const crossingBusy = useRef(false);

  // ── Cooldowns ──────────────────────────────────────────────
  const [hintCD, setHintCD] = useState(0);
  const MAX_HINT_CD = 45;

  // ── Game state ─────────────────────────────────────────────
  const [timer, setTimer] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completionVisible, setCompletionVisible] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [toast, setToast] = useState<string|null>(null);
  const [showReplayAd, setShowReplayAd] = useState(false);
  const [scoreResult, setScoreResult] = useState<ReturnType<typeof calculateScore>|null>(null);
  const [earnedAchievements, setEarnedAchievements] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  // ── Refs for callbacks ────────────────────────────────────
  const dualRef      = useRef(dualMaze);      dualRef.current      = dualMaze;
  const pageRef      = useRef(currentPage);   pageRef.current      = currentPage;
  const colsRef      = useRef(cols);          colsRef.current      = cols;
  const rowsRef      = useRef(rows);          rowsRef.current      = rows;
  const gridRef      = useRef(activeGrid);    gridRef.current      = activeGrid;
  const pathARef     = useRef(pathA);         pathARef.current     = pathA;
  const pathBRef     = useRef(pathB);         pathBRef.current     = pathB;
  const bridgesRef   = useRef(bridges);       bridgesRef.current   = bridges;
  const visitRef     = useRef(visitedCells);  visitRef.current     = visitedCells;
  const movesRef     = useRef(moves);         movesRef.current     = moves;
  const timerRef     = useRef(timer);         timerRef.current     = timer;
  const wallHRef     = useRef(wallHits);      wallHRef.current     = wallHits;
  const btRef        = useRef(backtracks);    btRef.current        = backtracks;
  const hintsRef     = useRef(hintsUsed);     hintsRef.current     = hintsUsed;
  const crossingsRef = useRef(crossings);     crossingsRef.current = crossings;
  const diffRef      = useRef(difficulty);    diffRef.current      = difficulty;

  const touchRef = useRef<{x:number;y:number}|null>(null);

  // Position helpers
  const currentPath = currentPage === 0 ? pathA : pathB;
  const [px, py] = currentPath[currentPath.length - 1];

  // ── Init ──────────────────────────────────────────────────
  useEffect(() => {
    setMounted(true);
    setUtensil(getActiveUtensil());
    const storedDiff = (sessionStorage.getItem('mazzle_difficulty') ?? 'hard') as DifficultyKey;
    const cfg = DIFFICULTY_CONFIG[storedDiff] ?? DIFFICULTY_CONFIG.hard;
    setDifficulty(storedDiff);
    setCols(cfg.cols);
    setRows(cfg.rows);

    const rate = cfg.wallRemovalMin + cfg.wallRemovalRange * 0.5;
    const dual = generateDualMaze(cfg.cols, cfg.rows, getTodaySeed(), storedDiff, rate);
    setDualMaze(dual);
    setActiveGrid(dual.startPage === 0 ? dual.gridA : dual.gridB);
    setBridges(dual.bridges);
    setBarriers(dual.barriers);
    setCurrentPage(dual.startPage);
    setStartPos({ x: dual.startX, y: dual.startY, page: dual.startPage });
    setExitPos({ x: dual.exitX, y: dual.exitY, page: dual.exitPage });
    const startArr: [number,number][] = [[dual.startX, dual.startY]];
    if (dual.startPage === 0) { setPathA(startArr); setPathB([[0,0]]); }
    else                       { setPathA([[0,0]]); setPathB(startArr); }
    setVisitedCells(new Set([`${dual.startX},${dual.startY}`]));
    setRunning(true);
  }, []);

  // ── Timer ─────────────────────────────────────────────────
  useEffect(() => {
    if (!running || paused || completed) return;
    const id = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [running, paused, completed]);

  // ── Hint cooldown ─────────────────────────────────────────
  useEffect(() => {
    if (hintCD <= 0) return;
    const id = setInterval(() => setHintCD(c => Math.max(0, c-1)), 1000);
    return () => clearInterval(id);
  }, [hintCD]);

  // ── Completion ────────────────────────────────────────────
  const handleComplete = useCallback(() => {
    setCompleted(true);
    setRunning(false);
    playCompletion();
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3500);
    setTimeout(() => setCompletionVisible(true), 700);

    const t  = timerRef.current;
    const m  = movesRef.current;
    const h  = hintsRef.current;
    const wh = wallHRef.current;
    const bt = btRef.current;
    const cr = crossingsRef.current;
    const vc = visitRef.current.size;
    const tc = colsRef.current * rowsRef.current;
    const diff = diffRef.current;

    const earned: string[] = [];
    if (h === 0)   earned.push('no_hints');
    if (cr === 1)  earned.push('single_crossing');
    if (bt === 0)  earned.push('perfect');
    if (vc >= tc)  earned.push('explorer');
    setEarnedAchievements(earned);
    earned.forEach(a => setAchievement(a, true));

    const score = calculateScore({ time: t, wallHits: wh, hintsUsed: h, backtracks: bt, difficulty: diff });
    setScoreResult(score);

    // Persist
    setStorage('mazzle_total_solved', ((getStorage('mazzle_total_solved') ?? 0) as number) + 1);
    setStorage('mazzle_total_hints', ((getStorage('mazzle_total_hints') ?? 0) as number) + h);
    if (bt === 0) setStorage('mazzle_perfect_paths', ((getStorage('mazzle_perfect_paths') ?? 0) as number) + 1);
    if (vc >= tc) setStorage('mazzle_full_explorers', ((getStorage('mazzle_full_explorers') ?? 0) as number) + 1);
    if (h === 0)  setStorage('mazzle_no_hint_runs', ((getStorage('mazzle_no_hint_runs') ?? 0) as number) + 1);
    if (cr === 1) setStorage('mazzle_single_crossing_runs', ((getStorage('mazzle_single_crossing_runs') ?? 0) as number) + 1);

    const bestTime  = getStorage('mazzle_best_hard_time') as number | null;
    const bestMoves = getStorage('mazzle_best_hard_moves') as number | null;
    if (!bestTime  || t < bestTime)  setStorage('mazzle_best_hard_time', t);
    if (!bestMoves || m < bestMoves) setStorage('mazzle_best_hard_moves', m);

    updateStreak();
    setShowReplayAd(!getStorage('mazzle_replayed_today'));
  }, []);

  // ── Bridge crossing ───────────────────────────────────────
  const handleBridgeCross = useCallback((dir: Direction, newPage: 0|1, newX: number, newY: number) => {
    if (crossingBusy.current) return;
    crossingBusy.current = true;

    const dual = dualRef.current!;
    const curPage = pageRef.current;
    const curGrid = gridRef.current;
    const curPath = curPage === 0 ? pathARef.current : pathBRef.current;

    // Snapshot exiting page
    const snap: CrossingData = { dir, exitGrid: curGrid, exitPath: [...curPath], exitPage: curPage };

    // Switch to new page
    const newGrid = newPage === 0 ? dual.gridA : dual.gridB;
    setActiveGrid(newGrid);
    setCurrentPage(newPage);
    setCrossings(c => c + 1);
    setMoves(m => m + 1);

    // Reset path on the new page to arrival position
    const arrival: [number,number][] = [[newX, newY]];
    if (newPage === 0) setPathA(arrival);
    else               setPathB(arrival);

    setVisitedCells(v => { const n = new Set(v); n.add(`${newX},${newY}`); return n; });

    // Start animation
    setCrossing(snap);
    playFlipRotate();

    setTimeout(() => {
      setCrossing(null);
      crossingBusy.current = false;
    }, 380);

    if (!running) setRunning(true);
    setHintCell(null);
    setHintMessage(null);
  }, [running]);

  // ── Move handler ──────────────────────────────────────────
  const handleMove = useCallback((dir: Direction) => {
    if (completed || paused || crossingBusy.current) return;
    const page    = pageRef.current;
    const grid    = gridRef.current;
    const c       = colsRef.current;
    const r       = rowsRef.current;
    const brs     = bridgesRef.current;
    const curPath = page === 0 ? pathARef.current : pathBRef.current;
    const [cx, cy] = curPath[curPath.length - 1];

    // Check bridge first — bridges override normal wall check
    const bridge = getBridgeTransition(brs, page, cx, cy, dir, c, r);
    if (bridge) {
      handleBridgeCross(dir, bridge.newPage, bridge.newX, bridge.newY);
      return;
    }

    if (canMove(grid, cx, cy, dir, c, r)) {
      const [nx, ny] = applyMove(cx, cy, dir);
      const prev = curPath.length >= 2 ? curPath[curPath.length - 2] : null;

      if (prev && prev[0] === nx && prev[1] === ny) {
        if (page === 0) setPathA(p => p.slice(0,-1));
        else             setPathB(p => p.slice(0,-1));
        setMoves(m => m+1);
        setBacktracks(b => b+1);
      } else {
        const np = [...curPath, [nx,ny] as [number,number]];
        if (page === 0) setPathA(np);
        else             setPathB(np);
        setMoves(m => m+1);
        setVisitedCells(v => { const n = new Set(v); n.add(`${nx},${ny}`); return n; });

        // Win: reach exit position on exit page
        if (page === dualRef.current?.exitPage && nx === dualRef.current?.exitX && ny === dualRef.current?.exitY) {
          handleComplete();
        }
      }
      if (!running) setRunning(true);
      playMove();
      setHintCell(null);
      setHintMessage(null);
    } else {
      playWallHit();
      setWallHits(w => w+1);
      setWallHitAnim(true);
      setTimeout(() => setWallHitAnim(false), 220);
    }
  }, [completed, paused, handleComplete, handleBridgeCross, running]);

  // ── Keyboard ──────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const map: Record<string,Direction> = {
        ArrowUp:'up', w:'up', W:'up',
        ArrowDown:'down', s:'down', S:'down',
        ArrowLeft:'left', a:'left', A:'left',
        ArrowRight:'right', d:'right', D:'right',
      };
      const d = map[e.key];
      if (d) { e.preventDefault(); handleMove(d); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleMove]);

  // ── Touch ─────────────────────────────────────────────────
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    touchRef.current = null;
    if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
    if (Math.abs(dx) > Math.abs(dy)) handleMove(dx > 0 ? 'right' : 'left');
    else handleMove(dy > 0 ? 'down' : 'up');
  };

  // ── HINT ─────────────────────────────────────────────────
  const handleHint = () => {
    if (hintsUsed >= 2 || hintCD > 0 || completed || !dualMaze) return;

    const nextCell = findHint(
      dualMaze.gridA, dualMaze.gridB,
      currentPage, px, py,
      cols, rows, bridges,
      dualMaze.exitPage, dualMaze.exitX, dualMaze.exitY
    );

    let message = 'Keep exploring — the exit could be on either page.';
    if (nextCell) {
      const dx = nextCell[0] - px;
      const dy = nextCell[1] - py;
      const dir = dy < 0 ? 'north' : dy > 0 ? 'south' : dx > 0 ? 'east' : 'west';
      message = hintsUsed > 0
        ? `Head ${dir}. You're getting there.`
        : `Move ${dir} from here.`;
    } else if (currentPage !== dualMaze.exitPage) {
      message = 'Find a bridge exit — an opening at the maze edge — to reach the other page.';
    }

    setHintMessage(message);
    setHintCell(nextCell);
    setHintsUsed(h => h+1);
    setHintCD(MAX_HINT_CD);
    if (nextCell) setTimeout(() => setHintCell(null), 4000);
  };

  // ── Replay ───────────────────────────────────────────────
  const handleReplay = () => {
    if (!dualMaze) return;
    setStorage('mazzle_replayed_today', true);
    const cfg = DIFFICULTY_CONFIG[diffRef.current];
    const rate = cfg.wallRemovalMin + cfg.wallRemovalRange * 0.5;
    // System B seed — unique every single replay session
    const practiceSeed = ((Date.now() * 31 + Math.floor(Math.random() * 999999)) % 2147483647) | 0;
    const newDual = generateDualMaze(cfg.cols, cfg.rows, practiceSeed, diffRef.current, rate);
    setDualMaze(newDual);
    setActiveGrid(newDual.startPage === 0 ? newDual.gridA : newDual.gridB);
    setBridges(newDual.bridges);
    setBarriers(newDual.barriers);
    setCurrentPage(newDual.startPage);
    setCols(cfg.cols); setRows(cfg.rows);
    setStartPos({ x: newDual.startX, y: newDual.startY, page: newDual.startPage });
    setExitPos({ x: newDual.exitX, y: newDual.exitY, page: newDual.exitPage });
    const newStart: [number,number][] = [[newDual.startX, newDual.startY]];
    if (newDual.startPage === 0) { setPathA(newStart); setPathB([[0,0]]); }
    else                          { setPathA([[0,0]]); setPathB(newStart); }
    setVisitedCells(new Set([`${newDual.startX},${newDual.startY}`]));
    setMoves(0); setTimer(0); setHintsUsed(0);
    setWallHits(0); setBacktracks(0); setCrossings(0);
    setHintCell(null); setHintMessage(null);
    setCompleted(false); setRunning(true);
    setEarnedAchievements([]); setShowReplayAd(false);
    setCompletionVisible(false); setScoreResult(null);
    setCrossing(null); crossingBusy.current = false;
  };

  const hud = dark ? '#181828' : '#12121e';
  const hudText = '#eeeef5';

  if (!mounted || !dualMaze || activeGrid.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="font-outfit font-semibold" style={{ color: 'var(--text-muted)' }}>Generating...</div>
      </div>
    );
  }

  // Slide animation CSS class names based on direction
  const slideExitClass = crossing ? `slide-exit-${crossing.dir}` : '';
  const slideEnterClass = crossing ? `slide-enter-${crossing.dir}` : '';

  const gradeColors: Record<string, string> = {
    S: 'var(--jungle)',
    A: '#B8860B',
    B: 'var(--choco)',
    C: '#888',
    D: 'var(--surface2)',
  };

  const achievementLabels: Record<string, string> = {
    no_hints: 'No hints',
    single_crossing: 'Single crossing',
    perfect: 'Perfect path',
    explorer: 'Explorer',
  };

  return (
    <main
      className="flex flex-col select-none overflow-hidden"
      style={{
        background: 'var(--bg)',
        touchAction: 'none',
        height: '100dvh',
        // Fallback for browsers without dvh support
        minHeight: '-webkit-fill-available',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      {hintMessage && (
        <div
          className="fixed z-40 rounded-2xl px-5 py-3 max-w-xs font-outfit text-sm"
          style={{
            top: 72, left: '50%', transform: 'translateX(-50%)',
            background: 'var(--text-primary)', color: 'var(--bg)',
            border: '2px solid var(--border)', boxShadow: '4px 4px 0 var(--shadow)',
            lineHeight: 1.5,
          }}
        >
          {hintMessage}
        </div>
      )}
      {showConfetti && <Confetti />}

      {/* ── HUD Top ── */}
      <div
        className="flex items-center justify-between px-4 py-2 flex-shrink-0"
        style={{ background: hud, borderBottom: `3px solid ${dark?'#3a3a5e':'#000'}` }}
      >
        <Link href="/">
          <span className="font-fredoka text-xl" style={{ color: hudText }}>MAZZLE</span>
        </Link>

        {/* Page indicator — two dots */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {[0, 1].map(p => (
              <div
                key={p}
                style={{
                  width: p === currentPage ? 10 : 7,
                  height: p === currentPage ? 10 : 7,
                  borderRadius: '50%',
                  background: p === currentPage ? 'var(--jungle)' : '#3a3a5e',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
          </div>
          <div
            className="font-outfit font-bold text-xl px-3 py-0.5 rounded-xl"
            style={{ background: '#f5c842', color: '#12121e', border: '2px solid rgba(0,0,0,0.2)' }}
          >
            {fmt(timer)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-outfit text-xs" style={{ color: '#9999b8' }}>{moves}mv</span>
          <button onClick={() => setPaused(p => !p)} style={{ color: hudText, padding: '0 4px' }}>
            {paused ? '▶' : '⏸'}
          </button>
        </div>
      </div>

      {/* Hint dots */}
      <div
        className="flex justify-end items-center gap-1.5 px-4 py-1 flex-shrink-0"
        style={{ background: hud, borderBottom: `1px solid ${dark?'#2a2a45':'#1a1a2e44'}` }}
      >
        <span className="font-outfit text-xs mr-1" style={{ color: '#9999b8' }}>hints</span>
        {Array.from({length:2}, (_,i) => (
          <div key={i} className="rounded-full transition-all" style={{
            width:7, height:7,
            background: i < (2-hintsUsed) ? 'var(--blue)' : 'var(--surface3)',
          }}/>
        ))}
      </div>

      {/* ── Pause overlay — fully opaque so puzzle can't be studied ── */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center" style={{ background: 'var(--bg)' }}>
          <div className="card-lg p-8 flex flex-col items-center gap-4" style={{ background: 'var(--surface)' }}>
            <div className="font-outfit font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Paused</div>
            <button onClick={() => setPaused(false)} className="chunky-btn btn-jungle px-8 py-3">Resume</button>
            <Link href="/"><button className="chunky-btn py-2 px-6 text-sm" style={{ background:'var(--surface2)', color:'var(--text-primary)' }}>Home</button></Link>
          </div>
        </div>
      )}

      {/* ── Maze ── */}
      <div className="flex-1 flex items-center justify-center min-h-0 px-2 py-1 relative overflow-hidden">
        {crossing ? (
          <>
            {/* Exiting page */}
            <div className={`absolute inset-0 flex items-center justify-center ${slideExitClass}`}>
              <MazeRenderer
                grid={crossing.exitGrid}
                cols={cols}
                rows={rows}
                path={crossing.exitPath}
                hintCell={null}
                wallHit={false}
                completed={false}
                currentPage={crossing.exitPage}
                bridges={bridges}
                barriers={barriers}
                utensil={utensil ?? undefined}
                startX={startPos.x} startY={startPos.y}
                exitX={exitPos.x} exitY={exitPos.y} exitPage={exitPos.page}
              />
            </div>
            {/* Entering page */}
            <div className={`absolute inset-0 flex items-center justify-center ${slideEnterClass}`}>
              <MazeRenderer
                grid={activeGrid}
                cols={cols}
                rows={rows}
                path={currentPage === 0 ? pathA : pathB}
                hintCell={null}
                wallHit={false}
                completed={false}
                currentPage={currentPage}
                bridges={bridges}
                barriers={barriers}
                utensil={utensil ?? undefined}
                startX={startPos.x} startY={startPos.y}
                exitX={exitPos.x} exitY={exitPos.y} exitPage={exitPos.page}
              />
            </div>
          </>
        ) : (
          <MazeRenderer
            grid={activeGrid}
            cols={cols}
            rows={rows}
            path={currentPage === 0 ? pathA : pathB}
            hintCell={hintCell}
            wallHit={wallHitAnim}
            completed={completed}
            currentPage={currentPage}
            bridges={bridges}
            barriers={barriers}
            utensil={utensil ?? undefined}
            startX={startPos.x} startY={startPos.y}
            exitX={exitPos.x} exitY={exitPos.y} exitPage={exitPos.page}
          />
        )}
      </div>

      {/* ── HUD Bottom — HINT only ── */}
      <div
        className="flex items-center justify-center px-3 pt-2 gap-2 flex-shrink-0"
        style={{
          borderTop: `3px solid ${dark?'#3a3a5e':'#12121e'}`,
          background: 'var(--surface)',
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        <button
          onClick={handleHint}
          disabled={hintsUsed >= 2 || hintCD > 0 || completed}
          className="flex flex-col items-center gap-1 px-6 py-2.5 rounded-2xl transition-all select-none"
          style={{
            background: (hintsUsed >= 2 || hintCD > 0) ? 'var(--surface2)' : 'var(--blue)22',
            border: `2px solid ${(hintsUsed >= 2 || hintCD > 0) ? 'var(--surface3)' : 'var(--blue)'}`,
            boxShadow: (hintsUsed >= 2 || hintCD > 0) ? 'none' : '0 4px 0 var(--blue)66',
            color: (hintsUsed >= 2 || hintCD > 0) ? 'var(--text-muted)' : 'var(--blue)',
            opacity: (hintsUsed >= 2 || completed) ? 0.65 : 1,
            minWidth: 90,
          }}
        >
          <div style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {hintCD > 0
              ? <span className="font-outfit font-bold text-base">{hintCD}</span>
              : <HintIcon used={hintsUsed} />
            }
          </div>
          <span className="font-outfit font-bold text-xs tracking-wide">HINT</span>
        </button>
      </div>

      {/* ── Completion card ── */}
      {completed && completionVisible && scoreResult && (
        <div
          className="fixed inset-0 flex items-end justify-center z-50 pb-3 px-3"
          style={{ background:'rgba(14,14,24,0.78)', backdropFilter:'blur(6px)' }}
        >
          <div
            className="card-lg w-full max-w-md overflow-y-auto"
            style={{ background:'var(--surface)', maxHeight:'90vh', animation:'springIn 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards' }}
          >
            {/* Grade header */}
            <div
              className="flex flex-col items-center py-5 px-6 rounded-t-3xl"
              style={{ background: gradeColors[scoreResult.grade] ?? 'var(--surface2)' }}
            >
              <div className="font-outfit font-bold" style={{ fontSize:'4rem', lineHeight:1, color: '#fff' }}>
                {scoreResult.grade}
              </div>
              <div className="font-outfit font-bold text-xl" style={{ color: '#fff' }}>
                {scoreResult.total} / 100
              </div>
              <div className="font-outfit text-sm opacity-85 text-center mt-1" style={{ color: '#fff' }}>
                {scoreResult.comment}
              </div>
            </div>

            <div className="px-5 py-4 flex flex-col gap-3">
              {/* Stats row */}
              <div className="flex gap-3">
                <div className="flex-1 rounded-xl p-3 text-center" style={{ background:'var(--surface2)', border:'1px solid var(--border)' }}>
                  <div className="font-outfit font-bold text-2xl" style={{ color:'var(--yellow)' }}>
                    {scoreResult.total}
                  </div>
                  <div className="font-outfit text-xs" style={{ color:'var(--text-muted)' }}>score</div>
                </div>
                <div className="flex-1 rounded-xl p-3 text-center" style={{ background:'var(--surface2)', border:'1px solid var(--border)' }}>
                  <div className="font-outfit font-bold text-2xl" style={{ color:'var(--text-primary)' }}>{fmt(timer)}</div>
                  <div className="font-outfit text-xs" style={{ color:'var(--text-muted)' }}>time</div>
                </div>
                <div className="flex-1 rounded-xl p-3 text-center" style={{ background:'var(--surface2)', border:'1px solid var(--border)' }}>
                  <div className="font-outfit font-bold text-2xl" style={{ color:'var(--text-primary)' }}>{moves}</div>
                  <div className="font-outfit text-xs" style={{ color:'var(--text-muted)' }}>moves</div>
                </div>
              </div>

              {/* Score breakdown */}
              <div className="rounded-xl overflow-hidden" style={{ border:'1px solid var(--border)' }}>
                {scoreResult.breakdown.map((row, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-3 py-1.5 font-outfit text-xs"
                    style={{ background: i%2===0 ? 'var(--surface2)' : 'var(--surface)', borderBottom: i < scoreResult.breakdown.length-1 ? '1px solid var(--surface3)' : 'none' }}
                  >
                    <span style={{ color:'var(--text-secondary)' }}>{row.label}</span>
                    <div className="flex items-center gap-2">
                      {row.value && <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{row.value}</span>}
                      <span className="font-semibold" style={{ color: row.points >= 0 ? 'var(--mint)' : 'var(--coral)' }}>
                        {row.points >= 0 ? '+' : ''}{row.points}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Achievements */}
              {earnedAchievements.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {earnedAchievements.map(a => (
                    <span key={a} className="font-outfit font-semibold text-xs px-3 py-1 rounded-full"
                      style={{ background:'var(--jungle)', color:'#fff', border:'1px solid var(--jungle-dk)' }}>
                      {achievementLabels[a] ?? a}
                    </span>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`MAZZLE ${scoreResult.grade} — ${scoreResult.total}/100 in ${fmt(timer)} · playmazzle.com`);
                    setToast('Copied!');
                  }}
                  className="chunky-btn btn-jungle w-full py-3 text-sm"
                >
                  SHARE RESULT
                </button>
                <div className="flex gap-2">
                  <button onClick={handleReplay} className="chunky-btn flex-1 py-2.5 text-sm" style={{ background:'var(--surface2)', color:'var(--text-primary)' }}>
                    PLAY AGAIN
                  </button>
                  <Link href="/" className="flex-1">
                    <button className="chunky-btn w-full py-2.5 text-sm" style={{ background:'var(--surface2)', color:'var(--text-primary)' }}>
                      HOME
                    </button>
                  </Link>
                </div>
                {showReplayAd && (
                  <AdRewarded onReward={handleReplay} label="Watch ad to replay with new seed" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes springIn {
          from { transform: scale(0.7) translateY(60px); opacity:0; }
          to   { transform: scale(1) translateY(0); opacity:1; }
        }
        /* Slide exit animations */
        .slide-exit-right { animation: slideExitRight 380ms ease-in-out forwards; }
        .slide-exit-left  { animation: slideExitLeft  380ms ease-in-out forwards; }
        .slide-exit-up    { animation: slideExitUp    380ms ease-in-out forwards; }
        .slide-exit-down  { animation: slideExitDown  380ms ease-in-out forwards; }
        /* Slide enter animations */
        .slide-enter-right { animation: slideEnterRight 380ms ease-in-out forwards; }
        .slide-enter-left  { animation: slideEnterLeft  380ms ease-in-out forwards; }
        .slide-enter-up    { animation: slideEnterUp    380ms ease-in-out forwards; }
        .slide-enter-down  { animation: slideEnterDown  380ms ease-in-out forwards; }

        @keyframes slideExitRight  { from{transform:translateX(0)}      to{transform:translateX(-110%)} }
        @keyframes slideEnterRight { from{transform:translateX(110%)}    to{transform:translateX(0)} }
        @keyframes slideExitLeft   { from{transform:translateX(0)}       to{transform:translateX(110%)} }
        @keyframes slideEnterLeft  { from{transform:translateX(-110%)}   to{transform:translateX(0)} }
        @keyframes slideExitUp     { from{transform:translateY(0)}       to{transform:translateY(-110%)} }
        @keyframes slideEnterUp    { from{transform:translateY(110%)}    to{transform:translateY(0)} }
        @keyframes slideExitDown   { from{transform:translateY(0)}       to{transform:translateY(110%)} }
        @keyframes slideEnterDown  { from{transform:translateY(-110%)}   to{transform:translateY(0)} }
      `}</style>
    </main>
  );
}
