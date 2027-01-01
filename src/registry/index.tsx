import type { GameSpeed } from '../storage/preferences';
import type { Category, GameMeta, MetaText } from './kit';
import beetleCode from '../games/beetle-code/meta';
import chimewright from '../games/chimewright/meta';
import tandem from '../games/tandem/meta';
import unravel from '../games/unravel/meta';
import sunhollow from '../games/sunhollow/meta';
import nineStones from '../games/nine-stones/meta';
import kingsFlight from '../games/kings-flight/meta';
import stonewall from '../games/stonewall/meta';
import siegecraft from '../games/siegecraft/meta';
import deepSignal from '../games/deep-signal/meta';
import frostline from '../games/frostline/meta';
import diceLegion from '../games/dice-legion/meta';
import gridkeeper from '../games/gridkeeper/meta';
import feverMap from '../games/fever-map/meta';
import floodgate from '../games/floodgate/meta';
import firebreak from '../games/firebreak/meta';
import silkRoads from '../games/silk-roads/meta';
import moonbaseNine from '../games/moonbase-nine/meta';
import majority from '../games/majority/meta';
import gavel from '../games/gavel/meta';
import fiveScrolls from '../games/five-scrolls/meta';
import convoy from '../games/convoy/meta';
import shadowNetwork from '../games/shadow-network/meta';
import archipelago from '../games/archipelago/meta';
import reefkeeper from '../games/reefkeeper/meta';
import sandfall from '../games/sandfall/meta';
import snake from '../games/snake/meta';
import brickBreaker from '../games/brick-breaker/meta';
import paddleTour from '../games/paddle-tour/meta';
import gemQuarry from '../games/gem-quarry/meta';
import prism from '../games/prism/meta';
import lumoLeap from '../games/lumo-leap/meta';
import dinoChomp from '../games/dino-chomp/meta';
import glowChain from '../games/glow-chain/meta';
import blockFit from '../games/block-fit/meta';
import solitaire from '../games/solitaire/meta';
import omi from '../games/omi/meta';
import threeOhFour from '../games/304/meta';
import sudoku from '../games/sudoku/meta';
import mines from '../games/mines/meta';
import bubblePop from '../games/bubble-pop/meta';
import mahjong from '../games/mahjong/meta';
import wordSearch from '../games/word-search/meta';
import lumenWard from '../games/lumen-ward/meta';
import bloom from '../games/bloom/meta';
import emberFront from '../games/ember-front/meta';
import marketDay from '../games/market-day/meta';
import threeLanes from '../games/three-lanes/meta';
import driftGarden from '../games/drift-garden/meta';
import numberForge from '../games/number-forge/meta';
import patternSense from '../games/pattern-sense/meta';
import quickSums from '../games/quick-sums/meta';
import balanceBench from '../games/balance-bench/meta';
import clockWise from '../games/clock-wise/meta';
import spareChange from '../games/spare-change/meta';
import echoGrid from '../games/echo-grid/meta';
import twoOhFourEight from '../games/2048/meta';
import dailyFive from '../games/daily-five/meta';
import letterLadder from '../games/letter-ladder/meta';
import anagramRush from '../games/anagram-rush/meta';
import wordFit from '../games/word-fit/meta';
import fourRow from '../games/four-row/meta';
import reversi from '../games/reversi/meta';
import checkers from '../games/checkers/meta';
import chess from '../games/chess/meta';
import backgammon from '../games/backgammon/meta';
import dominoes from '../games/dominoes/meta';
import ultimateTtt from '../games/ultimate-ttt/meta';
import dotsBoxes from '../games/dots-boxes/meta';
import airHockey from '../games/air-hockey/meta';
import nonogram from '../games/nonogram/meta';
import kakuro from '../games/kakuro/meta';
import bridges from '../games/bridges/meta';
import waterworks from '../games/waterworks/meta';
import memoryMatch from '../games/memory-match/meta';
import spotDifference from '../games/spot-difference/meta';
import colourNumber from '../games/colour-number/meta';
import countUp from '../games/count-up/meta';
import spider from '../games/spider/meta';
import freecell from '../games/freecell/meta';
import hearts from '../games/hearts/meta';
import crazyEights from '../games/crazy-eights/meta';
import blackjack from '../games/blackjack/meta';
import deepdelve from '../games/deepdelve/meta';
import skyhaven from '../games/skyhaven/meta';
import tidecraft from '../games/tidecraft/meta';
import cinderKeep from '../games/cinder-keep/meta';
import bannerTactics from '../games/banner-tactics/meta';
import dustRally from '../games/dust-rally/meta';
import runeward from '../games/runeward/meta';
import fairwayIsles from '../games/fairway-isles/meta';
import starfallPinball from '../games/starfall-pinball/meta';
import velvetCue from '../games/velvet-cue/meta';
import hearthfield from '../games/hearthfield/meta';
import aetherWing from '../games/aether-wing/meta';
import lilyShove from '../games/lily-shove/meta';
import shardbound from '../games/shardbound/meta';
import cannonCrest from '../games/cannon-crest/meta';
import deepwake from '../games/deepwake/meta';
import thornveil from '../games/thornveil/meta';
import ironvale from '../games/ironvale/meta';
import crownfall from '../games/crownfall/meta';
import lanternNoodles from '../games/lantern-noodles/meta';
import driftwoodIsle from '../games/driftwood-isle/meta';
import brambleborn from '../games/brambleborn/meta';
import spanwright from '../games/spanwright/meta';
import wildmoor from '../games/wildmoor/meta';
import pitchside from '../games/pitchside/meta';
import nightglass from '../games/nightglass/meta';
import cragspire from '../games/cragspire/meta';
import starsling from '../games/starsling/meta';
import farhaul from '../games/farhaul/meta';
import longbow from '../games/longbow/meta';
import baseline from '../games/baseline/meta';
import stormhold from '../games/stormhold/meta';
import wildbond from '../games/wildbond/meta';
import strikelane from '../games/strikelane/meta';
import echowing from '../games/echowing/meta';
import afterself from '../games/afterself/meta';
import lightkeeper from '../games/lightkeeper/meta';
import murmur from '../games/murmur/meta';
import creasewise from '../games/creasewise/meta';
import shadowplay from '../games/shadowplay/meta';
import kiteline from '../games/kiteline/meta';
import ridgecall from '../games/ridgecall/meta';
import loomwork from '../games/loomwork/meta';
import belfry from '../games/belfry/meta';
import lockflight from '../games/lockflight/meta';
import waggle from '../games/waggle/meta';
import rulesmith from '../games/rulesmith/meta';
import twoFaces from '../games/two-faces/meta';
import blockwright from '../games/blockwright/meta';
import orderUp from '../games/order-up/meta';
import gridlock from '../games/gridlock/meta';
import lastStone from '../games/last-stone/meta';
import sixfold from '../games/sixfold/meta';
import vaultbreaker from '../games/vaultbreaker/meta';
import skyline from '../games/skyline/meta';
import cagework from '../games/cagework/meta';
import cubefold from '../games/cubefold/meta';
import fireflyWatch from '../games/firefly-watch/meta';
import ferryman from '../games/ferryman/meta';
import inkworks from '../games/inkworks/meta';
import alibi from '../games/alibi/meta';
import slicewise from '../games/slicewise/meta';
import guestList from '../games/guest-list/meta';
import unbroken from '../games/unbroken/meta';
import luckyWells from '../games/lucky-wells/meta';
import triad from '../games/triad/meta';
import cloudchamber from '../games/cloudchamber/meta';
import tumbledie from '../games/tumbledie/meta';
import switchback from '../games/switchback/meta';
import stackyard from '../games/stackyard/meta';
import ballpark from '../games/ballpark/meta';
import frogHop from '../games/frog-hop/meta';
import fieldDay from '../games/field-day/meta';
import pizzaParts from '../games/pizza-parts/meta';
import bunBakery from '../games/bun-bakery/meta';
import fairShares from '../games/fair-shares/meta';
import mirrorGarden from '../games/mirror-garden/meta';
import measureUp from '../games/measure-up/meta';
import bubbleBonds from '../games/bubble-bonds/meta';
import treasureSteps from '../games/treasure-steps/meta';
import numberSorters from '../games/number-sorters/meta';
import zooCharts from '../games/zoo-charts/meta';
import sumBridge from '../games/sum-bridge/meta';

