// LocalStorage helpers for MAZZLE player data

export interface MazzleStorage {
  mazzle_player_name: string;
  mazzle_streak: number;
  mazzle_longest_streak: number;
  mazzle_last_played: string;
  mazzle_best_easy_time: number;
  mazzle_best_medium_time: number;
  mazzle_best_hard_time: number;
  mazzle_best_mazzlemode_time: number;
  mazzle_best_easy_moves: number;
  mazzle_best_medium_moves: number;
  mazzle_best_hard_moves: number;
  mazzle_best_mazzlemode_moves: number;
  mazzle_total_solved: number;
  mazzle_total_hints: number;
  mazzle_perfect_paths: number;
  mazzle_full_explorers: number;
  mazzle_no_hint_runs: number;
  mazzle_no_mechanic_runs: number;
  mazzle_single_crossing_runs: number;
  mazzle_utensil: string;
  mazzle_sound_enabled: boolean;
  mazzle_plus: boolean;
  mazzle_plus_purchased: boolean;
  mazzle_replayed_today: boolean;
}

export function getStorage<K extends keyof MazzleStorage>(key: K): MazzleStorage[K] | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(key);
    if (val === null) return null;
    try {
      return JSON.parse(val) as MazzleStorage[K];
    } catch {
      return val as unknown as MazzleStorage[K];
    }
  } catch {
    return null;
  }
}

export function setStorage<K extends keyof MazzleStorage>(key: K, value: MazzleStorage[K]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function getAchievement(name: string): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(`mazzle_achievement_${name}`) === 'true';
}

export function setAchievement(name: string, value: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`mazzle_achievement_${name}`, value ? 'true' : 'false');
}

export function isNewDay(): boolean {
  const lastPlayed = getStorage('mazzle_last_played');
  const today = getTodayString();
  return lastPlayed !== today;
}

export function getTodayString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getDailyNumber(): number {
  // Launch date: April 12, 2026 = Day 1
  const start = new Date('2026-04-12');
  start.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function updateStreak(): void {
  const today = getTodayString();
  const lastPlayed = getStorage('mazzle_last_played');

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  let streak = getStorage('mazzle_streak') ?? 0;
  const longest = getStorage('mazzle_longest_streak') ?? 0;

  if (lastPlayed === yesterdayStr) {
    streak = streak + 1;
  } else if (lastPlayed !== today) {
    streak = 1;
  }

  setStorage('mazzle_streak', streak);
  setStorage('mazzle_longest_streak', Math.max(longest, streak));
  setStorage('mazzle_last_played', today);
}

export function hasMazzlePlus(): boolean {
  return getStorage('mazzle_plus') === true;
}
