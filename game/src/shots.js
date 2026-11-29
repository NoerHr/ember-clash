// Deterministic screenshot scenes. Each scene runs the real fight
// simulation forward from the same start with a fixed seed and a
// scripted autopilot, then freezes on one frame. No Math.random() is
// used anywhere in a shot scene, so re-running a scene reproduces the
// same pixels. main.js calls runShotScene and renders the frozen world
// once instead of starting the live loop.
import { makeWorld, resetRound, stepWorld, stepParticles } from './world.js';
import { scriptedIntent, idleIntent } from './input.js';
import { CONFIG } from './config.js';

const WALK_RIGHT = { left: false, right: true, jump: false, block: false, jab: false, kick: false, special: false, heavy: false };
const WALK_LEFT = { left: true, right: false, jump: false, block: false, jab: false, kick: false, special: false, heavy: false };
const JAB = { left: false, right: false, jump: false, block: false, jab: true, kick: false, special: false, heavy: false };
const HEAVY = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false, heavy: true };
const SPECIAL = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: true, heavy: false };
const BLOCK = { left: false, right: false, jump: false, block: true, jab: false, kick: false, special: false, heavy: false };

// Advance the world until stopWhen(world) is true, or maxTicks pass.
// intentsFor(tick) supplies both players' intents each tick.
function advance(world, intentsFor, stopWhen, maxTicks) {
  for (let i = 0; i < maxTicks; i++) {
    stepWorld(world, intentsFor(world.tick));
    if (stopWhen(world)) return true;
  }
  return false;
}

// Kara walks in and jabs Bram; freeze the frame the jab lands, while
// the hit sparks are on screen (hitstop > 0 right after the hit).
function playScene(seed) {
  const world = makeWorld(seed);
  resetRound(world);
  // Skip the intro banner: the cover must show the fight, not ROUND 1.
  world.phase = 'fight';
  const plan1 = [
    { untilTick: 55, intent: WALK_RIGHT },
    { untilTick: 200, intent: JAB },
  ];
  const plan2 = [
    { untilTick: 55, intent: WALK_LEFT },
    { untilTick: 200, intent: idleIntent() },
  ];
  advance(world,
    (tick) => [scriptedIntent(plan1, tick), scriptedIntent(plan2, tick)],
    (w) => w.hitstop > 0 && w.events.some((e) => e.includes('hits')),
    400);
  // The hit froze the world mid-hitstop, so the sparks sit at the
  // impact point. Spread them a few frames so the cover shows the burst.
  for (let i = 0; i < 4; i++) stepParticles(world);
  return world;
}

// Kara at full meter fires her fireball; freeze it mid-screen with its
// ember trail, Bram blocking.
function specialScene(seed) {
  const world = makeWorld(seed);
  resetRound(world);
  world.phase = 'fight';
  world.fighters[0].meter = 100;
  const plan1 = [
    { untilTick: 30, intent: WALK_RIGHT },
    { untilTick: 120, intent: SPECIAL },
  ];
  const plan2 = [
    { untilTick: 30, intent: WALK_LEFT },
    { untilTick: 200, intent: BLOCK },
  ];
  advance(world,
    (tick) => [scriptedIntent(plan1, tick), scriptedIntent(plan2, tick)],
    (w) => w.projectiles.length > 0 && w.projectiles[0].x > 640,
    400);
  return world;
}

// Bram at 8 health takes Kara's heavy: freeze on the K.O. banner with
// the loser down and the winner standing.
function endScene(seed) {
  const world = makeWorld(seed);
  resetRound(world);
  world.phase = 'fight';
  world.fighters[1].health = 8;
  world.fighters[1].displayHealth = 8;
  const plan1 = [
    { untilTick: 55, intent: WALK_RIGHT },
    { untilTick: 300, intent: HEAVY },
  ];
  const plan2 = [
    { untilTick: 55, intent: WALK_LEFT },
    { untilTick: 300, intent: idleIntent() },
  ];
  advance(world,
    (tick) => [scriptedIntent(plan1, tick), scriptedIntent(plan2, tick)],
    (w) => w.phase === 'roundEnd' && w.banner === 'K.O.!',
    500);
  // Let the banner settle a few frames into its slow-mo.
  for (let i = 0; i < 12; i++) stepWorld(world, [idleIntent(), idleIntent()]);
  return world;
}

// Title screen needs no simulation.
export function runShotScene(name, seed) {
  if (name === 'play') return { screen: 'fight', world: playScene(seed) };
  if (name === 'special') return { screen: 'fight', world: specialScene(seed) };
  if (name === 'end') return { screen: 'fight', world: endScene(seed) };
  return { screen: 'title', world: null };
}

// The scenes shots.json maps to files, in cover order.
export const SHOT_SCENES = ['play', 'start', 'special', 'end'];
export const SHOT_SEED = 20261129;
export { CONFIG };
