import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        coral: "#ff6b6b",
        yellow: "#ffd93d",
        mint: "#6bcb77",
        blue: "#4d96ff",
        purple: "#c77dff",
        dark: "#1a1a2e",
        cream: "#fafaf5",
      },
      fontFamily: {
        fredoka: ["'Fredoka One'", "cursive"],
        nunito: ["'Nunito'", "sans-serif"],
      },
      animation: {
        'spring-in': 'springIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'bounce-in': 'bounceIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
      },
    },
  },
  plugins: [],
};

export default config;
