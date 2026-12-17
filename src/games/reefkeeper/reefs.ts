import type { Reef } from './logic';

/** Compact reef: "days shells | id:amount… | shop… | event:day:length:power… | goal:n…" */
const read = (spec: string): Reef => {
  const [a = '', start = '', shop = '', events = '', goals = ''] = spec.split('|').map((x) => x.trim());
  const [days = 0, shells = 0] = a.split(' ').map(Number);
  const parts = (x: string) => (x ? x.split(' ').map((y) => y.split(':')) : []);
  return {
    days,
    shells,
    start: Object.fromEntries(parts(start).map(([id, n]) => [id!, Number(n)])),
    shop: shop.split(' '),
    events: parts(events).map(([kind, day, len, power]) => ({ kind: kind as Reef['events'][number]['kind'], day: Number(day), len: Number(len), power: Number(power) })),
    goals: parts(goals).map(([kind, n]) => (['coral', 'weed', 'species', 'health'].includes(kind!) ? { kind, n: Number(n) } : { kind: 'alive', id: kind, n: Number(n) }) as Reef['goals'][number]),
  };
};
export const REEFS: Reef[] = [
  '25 60 | staghorn:14 turf:20 | staghorn tang | | coral:35',
  '30 60 | brain:8 staghorn:6 turf:16 kelp:8 | brain staghorn snail urchin | | coral:35 weed:15',
  '30 50 | staghorn:12 turf:15 | staghorn fan plankton krill clownfish tang | | coral:40 clownfish:12',
  '35 50 | staghorn:20 turf:20 | staghorn brain snail urchin crab tang | storm:14:1:0.8 storm:26:1:0.8 | coral:45 species:6',
  '35 60 | table:22 turf:15 | table mushroom brain tang parrotfish seagrass turtle | heat:12:8:1 | coral:45 turtle:2',
  '40 70 | staghorn:20 turf:20 plankton:15 | staghorn fan krill snail clownfish crab wrasse lobster tang | storm:20:1:0.7 | species:10 wrasse:4',
  '40 70 | table:25 brain:8 turf:15 | table brain tang urchin triton crab parrotfish | pest:8:1:1 pest:22:1:1.3 | coral:45 species:7',
  '40 70 | fan:20 turf:15 seagrass:5 | fan mushroom snail urchin parrotfish tang turtle clam plankton | bloom:10:8:1 bloom:26:6:1 | weed:8 health:85 clam:6',
  '45 80 | staghorn:20 brain:8 turf:15 plankton:15 | staghorn brain krill clownfish seahorse tang parrotfish grouper barracuda crab | nets:16:1:0.8 nets:30:1:0.8 | grouper:2 species:10',
  '50 90 | table:20 fan:8 turf:15 plankton:12 | table fan mushroom krill clownfish tang parrotfish manta butterfly grouper barracuda moray reefshark | storm:22:1:0.8 | reefshark:1 species:12',
  '50 80 | staghorn:14 table:8 turf:24 plankton:12 | staghorn table brain mushroom snail urchin krill clam tang parrotfish lobster octopus triton crab | heat:10:7:1 storm:24:1:0.9 pest:30:1:1.2 heat:38:6:0.9 | coral:50 octopus:2 health:85',
  '60 130 | staghorn:18 brain:8 turf:18 kelp:6 plankton:12 | staghorn brain table fan mushroom seagrass snail urchin krill clam tang parrotfish clownfish seahorse turtle manta crab wrasse lobster grouper moray barracuda reefshark hammerhead triton octopus | heat:14:7:1 nets:24:1:0.6 storm:32:1:1 pest:40:1:1.3 bloom:46:6:1 | hammerhead:1 species:16 health:85',
].map(read);

/**
 * A winning plan for each reef, as "day:choice". The tests replay them, so
 * every reef is known to be possible.
 */
export const PLANS: string[] = [
  '0:tang 0:tang 2:tang 4:tang 8:staghorn 12:staghorn 16:tang 18:rake 21:tang 22:rake',
  '0:staghorn 0:rake 3:rake 3:urchin 5:shade 9:wall 11:snail 14:urchin 15:rake 20:staghorn 21:urchin 23:shade 27:urchin 27:snail',
  '0:rake 1:rake 1:staghorn 3:tang 7:krill 8:rake 11:rake 15:krill 16:plankton 19:clownfish 20:fan 24:krill 24:tang 25:rake 26:krill',
  '0:snail 1:staghorn 5:rake 5:tang 7:tang 10:staghorn 14:snail 16:snail 17:rake 17:urchin 21:crab 23:wall 26:crab 29:brain 32:shade 34:urchin',
  '0:tang 4:brain 5:rake 5:tang 6:rake 8:rake 11:parrotfish 14:rake 17:mushroom 23:turtle 27:seagrass 30:turtle 34:seagrass',
  '0:staghorn 2:lobster 4:tang 5:fan 6:rake 8:snail 10:crab 12:krill 16:tang 18:tang 21:rake 24:wrasse 24:clownfish 32:clownfish 32:snail 33:fan',
  '3:crab 3:tang 3:parrotfish 3:rake 4:rake 7:triton 13:triton 14:urchin 16:parrotfish 19:parrotfish 23:table 26:brain 29:dive 32:table 34:tang 36:crab 38:urchin',
  '0:fan 0:plankton 3:tang 4:fan 5:snail 9:urchin 9:tang 11:rake 12:rake 16:parrotfish 17:plankton 19:snail 20:urchin 23:fan 25:fan 26:plankton 28:snail 29:plankton 34:clam 34:mushroom 38:turtle',
  '0:tang 0:wall 1:seahorse 3:staghorn 4:seahorse 7:tang 10:clownfish 12:crab 15:tang 18:parrotfish 21:krill 22:parrotfish 24:staghorn 30:barracuda 31:brain 34:parrotfish 38:grouper 42:grouper',
  '2:tang 3:rake 4:fan 6:mushroom 7:krill 7:moray 9:clownfish 16:rake 18:barracuda 21:manta 23:tang 27:tang 30:tang 35:clownfish 38:parrotfish 38:butterfly 39:parrotfish 44:reefshark 47:tang 48:rake',
  '1:snail 1:snail 2:urchin 2:brain 4:mushroom 5:mushroom 7:rake 9:rake 11:rake 12:krill 16:brain 17:snail 20:parrotfish 23:tang 24:snail 26:clam 28:clam 31:table 34:dive 36:dive 38:dive 42:octopus 44:staghorn 47:crab',
  '0:snail 0:krill 1:shade 1:mushroom 1:snail 2:tang 4:mushroom 8:tang 10:snail 11:tang 12:seagrass 12:fan 16:seagrass 16:seahorse 21:seahorse 22:snail 22:snail 25:table 28:brain 30:urchin 32:rake 33:rake 36:table 39:staghorn 41:dive 45:turtle 48:fan 55:hammerhead',
];
