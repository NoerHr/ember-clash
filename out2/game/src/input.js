// Keyboard + mouse input. Each player has a fixed key map; the world
// reads a plain per-player intent object every tick, so the same code
// drives live players and the scripted autopilot used by screenshots.
export const PLAYER_KEYS = [
  {
    // Player 1 — Kara: left hand on WASD, attacks on F/G/H.
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
    heavy: 'KeyJ',
    airKick: 'KeyG',
  },
  {
    // Player 2 — Bram: arrow keys to move, comma/period/slash to fight.
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'Comma',
    kick: 'Period',
    special: 'Slash',
    heavy: 'KeyM',
    airKick: 'Period',
  },
];

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  detach(canvas) {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    canvas.removeEventListener('mousemove', this.onMouseMove);
    canvas.removeEventListener('mousedown', this.onMouseDown);
  }

  onKeyDown(event) {
    // Arrow keys and space scroll the page; the game owns them.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    if (!event.repeat) this.pressed.add(event.code);
    this.down.add(event.code);
  }

  onKeyUp(event) {
    this.down.delete(event.code);
  }

  onMouseMove(event) {
    const rect = event.target.getBoundingClientRect();
    const scaleX = event.target.width / rect.width;
    const scaleY = event.target.height / rect.height;
    this.mouseX = (event.clientX - rect.left) * scaleX;
    this.mouseY = (event.clientY - rect.top) * scaleY;
  }

  onMouseDown(event) {
    this.onMouseMove(event);
    this.clicked = true;
  }

  isDown(code) {
    return this.down.has(code);
  }

  // Edge-triggered: true once per physical press, consumed at end of tick.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endTick() {
    this.pressed.clear();
    this.clicked = false;
  }

  // The intent object the world consumes for one player this tick.
  intent(playerIndex) {
    const k = PLAYER_KEYS[playerIndex];
    return {
      left: this.isDown(k.left),
      right: this.isDown(k.right),
      jump: this.wasPressed(k.jump),
      block: this.isDown(k.block),
      jab: this.wasPressed(k.jab),
      kick: this.wasPressed(k.kick),
      special: this.wasPressed(k.special),
      heavy: this.wasPressed(k.heavy),
    };
  }
}

// A scripted intent source with the same shape as Input.intent, used by
// the deterministic screenshot scenes: a plan is a list of
// { untilTick, intent } steps; the step whose untilTick covers the
// current tick wins.
export function scriptedIntent(plan, tick) {
  for (const step of plan) {
    if (tick <= step.untilTick) return step.intent;
  }
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

export function idleIntent() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false, heavy: false };
}