export type { Category, GameMeta, VariantChoice, Variants } from './kit';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'arcade', label: 'Action & arcade' },
  { id: 'puzzle', label: 'Puzzles' },
  { id: 'strategy', label: 'Strategy & tactics' },
  { id: 'sim', label: 'Sim & tycoon' },
  { id: 'adventure', label: 'Adventure & RPG' },
  { id: 'sports', label: 'Sports' },
  { id: 'cards', label: 'Cards & tiles' },
  { id: 'board', label: 'Board games' },
  { id: 'words', label: 'Words' },
  { id: 'brain', label: 'Brain & maths' },
  { id: 'iq', label: 'IQ games' },
  { id: 'maths', label: 'Maths for kids' },
  { id: 'kids', label: 'Kids' },
  { id: 'versus', label: 'Two players' },
];

/** Does a game belong in a group, as its main category or one of its extras? */
export const inCategory = (g: GameMeta, c: Category) => g.category === c || !!g.also?.includes(c);

/** The latest releases, newest first; they wear a "New" badge on the home screen. */
export const NEW_GAMES = ['archipelago', 'shadow-network', 'convoy', 'five-scrolls', 'gavel', 'majority'];

/**
 * Where a newcomer should start: our best games, one for each taste, in the order shown.
 * Keep it to about ten, and keep a daily puzzle first. The README lists the same games.
 */
