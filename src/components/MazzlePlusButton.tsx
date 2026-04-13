'use client';

import { useState } from 'react';
import { setStorage } from '@/lib/storage';

export default function MazzlePlusButton() {
  const [purchased, setPurchased] = useState(false);

  const handlePurchase = () => {
    // STRIPE PLACEHOLDER — implement real payment here later
    setStorage('mazzle_plus', true);
    setStorage('mazzle_plus_purchased', true);
    setPurchased(true);
  };

  if (purchased) {
    return (
      <div
        className="rounded-2xl p-4 text-center font-outfit font-semibold"
        style={{ background: 'var(--yellow)', border: '3px solid var(--border)', color: 'var(--text-primary)' }}
      >
        MAZZLE+ Activated — refresh to apply changes
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={handlePurchase}
        className="chunky-btn w-full py-4 text-base font-bold"
        style={{ background: 'var(--yellow)', color: 'var(--text-primary)' }}
      >
        GET MAZZLE+ FOR $0.99
      </button>
      <p className="font-outfit text-xs text-center" style={{ color: 'var(--text-muted)' }}>
        Stripe integration · implement payment before launch
      </p>
    </div>
  );
}
