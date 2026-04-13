'use client';

export default function BackgroundMaze() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ opacity: 0.05, zIndex: 0 }}
      aria-hidden="true"
    >
      <svg
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        style={{ animation: 'driftMaze 30s linear infinite' }}
      >
        <defs>
          <pattern id="mazepat" width="60" height="60" patternUnits="userSpaceOnUse">
            <line x1="0" y1="30" x2="30" y2="30" stroke="#1a1a2e" strokeWidth="2" />
            <line x1="30" y1="0" x2="30" y2="30" stroke="#1a1a2e" strokeWidth="2" />
            <line x1="30" y1="30" x2="60" y2="30" stroke="#1a1a2e" strokeWidth="2" />
            <line x1="0" y1="0" x2="0" y2="30" stroke="#1a1a2e" strokeWidth="2" />
            <line x1="60" y1="0" x2="60" y2="60" stroke="#1a1a2e" strokeWidth="2" />
            <line x1="0" y1="60" x2="60" y2="60" stroke="#1a1a2e" strokeWidth="2" />
            <line x1="30" y1="30" x2="30" y2="60" stroke="#1a1a2e" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="200%" height="200%" fill="url(#mazepat)" />
      </svg>
      <style>{`
        @keyframes driftMaze {
          from { transform: translate(0, 0); }
          to { transform: translate(-60px, -60px); }
        }
      `}</style>
    </div>
  );
}
