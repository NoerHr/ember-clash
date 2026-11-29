// Render: every pixel the game shows, drawn on one canvas with plain
// 2D shapes. Fighters are geometric figures (no borrowed sprites):
// Kara slim and ember-orange, Bram broad and stone-blue, so the two
// read apart at a glance. The stage never fights the sprites: dark
// gradient sky, a quiet crowd silhouette, a lit floor.
import { CONFIG } from './config.js';

// Buttons the title / how-to / end screens offer. main.js tests clicks
// against these rects; render draws them and highlights hover.
export const BUTTONS = {
  title: [
    { id: 'start', label: 'START FIGHT', x: 490, y: 470, w: 300, h: 56 },
    { id: 'howto', label: 'HOW TO PLAY', x: 490, y: 540, w: 300, h: 56 },
  ],
  howto: [
    { id: 'back', label: 'BACK', x: 490, y: 628, w: 300, h: 48 },
  ],
  matchEnd: [
    { id: 'rematch', label: 'REMATCH', x: 440, y: 560, w: 200, h: 56 },
    { id: 'menu', label: 'MENU', x: 660, y: 560, w: 200, h: 56 },
  ],
  pause: [
    { id: 'resume', label: 'RESUME', x: 490, y: 330, w: 300, h: 56 },
    { id: 'quit', label: 'QUIT TO MENU', x: 490, y: 400, w: 300, h: 56 },
  ],
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, b, hover) {
  ctx.fillStyle = hover ? '#ff7a1a' : '#2a2118';
  ctx.strokeStyle = hover ? '#ffd23f' : '#ff7a1a';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#1a1208' : '#ffd23f';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
}

