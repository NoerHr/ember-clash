// World: physics, combat, rounds, timer, meter and projectiles.
// One fixed step per tick (60fps). The render never mutates state.
import { CONFIG } from './config.js';
import { FIGHTERS, makeFighter } from './fighters.js';
import { makeRng, range } from './random.js';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    tick: 0,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseTimer: 0,
    round: 1,
    timerFrames: CONFIG.roundTimeSeconds * 60,
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    timeScale: 1,
    fighters: [
      makeFighter(FIGHTERS[0], 380, 1),
      makeFighter(FIGHTERS[1], 900, -1),
    ],
    projectiles: [],
    particles: [],
    banner: 'ROUND 1',
    subBanner: 'FIGHT!',
    winner: null,
    roundWinner: null,
    events: [], // one-line log the shot driver and tests read
  };
}

export function resetRound(world) {
  world.fighters[0] = makeFighter(FIGHTERS[0], 380, 1);
  world.fighters[1] = makeFighter(FIGHTERS[1], 900, -1);
  world.fighters[0].wins = world._wins0 ?? 0;
  world.fighters[1].wins = world._wins1 ?? 0;
  world.projectiles = [];
  world.particles = [];
  world.timerFrames = CONFIG.roundTimeSeconds * 60;
  world.hitstop = 0;
  world.shake = 0;
  world.slowmo = 0;
  world.timeScale = 1;
  world.phase = 'intro';
  world.phaseTimer = 0;
  world.banner = `ROUND ${world.round}`;
  world.subBanner = 'FIGHT!';
  world.roundWinner = null;
}

function log(world, text) {
  world.events.push(`t${world.tick} ${text}`);
}

export function spawnParticles(world, x, y, count, colors, speed, life) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.4, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 1.5,
      life: Math.floor(range(world.rng, life * 0.5, life)),
      maxLife: life,
      size: range(world.rng, 3, 8),
      color: colors[Math.floor(world.rng() * colors.length)],
      gravity: 0.25,
    });
  }
}

function startAttack(world, f, moveName) {
  const move = f.def.moves[moveName];
  if (!move) return false;
  if (move.meterCost && f.meter < move.meterCost) return false;
  if (move.meterCost) f.meter -= move.meterCost;
  f.state = 'attack';
  f.move = move;
  f.moveTimer = 0;
  f.moveHasHit = false;
  f.vx = f.facing * (move.lunge || 0) * 0.35;
  if (move.dash) {
    f.dashing = true;
    f.dashTimer = move.active;
    f.vx = f.facing * 11;
  }
  return true;
}

function applyHit(world, attacker, defender, move, damage, knockback) {
  const blocked = defender.state === 'block' && !defender.airborne && defender.facing === -attacker.facing;
  if (blocked) {
    const chip = Math.max(1, Math.round(damage * CONFIG.blockDamageFactor));
    defender.health = Math.max(0, defender.health - chip);
    defender.meter = Math.min(CONFIG.maxMeter, defender.meter + CONFIG.meterOnBlock);
    attacker.meter = Math.min(CONFIG.maxMeter, attacker.meter + CONFIG.meterOnHitDealt);
    defender.x += attacker.facing * 3;
    defender.blockFlash = 8;
    spawnParticles(world, defender.x + defender.facing * defender.def.width * 0.5, 480, 5, ['#9fb8d8', '#ffffff'], 3, 16);
    log(world, `${attacker.def.name} ${move.name} BLOCKED (chip ${chip})`);
    world.hitstop = Math.max(world.hitstop, 2);
    return 'block';
  }
  defender.health = Math.max(0, defender.health - damage);
  defender.meter = Math.min(CONFIG.maxMeter, defender.meter + CONFIG.meterOnHitTaken);
  attacker.meter = Math.min(CONFIG.maxMeter, attacker.meter + CONFIG.meterOnHitDealt);
  defender.state = 'hitstun';
  defender.hitstun = 10 + Math.floor(damage * 0.9);
  defender.vx = attacker.facing * knockback;
  defender.flash = 6;
  world.hitstop = Math.max(world.hitstop, move.hitstop);
  if (damage >= 13) world.shake = Math.max(world.shake, CONFIG.shakeHeavy);
  else world.shake = Math.max(world.shake, CONFIG.shakeLight);
  spawnParticles(world, defender.x, 470, damage >= 13 ? 26 : 16,
    ['#ffd23f', '#ff7a1a', '#ffffff', '#e83e1f'], damage >= 13 ? 8 : 6, 26);
  log(world, `${attacker.def.name} ${move.name} hits ${defender.def.name} -${damage} (hp ${defender.health})`);
  if (defender.health <= 0) endRound(world, attacker, defender);
  return 'hit';
}

