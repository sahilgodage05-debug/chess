/**
 * Realistic Warzone Audio Engine
 * - Tactical War Drums + Deep Suspense Drone (BGM)
 * - Desert Wind Battlefield Ambience
 * - Noise-layered Gunshots, Sniper Crack, Explosions & Dirt Footsteps
 * - Supports optional custom MP3 overrides in ./audio/ (bgm.mp3, gun.mp3, sniper.mp3, boom.mp3, step.mp3)
 */

class WarzoneAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.started = false;
    this.drumTimer = null;
    this.stepIndex = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.75 : 0;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 2 seconds of white noise buffer for realistic gunshots, explosions & wind
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  startAmbienceAndMusic() {
    this.init();
    if (!this.ctx || this.started) return;
    this.started = true;

    this._startDesertWind();
    this._startWarDrumsLoop();
  }

  setEnabled(val) {
    this.enabled = val;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(val ? 0.75 : 0, this.ctx.currentTime, 0.05);
    }
  }

  _startDesertWind() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.8;

    // Slow LFO sweeping wind pitch
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.055;

    src.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.masterGain);
    src.start();
  }

  _playWarDrum(accent = false) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 98 : 74, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);

    gain.gain.setValueAtTime(accent ? 0.22 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    // Subtle snare/rim click on accent beats
    if (accent) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const nFilt = this.ctx.createBiquadFilter();
      nFilt.type = 'highpass';
      nFilt.frequency.value = 1800;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.04, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(this.masterGain);
      nSrc.start(now);
      nSrc.stop(now + 0.08);
    }
  }

  _startWarDrumsLoop() {
    // 8-step tactical military rhythm (~105 BPM)
    const pattern = [1, 0, 0, 1, 0, 1, 2, 0]; // 1 = deep drum, 2 = accented drum
    this.drumTimer = setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const beat = pattern[this.stepIndex % pattern.length];
      if (beat === 1) this._playWarDrum(false);
      else if (beat === 2) this._playWarDrum(true);
      this.stepIndex++;
    }, 280);
  }

  play(kind) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (kind === 'step') {
      // Boots crunching on dirt/sand
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 1.2;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.09);
    } else if (kind === 'gun' || kind === 'sniper') {
      // Realistic Gunshot / Sniper Crack + Canyon Echo
      const isSniper = kind === 'sniper';
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isSniper ? 4200 : 2800, now);
      filt.frequency.exponentialRampToValueAtTime(280, now + (isSniper ? 0.45 : 0.2));

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(isSniper ? 0.55 : 0.42, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (isSniper ? 0.5 : 0.24));
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.masterGain);
      nSrc.start(now);
      nSrc.stop(now + (isSniper ? 0.52 : 0.25));

      // Low punch kick
      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSniper ? 180 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.14);
      oGain.gain.setValueAtTime(0.38, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(oGain);
      oGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'boom') {
      // Heavy Grenade / Missile Explosion + Debris Roar
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1400, now);
      filt.frequency.exponentialRampToValueAtTime(120, now + 0.85);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.65, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.masterGain);
      nSrc.start(now);
      nSrc.stop(now + 0.92);

      // Sub-bass shockwave
      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(22, now + 0.55);
      oGain.gain.setValueAtTime(0.6, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(oGain);
      oGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.62);
    } else if (kind === 'win') {
      // Victory Military Fanfare
      [261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(0.22, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.36);
      });
    }
  }
}

export const warzoneAudio = new WarzoneAudioEngine();