function drawFighter(ctx, f, tick) {
  const def = f.def;
  const h = def.height;
  const w = def.width;
  const feetY = CONFIG.groundY - f.y;
  const cx = f.x;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(dir, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // KO: lying flat, head at the far end, stars circling it.
  if (f.state === 'ko') {
    ctx.rotate(-Math.PI / 2.15);
    ctx.fillStyle = flash ? def.flashColor : def.bodyColor;
    roundRect(ctx, -h / 2, -w / 2, h, w, 10);
    ctx.fill();
    ctx.fillStyle = f.def.skinColor;
    ctx.beginPath();
    ctx.arc(h / 2 + 14, 0, w * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i++) {
      const a = tick * 0.08 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(h / 2 + 14 + Math.cos(a) * 26, -w * 0.5 - 8 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // A hit flash tints the fighter a pale version of its own colour —
  // never flat white, which read as a rendering bug.
  const body = flash ? def.flashColor : def.bodyColor;
  const dark = flash ? def.flashColor : def.darkColor;
  // Pose: lean and limb angles per state.
  let lean = 0;
  let frontArm = -0.5;
  let backArm = 0.4;
  let frontLeg = 0.15;
  let backLeg = -0.2;
  let bob = Math.sin(tick * 0.12 + (dir > 0 ? 0 : 2)) * 2;
  if (f.state === 'walk') {
    const s = Math.sin(tick * 0.35);
    frontLeg = s * 0.45;
    backLeg = -s * 0.45;
    bob = Math.abs(Math.cos(tick * 0.35)) * -3;
  } else if (f.state === 'jump') {
    frontLeg = 0.7;
    backLeg = -0.5;
    frontArm = -1.2;
    backArm = 0.9;
  } else if (f.state === 'block') {
    lean = -0.12;
    frontArm = -1.5;
    backArm = -1.3;
  } else if (f.state === 'attack' && f.move) {
    const t = f.moveTimer;
    const windup = t <= f.move.startup;
    const active = t > f.move.startup && t <= f.move.startup + f.move.active;
    if (f.move.name === 'Air Kick') {
      frontLeg = 1.35;
      backLeg = -0.4;
    } else if (f.move === f.def.moves.jab || f.move.name === 'Ember Jab' || f.move.name === 'Stone Jab') {
      frontArm = active ? 1.5 : (windup ? -1.1 : 0.2);
      lean = active ? 0.18 : 0;
    } else if (f.move.name.includes('Kick') || f.move.name.includes('Crush') || f.move.name.includes('Slam')) {
      frontLeg = active ? 1.45 : (windup ? -0.5 : 0.2);
      lean = active ? 0.22 : -0.1;
      frontArm = -0.9;
    } else if (f.move.projectile) {
      frontArm = active ? 1.4 : (windup ? -0.6 : 0);
      backArm = active ? 1.2 : 0.5;
      lean = active ? 0.15 : 0;
    } else if (f.move.dash) {
      lean = 0.35;
      frontArm = -1.6;
      backArm = -1.4;
      frontLeg = 0.9;
      backLeg = -0.7;
    }
  } else if (f.state === 'hitstun') {
    lean = -0.22;
    frontArm = -1.9;
    backArm = 0.9;
  }
  const topY = -h + bob;
  ctx.rotate(lean * 0.55);
  // Legs (from hips at -h*0.45).
  const hipY = -h * 0.45 + bob;
  ctx.strokeStyle = dark;
  ctx.lineWidth = w * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(Math.sin(backLeg) * 34, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(Math.sin(frontLeg) * 38, -2);
  ctx.stroke();
  // Torso.
  ctx.fillStyle = body;
  roundRect(ctx, -w / 2, topY + h * 0.18, w, h * 0.32, 8);
  ctx.fill();
  // Belt / accent stripe.
  ctx.fillStyle = def.accentColor;
  ctx.fillRect(-w / 2, topY + h * 0.42, w, 6);
  // Head.
  ctx.fillStyle = f.def.skinColor;
  ctx.beginPath();
  ctx.arc(2, topY + h * 0.09, w * 0.26, 0, Math.PI * 2);
  ctx.fill();
  // Hair: Kara a flame tuft, Bram a flat top.
  ctx.fillStyle = def.hairColor;
  ctx.beginPath();
  if (def.id === 'kara') {
    ctx.moveTo(-w * 0.26, topY + h * 0.07);
    ctx.quadraticCurveTo(0, topY - h * 0.06, w * 0.3, topY + h * 0.05);
    ctx.quadraticCurveTo(w * 0.1, topY + h * 0.02, -w * 0.26, topY + h * 0.07);
  } else {
    ctx.fillRect(-w * 0.24, topY - h * 0.01, w * 0.52, h * 0.06);
  }
  ctx.fill();
  // Arms.
  ctx.strokeStyle = flash ? def.flashColor : def.skinColor;
  ctx.lineWidth = w * 0.16;
  const shoulderY = topY + h * 0.24;
  ctx.beginPath();
  ctx.moveTo(0, shoulderY);
  ctx.lineTo(Math.sin(backArm) * 30 - 6, shoulderY + Math.cos(backArm) * 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, shoulderY);
  ctx.lineTo(Math.sin(frontArm) * 40 + 4, shoulderY + Math.cos(frontArm) * 30);
  ctx.stroke();
  // Gloves.
  ctx.fillStyle = def.accentColor;
  ctx.beginPath();
  ctx.arc(Math.sin(frontArm) * 40 + 4, shoulderY + Math.cos(frontArm) * 30, 7, 0, Math.PI * 2);
  ctx.fill();
  // Block shimmer.
  if (f.state === 'block') {
    ctx.strokeStyle = f.blockFlash > 0 ? '#ffffff' : 'rgba(159,184,216,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.42, -h * 0.55, h * 0.32, -1.2, 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHealthBar(ctx, f, x, alignRight, tick) {
  const w = 480;
  const h = 22;
  const y = 28;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  // Chip (recent damage) in pale yellow, then live health.
  const chipW = (f.displayHealth / 100) * (w - 4);
  const hpW = (f.health / 100) * (w - 4);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 2 + (alignRight ? (w - 4 - chipW) : 0), y + 2, chipW, h - 4);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ff3b30');
  grad.addColorStop(1, '#ff9500');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2 + (alignRight ? (w - 4 - hpW) : 0), y + 2, hpW, h - 4);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
  // Name + meter below.
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fff';
  ctx.fillText(f.def.name, alignRight ? x + w : x, y + h + 4);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = f.def.accentColor;
  ctx.fillText(f.def.title.toUpperCase(), alignRight ? x + w : x, y + h + 26);
  // Meter bar.
  const mw = 200;
  const my = y + h + 46;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, alignRight ? x + w - mw : x, my, mw, 10, 4);
  ctx.fill();
  ctx.fillStyle = f.meter >= 50 ? '#ffd23f' : '#7a6a3f';
  const meterW = (f.meter / 100) * (mw - 4);
  ctx.fillRect((alignRight ? x + w - mw : x) + 2, my + 2, meterW, 6);
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(f.meter >= 50 ? 'SPECIAL READY' : 'METER', alignRight ? x + w : x, my + 13);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc((alignRight ? x + w - 14 : x + 14) + (alignRight ? -i * 22 : i * 22), y + h + 84, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.wins ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.stroke();
  }
}

function drawStage(ctx, world, tick) {
  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.groundY);
  sky.addColorStop(0, '#1a0f14');
  sky.addColorStop(0.6, '#3a1c12');
  sky.addColorStop(1, '#120d0b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Ember moon, centred in the empty sky below the timer so it never
  // sits behind the health bars or the meter.
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.arc(640, 175, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,154,61,0.25)';
  ctx.beginPath();
  ctx.arc(640, 175, 44, 0, Math.PI * 2);
  ctx.fill();
  // Crowd silhouettes: short varied figures, deterministic bob.
  for (let i = 0; i < 46; i++) {
    const cx = 30 + i * 27;
    const bob = Math.sin(tick * 0.05 + i * 1.7) * 3;
    const ch = 14 + ((i * 37) % 14);
    ctx.fillStyle = i % 3 === 0 ? '#140d0a' : '#0c0806';
    ctx.beginPath();
    ctx.arc(cx, 528 + bob - ch - 8, 8, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, cx - 10, 528 + bob - ch, 20, ch + 4, 6);
    ctx.fill();
  }
  // Torches.
  for (const tx of [120, 1160]) {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(tx - 4, 470, 8, 130);
    const flick = Math.sin(tick * 0.25 + tx) * 3;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.ellipse(tx, 458 + flick, 10, 18 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(tx, 462 + flick, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floor.
  const floor = ctx.createLinearGradient(0, CONFIG.groundY, 0, CONFIG.canvasHeight);
  floor.addColorStop(0, '#4a3423');
  floor.addColorStop(1, '#241811');
  ctx.fillStyle = floor;
  ctx.fillRect(0, CONFIG.groundY, CONFIG.canvasWidth, CONFIG.canvasHeight - CONFIG.groundY);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(0, CONFIG.groundY, CONFIG.canvasWidth, 4);
  // Centre emblem.
  ctx.strokeStyle = 'rgba(255,210,63,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, CONFIG.groundY + 58, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,210,63,0.4)';
  ctx.fillText('EMBER CLASH', 640, CONFIG.groundY + 66);
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, '#ffd23f');
    grad.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, text, sub, tick) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scale = 1 + Math.max(0, 0.25 - tick * 0.01);
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0f08';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(text, 0, 0);
  ctx.restore();
  if (sub) {
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1a0f08';
    ctx.strokeText(sub, 640, 368);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, 640, 368);
  }
}

function drawTitle(ctx, mouse) {
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#2a1208');
  grad.addColorStop(1, '#120a06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Two fighter silhouettes facing off, drawn as simple shapes.
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(430, 340, 85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b7fa6';
  ctx.beginPath();
  ctx.arc(850, 340, 98, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1208';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KARA', 430, 346);
  ctx.fillText('BRAM', 850, 346);
  ctx.font = 'bold 88px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1a0f08';
  ctx.strokeText('EMBER CLASH', 640, 130);
  const titleGrad = ctx.createLinearGradient(0, 80, 0, 180);
  titleGrad.addColorStop(0, '#ffd23f');
  titleGrad.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = titleGrad;
  ctx.fillText('EMBER CLASH', 640, 130);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText('A two-player fighting game — best of 3 rounds, 60 seconds a round.', 640, 200);
  ctx.fillText('Kara, the Ember Spark, against Bram, the Stone Wall.', 640, 232);
  for (const b of BUTTONS.title) {
    const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    drawButton(ctx, b, hover);
  }
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#9a8a76';
  ctx.fillText('Player 1: A/D move · W jump · S block · F jab · G kick · J heavy · H special', 640, 640);
  ctx.fillText('Player 2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · M heavy · / special', 640, 664);
  ctx.fillText('Click a button or press Enter to start. M toggles music.', 640, 688);
}

const HOWTO_LINES = [
  ['KARA — THE EMBER SPARK', 'Fast, short reach. Chain jabs, then spend 50 meter on a fireball.'],
  ['BRAM — THE STONE WALL', 'Slow, long reach. Keep Kara out, then crush her with one heavy read.'],
  ['PLAYER 1 (KARA)', 'A / D move · W jump · S block · F jab · G kick · J heavy · H special'],
  ['PLAYER 2 (BRAM)', '← / → move · ↑ jump · ↓ block · , jab · . kick · M heavy · / special'],
  ['AIR KICK', 'Press kick while jumping for a jumping kick.'],
  ['BLOCK', 'Hold block to cut damage to a chip. Blocking still builds a little meter.'],
  ['METER', 'Landing hits and taking hits fill the meter. At 50, press special.'],
  ['ROUNDS', 'Best of 3, 60 seconds a round. Most health left when time runs out takes the round.'],
  ['FEEL', 'Hits freeze the action for a few frames. Heavy hits shake the screen.'],
];

function drawHowTo(ctx, mouse) {
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('HOW TO PLAY', 640, 64);
  ctx.textAlign = 'left';
  let y = 122;
  for (const [head, body] of HOWTO_LINES) {
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ff7a1a';
    ctx.fillText(head, 140, y);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#f5e6c8';
    ctx.fillText(body, 140, y + 24);
    y += 56;
  }
  for (const b of BUTTONS.howto) {
    const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    drawButton(ctx, b, hover);
  }
}

function drawPause(ctx, mouse) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('PAUSED', 640, 240);
  for (const b of BUTTONS.pause) {
    const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    drawButton(ctx, b, hover);
  }
}

function drawMatchEnd(ctx, world, mouse) {
  const w = world.winner;
  ctx.fillStyle = 'rgba(10,6,4,0.72)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px "Trebuchet MS", sans-serif';
  ctx.fillStyle = w ? w.def.accentColor : '#fff';
  ctx.fillText(w ? `${w.def.name} WINS!` : 'DRAW!', 640, 260);
  ctx.font = '26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(
    w ? `${w.def.name} takes the match ${w.wins}–${world.fighters[1 - world.fighters.indexOf(w)].wins}. Ember Clash champion.` : 'Nobody takes the match.',
    640, 320,
  );
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#9a8a76';
  ctx.fillText('Press R to rematch, or click below.', 640, 360);
  for (const b of BUTTONS.matchEnd) {
    const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    drawButton(ctx, b, hover);
  }
}

// The one entry point the game loop calls.
export function render(ctx, screen, world, mouse, tick) {
  ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  if (screen === 'title') {
    drawTitle(ctx, mouse);
    return;
  }
  if (screen === 'howto') {
    drawHowTo(ctx, mouse);
    return;
  }
  // Fight screens: stage, fighters, HUD, then overlays.
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((world.rng() - 0.5) * world.shake * 2, (world.rng() - 0.5) * world.shake * 2);
  }
  drawStage(ctx, world, tick);
  drawProjectiles(ctx, world);
  for (const f of world.fighters) drawFighter(ctx, f, tick);
  drawParticles(ctx, world);
  ctx.restore();
  drawHealthBar(ctx, world.fighters[0], 40, false, tick);
  drawHealthBar(ctx, world.fighters[1], 760, true, tick);
  // Timer in the middle.
  const seconds = Math.max(0, Math.ceil(world.timerFrames / 60));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
  ctx.fillStyle = seconds <= 10 ? '#ff3b30' : '#fff';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 6;
  ctx.strokeText(String(seconds), 640, 46);
  ctx.fillText(String(seconds), 640, 46);
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#9a8a76';
  ctx.fillText(`ROUND ${world.round}`, 640, 78);
  // Pause hint.
  ctx.textAlign = 'right';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(245,230,200,0.6)';
  ctx.fillText('P pause · M music', 1272, 700);
  if (world.phase === 'intro') drawBanner(ctx, world.banner, world.subBanner, world.phaseTimer);
  if (world.phase === 'roundEnd') drawBanner(ctx, world.banner, world.subBanner, world.phaseTimer);
  if (screen === 'paused') drawPause(ctx, mouse);
  if (screen === 'matchEnd') drawMatchEnd(ctx, world, mouse);
}
