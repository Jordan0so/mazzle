// Scoring system for MAZZLE — 100-point base, deduction model

export type Difficulty = 'easy' | 'medium' | 'hard' | 'mazzle';

const PAR_TIMES: Record<Difficulty, number> = {
  easy:   90,
  medium: 180,
  hard:   270,
  mazzle: 420,
};

export interface ScoreBreakdown {
  label: string;
  value: number | string;  // displayed quantity (e.g. "×12")
  points: number;          // positive or negative
}

export interface ScoreResult {
  total: number;           // 0–100
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  comment: string;
  breakdown: ScoreBreakdown[];
}

export interface ScoreInput {
  time: number;            // seconds elapsed
  wallHits: number;
  hintsUsed: number;
  backtracks: number;
  difficulty: Difficulty;
}

const GRADE_THRESHOLDS: [number, ScoreResult['grade']][] = [
  [90, 'S'],
  [74, 'A'],
  [54, 'B'],
  [34, 'C'],
  [0,  'D'],
];

const GRADE_COMMENTS: Record<ScoreResult['grade'], string> = {
  S: 'Flawless. Seriously impressive.',
  A: 'Really clean run. Nice work.',
  B: 'Solid maze, some rough edges.',
  C: 'You got there. Room to improve.',
  D: 'The maze won this round.',
};

export function calculateScore(input: ScoreInput): ScoreResult {
  const breakdown: ScoreBreakdown[] = [];
  let total = 100;

  breakdown.push({ label: 'Base score', value: '', points: 100 });

  // Wall hits: −2 each
  if (input.wallHits > 0) {
    const p = -(input.wallHits * 2);
    breakdown.push({ label: 'Wall hits', value: `×${input.wallHits}`, points: p });
    total += p;
  }

  // Hints: −10 each
  if (input.hintsUsed > 0) {
    const p = -(input.hintsUsed * 10);
    breakdown.push({ label: 'Hints used', value: `×${input.hintsUsed}`, points: p });
    total += p;
  }

  // Backtracks: −3 each
  if (input.backtracks > 0) {
    const p = -(input.backtracks * 3);
    breakdown.push({ label: 'Backtracks', value: `×${input.backtracks}`, points: p });
    total += p;
  }

  // Time over par: −1 per 10s over
  const par = PAR_TIMES[input.difficulty];
  if (input.time > par) {
    const over = input.time - par;
    const p = -(Math.floor(over / 10) * 1);
    if (p < 0) {
      breakdown.push({
        label: 'Time over par',
        value: `+${over}s`,
        points: p,
      });
      total += p;
    }
  }

  total = Math.max(0, Math.min(100, total));

  const grade = (GRADE_THRESHOLDS.find(([t]) => total >= t) ?? [0, 'D'])[1] as ScoreResult['grade'];

  return {
    total,
    grade,
    comment: GRADE_COMMENTS[grade],
    breakdown,
  };
}
