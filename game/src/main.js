// Ember Clash — game loop and screens. Title, how-to, fight, pause
// and match end. The loop runs the world on a fixed 60fps step and
// renders every animation frame; hitstop and K.O. slow-mo are owned by
// the world, so the loop never needs special cases for them.
import { CONFIG } from './config.js';
import { Input, PLAYER_KEYS } from './input.js';
import { makeWorld, resetRound, stepWorld } from './world.js';
import { render, BUTTONS } from './render.js';
import { SoundBank } from './audio.js';
import { runShotScene, SHOT_SEED } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
input.attach(canvas);
const sounds = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || SHOT_SEED);

// Live game state.
let screen = 'title';
let world = makeWorld((Date.now() % 2147483647) | 1);
let tick = 0;
let lastTime = 0;
let accumulator = 0;
let prevPhase = world.phase;
let prevEvents = 0;

// Test hook: headless playtests read the live state from here.
window.__ember = {
  get screen() { return screen; },
  get world() { return world; },
  get tick() { return tick; },
  input,
  sounds,
};

function buttonAt(buttons, x, y) {
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function startMatch() {
  world = makeWorld((Date.now() % 2147483647) | 1);
  world._wins0 = 0;
  world._wins1 = 0;
  resetRound(world);
  screen = 'fight';
  sounds.ensure();
  sounds.roundStart();
}

function playNewEvents() {
  const fresh = world.events.slice(prevEvents);
  prevEvents = world.events.length;
  for (const e of fresh) {
    if (e.includes(' hits ') || e.includes('Fireball')) sounds.hit(e.includes('Bonfire') || e.includes('Boulder'));
    else if (e.includes('BLOCKED')) sounds.block();
    else if (e.includes('whiffs')) sounds.whiff();
    else if (e.includes('K.O.')) sounds.ko();
  }
  if (world.phase === 'fight' && prevPhase === 'intro') sounds.roundStart();
  prevPhase = world.phase;
}

function handleButtons() {
  if (!input.clicked) return;
  const { mouseX: x, mouseY: y } = input;
  if (screen === 'title') {
    const hit = buttonAt(BUTTONS.title, x, y);
    if (hit === 'start') startMatch();
    else if (hit === 'howto') screen = 'howto';
  } else if (screen === 'howto') {
    if (buttonAt(BUTTONS.howto, x, y) === 'back') screen = 'title';
  } else if (screen === 'paused') {
    const hit = buttonAt(BUTTONS.pause, x, y);
    if (hit === 'resume') screen = 'fight';
    else if (hit === 'quit') screen = 'title';
  } else if (screen === 'matchEnd') {
    const hit = buttonAt(BUTTONS.matchEnd, x, y);
    if (hit === 'rematch') startMatch();
    else if (hit === 'menu') screen = 'title';
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (lastTime === 0) lastTime = now;
  let delta = Math.min(100, now - lastTime);
  lastTime = now;
  accumulator += delta * world.timeScale;
  const stepMs = 1000 / 60;
  // Buttons and global keys read this frame's presses BEFORE endTick
  // clears them (the step loop consumes presses as it runs).
  handleButtons();
  if (input.wasPressed('Enter') && (screen === 'title' || screen === 'matchEnd')) startMatch();
  if (input.wasPressed('KeyP') && screen === 'fight') screen = 'paused';
  else if (input.wasPressed('KeyP') && screen === 'paused') screen = 'fight';
  if (input.wasPressed('KeyR') && screen === 'matchEnd') startMatch();
  if (input.wasPressed('Escape') && screen !== 'title') screen = 'title';
  if (input.wasPressed('KeyM')) sounds.toggleMusic();
  let stepped = false;
  while (accumulator >= stepMs) {
    accumulator -= stepMs;
    tick++;
    if (screen === 'fight') {
      stepWorld(world, [input.intent(0), input.intent(1)]);
      playNewEvents();
      if (world.phase === 'matchEnd') screen = 'matchEnd';
    }
    input.endTick();
    stepped = true;
  }
  if (!stepped) input.endTick();
  render(ctx, screen, world, { x: input.mouseX, y: input.mouseY }, tick);
}

// Screenshot mode: run one deterministic scene, render its frozen
// frame once, and stop. The driver screenshots after __shotReady.
if (shotName) {
  const scene = runShotScene(shotName, shotSeed);
  if (scene.world) {
    world = scene.world;
    screen = 'fight';
    // Sync the test hook and event cursor to the frozen world.
    prevEvents = world.events.length;
  } else {
    screen = 'title';
  }
  render(ctx, screen, world, { x: -1, y: -1 }, world ? world.tick : 0);
  window.__shotReady = true;
  window.__shotName = shotName;
} else {
  requestAnimationFrame(frame);
}
