// Writing utensil configs — controls how the player path trace looks

export interface UtensilConfig {
  id: string;
  name: string;
  description: string;
  locked: boolean;
  filterBaseFreq: number;
  filterOctaves: number;
  filterDisplace: number;
  strokeWidthFactor: number;  // multiplier of cellSize
  strokeLinecap: 'round' | 'square';
  opacity: number;
}

export const UTENSILS: UtensilConfig[] = [
  {
    id: 'pen',
    name: 'Pen',
    description: 'Classic ink pen. Clean and confident.',
    locked: false,
    filterBaseFreq: 0.02,
    filterOctaves: 3,
    filterDisplace: 2.5,
    strokeWidthFactor: 0.55,
    strokeLinecap: 'round',
    opacity: 0.92,
  },
  {
    id: 'pencil',
    name: 'Pencil',
    description: 'Light and sketchy. Could be erased.',
    locked: true,
    filterBaseFreq: 0.06,
    filterOctaves: 4,
    filterDisplace: 5.0,
    strokeWidthFactor: 0.38,
    strokeLinecap: 'round',
    opacity: 0.65,
  },
  {
    id: 'crayon',
    name: 'Crayon',
    description: 'Thick and waxy. Bold strokes.',
    locked: true,
    filterBaseFreq: 0.014,
    filterOctaves: 2,
    filterDisplace: 6.0,
    strokeWidthFactor: 0.82,
    strokeLinecap: 'round',
    opacity: 0.82,
  },
  {
    id: 'marker',
    name: 'Marker',
    description: 'Flat, bold, definitive.',
    locked: true,
    filterBaseFreq: 0.008,
    filterOctaves: 2,
    filterDisplace: 1.2,
    strokeWidthFactor: 0.72,
    strokeLinecap: 'square',
    opacity: 0.97,
  },
  {
    id: 'brush',
    name: 'Brush',
    description: 'Tapered brush strokes. Painterly.',
    locked: true,
    filterBaseFreq: 0.025,
    filterOctaves: 3,
    filterDisplace: 8.0,
    strokeWidthFactor: 0.68,
    strokeLinecap: 'round',
    opacity: 0.85,
  },
];

export function getActiveUtensil(): UtensilConfig {
  const id = typeof window !== 'undefined'
    ? (localStorage.getItem('mazzle_utensil') ?? 'pen')
    : 'pen';
  return UTENSILS.find(u => u.id === id) ?? UTENSILS[0];
}

export function setActiveUtensil(id: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('mazzle_utensil', id);
  }
}
