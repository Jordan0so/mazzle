// Contextual hint system for MAZZLE
import type { Direction } from './maze';

export interface HintContext {
  x: number;
  y: number;
  currentPage: 0 | 1;
  hintsUsed: number;
  moves: number;
  backtracks: number;
  wallHits: number;
  lastWallDir?: Direction;
  cols: number;
  rows: number;
}

export interface HintResult {
  message: string;
  nextCell: [number, number] | null;
}

// ── Message pools by context ──────────────────────────────────

const MESSAGES: Record<string, string[]> = {
  needsBridge: [
    "The exit is on the second page. Look for the openings at the maze edges — those are your way through.",
    "Bridge exits mark the edge of this page. Walk into them to cross over.",
    "You've been on page 1 a while. The exit waits on page 2, past one of the edge openings.",
    "The maze has two sides. The gap in the border is the door between them.",
    "Find an opening at the edge of this page. Step through it to continue.",
  ],

  sameWallRepeatedly: [
    "That wall. Has not. Moved. I've been watching. It's not going to.",
    "Bold persistence. Wrong direction, technically, but very bold.",
    "At what point does trying the same thing and expecting different results become a personality trait?",
    "The wall would like you to know it has no intention of opening. It's committed.",
    "You've hit that exact spot multiple times. The wall remembers. It's not impressed.",
    "I respect the dedication. I do not respect the direction. Try literally anywhere else.",
  ],

  highBacktracks: [
    "You've been here. And here before that. And here before that. Your path looks like modern art.",
    "What if you... didn't go back? Just once. As a treat.",
    "Your route looks like my inner monologue when I'm grocery shopping.",
    "The maze respects commitment. Even commitment to the wrong direction.",
    "Every step backward is experience. Expensive experience. But experience.",
    "At some point exploration becomes documentation. You're well past that point.",
  ],

  highMoves: [
    "Quick math: at this pace, you'll finish approximately... eventually. Probably.",
    "The maze is starting to feel familiar. Like a hometown you return to too often.",
    "You've visited more of this maze than most people visit their own neighborhoods.",
    "I am not judging your move count. I just want you to know I can see it.",
    "Efficiency is overrated. Thoroughness is underrated. You are extremely thorough.",
  ],

  onPageTwo: [
    "You're on page 2. The exit is in the bottom-right corner. Keep pushing.",
    "The finish line exists in this page. Bottom-right corner. Head there.",
    "You're close. Page 2, bottom-right. Don't stop now.",
    "Almost there. The exit is waiting at (cols-1, rows-1). You know where that is.",
  ],

  usedHintBefore: [
    "Back again. We're basically solving this together now. Partners.",
    "What if you tried trusting yourself? Just once? Just to see what happens?",
    "I'll help. But I want you to know I believe in you.",
    "The fact that you're asking again tells me something. The maze would agree.",
  ],

  default: [
    "The path exists. Everything in MAZZLE has a solution.",
    "The maze is solvable. I know this because I watched it get generated.",
    "Somewhere between where you are and where you're going, there's a move that makes sense.",
    "Consider your position. Consider the edge of the page.",
    "Sometimes the right move is the one you haven't tried yet.",
  ],
};

function pick(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Main hint function ────────────────────────────────────────
export function getHint(ctx: HintContext): string {
  const { currentPage, hintsUsed, moves, backtracks, wallHits, lastWallDir } = ctx;

  let category = 'default';

  if (currentPage === 0 && moves > 15) {
    category = 'needsBridge';
  } else if (currentPage === 1) {
    category = 'onPageTwo';
  } else if (wallHits > 0 && lastWallDir && wallHits >= 3) {
    category = 'sameWallRepeatedly';
  } else if (backtracks > 8) {
    category = 'highBacktracks';
  } else if (moves > 200) {
    category = 'highMoves';
  } else if (hintsUsed > 0) {
    category = 'usedHintBefore';
  }

  return pick(MESSAGES[category] ?? MESSAGES.default);
}