export const PICKS = ['prism', 'starfall-pinball', 'spanwright', 'wildbond', 'glow-chain', 'lumo-leap', 'tidecraft', 'unravel', 'chess', 'bubble-bonds'];

/** Storage key for a day's best on the daily puzzle. */
export const dailyKey = (id: string, day: string) => `${id}:daily:${day}`;

/** The player's valid choice for a game ('' when it has no variants). */
export function variantFor(meta: GameMeta, chosen: Record<string, string>): string {
  const v = meta.variants;
  if (!v) return '';
  const id = chosen[meta.id];
  return v.choices.some((c) => c.id === id) ? id! : v.default;
}

/** Storage key for best scores of a game + variant. */
export function scoreKey(meta: GameMeta, variant: string): string {
  return !meta.variants || variant === meta.variants.default ? meta.id : `${meta.id}:${variant}`;
}

/** The speed a game runs at: the player's choice for real-time games, else full speed. */
export const speedFor = (meta: GameMeta, chosen: GameSpeed): GameSpeed => (meta.realTime ? chosen : 1);

/** Storage key for best scores and progress of a game + variant at a speed. Slower speeds are kept apart. */
export function runKey(meta: GameMeta, variant: string, speed: GameSpeed): string {
  return speed === 1 ? scoreKey(meta, variant) : `${scoreKey(meta, variant)}:slow${speed * 100}`;
}

/** Label for a non-default variant (for HUD and share text), else ''. */
export function variantLabel(meta: GameMeta, variant: string): string {
  if (!meta.variants || variant === meta.variants.default) return '';
  return meta.variants.choices.find((c) => c.id === variant)?.label ?? '';
}

/** Translated game text by language, then game id; filled when a language loads. */
const metaText: Record<string, Record<string, MetaText>> = {};

/** Register a language's game text (from its `meta.<code>.ts` files). */
export function addMetaText(locale: string, byId: Record<string, MetaText>): void {
  metaText[locale] = byId;
}

/** A game's entry with its text in `locale`, where translated; the same object when nothing is. */
export function localized(meta: GameMeta, locale: string): GameMeta {
  const l = metaText[locale]?.[meta.id];
  if (!l) return meta;
  return {
    ...meta,
    title: l.title ?? meta.title,
    description: l.description ?? meta.description,
    controls: l.controls ?? meta.controls,
    scoreLabel: l.scoreLabel ?? meta.scoreLabel,
    input:
      meta.input.pad && (l.padAction || l.padAction2)
        ? {
            ...meta.input,
            pad: {
              ...meta.input.pad,
              action: (meta.input.pad.action && l.padAction) || meta.input.pad.action,
              action2: (meta.input.pad.action2 && l.padAction2) || meta.input.pad.action2,
            },
          }
        : meta.input,
    variants: meta.variants && {
      ...meta.variants,
      label: l.variantsLabel ?? meta.variants.label,
      choices: meta.variants.choices.map((c) => ({ ...c, label: l.choices?.[c.id]?.label ?? c.label, hint: l.choices?.[c.id]?.hint ?? c.hint })),
    },
  };
}

