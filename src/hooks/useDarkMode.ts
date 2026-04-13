'use client';

import { useEffect, useState } from 'react';

export function useDarkMode() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('mazzle_dark_mode');
    const isDark = stored === 'true';
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem('mazzle_dark_mode', next ? 'true' : 'false');
    document.documentElement.classList.toggle('dark', next);
  };

  return { dark, toggle };
}
