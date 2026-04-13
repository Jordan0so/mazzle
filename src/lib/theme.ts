// Seasonal theme detection

export interface Theme {
  name: string;
  primary: string;
  accent: string;
  secondary: string;
  bg: string;
  logoVariant: string;
  particle: string;
  particleEmoji: string;
}

export function getSeasonalTheme(): Theme {
  const now = new Date();
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate();

  // Feb 1-14: Mazzletine's Day
  if (month === 2 && day <= 14) {
    return {
      name: "mazzletines",
      primary: "#ff6b9d",
      accent: "#ff4d4d",
      secondary: "#ffb3c6",
      bg: "#fff0f3",
      logoVariant: "mazzletines",
      particle: "heart",
      particleEmoji: "❤️",
    };
  }

  // Mar 17: St. Mazzle's Day
  if (month === 3 && day === 17) {
    return {
      name: "stmazzles",
      primary: "#2d9e47",
      accent: "#55c75a",
      secondary: "#a8e6b0",
      bg: "#f0fff3",
      logoVariant: "stmazzles",
      particle: "shamrock",
      particleEmoji: "☘️",
    };
  }

  // Jun 19: Mazzleteenth
  if (month === 6 && day === 19) {
    return {
      name: "mazzleteenth",
      primary: "#cc0000",
      accent: "#1a7a1a",
      secondary: "#000000",
      bg: "#fff8f0",
      logoVariant: "mazzleteenth",
      particle: "star",
      particleEmoji: "⭐",
    };
  }

  // Nov 20-28: Mazzlegiving
  if (month === 11 && day >= 20 && day <= 28) {
    return {
      name: "mazzlegiving",
      primary: "#d2691e",
      accent: "#ff8c00",
      secondary: "#8b4513",
      bg: "#fff8f0",
      logoVariant: "mazzlegiving",
      particle: "leaf",
      particleEmoji: "🍂",
    };
  }

  // Dec 1-26: Mazzle Christmas
  if (month === 12 && day <= 26) {
    return {
      name: "mazzlechristmas",
      primary: "#cc0000",
      accent: "#2d9e47",
      secondary: "#ffffff",
      bg: "#f0fff3",
      logoVariant: "mazzlechristmas",
      particle: "snowflake",
      particleEmoji: "❄️",
    };
  }

  // Default
  return {
    name: "default",
    primary: "#ff6b6b",
    accent: "#ffd93d",
    secondary: "#6bcb77",
    bg: "#fafaf5",
    logoVariant: "default",
    particle: "none",
    particleEmoji: "",
  };
}
