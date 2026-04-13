'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getStorage, getAchievement } from '@/lib/storage';
import { useDarkMode } from '@/hooks/useDarkMode';

function fmtTime(s: number | null) {
  if (!s) return '—';
  const m = Math.floor(s / 60), sec = s % 60;
  return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

interface Stats {
  playerName: string;
  totalSolved: number;
  streak: number;
  longestStreak: number;
  bestTime: number | null;
  bestMoves: number | null;
  totalHints: number;
  perfectPaths: number;
  fullExplorers: number;
  noHintRuns: number;
  noMechanicRuns: number;
  achievements: Record<string, boolean>;
}

function getPersonality(s: Stats): { title: string; desc: string } {
  if (s.bestTime && s.bestTime < 150) return { title: 'The Speedrunner', desc: 'Blazing through every day.' };
  if (s.fullExplorers > 3)            return { title: 'The Explorer', desc: 'No cell left unvisited.' };
  if (s.noHintRuns > 5)               return { title: 'The Purist', desc: 'Hints? Never heard of them.' };
  if (s.perfectPaths > 5)             return { title: 'The Perfectionist', desc: 'Not a step wasted.' };
  if (s.noMechanicRuns > 5)           return { title: 'The Classicist', desc: 'Finds the shortest path every time.' };
  if (s.totalHints > 15)              return { title: 'The Strategist', desc: 'Smart play over brute force.' };
  return { title: 'The Daily Mazzler', desc: 'Showing up every day is the win.' };
}

const ACH_DEFS = [
  { id: 'no_hints',        label: 'No Hints Run',    desc: 'Complete without hints' },
  { id: 'single_crossing', label: 'Single Crossing', desc: 'Cross pages only once' },
  { id: 'perfect',         label: 'Perfect Path',    desc: 'Zero backtracks' },
  { id: 'explorer',        label: 'Full Explorer',   desc: 'Visit every cell' },
];

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [mounted, setMounted] = useState(false);
  const { dark, toggle } = useDarkMode();

  useEffect(() => {
    setMounted(true);
    setStats({
      playerName:     (getStorage('mazzle_player_name') as string) ?? 'Player',
      totalSolved:    (getStorage('mazzle_total_solved') as number) ?? 0,
      streak:         (getStorage('mazzle_streak') as number) ?? 0,
      longestStreak:  (getStorage('mazzle_longest_streak') as number) ?? 0,
      bestTime:       getStorage('mazzle_best_hard_time') as number | null,
      bestMoves:      getStorage('mazzle_best_hard_moves') as number | null,
      totalHints:     (getStorage('mazzle_total_hints') as number) ?? 0,
      perfectPaths:   (getStorage('mazzle_perfect_paths') as number) ?? 0,
      fullExplorers:  (getStorage('mazzle_full_explorers') as number) ?? 0,
      noHintRuns:     (getStorage('mazzle_no_hint_runs') as number) ?? 0,
      noMechanicRuns: (getStorage('mazzle_no_mechanic_runs') as number) ?? 0,
      achievements:   Object.fromEntries(ACH_DEFS.map((a) => [a.id, getAchievement(a.id)])),
    });
  }, []);

  if (!mounted || !stats) return null;

  const p = getPersonality(stats);

  const overviewStats = [
    { label: 'Solved',        value: stats.totalSolved,    color: 'var(--mint)' },
    { label: 'Streak',        value: stats.streak,         color: 'var(--coral)' },
    { label: 'Best Streak',   value: stats.longestStreak,  color: 'var(--yellow)' },
  ];

  const lifetimeStats = [
    { label: 'Hints Used',      value: stats.totalHints },
    { label: 'Perfect Paths',   value: stats.perfectPaths },
    { label: 'Full Explorations', value: stats.fullExplorers },
    { label: 'No-Hint Runs',    value: stats.noHintRuns },
    { label: 'No-Mechanic Runs', value: stats.noMechanicRuns },
  ];

  return (
    <main className="min-h-screen flex flex-col items-center" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-lg px-5 pt-6 pb-3 flex items-center justify-between">
        <Link href="/">
          <button className="chunky-btn py-2 px-4 text-sm" style={{ background: 'var(--surface)', color: 'var(--text-primary)' }}>
            ← Back
          </button>
        </Link>
        <div className="font-outfit font-bold text-xl" style={{ color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
          MY STATS
        </div>
        <button
          onClick={toggle}
          className="rounded-xl px-2.5 py-1.5 text-sm"
          style={{ background: 'var(--surface)', border: '2px solid var(--border)', color: 'var(--text-secondary)' }}
        >
          {dark ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="w-full max-w-lg px-5 pb-12 flex flex-col gap-4">
        {/* Personality card */}
        <div
          className="rounded-2xl p-6 text-center"
          style={{
            background: 'var(--text-primary)',
            border: '3px solid var(--border)',
            animation: 'fadeUp 0.4s ease forwards',
          }}
        >
          <div className="font-outfit font-bold text-2xl" style={{ color: 'var(--yellow)' }}>{p.title}</div>
          <div className="font-outfit text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{p.desc}</div>
          <div className="font-outfit font-semibold text-base mt-3" style={{ color: 'var(--surface)' }}>
            {stats.playerName}
          </div>
        </div>

        {/* Overview */}
        <div className="grid grid-cols-3 gap-3">
          {overviewStats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl p-3 text-center"
              style={{
                background: 'var(--surface)',
                border: '2px solid var(--border)',
                boxShadow: `3px 3px 0 ${s.color}`,
              }}
            >
              <div className="font-outfit font-bold text-2xl" style={{ color: s.color }}>{s.value}</div>
              <div className="font-outfit text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Best records */}
        <div className="card rounded-2xl p-4">
          <div className="font-outfit font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            Personal Bests
          </div>
          <div className="flex gap-3">
            <div
              className="flex-1 rounded-xl p-3 text-center"
              style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
            >
              <div className="font-outfit font-bold text-2xl" style={{ color: 'var(--yellow)' }}>{fmtTime(stats.bestTime)}</div>
              <div className="font-outfit text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Best Time</div>
            </div>
            <div
              className="flex-1 rounded-xl p-3 text-center"
              style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
            >
              <div className="font-outfit font-bold text-2xl" style={{ color: 'var(--blue)' }}>{stats.bestMoves ?? '—'}</div>
              <div className="font-outfit text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Best Moves</div>
            </div>
          </div>
        </div>

        {/* Lifetime */}
        <div className="card rounded-2xl p-4">
          <div className="font-outfit font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            Lifetime
          </div>
          <div className="grid grid-cols-2 gap-2">
            {lifetimeStats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl p-3"
                style={{ background: 'var(--surface2)', border: '1px solid var(--surface3)' }}
              >
                <div className="font-outfit font-bold text-xl" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
                <div className="font-outfit text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="card rounded-2xl p-4">
          <div className="font-outfit font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            Achievements
          </div>
          <div className="grid grid-cols-2 gap-2">
            {ACH_DEFS.map((ach) => {
              const earned = stats.achievements[ach.id];
              return (
                <div
                  key={ach.id}
                  className="rounded-xl p-3"
                  style={{
                    background: earned ? 'var(--text-primary)' : 'var(--surface2)',
                    border: `2px solid ${earned ? 'var(--yellow)' : 'var(--surface3)'}`,
                    opacity: earned ? 1 : 0.65,
                  }}
                >
                  <div
                    className="font-outfit font-semibold text-sm"
                    style={{ color: earned ? 'var(--yellow)' : 'var(--text-muted)' }}
                  >
                    {ach.label}
                  </div>
                  <div
                    className="font-outfit text-xs mt-0.5"
                    style={{ color: earned ? 'var(--surface2)' : 'var(--text-muted)' }}
                  >
                    {earned ? 'Earned' : ach.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
