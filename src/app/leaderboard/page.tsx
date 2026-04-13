'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AdBanner from '@/components/AdBanner';
import { getStorage, getDailyNumber } from '@/lib/storage';
import { useDarkMode } from '@/hooks/useDarkMode';

const MOCK_FASTEST = [
  { rank: 1, name: 'MazeRunner_KC', time: '01:23', score: 98 },
  { rank: 2, name: 'TwistQueen',    time: '01:45', score: 94 },
  { rank: 3, name: 'DailyGrinder',  time: '02:01', score: 91 },
  { rank: 4, name: 'PuzzlePro_22',  time: '02:15', score: 87 },
  { rank: 5, name: 'QuickSolve',    time: '02:34', score: 83 },
  { rank: 6, name: 'LawrenceKid',   time: '02:51', score: 79 },
  { rank: 7, name: 'MazeMaster',    time: '03:12', score: 74 },
  { rank: 8, name: 'ThinkFast99',   time: '03:28', score: 70 },
  { rank: 9, name: 'LoopRunner',    time: '03:45', score: 65 },
  { rank: 10, name: 'NightOwl_KS',  time: '04:47', score: 58 },
];

const AVATAR_COLORS = ['#004B49','#411900','#5abf6a','#3d87f5','#004B49','#f5c842','#411900','#3d87f5','#5abf6a','#004B49'];
const MEDAL_COLORS = ['', '#f5c842', '#aaaaaa', '#cd7f32'];

