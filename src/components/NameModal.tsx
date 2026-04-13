'use client';

import { useState } from 'react';
import { setStorage } from '@/lib/storage';

interface NameModalProps {
  onClose: (name: string) => void;
}

export default function NameModal({ onClose }: NameModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError('Please enter a name'); return; }
    if (trimmed.length > 20) { setError('Max 20 characters'); return; }
    setStorage('mazzle_player_name', trimmed);
    onClose(trimmed);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div
        className="rounded-3xl p-8 flex flex-col items-center gap-5 max-w-xs w-full mx-4"
        style={{
          background: 'var(--surface)',
          border: '3px solid var(--border)',
          boxShadow: '8px 8px 0 var(--shadow)',
          animation: 'springIn 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards',
        }}
      >
        <div
          className="font-fredoka text-3xl"
          style={{ color: 'var(--coral)', letterSpacing: '0.04em' }}
        >
          MAZZLE
        </div>
        <div className="text-center">
          <div className="font-outfit font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
            Welcome!
          </div>
          <div className="font-outfit text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            What should we call you?
          </div>
        </div>
        <input
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(''); }}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Your name..."
          maxLength={20}
          autoFocus
          className="w-full rounded-xl px-4 py-3 font-outfit text-center focus:outline-none"
          style={{
            fontSize: '16px', /* prevents iOS Safari auto-zoom on focus */
            border: `2px solid ${error ? 'var(--coral)' : 'var(--border)'}`,
            background: 'var(--surface2)',
            color: 'var(--text-primary)',
          }}
        />
        {error && (
          <p className="font-outfit text-sm" style={{ color: 'var(--coral)', marginTop: -8 }}>{error}</p>
        )}
        <button
          onClick={handleSubmit}
          className="chunky-btn btn-jungle w-full py-3 text-base"
        >
          Let&apos;s Play
        </button>
        <p className="font-outfit text-xs text-center" style={{ color: 'var(--text-muted)' }}>
          Stored locally on your device
        </p>
      </div>
      <style>{`
        @keyframes springIn {
          from { transform: scale(0.6) translateY(30px); opacity: 0; }
          to   { transform: scale(1) translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
