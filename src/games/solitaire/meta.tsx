import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'solitaire',
  category: 'cards',
  title: 'Solitaire',
  description: 'The classic card game. Build the four suits from Ace to King.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card to move it, or drag it. Tap the deck to draw', keyboard: '← → pick a pile, Space moves it, ↓ draws, ↑ undoes' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Draw',
    choices: [
      { id: '1', label: 'Draw 1', hint: 'Turn one card at a time' },
      { id: '3', label: 'Draw 3', hint: 'Turn three at a time: the classic challenge' },
    ],
    default: '1',
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="84" fill="#14532d" />
      <rect x="14" y="14" width="26" height="36" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
      <rect x="47" y="20" width="26" height="36" rx="3" fill="#f8fafc" />
      <text x="51" y="32" fontSize="10" fontWeight="800" fill="#dc2626">A</text>
      <text x="60" y="49" fontSize="14" fill="#dc2626">{'\u2665\uFE0E'}</text>
      <rect x="80" y="30" width="26" height="36" rx="3" fill="#f8fafc" />
      <text x="84" y="42" fontSize="10" fontWeight="800" fill="#0f172a">K</text>
      <text x="89" y="59" fontSize="14" fill="#0f172a">{'\u2660\uFE0E'}</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'El clásico juego de cartas. Construye los cuatro palos del As al Rey.',
      controls: { touch: 'Toca una carta para moverla, o arrástrala. Toca el mazo para robar', keyboard: '← → eligen un montón, Espacio lo mueve, ↓ roba, ↑ deshace' },
      scoreLabel: 'puntos',
      variantsLabel: 'Robar',
      choices: {
        '1': { label: 'Robar 1', hint: 'Se gira una carta cada vez' },
        '3': { label: 'Robar 3', hint: 'Se giran tres cada vez: el reto clásico' },
      },
    },
  },
};

export default meta;
