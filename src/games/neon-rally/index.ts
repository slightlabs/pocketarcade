import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import {
  CAR_H,
  CAR_W,
  carX,
  createRallyState,
  H,
  liveScore,
  NITRO_CHARGES,
  PLACE_POINTS,
  PLAYER_Y,
  ROAD_HALF,
  roadCenter,
  stepRally,
  TRACKS,
  fireNitro,
  W,
  type RallyState,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

interface Theme {
  grass: [string, string];
  road: string;
  rumble: [string, string];
  line: string;
  prop: (g: CanvasRenderingContext2D, x: number, y: number, k: number) => void;
}

const THEMES: Theme[] = [
  {
    // Harbor Loop: green verges and round trees.
    grass: ['#14532d', '#166534'],
    road: '#334155',
    rumble: ['#f8fafc', '#ef4444'],
    line: '#e2e8f0',
    prop(g, x, y, k) {
      g.fillStyle = '#0f3d22';
      g.beginPath();
      g.arc(x + 3, y + 4, 15 + (k % 3) * 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = k % 2 ? '#22c55e' : '#16a34a';
      g.beginPath();
      g.arc(x, y, 14 + (k % 3) * 3, 0, Math.PI * 2);
      g.fill();
    },
  },
  {
    // Dune Run: sand and cacti.
    grass: ['#b45309', '#c2410c'],
    road: '#57534e',
    rumble: ['#fef3c7', '#f59e0b'],
    line: '#fde68a',
    prop(g, x, y, k) {
      if (k % 3 === 0) {
        g.fillStyle = '#d97706';
        g.beginPath();
        g.ellipse(x, y, 22, 10, 0, 0, Math.PI * 2);
        g.fill();
        return;
      }
      g.fillStyle = '#166534';
      roundRectPath(g, x - 5, y - 16, 10, 32, 5);
      g.fill();
      roundRectPath(g, x - 15, y - 6, 8, 14, 4);
      g.fill();
      roundRectPath(g, x + 7, y - 12, 8, 12, 4);
      g.fill();
    },
  },
  {
    // Neon Night: dark asphalt and glowing posts.
    grass: ['#0b1023', '#0f1530'],
    road: '#1e1b4b',
    rumble: ['#22d3ee', '#e879f9'],
    line: '#a5b4fc',
    prop(g, x, y, k) {
      const col = k % 2 ? '#22d3ee' : '#e879f9';
      g.fillStyle = 'rgba(232,121,249,0.18)';
      if (k % 2) g.fillStyle = 'rgba(34,211,238,0.18)';
      g.beginPath();
      g.arc(x, y, 18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = col;
      g.fillRect(x - 3, y - 3, 6, 6);
    },
  },
];

const RIVAL_COLORS = ['#e879f9', '#fbbf24', '#a78bfa'];
const TRAFFIC_COLORS = ['#64748b', '#a8a29e', '#5b8bb5', '#7c8b5a'];

function drawCar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  body: string,
  opts: { num?: number; player?: boolean; van?: boolean } = {},
): void {
  const w = CAR_W;
  const h = opts.van ? CAR_H + 6 : CAR_H;
  const left = x - w / 2;
  const top = y - h / 2;
  // Shadow.
  g.fillStyle = 'rgba(0,0,0,0.3)';
  roundRectPath(g, left + 3, top + 4, w, h, 8);
  g.fill();
  // Wheels.
  g.fillStyle = '#0f172a';
  for (const [wx, wy] of [
    [left - 3, top + 8],
    [left + w - 3, top + 8],
    [left - 3, top + h - 20],
    [left + w - 3, top + h - 20],
  ] as const) {
    g.fillRect(wx, wy, 6, 13);
  }
  g.fillStyle = body;
  roundRectPath(g, left, top, w, h, opts.van ? 5 : 9);
  g.fill();
  if (opts.player) {
    g.fillStyle = '#f8fafc';
    g.fillRect(x - 3, top, 6, h);
  }
  // Windows.
  g.fillStyle = 'rgba(15,23,42,0.75)';
  roundRectPath(g, left + 5, top + 12, w - 10, 10, 3);
  g.fill();
  if (!opts.van) {
    roundRectPath(g, left + 6, top + h - 16, w - 12, 7, 3);
    g.fill();
  }
  if (opts.num) {
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(x, top + h / 2 + 6, 8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0f172a';
    g.font = '700 11px ui-monospace, Menlo, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(opts.num), x, top + h / 2 + 7);
    g.textBaseline = 'alphabetic';
  }
  // Lights.
  g.fillStyle = '#fef9c3';
  g.fillRect(left + 4, top + 1, 7, 3);
  g.fillRect(left + w - 11, top + 1, 7, 3);
  g.fillStyle = '#ef4444';
  g.fillRect(left + 4, top + h - 4, 7, 3);
  g.fillRect(left + w - 11, top + h - 4, 7, 3);
}

/** Small deterministic hash for roadside props. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export default function createNeonRally(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  let s: RallyState = createRallyState(toDifficulty(ctx.variant()));
  let shake = 0;
  let popup: { text: string; t: number } | null = null;

  const status = () => {
    const dots = '●'.repeat(s.nitro) + '○'.repeat(NITRO_CHARGES - s.nitro);
    ctx.onStatus?.(S.status(s.race + 1, TRACKS.length, S.ordinal(s.place), dots));
  };

  let lastPlace = s.place;
  const update = (dt: number) => {
    const events = stepRally(s, dt);
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (popup) {
      popup.t += dt;
      if (popup.t > 0.9) popup = null;
    }
    const sound = ctx.settings.sound;
    for (const e of events) {
      switch (e) {
        case 'count':
          beep(sound, 440, 120, 'square');
          break;
        case 'go':
          beep(sound, 880, 260, 'square');
          haptic(ctx.settings.vibration, 30);
          break;
        case 'nitro':
        case 'pad':
          beep(sound, 300, 220, 'sawtooth');
          haptic(ctx.settings.vibration, 15);
          break;
        case 'crash':
          beep(sound, 110, 160, 'sawtooth');
          haptic(ctx.settings.vibration, [30, 30, 30]);
          if (!ctx.settings.reducedMotion) shake = 0.25;
          break;
        case 'near':
          popup = { text: S.nearMiss, t: 0 };
          beep(sound, 1046, 50, 'sine');
          break;
        case 'overtake':
          popup = { text: S.overtake, t: 0 };
          beep(sound, 784, 80, 'triangle');
          break;
        case 'finish':
          beep(sound, s.place === 1 ? 1175 : 660, 300, 'triangle');
          haptic(ctx.settings.vibration, s.place === 1 ? [40, 50, 40, 50, 80] : 40);
          break;
        case 'next':
          break;
        case 'done': {
          const wins = s.results.filter((p) => p === 1).length;
          const line = s.results.map((p) => ['🥇', '🥈', '🥉', '4️⃣'][p - 1]).join(' ');
          ctx.onShareText?.(
            S.share(line, wins === TRACKS.length, s.score),
          );
          ctx.onScore(s.score);
          loop.stop();
          render();
          ctx.onGameOver(s.score);
          return;
        }
      }
    }
    ctx.onScore(liveScore(s));
    if (s.place !== lastPlace || events.length) {
      lastPlace = s.place;
      status();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const theme = THEMES[s.track.theme]!;
    const shakeX = shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    g.save();
    g.translate(shakeX, 0);

    // Verges and road, drawn in horizontal strips from the top of the screen.
    const STRIP = 8;
    for (let y = -STRIP; y < H + STRIP; y += STRIP) {
      const z = s.z + (PLAYER_Y - y);
      const c = roadCenter(s.track, z);
      g.fillStyle = theme.grass[Math.floor(z / 90) % 2 === 0 ? 0 : 1];
      g.fillRect(-6, y, W + 12, STRIP);
      g.fillStyle = theme.road;
      g.fillRect(c - ROAD_HALF, y, ROAD_HALF * 2, STRIP);
      g.fillStyle = theme.rumble[Math.floor(z / 40) % 2 === 0 ? 0 : 1];
      g.fillRect(c - ROAD_HALF - 10, y, 10, STRIP);
      g.fillRect(c + ROAD_HALF, y, 10, STRIP);
      if (Math.floor(z / 50) % 2 === 0) {
        g.fillStyle = theme.line;
        g.fillRect(c - 44, y, 4, STRIP);
        g.fillRect(c + 40, y, 4, STRIP);
      }
    }

    // Start and finish lines.
    for (const lineZ of [0, s.track.length]) {
      const y = PLAYER_Y - (lineZ - s.z);
      if (y < -30 || y > H + 30) continue;
      const c = roadCenter(s.track, lineZ);
      for (let i = 0; i < 20; i++) {
        for (let j = 0; j < 2; j++) {
          g.fillStyle = (i + j) % 2 ? '#0f172a' : '#f8fafc';
          g.fillRect(c - ROAD_HALF + i * (ROAD_HALF / 10), y - 12 + j * 12, ROAD_HALF / 10, 12);
        }
      }
    }

    // Roadside props.
    const zTop = s.z + PLAYER_Y + 40;
    const zBottom = s.z - (H - PLAYER_Y) - 40;
    for (let k = Math.floor(zBottom / 130); k <= Math.floor(zTop / 130); k++) {
      for (const side of [-1, 1]) {
        const r = hash(k * 2 + (side > 0 ? 1 : 0));
        if (r < 0.35) continue;
        const z = k * 130 + r * 60;
        const y = PLAYER_Y - (z - s.z);
        const x = roadCenter(s.track, z) + side * (ROAD_HALF + 34 + r * 30);
        if (x < -30 || x > W + 30) continue;
        theme.prop(g, x, y, k);
      }
    }

    // Boost pads.
    for (const p of s.pads) {
      const y = PLAYER_Y - (p.z - s.z);
      if (y < -40 || y > H + 40) continue;
      const x = roadCenter(s.track, p.z) + p.lx;
      g.fillStyle = 'rgba(251,191,36,0.25)';
      roundRectPath(g, x - 26, y - 22, 52, 44, 8);
      g.fill();
      g.fillStyle = palette.amber;
      for (let i = 0; i < 3; i++) {
        const cy = y + 12 - i * 13;
        g.beginPath();
        g.moveTo(x - 16, cy + 6);
        g.lineTo(x, cy - 4);
        g.lineTo(x + 16, cy + 6);
        g.lineTo(x + 16, cy + 1);
        g.lineTo(x, cy - 9);
        g.lineTo(x - 16, cy + 1);
        g.fill();
      }
    }

    // Other cars.
    for (const c of s.cars) {
      const y = PLAYER_Y - (c.z - s.z);
      if (y < -60 || y > H + 60) continue;
      const x = carX(s, c);
      if (c.kind === 'rival') drawCar(g, x, y, RIVAL_COLORS[c.color]!, { num: c.num });
      else drawCar(g, x, y, TRAFFIC_COLORS[c.color]!, { van: c.color === 1 });
    }

    // Your car, with flames while boosting.
    const boosting = s.nitroT > 0 || s.padT > 0;
    if (boosting && s.phase === 'race') {
      const flicker = ctx.settings.reducedMotion ? 1 : 0.7 + Math.random() * 0.5;
      g.fillStyle = '#f97316';
      g.beginPath();
      g.moveTo(s.x - 9, PLAYER_Y + CAR_H / 2);
      g.lineTo(s.x, PLAYER_Y + CAR_H / 2 + 26 * flicker);
      g.lineTo(s.x + 9, PLAYER_Y + CAR_H / 2);
      g.fill();
      g.fillStyle = '#fde047';
      g.beginPath();
      g.moveTo(s.x - 5, PLAYER_Y + CAR_H / 2);
      g.lineTo(s.x, PLAYER_Y + CAR_H / 2 + 14 * flicker);
      g.lineTo(s.x + 5, PLAYER_Y + CAR_H / 2);
      g.fill();
      if (!ctx.settings.reducedMotion) {
        g.strokeStyle = 'rgba(255,255,255,0.35)';
        g.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const lx = hash(Math.floor(s.time * 20) + i) * W;
          g.beginPath();
          g.moveTo(lx, hash(i + 9) * H);
          g.lineTo(lx, hash(i + 9) * H + 50);
          g.stroke();
        }
      }
    }
    drawCar(g, s.x, PLAYER_Y, s.crashT > 0 && Math.floor(s.crashT * 20) % 2 ? '#f87171' : '#2dd4bf', { player: true });

    // Progress strip: you and the rivals along the track.
    const barX = W - 14;
    const barTop = 70;
    const barH = 300;
    g.fillStyle = 'rgba(15,23,42,0.55)';
    roundRectPath(g, barX - 5, barTop - 6, 10, barH + 12, 5);
    g.fill();
    const mark = (z: number, color: string, r: number) => {
      const t = Math.max(0, Math.min(1, z / s.track.length));
      g.fillStyle = color;
      g.beginPath();
      g.arc(barX, barTop + barH * (1 - t), r, 0, Math.PI * 2);
      g.fill();
    };
    for (const c of s.cars) if (c.kind === 'rival') mark(c.z, RIVAL_COLORS[c.color]!, 4);
    mark(s.z, '#2dd4bf', 5.5);

    // Speed readout.
    g.fillStyle = 'rgba(15,23,42,0.6)';
    roundRectPath(g, 10, H - 46, 96, 36, 8);
    g.fill();
    g.fillStyle = s.offroad ? palette.red : palette.text;
    g.font = '700 20px ui-monospace, Menlo, monospace';
    g.textAlign = 'left';
    g.fillText(`${Math.round(s.speed / 3.2)}`, 20, H - 21);
    g.font = '600 11px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.fillText('km/h', 66, H - 21);

    g.restore();

    // Messages.
    const card = (big: string, small?: string) => {
      g.fillStyle = 'rgba(11,21,48,0.72)';
      roundRectPath(g, W / 2 - 150, 150, 300, small ? 110 : 80, 16);
      g.fill();
      g.fillStyle = palette.text;
      g.textAlign = 'center';
      g.font = '700 38px ui-monospace, Menlo, monospace';
      g.fillText(big, W / 2, 205);
      if (small) {
        g.font = '600 16px system-ui, sans-serif';
        g.fillStyle = palette.muted;
        g.fillText(small, W / 2, 238);
      }
    };
    if (s.phase === 'countdown' && s.time > 0) {
      card(String(Math.ceil(3 - s.phaseT)), S.raceCard(s.race + 1, S.tracks[s.race] ?? s.track.name));
    } else if (s.phase === 'race' && s.phaseT < 0.8 && s.race >= 0 && s.time > 0) {
      card(S.go);
    } else if (s.phase === 'finish') {
      card(S.finish(S.ordinal(s.place)), S.after(PLACE_POINTS[s.place - 1]!, s.race + 1 < TRACKS.length));
    }
    if (popup && s.phase === 'race') {
      g.globalAlpha = 1 - popup.t / 0.9;
      g.fillStyle = palette.amber;
      g.font = '700 18px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(popup.text, s.x, PLAYER_Y - 50 - popup.t * 30);
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createRallyState(toDifficulty(ctx.variant()));
    shake = 0;
    popup = null;
    lastPlace = s.place;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __rallyState?: () => RallyState }).__rallyState = () => s;
  }

  const nitro = () => {
    if (fireNitro(s)) {
      beep(ctx.settings.sound, 300, 220, 'sawtooth');
      haptic(ctx.settings.vibration, 15);
      status();
    }
  };

  return {
    start: () => loop.start(),
    pause() {
      s.steer = 0;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'pointer') {
        if (action.phase !== 'up') s.target = Math.max(0, Math.min(W, action.x));
      } else if (action.type === 'direction') {
        if (action.dir === 'left' || action.dir === 'right') {
          const d = action.dir === 'left' ? -1 : 1;
          if (action.pressed) {
            s.steer = d;
            s.target = null;
          } else if (s.steer === d) s.steer = 0;
        } else if (action.dir === 'up' && action.pressed) nitro();
      } else if (action.type === 'primary') {
        nitro();
      }
    },
    dispose: () => loop.stop(),
  };
}
