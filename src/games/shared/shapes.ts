/** Simple bold shapes drawn on the canvas (the same on every device). */
export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'moon', 'flower', 'drop', 'plus'] as const;
export type Shape = (typeof SHAPES)[number];

export const SHAPE_COLOURS: Record<Shape, string> = {
  circle: '#f87171',
  square: '#60a5fa',
  triangle: '#34d399',
  star: '#fbbf24',
  heart: '#f472b6',
  diamond: '#a78bfa',
  moon: '#64748b',
  flower: '#fb923c',
  drop: '#38bdf8',
  plus: '#4ade80',
};

/** Draw a filled shape centred on (x, y) fitting in a box of size s. */
export function drawShape(g: CanvasRenderingContext2D, shape: Shape, x: number, y: number, s: number, colour = SHAPE_COLOURS[shape]): void {
  const r = s / 2;
  g.fillStyle = colour;
  g.beginPath();
  switch (shape) {
    case 'circle':
      g.arc(x, y, r * 0.85, 0, Math.PI * 2);
      break;
    case 'square':
      g.roundRect(x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56, r * 0.18);
      break;
    case 'triangle':
      g.moveTo(x, y - r * 0.9);
      g.lineTo(x + r * 0.95, y + r * 0.72);
      g.lineTo(x - r * 0.95, y + r * 0.72);
      g.closePath();
      break;
    case 'star':
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const rr = k % 2 ? r * 0.42 : r * 0.95;
        if (k) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath();
      break;
    case 'heart':
      g.moveTo(x, y + r * 0.85);
      g.bezierCurveTo(x - r * 1.25, y - r * 0.05, x - r * 0.6, y - r * 1.05, x, y - r * 0.4);
      g.bezierCurveTo(x + r * 0.6, y - r * 1.05, x + r * 1.25, y - r * 0.05, x, y + r * 0.85);
      break;
    case 'diamond':
      g.moveTo(x, y - r * 0.95);
      g.lineTo(x + r * 0.7, y);
      g.lineTo(x, y + r * 0.95);
      g.lineTo(x - r * 0.7, y);
      g.closePath();
      break;
    case 'moon':
      g.arc(x, y, r * 0.85, Math.PI * 0.3, Math.PI * 1.7);
      g.arc(x + r * 0.4, y - r * 0.12, r * 0.62, Math.PI * 1.55, Math.PI * 0.45, true);
      g.closePath();
      break;
    case 'flower':
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        g.moveTo(x + Math.cos(a) * r * 0.5 + r * 0.34, y + Math.sin(a) * r * 0.5);
        g.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.34, 0, Math.PI * 2);
      }
      break;
    case 'drop':
      g.moveTo(x, y - r * 0.95);
      g.bezierCurveTo(x + r * 0.2, y - r * 0.5, x + r * 0.78, y - r * 0.05, x + r * 0.78, y + r * 0.3);
      g.arc(x, y + r * 0.3, r * 0.78, 0, Math.PI);
      g.bezierCurveTo(x - r * 0.78, y - r * 0.05, x - r * 0.2, y - r * 0.5, x, y - r * 0.95);
      break;
    case 'plus':
      g.roundRect(x - r * 0.28, y - r * 0.88, r * 0.56, r * 1.76, r * 0.12);
      g.roundRect(x - r * 0.88, y - r * 0.28, r * 1.76, r * 0.56, r * 0.12);
      break;
  }
  g.fill();
  if (shape === 'flower') {
    g.fillStyle = '#fef3c7';
    g.beginPath();
    g.arc(x, y, r * 0.3, 0, Math.PI * 2);
    g.fill();
  }
}
