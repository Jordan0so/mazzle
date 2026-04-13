'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import MazzlePlusButton from '@/components/MazzlePlusButton';
import { useDarkMode } from '@/hooks/useDarkMode';
import { UTENSILS, getActiveUtensil, setActiveUtensil } from '@/lib/utensils';
import { hasMazzlePlus } from '@/lib/storage';

const FEATURES = [
  { title: 'Remove all ads',          desc: 'No banners anywhere in the app, ever.',              color: 'var(--coral)' },
  { title: 'Full maze archive',       desc: 'Play any past daily maze going back to Day 1.',      color: 'var(--blue)' },
  { title: 'Free daily replay',       desc: "Replay today's maze anytime — no ad needed.",        color: 'var(--mint)' },
  { title: 'Writing utensils',        desc: 'Pencil, crayon, marker, brush — your path, your style.', color: 'var(--jungle)' },
  { title: 'Ranked leaderboard',      desc: 'Compete globally when ranked mode launches.',        color: 'var(--purple)' },
  { title: 'MAZZLE+ badge',           desc: 'A small badge on your leaderboard profile.',         color: 'var(--yellow)' },
];

// SVG preview of each utensil's stroke character
function UtensilPreview({ id }: { id: string }) {
  const paths: Record<string, { d: string; sw: number; sc: string; lc: 'round'|'square'; filter?: string }> = {
    pen:    { d: 'M8 32 C20 20 40 44 56 32 C68 22 80 38 96 28', sw: 3.5, sc: '#004B49', lc: 'round' },
    pencil: { d: 'M8 32 C20 20 40 44 56 32 C68 22 80 38 96 28', sw: 2.2, sc: '#004B49', lc: 'round' },
    crayon: { d: 'M8 32 C20 20 40 44 56 32 C68 22 80 38 96 28', sw: 6.0, sc: '#004B49', lc: 'round' },
    marker: { d: 'M8 32 C20 20 40 44 56 32 C68 22 80 38 96 28', sw: 5.5, sc: '#004B49', lc: 'square' },
    brush:  { d: 'M8 38 C20 15 40 50 56 30 C68 14 80 46 96 24', sw: 5.0, sc: '#004B49', lc: 'round' },
  };

  const configs: Record<string, { baseFreq: number; octaves: number; scale: number; opacity: number }> = {
    pen:    { baseFreq: 0.02,  octaves: 3, scale: 2.5, opacity: 0.92 },
    pencil: { baseFreq: 0.06,  octaves: 4, scale: 5.0, opacity: 0.65 },
    crayon: { baseFreq: 0.014, octaves: 2, scale: 6.0, opacity: 0.82 },
    marker: { baseFreq: 0.008, octaves: 2, scale: 1.2, opacity: 0.97 },
    brush:  { baseFreq: 0.025, octaves: 3, scale: 8.0, opacity: 0.85 },
  };

  const p = paths[id] ?? paths.pen;
  const c = configs[id] ?? configs.pen;
  const filterId = `prev-${id}`;

  return (
    <svg width="104" height="48" viewBox="0 0 104 48">
      <defs>
        <filter id={filterId} x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency={c.baseFreq} numOctaves={c.octaves} seed="42" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={c.scale} xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <path
        d={p.d}
        stroke={p.sc}
        strokeWidth={p.sw}
        strokeLinecap={p.lc}
        strokeLinejoin="round"
        fill="none"
        filter={`url(#${filterId})`}
        opacity={c.opacity}
      />
    </svg>
  );
}

