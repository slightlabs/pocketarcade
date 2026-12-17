import { get } from './logic';

type G = CanvasRenderingContext2D;
const oval = (g: G, x: number, y: number, rx: number, ry: number, c: string, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, 7);
  g.fill();
};
const poly = (g: G, c: string, ...p: number[]) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
  g.closePath();
  g.fill();
};
const line = (g: G, c: string, w: number, ...p: number[]) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
  g.stroke();
};

/**
 * Draw one animal or plant about 2 units wide, centred on the origin and
 * facing right, scaled to `s`. Plants stand on their base at y = 1.
 */
export function creature(g: G, id: string, x: number, y: number, s: number, face = 1, t = 0): void {
  const c = get(id).color;
  const sway = Math.sin(t * 2 + x) * 0.12;
  const flap = Math.sin(t * 7 + x) * 0.2;
  const eye = (ex: number, ey: number, r = 0.1) => {
    oval(g, ex, ey, r * 1.7, r * 1.7, '#fff');
    oval(g, ex + r * 0.4, ey, r, r, '#0f172a');
  };
  const fish = (rx: number, ry: number, marks?: () => void) => {
    poly(g, c, -rx * 0.8, 0, -rx - 0.45, -ry * 0.9 + flap, -rx - 0.45, ry * 0.9 + flap);
    oval(g, 0, 0, rx, ry, c);
    marks?.();
    eye(rx * 0.6, -ry * 0.2);
  };
  g.save();
  g.translate(x, y);
  g.scale(s * face, s);
  switch (id) {
    case 'staghorn':
      for (const k of [-0.6, 0, 0.6]) line(g, c, 0.22, k * 0.4, 1, k, 0.1, k - 0.25, -0.7, k, 0.1, k + 0.28, -0.5);
      break;
    case 'brain':
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 1, 1, Math.PI, 0);
      g.fill();
      for (const r of [0.35, 0.65]) line(g, '#4d7c0f', 0.1, -r, 0.85, -r * 0.6, 0.5, 0, 0.85 - r * 0.9, r * 0.6, 0.5, r, 0.85);
      break;
    case 'table':
      line(g, c, 0.35, 0, 1, 0, 0);
      oval(g, 0, -0.1, 1.1, 0.28, c);
      oval(g, 0, -0.18, 0.85, 0.14, '#e9d5ff');
      break;
    case 'fan':
      for (let k = -3; k <= 3; k++) line(g, c, 0.13, 0, 1, k * 0.14, 0.2, k * 0.33 + sway, -0.9 + Math.abs(k) * 0.16);
      line(g, c, 0.08, -0.6, -0.05, 0, -0.2, 0.6, -0.05);
      break;
    case 'mushroom':
      for (const [k, h] of [[-0.55, 0.3], [0.5, 0.1], [0, -0.35]] as const) {
        line(g, '#fecaca', 0.2, k, 1, k, h);
        oval(g, k, h, 0.5, 0.26, c);
      }
      break;
    case 'turf':
      for (let k = -4; k <= 4; k++) line(g, c, 0.14, k * 0.22, 1, k * 0.24 + sway, 0.35 + (k % 2) * 0.18);
      break;
    case 'kelp':
      line(g, c, 0.16, 0, 1, sway, 0.2, -sway, -0.5, sway * 2, -1.2);
      for (let k = 0; k < 5; k++) oval(g, (k % 2 ? 0.28 : -0.28) + sway * 0.5, 0.7 - k * 0.42, 0.3, 0.13, c, k % 2 ? -0.5 : 0.5);
      break;
    case 'seagrass':
      for (let k = -3; k <= 3; k++) line(g, c, 0.13, k * 0.16, 1, k * 0.2 + sway, 0.2, k * 0.3 + sway * 2, -0.75 + Math.abs(k) * 0.15);
      break;
    case 'plankton':
      for (let k = 0; k < 7; k++) oval(g, Math.cos(k * 2.4) * 0.8, Math.sin(k * 3.1) * 0.7, 0.13, 0.13, k % 2 ? c : '#d9f99d');
      break;
    case 'krill':
      line(g, c, 0.28, -0.8, 0.25, -0.2, -0.05, 0.5, 0);
      for (let k = 0; k < 4; k++) line(g, c, 0.07, -0.4 + k * 0.25, 0.05, -0.5 + k * 0.25, 0.4 + flap);
      eye(0.55, -0.08, 0.08);
      break;
    case 'snail':
    case 'triton':
      oval(g, 0.1, 0.62, 0.85, 0.2, '#fef3c7');
      if (id === 'snail') {
        oval(g, -0.1, 0.15, 0.55, 0.52, c);
        line(g, '#78350f', 0.1, -0.1, 0.45, -0.4, 0.15, -0.1, -0.15, 0.15, 0.1, -0.08, 0.2);
      } else {
        poly(g, c, -1.1, -0.1, 0.5, -0.45, 0.6, 0.55, 0, 0.6);
        for (const k of [-0.6, -0.2, 0.2]) line(g, '#b45309', 0.09, k, -0.2 - k * 0.2, k + 0.1, 0.45);
      }
      line(g, '#fef3c7', 0.1, 0.8, 0.55, 0.95, 0.25);
      break;
    case 'urchin':
      for (let k = 0; k < 14; k++) line(g, c, 0.07, 0, 0.3, Math.cos(k * 0.449) * 0.95, 0.3 + Math.sin(k * 0.449) * 0.85);
      oval(g, 0, 0.3, 0.45, 0.42, '#4c1d95');
      break;
    case 'clam':
      poly(g, c, -1, 0.1, -0.5, 0.95, 0.5, 0.95, 1, 0.1, 0.5, 0.35, 0, 0.1, -0.5, 0.35);
      poly(g, '#0e7490', -0.95, 0, -0.5, 0.2, 0, -0.05, 0.5, 0.2, 0.95, 0, 0.5, -0.7, -0.5, -0.7);
      break;
    case 'parrotfish':
      fish(0.95, 0.5, () => {
        oval(g, -0.1, 0.12, 0.6, 0.22, '#f472b6');
        poly(g, '#fde68a', 0.85, -0.15, 1.12, 0, 0.85, 0.15);
      });
      break;
    case 'tang':
      fish(0.85, 0.58, () => {
        oval(g, -0.1, -0.08, 0.5, 0.2, '#0f172a');
        poly(g, '#facc15', -0.8, 0, -1.25, -0.4 + flap, -1.25, 0.4 + flap);
      });
      break;
    case 'clownfish':
      fish(0.85, 0.48, () => {
        for (const k of [-0.35, 0.25]) line(g, '#fff', 0.2, k, -0.36, k, 0.36);
      });
      break;
    case 'butterfly':
      fish(0.65, 0.65, () => {
        line(g, '#0f172a', 0.14, 0.35, -0.5, 0.35, 0.5);
        oval(g, -0.35, -0.2, 0.14, 0.14, '#0f172a');
      });
      break;
    case 'wrasse':
      fish(1, 0.3, () => line(g, '#fef08a', 0.1, -0.8, 0, 0.7, 0));
      break;
    case 'grouper':
      fish(1, 0.62, () => {
        for (const [a, b] of [[-0.5, -0.2], [0, 0.2], [-0.2, -0.35], [-0.6, 0.2]] as const) oval(g, a, b, 0.11, 0.11, '#fef3c7');
        line(g, '#451a03', 0.07, 0.95, 0.15, 0.6, 0.22);
      });
      break;
    case 'barracuda':
      fish(1.3, 0.24, () => poly(g, c, -0.4, -0.2, -0.2, -0.5, 0, -0.2));
      break;
    case 'seahorse':
      line(g, c, 0.3, 0.1, -0.5, -0.1, -0.1, 0.1, 0.35, -0.05, 0.75, -0.3, 0.7);
      oval(g, 0.15, -0.7, 0.3, 0.24, c);
      line(g, c, 0.14, 0.3, -0.65, 0.7, -0.55);
      poly(g, '#fef3c7', -0.2, -0.15, -0.6, 0 + flap * 0.4, -0.15, 0.25);
      eye(0.2, -0.75, 0.07);
      break;
    case 'turtle':
      for (const [a, b] of [[0.5, 0.6], [-0.5, 0.5], [0.45, -0.5]] as const) oval(g, a, b + flap * 0.5, 0.4, 0.15, '#86efac', b > 0 ? 0.7 : -0.7);
      oval(g, 1, -0.05, 0.28, 0.22, '#86efac');
      oval(g, 0, 0, 0.85, 0.52, '#15803d');
      for (const k of [-0.4, 0, 0.4]) oval(g, k, 0, 0.16, 0.22, c);
      eye(1.06, -0.1, 0.05);
      break;
    case 'manta':
      poly(g, c, 0.8, 0, 0, -0.95 - flap, -0.5, 0, 0, 0.95 + flap);
      line(g, c, 0.08, -0.4, 0, -1.4, 0.1);
      line(g, c, 0.14, 0.7, -0.15, 1, -0.2);
      line(g, c, 0.14, 0.7, 0.15, 1, 0.2);
      oval(g, 0.1, 0, 0.35, 0.2, '#cbd5e1');
      break;
    case 'crab':
      for (const k of [-1, 1]) {
        for (const j of [0.2, 0.5, 0.8]) line(g, c, 0.1, k * 0.4, 0.4, k * (0.6 + j * 0.5), 0.4 + j * 0.6);
        line(g, c, 0.16, k * 0.5, 0.2, k * 0.95, -0.2);
        oval(g, k * 0.95, -0.35, 0.24, 0.2, c);
      }
      oval(g, 0, 0.35, 0.65, 0.42, c);
      eye(-0.2, 0.02, 0.08);
      eye(0.2, 0.02, 0.08);
      break;
    case 'lobster':
      line(g, c, 0.4, -0.9, 0.3, 0.3, 0.2);
      for (const k of [-0.7, -0.4, -0.1]) line(g, '#7f1d1d', 0.06, k, 0.1, k, 0.5);
      line(g, c, 0.14, 0.3, 0.1, 0.8, -0.3);
      oval(g, 0.95, -0.35, 0.3, 0.17, c, -0.4);
      line(g, c, 0.05, 0.4, 0.1, 1.1, 0.5);
      for (const k of [-0.4, 0, 0.25]) line(g, c, 0.07, k, 0.4, k - 0.1, 0.8);
      eye(0.42, 0.05, 0.06);
      break;
    case 'octopus':
      for (let k = -3; k <= 3; k++) line(g, c, 0.17, k * 0.12, 0.1, k * 0.3, 0.5, k * 0.28 + flap, 0.95);
      oval(g, 0, -0.25, 0.55, 0.6, c);
      eye(-0.18, -0.15, 0.09);
      eye(0.22, -0.15, 0.09);
      break;
    case 'moray':
      line(g, c, 0.36, -1.2, 0.2 + flap, -0.6, -0.15, 0, 0.15, 0.6, -0.05, 0.9, 0);
      line(g, '#365314', 0.06, 1.08, 0.08, 0.75, 0.1);
      eye(0.85, -0.08, 0.06);
      break;
    case 'reefshark':
    case 'hammerhead':
      poly(g, c, -1, 0, -1.55, -0.55 + flap, -1.3, 0, -1.5, 0.35 + flap);
      oval(g, 0, 0, 1.15, 0.36, c);
      oval(g, 0.1, 0.16, 0.9, 0.17, '#e2e8f0');
      poly(g, c, -0.15, -0.3, -0.25, -0.85, 0.3, -0.3);
      poly(g, c, 0.1, 0.2, -0.2, 0.75, 0.4, 0.25);
      if (id === 'hammerhead') {
        line(g, c, 0.22, 1.1, -0.42, 1.1, 0.42);
        eye(1.1, -0.42, 0.05);
      } else {
        poly(g, '#111827', -0.22, -0.7, -0.25, -0.85, -0.08, -0.65);
        eye(0.8, -0.08, 0.06);
      }
      break;
    default:
      // Crown-of-thorns starfish.
      for (let k = 0; k < 9; k++) line(g, c, 0.26, 0, 0.4, Math.cos(k * 0.698) * 0.8, 0.4 + Math.sin(k * 0.698) * 0.5);
      oval(g, 0, 0.4, 0.35, 0.25, '#f9a8d4');
  }
  g.restore();
}