function endRound(world, winner, loser) {
  loser.state = 'ko';
  loser.health = 0;
  world.phase = 'roundEnd';
  world.phaseTimer = 0;
  world.roundWinner = winner;
  world.banner = 'K.O.!';
  world.subBanner = `${winner.def.name} TAKES ROUND ${world.round}`;
  world.slowmo = CONFIG.koSlowmoFrames;
  world.timeScale = CONFIG.koSlowmoScale;
  world.shake = CONFIG.shakeHeavy;
  spawnParticles(world, loser.x, 470, 30, ['#ffd23f', '#ff7a1a', '#ffffff'], 9, 40);
  log(world, `K.O. ${winner.def.name} wins round ${world.round}`);
}

function endRoundByTimeout(world) {
  const [a, b] = world.fighters;
  const winner = a.health === b.health ? null : (a.health > b.health ? a : b);
  world.phase = 'roundEnd';
  world.phaseTimer = 0;
  if (winner) {
    world.roundWinner = winner;
    world.banner = 'TIME UP!';
    world.subBanner = `${winner.def.name} TAKES ROUND ${world.round}`;
    const loser = winner === a ? b : a;
    loser.state = 'ko';
    log(world, `TIME ${winner.def.name} wins round ${world.round} ${a.health}-${b.health}`);
  } else {
    world.roundWinner = null;
    world.banner = 'DRAW!';
    world.subBanner = 'NO ONE TAKES THE ROUND';
    log(world, `TIME draw round ${world.round}`);
  }
}

// One fixed simulation step. intents: [intentP1, intentP2] from input.js.
export function stepWorld(world, intents) {
  world.tick++;
  if (world.slowmo > 0) {
    world.slowmo--;
    if (world.slowmo === 0) world.timeScale = 1;
  }
  if (world.hitstop > 0) {
    world.hitstop--;
    return; // frozen frame: the hit lands visually before time moves on
  }

  if (world.phase === 'intro') {
    world.phaseTimer++;
    if (world.phaseTimer >= CONFIG.roundIntroFrames) {
      world.phase = 'fight';
      world.phaseTimer = 0;
      log(world, 'fight begins');
    }
    stepFighters(world, intents, true);
    stepParticles(world);
    return;
  }

  if (world.phase === 'fight') {
    world.timerFrames--;
    if (world.timerFrames <= 0) {
      endRoundByTimeout(world);
      return;
    }
    stepFighters(world, intents, false);
    stepProjectiles(world);
    stepParticles(world);
    return;
  }

  if (world.phase === 'roundEnd') {
    world.phaseTimer++;
    stepParticles(world);
    // Loser stays down; winner idles. After the banner, advance.
    if (world.phaseTimer >= CONFIG.koBannerFrames) {
      advanceAfterRound(world);
    }
    return;
  }

  // matchEnd: nothing simulates except particles.
  stepParticles(world);
}

