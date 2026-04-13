import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#004B49',
};

export const metadata: Metadata = {
  title: "MAZZLE — Daily Maze Puzzle",
  description: "Get lost every day. A new hand-drawn maze puzzle every 24 hours. Two pages, bridge exits, and one exit to find.",
  keywords: ["maze", "puzzle", "daily", "wordle", "brain game"],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MAZZLE",
  },
  openGraph: {
    title: "MAZZLE — Daily Maze Puzzle",
    description: "Get lost every day. A new maze every single day.",
    type: "website",
    siteName: "MAZZLE",
  },
  twitter: {
    card: "summary",
    title: "MAZZLE — Daily Maze Puzzle",
    description: "Get lost every day. A new hand-drawn maze puzzle every 24 hours.",
  },
  robots: "index, follow",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
