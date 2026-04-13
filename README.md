# MAZZLE — Daily Maze Puzzle Game

> *Get lost every day.*

A cozy, charming daily maze puzzle game built with Next.js 14. New maze every day, same for all players (seeded by date).

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Or connect your GitHub repo to Vercel dashboard for automatic deploys.

## Tech Stack

- **Framework:** Next.js 14 with App Router
- **Language:** TypeScript
- **Styling:** Tailwind CSS + custom CSS animations
- **Fonts:** Fredoka One + Nunito (Google Fonts)
- **Storage:** localStorage (no database needed)
- **Ads:** AdSense-ready placeholder components
- **Payments:** Stripe-ready placeholder (MAZZLE+)

## Pages

| Route | Description |
|-------|-------------|
| `/` | Home — logo, countdown, main nav |
| `/play` | Difficulty select + achievement mode |
| `/maze` | Game screen (NO ADS) |
| `/leaderboard` | Daily leaderboard with mock data |
| `/how-to-play` | Illustrated guide cards |
| `/pro` | MAZZLE+ upgrade page |
| `/stats` | Personal stats from localStorage |

## Monetization Setup

### AdSense
Replace placeholder components with real AdSense code in:
- `src/components/AdBanner.tsx`
- `src/components/AdRewarded.tsx`

Ads only appear on:
- Home screen (bottom banner only)
- Leaderboard page (bottom banner only)
- Completion screen (optional rewarded replay — player-initiated only)

**MAZZLE+ users see zero ads.**

### Stripe (MAZZLE+)
Replace the mock purchase in `src/components/MazzlePlusButton.tsx` with real Stripe.

Price: $0.99 one-time. Set `mazzle_plus: true` in localStorage on successful payment.

## Maze Generation

- Algorithm: Recursive Backtracker (DFS)
- Post-processing: Removes 15-20% of interior walls to create loops and alternate routes
- Seeded with today's date so all players get the same maze daily
- Practice replays use a different seed

## Seasonal Themes

Auto-detected from date:
- Feb 1-14: Mazzletine's Day (hearts)
- Mar 17: St. Mazzle's Day (shamrocks)
- Jun 19: Mazzleteenth (stars)
- Nov 20-28: Mazzlegiving (leaves)
- Dec 1-26: Mazzle Christmas (snowflakes)

## Philosophy

Player-first always:
- No ads during gameplay. Ever.
- No energy systems. No paywalls. No pay-to-win.
- One optional $0.99 upgrade for genuine extras.
- Rewarded ads are opt-in only.

---

Built with love. Get lost!
