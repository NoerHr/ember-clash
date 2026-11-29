// Seeded RNG (mulberry32). Screenshot scenes use a fixed seed so the
// same scene always renders the same frame; live play seeds from the
// clock. Nothing in the game uses Math.random(), so a shot frame can be
// reproduced exactly by re-running its scene with its seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Range helper: rng() in [0, 1) mapped to [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array with the seeded rng.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
