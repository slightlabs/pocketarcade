/**
 * Playing cards for the newer card games: a card type, a shuffled deck and
 * drawing at any size. (Solitaire, Omi and 304 keep their own drawing.)
 */
import { roundRectPath } from './canvas';

export interface PlayingCard {
  /** 0 ♠, 1 ♥, 2 ♦, 3 ♣ */
  suit: number;
  /** 1 (A) … 13 (K) */
  rank: number;
  /** Unique within a game, for animation. */
  id: number;
}

export const SUIT_GLYPHS = ['♠︎', '♥︎', '♦︎', '♣︎'];
export const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const isRedSuit = (suit: number) => suit === 1 || suit === 2;

/** A standard 52-card deck (ids 0–51), shuffled. */
export function shuffledDeck(rng: () => number): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (let suit = 0; suit < 4; suit++) for (let rank = 1; rank <= 13; rank++) deck.push({ suit, rank, id: suit * 13 + rank - 1 });
  return shuffle(deck, rng);
}

export function shuffle<T>(list: T[], rng: () => number): T[] {
  for (let k = list.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [list[k], list[j]] = [list[j]!, list[k]!];
  }
  return list;
}

export interface CardLook {
  /** Dim the card (e.g. not playable). */
  dim?: boolean;
  /** Outline colour for a highlighted card. */
  ring?: string;
}

/** A face-up card; layout adapts to narrow cards. */
export function drawCardFace(g: CanvasRenderingContext2D, c: Pick<PlayingCard, 'suit' | 'rank'>, x: number, y: number, w: number, h: number, look: CardLook = {}): void {
  const r = Math.max(3, w * 0.1);
  g.fillStyle = '#f8fafc';
  roundRectPath(g, x, y, w, h, r);
  g.fill();
  g.strokeStyle = look.ring ?? '#94a3b8';
  g.lineWidth = look.ring ? 2.5 : 1;
  g.stroke();
  g.fillStyle = isRedSuit(c.suit) ? '#dc2626' : '#0f172a';
  const label = RANK_LABELS[c.rank]!;
  const glyph = SUIT_GLYPHS[c.suit]!;
  g.textBaseline = 'top';
  if (w < 40) {
    // Narrow: rank above suit in the corner, a big suit lower down.
    const fs = Math.round(w * (c.rank === 10 ? 0.38 : 0.44));
    g.textAlign = 'left';
    g.font = `800 ${fs}px system-ui, sans-serif`;
    g.fillText(label, x + 3, y + 3);
    g.font = `${Math.round(w * 0.38)}px system-ui, sans-serif`;
    g.fillText(glyph, x + 3, y + 3 + fs);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${Math.round(w * 0.55)}px system-ui, sans-serif`;
    g.fillText(glyph, x + w * 0.62, y + h * 0.7);
  } else {
    const fs = Math.round(w * (c.rank === 10 ? 0.28 : 0.32));
    g.textAlign = 'left';
    g.font = `800 ${fs}px system-ui, sans-serif`;
    g.fillText(label, x + 4, y + 4);
    g.textAlign = 'right';
    g.font = `${Math.round(w * 0.28)}px system-ui, sans-serif`;
    g.fillText(glyph, x + w - 4, y + 5);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = c.rank > 10 ? `800 ${Math.round(w * 0.46)}px system-ui, sans-serif` : `${Math.round(w * 0.56)}px system-ui, sans-serif`;
    g.fillText(c.rank > 10 ? label : glyph, x + w / 2, y + h / 2 + h * 0.1);
  }
  if (look.dim) {
    g.fillStyle = 'rgba(15,23,42,0.35)';
    roundRectPath(g, x, y, w, h, r);
    g.fill();
  }
  g.textBaseline = 'alphabetic';
}

export function drawCardBack(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const r = Math.max(3, w * 0.1);
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#0f766e');
  grad.addColorStop(1, '#1e3a8a');
  g.fillStyle = grad;
  roundRectPath(g, x, y, w, h, r);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1;
  roundRectPath(g, x + 3, y + 3, w - 6, h - 6, Math.max(2, r - 2));
  g.stroke();
}

export function drawCardSlot(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label = ''): void {
  g.strokeStyle = 'rgba(148,163,184,0.35)';
  g.lineWidth = 1.5;
  roundRectPath(g, x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(3, w * 0.1));
  g.stroke();
  if (label) {
    g.fillStyle = 'rgba(148,163,184,0.4)';
    g.font = `${Math.round(w * 0.45)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, x + w / 2, y + h / 2);
    g.textBaseline = 'alphabetic';
  }
}

/** The felt table background used by the card games. */
export function drawFelt(g: CanvasRenderingContext2D, w: number, h: number): void {
  const bg = g.createRadialGradient(w / 2, h * 0.4, 40, w / 2, h * 0.4, h * 0.8);
  bg.addColorStop(0, '#14532d');
  bg.addColorStop(1, '#052e16');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
}