/** Every game, in home-screen order. Each entry lives in `src/games/<id>/meta.tsx`. */
export const games: GameMeta[] = [
  archipelago,
  shadowNetwork,
  convoy,
  fiveScrolls,
  gavel,
  majority,
  moonbaseNine,
  silkRoads,
  firebreak,
  floodgate,
  feverMap,
  gridkeeper,
  diceLegion,
  frostline,
  deepSignal,
  siegecraft,
  stonewall,
  kingsFlight,
  nineStones,
  sunhollow,
  reefkeeper,
  unravel,
  tandem,
  chimewright,
  sandfall,
  beetleCode,
  snake,
  brickBreaker,
  paddleTour,
  gemQuarry,
  prism,
  lumoLeap,
  dinoChomp,
  tidecraft,
  dustRally,
  fairwayIsles,
  starfallPinball,
  velvetCue,
  hearthfield,
  aetherWing,
  lilyShove,
  shardbound,
  cannonCrest,
  deepwake,
  thornveil,
  ironvale,
  crownfall,
  lanternNoodles,
  driftwoodIsle,
  brambleborn,
  spanwright,
  wildmoor,
  pitchside,
  nightglass,
  cragspire,
  starsling,
  farhaul,
  longbow,
  baseline,
  stormhold,
  wildbond,
  strikelane,
  echowing,
  afterself,
  lightkeeper,
  murmur,
  creasewise,
  shadowplay,
  kiteline,
  ridgecall,
  loomwork,
  belfry,
  lockflight,
  waggle,
  rulesmith,
  twoFaces,
  blockwright,
  orderUp,
  gridlock,
  lastStone,
  sixfold,
  vaultbreaker,
  skyline,
  cagework,
  cubefold,
  fireflyWatch,
  ferryman,
  inkworks,
  alibi,
  slicewise,
  guestList,
  unbroken,
  luckyWells,
  triad,
  cloudchamber,
  tumbledie,
  switchback,
  stackyard,
  ballpark,
  frogHop,
  fieldDay,
  pizzaParts,
  bunBakery,
  fairShares,
  mirrorGarden,
  measureUp,
  bubbleBonds,
  treasureSteps,
  numberSorters,
  zooCharts,
  sumBridge,
  glowChain,
  blockFit,
  solitaire,
  omi,
  threeOhFour,
  sudoku,
  mines,
  bubblePop,
  mahjong,
  dailyFive,
  letterLadder,
  anagramRush,
  wordFit,
  fourRow,
  reversi,
  checkers,
  chess,
  backgammon,
  dominoes,
  ultimateTtt,
  dotsBoxes,
  airHockey,
  nonogram,
  kakuro,
  bridges,
  waterworks,
  memoryMatch,
  spotDifference,
  colourNumber,
  countUp,
  spider,
  freecell,
  hearts,
  crazyEights,
  blackjack,
  wordSearch,
  lumenWard,
  bloom,
  emberFront,
  marketDay,
  deepdelve,
  skyhaven,
  cinderKeep,
  bannerTactics,
  runeward,
  threeLanes,
  driftGarden,
  numberForge,
  patternSense,
  quickSums,
  balanceBench,
  clockWise,
  spareChange,
  echoGrid,
  twoOhFourEight,
];

export const getGame = (id: string): GameMeta | undefined => games.find((g) => g.id === id);

/** A deterministic "game of the day" so the featured card changes daily. */
export function featuredGame(date = new Date()): GameMeta {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  // Feature the deep games: careers, campaigns and level sets that reward coming back.
  const pool = games.filter((g) => g.long);
  return pool[day % pool.length]!;
}
