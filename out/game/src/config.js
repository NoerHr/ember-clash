// Ember Clash — tuning numbers. Every speed, damage, reach and timing
// the fight uses lives here, so balancing is one file, not a hunt.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 600,
  stageLeft: 60,
  stageRight: 1220,
  gravity: 0.75,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
  // Meter gain: landing a hit pays more than taking one, so aggression
  // is rewarded but a defender still builds toward a comeback special.
  meterOnHitDealt: 9,
  meterOnHitTaken: 6,
  meterOnBlock: 3,
  // Feel: frames the world freezes when a hit lands, and how hard the
  // camera shakes on a heavy blow.
  hitstopLight: 3,
  hitstopMedium: 5,
  hitstopHeavy: 7,
  shakeLight: 3,
  shakeHeavy: 8,
  // Chip damage that still gets through a block.
  blockChip: 1,
  blockDamageFactor: 0.12,
  // Slow motion (time scale + frames) on a K.O.
  koSlowmoScale: 0.3,
  koSlowmoFrames: 45,
  koBannerFrames: 90,
  roundIntroFrames: 80,
  // Air kick: extra damage and knockback while airborne.
  airKickDamage: 9,
  airKickReach: 95,
};

// Frames per second the fixed-step simulation targets.
export const FPS = 60;
