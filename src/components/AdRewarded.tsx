'use client';

import { hasMazzlePlus } from '@/lib/storage';

interface AdRewardedProps {
  onReward: () => void;
  label?: string;
}

export default function AdRewarded({ onReward, label = 'Watch a short ad to replay today\'s maze' }: AdRewardedProps) {
  const isPro = hasMazzlePlus();

  if (isPro) {
    return (
      <button
        onClick={onReward}
        className="chunky-btn bg-purple text-white text-sm px-4 py-2"
      >
        🔄 Replay Today&apos;s Maze (Free with MAZZLE+)
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-gray-400 text-xs font-nunito px-4 py-3 text-center"
        style={{ minWidth: '280px' }}
      >
        REWARDED AD SLOT — Replace with AdSense rewarded ad code
      </div>
      <button
        onClick={onReward}
        className="chunky-btn bg-purple text-white text-sm px-4 py-2"
      >
        📺 {label}
      </button>
    </div>
  );
}