export default function ProPage() {
  const { dark, toggle } = useDarkMode();
  const [isPro, setIsPro] = useState(false);
  const [activeUtensil, setActive] = useState('pen');

  useEffect(() => {
    setIsPro(hasMazzlePlus());
    setActive(getActiveUtensil().id);
  }, []);

  const handleSelectUtensil = (id: string, locked: boolean) => {
    if (locked && !isPro) return;
    setActiveUtensil(id);
    setActive(id);
  };

  return (
    <main className="min-h-screen flex flex-col items-center" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-lg px-5 pt-6 pb-2 flex items-center justify-between">
        <Link href="/">
          <button className="chunky-btn py-2 px-4 text-sm" style={{ background: 'var(--surface)', color: 'var(--text-primary)' }}>
            ← Back
          </button>
        </Link>
        <button
          onClick={toggle}
          className="rounded-xl px-2.5 py-1.5 text-sm"
          style={{ background: 'var(--surface)', border: '2px solid var(--border)', color: 'var(--text-secondary)' }}
        >
          {dark ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="w-full max-w-lg px-5 pb-12">
        {/* Hero */}
        <div
          className="text-center mb-6 pt-4"
          style={{ animation: 'springIn 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards' }}
        >
          <div
            className="font-fredoka text-6xl"
            style={{ color: 'var(--yellow)', textShadow: '3px 3px 0 rgba(0,0,0,0.15)' }}
          >
            MAZZLE+
          </div>
          <div className="font-outfit text-base mt-2" style={{ color: 'var(--text-secondary)' }}>
            Support the game. Unlock the extras.
          </div>
          <div
            className="inline-block font-outfit font-bold text-4xl mt-4 px-7 py-2 rounded-2xl"
            style={{ background: 'var(--yellow)', border: '3px solid var(--border)', boxShadow: '4px 4px 0 var(--shadow)', color: 'var(--text-primary)' }}
          >
            $0.99
          </div>
          <div className="font-outfit text-sm mt-2" style={{ color: 'var(--text-muted)' }}>
            One-time. No subscription.
          </div>
        </div>

        {/* Writing Utensils selector */}
        <div
          className="rounded-2xl p-5 mb-5"
          style={{ background: 'var(--surface)', border: '2px solid var(--border)', boxShadow: '4px 4px 0 var(--shadow)' }}
        >
          <div className="font-outfit font-bold text-base mb-1" style={{ color: 'var(--jungle)' }}>
            Writing Utensils
          </div>
          <div className="font-outfit text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            Choose how your path trace looks. Pen is free — others need MAZZLE+.
          </div>
          <div className="flex flex-col gap-2">
            {UTENSILS.map((u) => {
              const isLocked = u.locked && !isPro;
              const isActive = activeUtensil === u.id;
              return (
                <button
                  key={u.id}
                  onClick={() => handleSelectUtensil(u.id, u.locked)}
                  style={{
                    background: isActive ? 'var(--jungle)' : 'var(--surface2)',
                    border: `2px solid ${isActive ? 'var(--jungle-dk)' : 'var(--border)'}`,
                    boxShadow: isActive ? '3px 3px 0 var(--jungle-dk)' : 'none',
                    borderRadius: 14,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: isLocked ? 'default' : 'pointer',
                    opacity: isLocked ? 0.7 : 1,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {/* Stroke preview */}
                  <div style={{ flexShrink: 0, background: isActive ? 'rgba(255,255,255,0.1)' : 'var(--surface)', borderRadius: 8, padding: '4px 2px' }}>
                    <UtensilPreview id={u.id} />
                  </div>
                  {/* Info */}
                  <div className="flex-1 text-left">
                    <div
                      className="font-outfit font-semibold text-sm"
                      style={{ color: isActive ? '#fff' : 'var(--text-primary)' }}
                    >
                      {u.name}
                      {isLocked && (
                        <span
                          className="ml-2 font-outfit text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{ background: 'var(--yellow)', color: '#12121e' }}
                        >
                          MAZZLE+
                        </span>
                      )}
                    </div>
                    <div
                      className="font-outfit text-xs mt-0.5"
                      style={{ color: isActive ? 'rgba(255,255,255,0.75)' : 'var(--text-muted)' }}
                    >
                      {u.description}
                    </div>
                  </div>
                  {isActive && (
                    <span style={{ color: '#f5c842', fontSize: '1.1rem', flexShrink: 0 }}>✓</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Features */}
        <div className="flex flex-col gap-3 mb-6">
          {FEATURES.map((feat, i) => (
            <div
              key={feat.title}
              className="card rounded-2xl p-4 flex items-start gap-4"
              style={{
                animation: `fadeUp 0.3s ease ${i * 0.06}s both`,
                boxShadow: `4px 4px 0 var(--shadow)`,
              }}
            >
              <div
                className="w-1.5 rounded-full self-stretch flex-shrink-0"
                style={{ background: feat.color, minHeight: 24 }}
              />
              <div>
                <div className="font-outfit font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                  {feat.title}
                </div>
                <div className="font-outfit text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {feat.desc}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Honest copy */}
        <div
          className="rounded-2xl p-5 mb-6"
          style={{ background: 'var(--surface2)', border: `1px solid var(--border)` }}
        >
          <p className="font-outfit text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            MAZZLE is free to play forever. This is a one-time purchase that removes ads and unlocks extras.
            No tricks. No subscriptions.
            <br /><br />
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>We appreciate you.</span>
          </p>
        </div>

        <MazzlePlusButton />
      </div>

      <style>{`
        @keyframes springIn {
          from { transform: scale(0.7) translateY(20px); opacity: 0; }
          to   { transform: scale(1) translateY(0); opacity: 1; }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