function advanceAfterRound(world) {
  if (world.roundWinner) {
    world.roundWinner.wins++;
    world._wins0 = world.fighters[0].wins;
    world._wins1 = world.fighters[1].wins;
  }
  if (world.fighters[0].wins >= CONFIG.roundsToWin || world.fighters[1].wins >= CONFIG.roundsToWin) {
    world.winner = world.fighters[0].wins >= CONFIG.roundsToWin ? world.fighters[0] : world.fighters[1];
    world.phase = 'matchEnd';
    world.phaseTimer = 0;
    world.banner = `${world.winner.def.name} WINS!`;
    world.subBanner = 'EMBER CLASH CHAMPION';
    log(world, `match won by ${world.winner.def.name}`);
    return;
  }
  world.round++;
  resetRound(world);
}

function stepFighters(world, intents, frozen) {
  const [a, b] = world.fighters;
  for (let i = 0; i < 2; i++) {
    const f = world.fighters[i];
    const o = world.fighters[1 - i];
    const intent = intents[i] || {};
    // Face the opponent whenever free.
    if (f.state !== 'ko' && f.state !== 'attack' && f.state !== 'hitstun') {
      f.facing = o.x >= f.x ? 1 : -1;
    }
    if (f.flash > 0) f.flash--;
    if (f.blockFlash > 0) f.blockFlash--;
    // Chip damage bar catches up to real health.
    if (f.displayHealth > f.health) f.displayHealth = Math.max(f.health, f.displayHealth - 0.6);
    else f.displayHealth = f.health;

    if (f.state === 'ko') continue;
    if (f.state === 'hitstun') {
      f.hitstun--;
      if (f.hitstun <= 0) f.state = 'idle';
    } else if (f.state === 'attack') {
      stepAttack(world, f, o);
    } else if (!frozen) {
      if (f.state === 'block' && !intent.block) f.state = 'idle';
      if (intent.block && !f.airborne && f.state !== 'block') f.state = 'block';
      if (f.state !== 'block') {
        if (intent.jump && !f.airborne) {
          f.vy = f.def.jumpVelocity;
          f.airborne = true;
          f.state = 'jump';
          f.airKickUsed = false;
        } else if (intent.jab) startAttack(world, f, 'jab');
        else if (intent.kick) {
          if (f.airborne && !f.airKickUsed) {
            f.airKickUsed = true;
            startAttack(world, f, 'kick');
            f.move = { ...f.def.moves.kick, damage: CONFIG.airKickDamage, reach: CONFIG.airKickReach, name: 'Air Kick' };
          } else if (!f.airborne) startAttack(world, f, 'kick');
        } else if (intent.special) startAttack(world, f, 'special');
        else if (intent.heavy) startAttack(world, f, 'heavy');
        else if ((intent.left || intent.right) && !f.airborne) {
          f.state = 'walk';
          f.vx = (intent.left ? -1 : 0) + (intent.right ? 1 : 0);
          f.vx *= f.def.walkSpeed;
        } else if ((intent.left || intent.right) && f.airborne) {
          // Air drift: steer without leaving the jump state.
          f.vx = ((intent.left ? -1 : 0) + (intent.right ? 1 : 0)) * f.def.walkSpeed * 0.7;
        } else if (f.state === 'walk') f.state = 'idle';
      }
    }
    if (f.state === 'jump' && !f.airborne) f.state = 'idle';

    // Vertical physics.
    if (f.airborne) {
      f.vy += CONFIG.gravity;
      f.y += f.vy;
      if (f.y >= 0) {
        f.y = 0;
        f.vy = 0;
        f.airborne = false;
        if (f.state === 'jump') f.state = 'idle';
        if (f.state === 'attack' && f.move && f.move.name === 'Air Kick') {
          f.state = 'idle';
          f.move = null;
        }
      }
    }
    // Horizontal movement, clamped to the stage.
    f.x += f.vx;
    if (f.state !== 'attack' && f.state !== 'hitstun') f.vx *= 0.6;
    if (f.state === 'walk') f.vx = 0; // walk speed applied directly above
    f.x = Math.max(CONFIG.stageLeft, Math.min(CONFIG.stageRight, f.x));
  }

  // Bodies cannot pass through each other: push apart.
  const gap = (a.def.width + b.def.width) / 2;
  const dx = b.x - a.x;
  if (Math.abs(dx) < gap && !a.airborne && !b.airborne) {
    const push = (gap - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.x = Math.max(CONFIG.stageLeft, Math.min(CONFIG.stageRight, a.x));
    b.x = Math.max(CONFIG.stageLeft, Math.min(CONFIG.stageRight, b.x));
  }
}

function stepAttack(world, f, o) {
  const move = f.move;
  if (!move) { f.state = 'idle'; return; }
  f.moveTimer++;
  const t = f.moveTimer;
  if (move.projectile && t === move.startup + 1 && !f.moveHasHit) {
    // Kara's fireball leaves her hands and flies on its own.
    f.moveHasHit = true;
    world.projectiles.push({
      x: f.x + f.facing * (f.def.width / 2 + 20),
      y: 470,
      vx: f.facing * 7,
      owner: f,
      damage: move.damage,
      life: 130,
    });
    log(world, `${f.def.name} Fireball!`);
  }
  if (move.dash && f.dashing) {
    f.dashTimer--;
    f.vx = f.facing * 11;
    // Tackle connects on body contact while dashing.
    const dist = Math.abs(o.x - f.x);
    if (dist < (f.def.width + o.def.width) / 2 + 6 && !f.moveHasHit && o.state !== 'ko') {
      f.moveHasHit = true;
      applyHit(world, f, o, move, move.damage, move.knockback);
    }
    if (f.dashTimer <= 0) f.dashing = false;
  }
  // Strike window: once, when the active frames open.
  if (!move.projectile && !move.dash && t === move.startup + 1 && !f.moveHasHit) {
    f.moveHasHit = true;
    const front = f.x + f.facing * (f.def.width / 2);
    const reach = f.facing === 1
      ? (o.x - o.def.width / 2) - front
      : front - (o.x + o.def.width / 2);
    const verticalOk = Math.abs(f.y - o.y) < 120;
    if (reach <= move.reach && reach >= -30 && verticalOk && o.state !== 'ko') {
      applyHit(world, f, o, move, move.damage, move.knockback);
    } else {
      log(world, `${f.def.name} ${move.name} whiffs`);
    }
  }
  const total = move.startup + move.active + move.recovery;
  if (t >= total) {
    f.state = f.airborne ? 'jump' : 'idle';
    f.move = null;
    f.moveTimer = 0;
    f.vx = 0;
  }
}

function stepProjectiles(world) {
  for (const p of world.projectiles) {
    p.x += p.vx;
    p.life--;
    // Ember trail.
    if (world.tick % 2 === 0) {
      world.particles.push({
        x: p.x - p.vx, y: p.y + (world.rng() - 0.5) * 14,
        vx: -p.vx * 0.15, vy: -0.6,
        life: 14, maxLife: 14, size: 3,
        color: world.rng() < 0.5 ? '#ff7a1a' : '#ffd23f', gravity: 0,
      });
    }
    const o = world.fighters.find((f) => f !== p.owner);
    if (o && o.state !== 'ko' && Math.abs(o.x - p.x) < o.def.width / 2 + 12 && Math.abs(o.y) < 120) {
      applyHit(world, p.owner, o, p.owner.def.moves.special, p.damage, 5);
      p.life = 0;
      spawnParticles(world, p.x, p.y, 12, ['#ff7a1a', '#ffd23f', '#ffffff'], 6, 22);
    }
    if (p.x < CONFIG.stageLeft - 40 || p.x > CONFIG.stageRight + 40) p.life = 0;
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);
}

export function stepParticles(world) {
  for (const p of world.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.life--;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.shake > 0) world.shake *= 0.88;
  if (world.shake < 0.4) world.shake = 0;
}
