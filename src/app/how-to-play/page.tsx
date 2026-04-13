'use client';

import Link from 'next/link';
import { useDarkMode } from '@/hooks/useDarkMode';

const CARDS = [
  {
    title: 'The Two-Page Maze',
    color: 'var(--jungle)',
    body: 'Every daily maze has two connected pages. The exit flag is hidden somewhere — it could be on Page 1 or Page 2. You won\'t know which until you find it. Explore both pages and watch for the green marker.',
    visual: (
      <div className="flex items-center gap-3 justify-center font-outfit text-sm font-bold">
        <div className="px-4 py-3 rounded-xl text-center" style={{ background: 'var(--jungle)22', border: '2px solid var(--jungle)', color: 'var(--jungle)' }}>
          <div>PAGE 1</div>
          <div className="text-xs font-normal mt-1" style={{ color: 'var(--text-muted)' }}>exit? or here?</div>
        </div>
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path d="M4 14 H12 M16 14 H24 M18 10 L24 14 L18 18" stroke="var(--jungle)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="4" cy="14" r="2.5" fill="var(--jungle)" opacity="0.6"/>
        </svg>
        <div className="px-4 py-3 rounded-xl text-center" style={{ background: 'var(--mint)22', border: '2px solid var(--mint)', color: 'var(--mint)' }}>
          <div>PAGE 2</div>
          <div className="text-xs font-normal mt-1" style={{ color: 'var(--text-muted)' }}>or here?</div>
        </div>
      </div>
    ),
  },
  {
    title: 'Move',
    color: 'var(--blue)',
    body: 'Arrow keys or WASD on desktop. Swipe in any direction on mobile. Your traced path stays visible so you can see where you\'ve been.',
    visual: (
      <div className="flex gap-1.5 flex-wrap justify-center">
        {['↑','←','↓','→','W','A','S','D'].map((k) => (
          <span
            key={k}
            className="font-outfit font-bold text-base w-9 h-9 flex items-center justify-center rounded-lg"
            style={{ background: 'var(--surface2)', border: '2px solid var(--border)', color: 'var(--text-primary)' }}
          >
            {k}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: 'Bridge Exits',
    color: 'var(--jungle)',
    body: 'Walk into a bridge exit — a gap at the edge of the maze marked with a green dot — to automatically cross to the other page. You\'ll arrive at the mirrored position on the new page. Multiple bridges connect the two pages.',
    visual: (
      <div className="flex items-center gap-4 justify-center">
        <svg width="80" height="80" viewBox="0 0 80 80" style={{ border: '2px solid var(--border)', borderRadius: 8 }}>
          <rect width="80" height="80" fill="var(--surface2)" rx="6"/>
          {/* Grid lines suggestion */}
          <line x1="0" y1="26" x2="56" y2="26" stroke="var(--border)" strokeWidth="2"/>
          <line x1="0" y1="54" x2="56" y2="54" stroke="var(--border)" strokeWidth="2"/>
          <line x1="26" y1="0" x2="26" y2="80" stroke="var(--border)" strokeWidth="2"/>
          {/* Bridge gap + arrow */}
          <rect x="54" y="32" width="26" height="22" fill="var(--bg)"/>
          <path d="M58 40 L70 40 M64 34 L70 40 L64 46" stroke="var(--jungle)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          {/* Player dot */}
          <circle cx="42" cy="40" r="5" fill="var(--jungle)"/>
        </svg>
        <div style={{ color: 'var(--text-muted)', fontSize: '1.3rem' }}>→</div>
        <svg width="80" height="80" viewBox="0 0 80 80" style={{ border: '2px solid var(--border)', borderRadius: 8 }}>
          <rect width="80" height="80" fill="var(--surface2)" rx="6"/>
          <line x1="24" y1="0" x2="24" y2="80" stroke="var(--border)" strokeWidth="2"/>
          <line x1="52" y1="0" x2="52" y2="80" stroke="var(--border)" strokeWidth="2"/>
          <line x1="0" y1="26" x2="80" y2="26" stroke="var(--border)" strokeWidth="2"/>
          {/* Entry arrow */}
          <path d="M4 40 L18 40 M12 34 L18 40 L12 46" stroke="var(--jungle)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
          {/* Player arrived */}
          <circle cx="10" cy="40" r="5" fill="var(--jungle)"/>
          {/* P2 label */}
          <text x="50" y="68" fontSize="9" fill="var(--mint)" fontWeight="bold" fontFamily="sans-serif">P2</text>
        </svg>
      </div>
    ),
  },
  {
    title: 'Hints',
    color: 'var(--blue)',
    body: 'You get 2 hints per maze. A hint highlights the next correct step with a yellow glow. 45-second cooldown between hints. Each hint costs 15 points from your score.',
    visual: (
      <div className="flex gap-2 justify-center items-center">
        {[true, true, false].map((filled, i) => (
          <div
            key={i}
            className="rounded-full"
            style={{ width: 14, height: 14, background: filled ? 'var(--blue)' : 'var(--surface3)' }}
          />
        ))}
      </div>
    ),
  },
  {
    title: 'Scoring & Grades',
    color: 'var(--yellow)',
    body: 'Start with 100 points. Wall hits cost −3, hints cost −15, backtracks cost −5, and time over par costs −2 per 10 seconds. S (95+), A (80+), B (60+), C (40+), D (below 40).',
    visual: (
      <div className="flex gap-2 justify-center">
        {(['S','A','B','C','D'] as const).map((g, i) => (
          <div
            key={g}
            className="font-outfit font-bold w-9 h-9 flex items-center justify-center rounded-lg text-base"
            style={{
              background: ['var(--jungle)','#B8860B','var(--choco)','#888','var(--surface2)'][i],
              color: '#fff',
              animation: `bounceIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.1}s both`,
            }}
          >
            {g}
          </div>
        ))}
      </div>
    ),
  },
];

export default function HowToPlayPage() {
  const { dark, toggle } = useDarkMode();

  return (
    <main className="min-h-screen flex flex-col items-center" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-lg px-5 pt-6 pb-3 flex items-center justify-between">
        <Link href="/">
          <button className="chunky-btn py-2 px-4 text-sm" style={{ background: 'var(--surface)', color: 'var(--text-primary)' }}>
            ← Back
          </button>
        </Link>
        <div className="font-outfit font-bold text-xl" style={{ color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
          HOW TO PLAY
        </div>
        <button
          onClick={toggle}
          className="rounded-xl px-2.5 py-1.5 text-sm"
          style={{ background: 'var(--surface)', border: '2px solid var(--border)', color: 'var(--text-secondary)' }}
        >
          {dark ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="w-full max-w-lg px-5 pb-10">
        <div className="flex flex-col gap-4 mt-2">
          {CARDS.map((card, i) => (
            <div
              key={card.title}
              className="rounded-2xl p-5"
              style={{
                background: 'var(--surface)',
                border: '2px solid var(--border)',
                boxShadow: `4px 4px 0 var(--shadow)`,
                borderLeft: `4px solid ${card.color}`,
                animation: `fadeSlideIn 0.3s ease ${i * 0.07}s both`,
              }}
            >
              <div className="font-outfit font-bold text-lg mb-2" style={{ color: card.color }}>
                {card.title}
              </div>
              <div className="font-outfit text-sm mb-4" style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                {card.body}
              </div>
              {card.visual}
            </div>
          ))}
        </div>

        <div className="text-center mt-6">
          <Link href="/maze">
            <button className="chunky-btn btn-jungle px-8 py-4 text-base">
              START PLAYING
            </button>
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateX(-12px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes bounceIn {
          0%   { transform: scale(0.4); opacity: 0; }
          60%  { transform: scale(1.12); opacity: 1; }
          80%  { transform: scale(0.96); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </main>
  );
}