type Tab = 'fastest' | 'fewest' | 'streaks';

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
}

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('fastest');
  const [playerName, setPlayerName] = useState('YOU');
  const [bestTime, setBestTime] = useState<number | null>(null);
  const { dark, toggle } = useDarkMode();
  const dailyNum = getDailyNumber();
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  useEffect(() => {
    const n = getStorage('mazzle_player_name');
    if (n) setPlayerName(n as string);
    setBestTime(getStorage('mazzle_best_hard_time') as number | null);
  }, []);

  const TABS: { id: Tab; label: string }[] = [
    { id: 'fastest', label: 'Fastest' },
    { id: 'fewest',  label: 'Fewest Moves' },
    { id: 'streaks', label: 'Streaks' },
  ];

  return (
    <main className="min-h-screen flex flex-col items-center" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <div className="w-full max-w-lg px-5 pt-6 pb-3 flex items-center justify-between">
        <Link href="/">
          <button className="chunky-btn py-2 px-4 text-sm" style={{ background: 'var(--surface)', color: 'var(--text-primary)' }}>
            ← Back
          </button>
        </Link>
        <div className="text-center">
          <div className="font-outfit font-bold text-xl" style={{ color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
            LEADERBOARD
          </div>
          <div className="font-outfit text-xs" style={{ color: 'var(--text-muted)' }}>
            {today} · Daily #{dailyNum}
          </div>
        </div>
        <button
          onClick={toggle}
          className="rounded-xl px-2.5 py-1.5 text-sm"
          style={{ background: 'var(--surface)', border: '2px solid var(--border)', color: 'var(--text-secondary)' }}
        >
          {dark ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="w-full max-w-lg px-5 pb-8 flex flex-col gap-4">
        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="rounded-xl px-4 py-2 font-outfit font-semibold text-sm whitespace-nowrap flex-shrink-0 transition-all"
              style={{
                background: activeTab === tab.id ? 'var(--jungle)' : 'var(--surface)',
                color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
                border: `2px solid ${activeTab === tab.id ? 'var(--jungle-dk)' : 'var(--border)'}`,
                boxShadow: activeTab === tab.id ? '3px 3px 0 var(--jungle-dk)' : '2px 2px 0 var(--shadow)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'fastest' ? (
          <div className="flex flex-col gap-2">
            {MOCK_FASTEST.map((entry, i) => (
              <div
                key={entry.rank}
                className="rounded-2xl flex items-center gap-3"
                style={{
                  background: 'var(--surface)',
                  border: `2px solid var(--border)`,
                  boxShadow: i < 3 ? `4px 4px 0 var(--shadow)` : `2px 2px 0 var(--shadow)`,
                  padding: i < 3 ? '12px 14px' : '9px 12px',
                  animation: `fadeUp 0.25s ease ${i * 0.04}s both`,
                }}
              >
                {/* Medal / rank */}
                <div
                  className="font-outfit font-bold text-sm w-6 text-center flex-shrink-0"
                  style={{ color: entry.rank <= 3 ? MEDAL_COLORS[entry.rank] : 'var(--text-muted)' }}
                >
                  {entry.rank <= 3 ? ['🥇','🥈','🥉'][entry.rank - 1] : entry.rank}
                </div>

                {/* Avatar */}
                <div
                  className="rounded-full flex-shrink-0 flex items-center justify-center font-outfit font-bold text-xs text-white"
                  style={{
                    width: i < 3 ? 36 : 30,
                    height: i < 3 ? 36 : 30,
                    background: AVATAR_COLORS[i],
                  }}
                >
                  {entry.name.slice(0, 2).toUpperCase()}
                </div>

                {/* Name */}
                <div className="flex-1 font-outfit font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                  {entry.name}
                </div>

                {/* Score */}
                <div
                  className="font-outfit font-bold text-sm px-2 py-0.5 rounded-lg flex-shrink-0"
                  style={{ background: 'var(--surface2)', color: 'var(--mint)', border: '1px solid var(--border)' }}
                >
                  {entry.score}
                </div>

                {/* Time */}
                <div
                  className="font-outfit font-bold text-base px-3 py-1 rounded-xl flex-shrink-0"
                  style={{ background: '#f5c842', color: '#12121e', border: '2px solid var(--border)' }}
                >
                  {entry.time}
                </div>
              </div>
            ))}

            {/* Your rank */}
            <div
              className="rounded-2xl flex items-center gap-3 mt-2"
              style={{
                background: 'var(--jungle)',
                border: '3px solid var(--jungle-dk)',
                boxShadow: '4px 4px 0 var(--jungle-dk)',
                padding: '12px 14px',
              }}
            >
              <div className="font-outfit font-bold text-sm w-6 text-center" style={{ color: 'rgba(255,255,255,0.7)' }}>?</div>
              <div
                className="rounded-full flex-shrink-0 flex items-center justify-center font-outfit font-bold text-xs text-white"
                style={{ width: 30, height: 30, background: 'var(--jungle-dk)' }}
              >
                {playerName.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 font-outfit font-semibold text-sm truncate" style={{ color: '#fff' }}>
                {playerName} (you)
              </div>
              <div
                className="font-outfit font-bold text-base px-3 py-1 rounded-xl flex-shrink-0"
                style={{ background: '#f5c842', color: '#12121e', border: '2px solid var(--jungle-dk)' }}
              >
                {bestTime ? fmt(bestTime) : '—'}
              </div>
            </div>

            <p className="text-center font-outfit text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
              Sample leaderboard · Global rankings coming soon
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-14">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: 'var(--surface2)', border: '2px solid var(--border)' }}
            >
              <span style={{ fontSize: '2rem' }}>🏆</span>
            </div>
            <div className="font-outfit font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
              Coming Soon
            </div>
            <div className="font-outfit text-sm text-center max-w-xs" style={{ color: 'var(--text-muted)' }}>
              Global {activeTab === 'fewest' ? 'fewest moves' : 'streak'} rankings will be live when the backend launches.
            </div>
            <Link href="/maze">
              <button className="chunky-btn btn-jungle px-6 py-3 text-sm">
                Play Today&apos;s Maze
              </button>
            </Link>
          </div>
        )}
      </div>

      <div className="mt-auto w-full flex justify-center pb-5">
        <AdBanner slot="leaderboard-banner" />
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
