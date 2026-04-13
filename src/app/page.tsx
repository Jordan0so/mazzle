'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import MazzleLogo from '@/components/MazzleLogo';
import Countdown from '@/components/Countdown';
import BackgroundMaze from '@/components/BackgroundMaze';
import SeasonalParticles from '@/components/SeasonalParticles';
import NameModal from '@/components/NameModal';
import AdBanner from '@/components/AdBanner';
import { getStorage, setStorage, getDailyNumber, isNewDay } from '@/lib/storage';
import { getSeasonalTheme } from '@/lib/theme';
import { useDarkMode } from '@/hooks/useDarkMode';

export default function Home() {
  const [showNameModal, setShowNameModal] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [streak, setStreak] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alreadyPlayed, setAlreadyPlayed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { dark, toggle: toggleDark } = useDarkMode();
  const theme = getSeasonalTheme();
  const dailyNum = getDailyNumber();

  useEffect(() => {
    setMounted(true);
    const name = getStorage('mazzle_player_name');
    const sound = getStorage('mazzle_sound_enabled');
    const str = getStorage('mazzle_streak') ?? 0;

    setSoundEnabled(sound === null ? true : Boolean(sound));
    setStreak(Number(str));

    if (!name) {
      setShowNameModal(true);
    } else {
      setPlayerName(name as string);
    }

    setAlreadyPlayed(!isNewDay());
  }, []);

  const handleNameSet = (name: string) => {
    setPlayerName(name);
    setShowNameModal(false);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setStorage('mazzle_sound_enabled', next);
  };

  if (!mounted) return null;

  return (
    <main
      className="relative min-h-screen flex flex-col items-center"
      style={{
        backgroundColor: 'var(--bg)',
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <BackgroundMaze />
      <SeasonalParticles />

      {showNameModal && <NameModal onClose={handleNameSet} />}

      {/* Top bar */}
      <div className="relative z-10 w-full max-w-md mx-auto flex justify-between items-center px-5 pt-5">
        {/* Streak */}
        <div
          className="rounded-xl px-3 py-1.5 flex items-center gap-2"
          style={{ background: 'var(--surface)', border: '2px solid var(--border)', boxShadow: '3px 3px 0 var(--shadow)' }}
        >
          <svg width="14" height="16" viewBox="0 0 14 16" fill="var(--coral)">
            <path d="M7 0C5 4 2 5 2 9a5 5 0 0010 0C12 5 9 4 7 0z"/>
          </svg>
          <span className="font-outfit font-700 text-sm" style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
            {streak}
          </span>
        </div>

        {/* Daily stamp */}
        <div
          className="rounded-xl px-3 py-1"
          style={{ background: 'var(--text-primary)', color: 'var(--bg)' }}
        >
          <span className="font-outfit text-xs font-semibold tracking-widest">DAILY #{dailyNum}</span>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <button
            onClick={toggleSound}
            className="rounded-xl px-2.5 py-1.5"
            style={{ background: 'var(--surface)', border: '2px solid var(--border)', boxShadow: '2px 2px 0 var(--shadow)', color: 'var(--text-secondary)' }}
            aria-label="Toggle sound"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              {soundEnabled ? (
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
              ) : (
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
              )}
            </svg>
          </button>
          <button
            onClick={toggleDark}
            className="rounded-xl px-2.5 py-1.5"
            style={{ background: 'var(--surface)', border: '2px solid var(--border)', boxShadow: '2px 2px 0 var(--shadow)', color: 'var(--text-secondary)' }}
            aria-label="Toggle dark mode"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              {dark ? (
                <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 000-1.41l-1.06-1.06zm1.06-12.37l-1.06 1.06a.996.996 0 000 1.41c.39.39 1.03.39 1.41 0l1.06-1.06a.996.996 0 000-1.41-.996.996 0 00-1.41 0zM7.05 18.36l-1.06 1.06a.996.996 0 000 1.41c.39.39 1.03.39 1.41 0l1.06-1.06a.996.996 0 000-1.41-.39-.39-1.03-.39-1.41 0z"/>
              ) : (
                <path d="M12 3a9 9 0 100 18A9 9 0 0012 3zm0 2a7 7 0 010 14c-.34 0-.67-.03-1-.07A7 7 0 0012 5z"/>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-7 px-5 pt-8 pb-8 w-full max-w-md">
        {/* Logo */}
        <MazzleLogo size="lg" animated seasonVariant={theme.logoVariant} />

        {/* Tagline */}
        <div
          className="flex flex-col items-center gap-2"
          style={{ opacity: 0, animation: 'fadeUp 0.5s ease 0.65s forwards' }}
        >
          <p className="tagline">Get lost every day</p>
          {/* Decorative maze-path line */}
          <svg width="140" height="8" viewBox="0 0 140 8" fill="none">
            <path
              d="M4 4 H20 V2 H40 V6 H60 V2 H80 V6 H100 V2 H120 V4 H136"
              stroke="var(--text-muted)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="4" cy="4" r="2.5" fill="var(--coral)"/>
            <circle cx="136" cy="4" r="2.5" fill="var(--mint)"/>
          </svg>
        </div>

        {/* Player greeting */}
        {playerName && (
          <div
            className="font-outfit text-sm"
            style={{ color: 'var(--text-muted)', opacity: 0, animation: 'fadeUp 0.5s ease 0.8s forwards' }}
          >
            Welcome back, <span className="font-semibold" style={{ color: 'var(--coral)' }}>{playerName}</span>
          </div>
        )}

        {/* Already played */}
        {alreadyPlayed && (
          <div
            className="card w-full p-4 text-center"
            style={{ opacity: 0, animation: 'fadeUp 0.5s ease 0.85s forwards' }}
          >
            <div className="font-outfit font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
              Already solved today
            </div>
            <div className="font-outfit text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Come back tomorrow for a fresh maze.
            </div>
          </div>
        )}

        {/* Countdown */}
        <div style={{ opacity: 0, animation: 'fadeUp 0.5s ease 0.9s forwards' }}>
          <Countdown />
        </div>

        {/* Buttons */}
        <div
          className="flex flex-col gap-3 w-full"
          style={{ opacity: 0, animation: 'fadeUp 0.5s ease 1s forwards' }}
        >
          <Link href="/maze" className="w-full">
            <button className="chunky-btn btn-jungle w-full py-4 text-base tracking-wide">
              PLAY TODAY&apos;S MAZE
            </button>
          </Link>

          <div className="grid grid-cols-2 gap-3">
            <Link href="/leaderboard" className="col-span-1">
              <button className="chunky-btn w-full py-3 text-sm" style={{ background: 'var(--surface2)', color: 'var(--text-primary)' }}>
                LEADERBOARD
              </button>
            </Link>
            <Link href="/how-to-play" className="col-span-1">
              <button className="chunky-btn w-full py-3 text-sm" style={{ background: 'var(--surface2)', color: 'var(--text-primary)' }}>
                HOW TO PLAY
              </button>
            </Link>
            <Link href="/stats" className="col-span-1">
              <button className="chunky-btn w-full py-3 text-sm" style={{ background: 'var(--surface2)', color: 'var(--text-primary)' }}>
                MY STATS
              </button>
            </Link>
            <Link href="/pro" className="col-span-1">
              <button
                className="chunky-btn w-full py-3 text-sm"
                style={{ background: 'var(--yellow)', color: 'var(--text-primary)' }}
              >
                MAZZLE+ ✦
              </button>
            </Link>
          </div>
        </div>

        {theme.name !== 'default' && (
          <div className="font-outfit text-xs" style={{ color: 'var(--text-muted)' }}>
            {theme.name.toUpperCase()} · Special edition active
          </div>
        )}
      </div>

      <div className="relative z-10 mt-auto w-full flex justify-center" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <AdBanner slot="home-banner" />
      </div>
    </main>
  );
}
