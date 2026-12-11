import type { IqSpec } from '../shared/iq/engine';
import type { Skill } from './logic';
import { spec as rulesmith } from '../rulesmith/trial';
import { spec as vaultbreaker } from '../vaultbreaker/trial';
import { spec as twoFaces } from '../two-faces/trial';
import { spec as skyline } from '../skyline/trial';
import { spec as blockwright } from '../blockwright/trial';
import { spec as orderUp } from '../order-up/trial';
import { spec as gridlock } from '../gridlock/trial';
import { spec as lastStone } from '../last-stone/trial';
import { spec as cagework } from '../cagework/trial';
import { spec as cubefold } from '../cubefold/trial';
import { spec as fireflyWatch } from '../firefly-watch/trial';
import { spec as ferryman } from '../ferryman/trial';
import { spec as inkworks } from '../inkworks/trial';
import { spec as alibi } from '../alibi/trial';
import { spec as slicewise } from '../slicewise/trial';
import { spec as guestList } from '../guest-list/trial';
import { spec as unbroken } from '../unbroken/trial';
import { spec as luckyWells } from '../lucky-wells/trial';
import { spec as triad } from '../triad/trial';
import { spec as cloudchamber } from '../cloudchamber/trial';
import { spec as tumbledie } from '../tumbledie/trial';
import { spec as switchback } from '../switchback/trial';
import { spec as stackyard } from '../stackyard/trial';
import { spec as ballpark } from '../ballpark/trial';

/** The games that test each skill. A new IQ game joins by being added here. */
export const GAMES: Record<Skill, IqSpec[]> = {
  reason: [rulesmith, vaultbreaker, inkworks, triad],
  deduce: [twoFaces, skyline, alibi, cloudchamber],
  space: [blockwright, cubefold, slicewise, tumbledie],
  memory: [orderUp, fireflyWatch, guestList, switchback],
  plan: [gridlock, ferryman, unbroken, stackyard],
  number: [lastStone, cagework, luckyWells, ballpark],
};
export const COLORS: Record<Skill, string> = {
  reason: '#fbbf24',
  deduce: '#38bdf8',
  space: '#c4b5fd',
  memory: '#fb7185',
  plan: '#f97316',
  number: '#a3e635',
};

/** Games that give you only so long to look. */
export const TIMED = new Set(['order-up', 'firefly-watch', 'guest-list', 'ballpark']);
