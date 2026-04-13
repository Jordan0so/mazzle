'use client';

import { useEffect, useState } from 'react';

const LETTERS = ['M', 'A', 'Z', 'Z', 'L', 'E'];
const FILL_DEFAULT = '#004B49';
const STROKE_COLOR = '#411900';

function getFillColor(variant?: string): string {
  switch (variant) {
    case 'mazzletines':     return '#ff6b9d';
    case 'mazzlechristmas': return '#cc0000';
    case 'mazzlegiving':    return '#d2691e';
    default:                return FILL_DEFAULT;
  }
}

interface MazzleLogoProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  seasonVariant?: string;
}

export default function MazzleLogo({ size = 'lg', animated = true, seasonVariant }: MazzleLogoProps) {
  const [visible, setVisible] = useState(!animated);

  useEffect(() => {
    if (animated) {
      const t = setTimeout(() => setVisible(true), 60);
      return () => clearTimeout(t);
    }
  }, [animated]);

  const fontSize    = size === 'lg' ? 'clamp(3rem,12vw,5rem)' : size === 'md' ? '2.5rem' : '1.8rem';
  const strokeWidth = size === 'lg' ? '3.5px' : size === 'md' ? '2.5px' : '2px';
  const fillColor   = getFillColor(seasonVariant);

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="font-fredoka flex"
        style={{ fontSize, lineHeight: 1 }}
        aria-label="MAZZLE"
      >
        {LETTERS.map((letter, i) => (
          <span
            key={i}
            className="logo-letter"
            style={{
              color: fillColor,
              WebkitTextStroke: `${strokeWidth} ${STROKE_COLOR}`,
              display: 'inline-block',
              transform: visible ? 'translateY(0) scale(1)' : 'translateY(-30px) scale(0.5)',
              opacity: visible ? 1 : 0,
              transition: `transform 0.48s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.07}s, opacity 0.28s ease ${i * 0.07}s`,
            }}
          >
            {letter}
          </span>
        ))}
      </div>
    </div>
  );
}
