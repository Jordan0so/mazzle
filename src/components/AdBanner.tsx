'use client';

import { useEffect, useState } from 'react';
import { hasMazzlePlus } from '@/lib/storage';

export default function AdBanner({ slot = 'banner' }: { slot?: string }) {
  const [isPro, setIsPro] = useState(false);

  useEffect(() => { setIsPro(hasMazzlePlus()); }, []);

  if (isPro) return null;

  return (
    <div className="w-full flex justify-center py-2">
      <div
        className="rounded-xl flex items-center justify-center font-outfit text-xs"
        style={{
          width: 320,
          height: 50,
          border: '1.5px dashed var(--surface3)',
          background: 'var(--surface2)',
          color: 'var(--text-muted)',
        }}
      >
        AD SLOT · {slot} · Replace with AdSense
      </div>
    </div>
  );
}
