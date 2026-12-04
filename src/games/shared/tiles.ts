/** Tile colours for the fuse games: they climb through the arcade palette; text colour keeps contrast. */
export const LEVEL_STYLES: { fill: string; text: string }[] = [
  { fill: '#1e3a6e', text: '#e6edf7' }, // 1
  { fill: '#2b5a9e', text: '#e6edf7' }, // 2
  { fill: '#0f766e', text: '#e6edf7' }, // 3
  { fill: '#14b8a6', text: '#062a26' }, // 4
  { fill: '#2dd4bf', text: '#062a26' }, // 5
  { fill: '#84cc16', text: '#1a2e05' }, // 6
  { fill: '#fbbf24', text: '#3b2603' }, // 7
  { fill: '#f59e0b', text: '#3b2603' }, // 8
  { fill: '#f97316', text: '#2b1203' }, // 9
  { fill: '#f87171', text: '#2b0505' }, // 10
  { fill: '#e879f9', text: '#2e0533' }, // 11
  { fill: '#a78bfa', text: '#1e1240' }, // 12+
];

export const styleFor = (level: number) => LEVEL_STYLES[Math.min(level, LEVEL_STYLES.length) - 1]!;
