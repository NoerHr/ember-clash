// Fighter definitions: two original fighters with different bodies,
// colours, reach and recovery, so the match-up itself is a thing to
// learn. Kara is fast with short reach and a fireball; Bram is slow
// with long reach, heavy knockback and a dash tackle.
export const FIGHTERS = [
  {
    id: 'kara',
    name: 'KARA',
    title: 'The Ember Spark',
    // Silhouette: slim, orange ember vs Bram's bulk.
    bodyColor: '#ff7a1a',
    darkColor: '#c24e00',
    accentColor: '#ffd23f',
    flashColor: '#ffd9a8',
    skinColor: '#f2c79b',
    hairColor: '#e83e1f',
    height: 208,
    width: 68,
    walkSpeed: 4.6,
    jumpVelocity: -13.5,
    // Moves: reach in pixels from the fighter's front edge, damage,
    // startup / active / recovery in frames at 60fps.
    moves: {
      jab:    { name: 'Ember Jab',   reach: 72,  damage: 5,  startup: 4,  active: 3, recovery: 8,  knockback: 2,  hitstop: 3, lunge: 6 },
      kick:   { name: 'Cinder Kick', reach: 112, damage: 8,  startup: 8,  active: 4, recovery: 14, knockback: 4,  hitstop: 5, lunge: 10 },
      heavy:  { name: 'Bonfire Slam', reach: 150, damage: 13, startup: 14, active: 4, recovery: 22, knockback: 9,  hitstop: 7, lunge: 14 },
      special: { name: 'Fireball',   reach: 0,   damage: 10, startup: 12, active: 2, recovery: 18, knockback: 5,  hitstop: 5, lunge: 0, meterCost: 50, projectile: true },
    },
    blurb: 'Fast hands, short reach. Chain jabs, then spend meter on a fireball.',
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'The Stone Wall',
    // Silhouette: broad, slate blue stone vs Kara's slim ember.
    bodyColor: '#5b7fa6',
    darkColor: '#33506e',
    accentColor: '#9fb8d8',
    flashColor: '#cfe0f2',
    skinColor: '#d9a06b',
    hairColor: '#2e2a26',
    height: 228,
    width: 92,
    walkSpeed: 3.1,
    jumpVelocity: -12.5,
    moves: {
      jab:    { name: 'Stone Jab',   reach: 84,  damage: 6,  startup: 6,  active: 3, recovery: 11, knockback: 3,  hitstop: 3, lunge: 4 },
      kick:   { name: 'Quarry Kick', reach: 142, damage: 10, startup: 10, active: 4, recovery: 18, knockback: 6,  hitstop: 5, lunge: 8 },
      heavy:  { name: 'Boulder Crush', reach: 192, damage: 16, startup: 18, active: 5, recovery: 26, knockback: 13, hitstop: 7, lunge: 10 },
      special: { name: 'Dash Tackle', reach: 0,  damage: 14, startup: 10, active: 14, recovery: 20, knockback: 12, hitstop: 6, lunge: 0, meterCost: 50, dash: true },
    },
    blurb: 'Slow feet, long arms. Keep Kara out, then crush her with one heavy read.',
  },
];

// A fighter's live state. The world owns two of these and steps them.
export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // feet offset above ground; 0 = standing on the ground
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    health: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | block | attack | hitstun | ko
    move: null, // active move def, while attacking
    moveTimer: 0, // frames inside the current move
    moveHasHit: false,
    hitstun: 0,
    wins: 0,
    airborne: false,
    airKickUsed: false,
    dashing: false,
    dashTimer: 0,
    // Visuals: the render reads these for pose and chip animation.
    displayHealth: 100,
    flash: 0, // frames of white hit flash left
    blockFlash: 0,
  };
}
