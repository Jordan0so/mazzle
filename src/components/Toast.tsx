'use client';

import { useEffect, useState } from 'react';

interface ToastProps {
  message: string;
  onDone: () => void;
}

export default function Toast({ message, onDone }: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onDone, 250);
    }, 1600);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="fixed top-16 left-1/2 z-50 font-outfit font-semibold text-sm px-5 py-2.5 rounded-xl"
      style={{
        transform: `translateX(-50%) translateY(${visible ? '0' : '-12px'})`,
        opacity: visible ? 1 : 0,
        transition: 'all 0.25s ease',
        background: 'var(--text-primary)',
        color: 'var(--bg)',
        border: '2px solid var(--border)',
        boxShadow: '3px 3px 0 var(--shadow)',
        letterSpacing: '0.04em',
        pointerEvents: 'none',
      }}
    >
      {message}
    </div>
  );
}
