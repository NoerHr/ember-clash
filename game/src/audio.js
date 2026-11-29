// Sound: every effect is a WebAudio oscillator, built at run time —
// no audio files ship with the game. Music is a quiet two-bar bass
// pulse; it starts only after the first user gesture (browser rule).
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicOn = true;
    this.musicTimer = null;
    this.step = 0;
    // Noise comes from a tiny LCG, not Math.random(), so the whole game
    // — shot scenes included — never touches Math.random().
    this.noiseSeed = (Date.now() % 2147483647) | 1;
  }

  nextNoise() {
    this.noiseSeed = (this.noiseSeed * 1103515245 + 12345) % 2147483648;
    return (this.noiseSeed / 1073741824) - 1;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusic();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = this.nextNoise() * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  hit(heavy) {
    this.noise(heavy ? 0.16 : 0.09, heavy ? 0.5 : 0.32, heavy ? 900 : 1800);
    this.tone(heavy ? 120 : 180, 0.12, 'square', 0.22, 55);
  }

  block() {
    this.tone(320, 0.07, 'triangle', 0.2, 240);
    this.noise(0.05, 0.14, 3200);
  }

  whiff() {
    this.noise(0.07, 0.1, 2400);
  }

  jump() {
    this.tone(220, 0.12, 'sine', 0.14, 440);
  }

  special() {
    this.tone(180, 0.3, 'sawtooth', 0.16, 720);
    this.noise(0.25, 0.2, 1200);
  }

  ko() {
    this.tone(90, 0.5, 'sawtooth', 0.35, 40);
    this.noise(0.4, 0.4, 600);
    this.tone(440, 0.4, 'triangle', 0.12, 880);
  }

  roundStart() {
    this.tone(392, 0.12, 'square', 0.18);
    setTimeout(() => this.tone(523, 0.18, 'square', 0.18), 120);
  }

  // Two-bar bass pulse, quiet under the fight. Steps advance on a timer.
  startMusic() {
    if (this.musicTimer) return;
    const bass = [55, 0, 55, 65.4, 55, 0, 49, 58.3];
    this.musicTimer = setInterval(() => {
      if (!this.musicOn || !this.ctx || document.hidden) return;
      const freq = bass[this.step % bass.length];
      this.step++;
      if (freq) this.tone(freq, 0.22, 'triangle', 0.07);
    }, 240);
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    return this.musicOn;
  }
}
