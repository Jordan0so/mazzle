'use client';

import { useEffect, useState } from 'react';

function getTimeUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diff = midnight.getTime() - now.getTime();
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return { h, m, s };
}

export default function Countdown() {
  const [time, setTime] = useState(getTimeUntilMidnight());

  useEffect(() => {
    const id = setInterval(() => setTime(getTimeUntilMidnight()), 1000);
    return () => clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div
      className="rounded-2xl px-7 py-4 flex flex-col items-center gap-1.5"
      style={{ background: 'var(--surface)', border: '2px solid var(--border)', boxShadow: '4px 4px 0 var(--shadow)' }}
    >
      <div className="font-outfit text-xs font-semibold tracking-widest" style={{ color: 'var(--text-muted)' }}>
        NEXT MAZE IN
      </div>
      <div className="flex items-center gap-1 font-fredoka text-4xl" style={{ color: 'var(--text-primary)' }}>
        <span>{pad(time.h)}</span>
        <span style={{ color: 'var(--text-muted)' }}>:</span>
        <span>{pad(time.m)}</span>
        <span style={{ color: 'var(--text-muted)' }}>:</span>
        <span>{pad(time.s)}</span>
      </div>
      <div className="font-outfit text-xs" style={{ color: 'var(--text-muted)' }}>HH : MM : SS</div>
    </div>
  );
}
