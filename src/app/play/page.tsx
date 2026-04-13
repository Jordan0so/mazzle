'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const DIFFICULTIES = [
  {
    id: 'easy',
    label: 'EASY',
    color: '#5abf6a',
    darkColor: '#3d9e50',
    desc: 'A warm-up.',
    size: '11×11',
  },
  {
    id: 'medium',
    label: 'MEDIUM',
    color: '#f5c842',
    darkColor: '#c9a030',
    desc: 'Things start to twist.',
    size: '17×17',
  },
  {
    id: 'hard',
    label: 'HARD',
    color: '#3d87f5',
    darkColor: '#2060c8',
    desc: 'Two pages. Think carefully.',
    size: '23×23',
  },
  {
    id: 'mazzle',
    label: 'MAZZLE MODE',
    color: '#ff6b6b',
    darkColor: '#cc4444',
    desc: 'Nothing is what it seems.',
    size: '29×29',
    pulse: true,
  },
];

const ACHIEVEMENTS = [
  { id: 'standard',        label: 'Standard',        desc: 'No specific goal' },
  { id: 'fastest',         label: 'Fastest Time',    desc: 'Beat the clock' },
  { id: 'fewest',          label: 'Fewest Moves',    desc: 'Every step counts' },
  { id: 'no_hints',        label: 'No Hints Run',    desc: 'No hints allowed' },
  { id: 'single_crossing', label: 'Single Crossing', desc: 'Cross pages only once' },
  { id: 'perfect',         label: 'Perfect Path',    desc: 'No backtracking' },
  { id: 'explorer',        label: 'Full Explorer',   desc: 'Visit every cell' },
];

export default function PlayPage() {
  const router = useRouter();
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [selectedAchievement, setSelectedAchievement] = useState('standard');
  const [bouncing, setBouncing] = useState<string | null>(null);

  const handleDiffClick = (id: string) => {
    setBouncing(id);
    setSelectedDifficulty(id);
    setTimeout(() => setBouncing(null), 400);
  };

  const handleStart = () => {
    if (!selectedDifficulty) return;
    sessionStorage.setItem('mazzle_difficulty', selectedDifficulty);
    sessionStorage.setItem('mazzle_achievement_mode', selectedAchievement);
    router.push('/maze');
  };

  return (
    <main className="min-h-screen flex flex-col items-center" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <div className="w-full max-w-lg px-4 pt-6 pb-2 flex items-center gap-3">
        <Link href="/">
          <button className="chunky-btn py-2 px-4 text-sm" style={{ background: 'var(--surface)', color: 'var(--text-primary)' }}>
            ← Back
          </button>
        </Link>
        <h1 className="font-fredoka text-3xl" style={{ color: 'var(--text-primary)' }}>Choose Your Challenge</h1>
      </div>

      <div className="w-full max-w-lg px-4 pb-8">
        {/* Difficulty grid */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff.id}
              onClick={() => handleDiffClick(diff.id)}
              className="diff-card rounded-2xl p-5 flex flex-col items-center gap-2 text-left"
              style={{
                background: 'var(--surface)',
                border: `2.5px solid var(--border)`,
                boxShadow: selectedDifficulty === diff.id
                  ? `4px 4px 0 ${diff.color}`
                  : '4px 4px 0 var(--shadow)',
                transform: bouncing === diff.id ? 'scale(0.92)' : selectedDifficulty === diff.id ? 'scale(1.02)' : 'scale(1)',
                transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                outline: selectedDifficulty === diff.id ? `2px solid ${diff.color}` : 'none',
                animation: diff.pulse ? 'pulseBorder 2s ease-in-out infinite' : 'none',
              }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-outfit font-bold text-sm"
                style={{ background: diff.color + '22', color: diff.color }}
              >
                {diff.size}
              </div>
              <div
                className="font-fredoka text-lg"
                style={{ color: diff.color }}
              >
                {diff.label}
              </div>
              <div className="font-outfit text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                {diff.desc}
              </div>
            </button>
          ))}
        </div>

        {/* Achievement mode selector */}
        <div className="mt-6">
          <h2 className="font-fredoka text-xl mb-3" style={{ color: 'var(--text-primary)' }}>Achievement Mode</h2>
          <div className="flex flex-col gap-2">
            {ACHIEVEMENTS.map((ach) => (
              <button
                key={ach.id}
                onClick={() => setSelectedAchievement(ach.id)}
                className="rounded-xl px-4 py-3 flex items-center gap-3 text-left transition-all"
                style={{
                  background: selectedAchievement === ach.id ? 'var(--jungle)' : 'var(--surface)',
                  border: `2px solid ${selectedAchievement === ach.id ? 'var(--jungle-dk)' : 'var(--border)'}`,
                  color: selectedAchievement === ach.id ? '#fff' : 'var(--text-primary)',
                  boxShadow: selectedAchievement === ach.id ? '3px 3px 0 var(--jungle-dk)' : '2px 2px 0 var(--shadow)',
                }}
              >
                <div className="flex-1">
                  <div className="font-outfit font-semibold text-sm">{ach.label}</div>
                  <div
                    className="font-outfit text-xs"
                    style={{ color: selectedAchievement === ach.id ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)' }}
                  >
                    {ach.desc}
                  </div>
                </div>
                {selectedAchievement === ach.id && (
                  <span style={{ color: '#f5c842', fontSize: '1.1rem' }}>✓</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Start button */}
        <div className="mt-6">
          <button
            onClick={handleStart}
            disabled={!selectedDifficulty}
            className="chunky-btn btn-jungle w-full py-4 text-xl"
            style={{ opacity: selectedDifficulty ? 1 : 0.5 }}
          >
            {selectedDifficulty
              ? `START ${DIFFICULTIES.find(d => d.id === selectedDifficulty)?.label}`
              : 'Select a difficulty first'}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes pulseBorder {
          0%, 100% { box-shadow: 4px 4px 0 var(--shadow); }
          50% { box-shadow: 4px 4px 0 #ff6b6b, 0 0 20px rgba(255,107,107,0.3); }
        }
      `}</style>
    </main>
  );
}
