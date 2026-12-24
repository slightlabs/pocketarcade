import { expect, it } from 'vitest';
import { games } from '.';
import { STAGES as aether } from '../games/aether-wing/logic';
import { STAGES as banner } from '../games/banner-tactics/logic';
import { LEVELS as bricks } from '../games/brick-breaker/logic';
import { NIGHTS } from '../games/cinder-keep/logic';
import { FLOORS } from '../games/deepdelve/logic';
import { WAVES } from '../games/lumen-ward/logic';
import { DUELS } from '../games/cannon-crest/logic';
import { LEVELS as crown } from '../games/crownfall/logic';
import { LEVELS as dino } from '../games/dino-chomp/levels';
import { ISLES } from '../games/driftwood-isle/logic';
import { BATTLES } from '../games/ember-front/logic';
import { MAPS } from '../games/ironvale/logic';
import { LEVELS as lumo } from '../games/lumo-leap/levels';
import { RIVALS as paddle } from '../games/paddle-tour/logic';
import { ACTS } from '../games/shardbound/logic';
import { RIVALS as cue } from '../games/velvet-cue/logic';

it('every stage count in the registry matches the game', () => {
  const counts = Object.fromEntries(games.filter((g) => g.stages).map((g) => [g.id, g.stages]));
  expect(counts).toEqual({
    'aether-wing': aether, 'banner-tactics': banner, 'brick-breaker': bricks, 'cannon-crest': DUELS, 'cinder-keep': NIGHTS, deepdelve: FLOORS, 'lumen-ward': WAVES, crownfall: crown,
    'dino-chomp': dino.length, 'driftwood-isle': ISLES, 'ember-front': BATTLES, ironvale: MAPS, 'lumo-leap': lumo.length,
    'paddle-tour': paddle.length, shardbound: ACTS, 'velvet-cue': cue.length,
  });
});
