/**
 * Realistic Warzone Audio Engine
 * - Separate Music (War Drums + Desert Wind) & SFX channels
 * - Distinct weapon sounds: Pistol, AK-47, Sniper (Laser Lock + Crack), Rocket Launcher (Whoosh + Boom)
 */

class WarzoneAudioEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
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
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicEnabled ? 0.65 : 0;
    this.musicGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? 0.85 : 0;
    this.sfxGain.connect(this.ctx.destination);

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

  setMusicEnabled(val) {
    this.musicEnabled = val;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(val ? 0.65 : 0, this.ctx.currentTime, 0.05);
    }
  }

  setSfxEnabled(val) {
    this.sfxEnabled = val;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(val ? 0.85 : 0, this.ctx.currentTime, 0.05);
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

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.06;

    src.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.musicGain);
    src.start();
  }

  _playWarDrum(accent = false) {
    if (!this.ctx || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 98 : 74, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    gain.gain.setValueAtTime(accent ? 0.24 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.3);

    if (accent) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const nFilt = this.ctx.createBiquadFilter();
      nFilt.type = 'highpass';
      nFilt.frequency.value = 1800;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.045, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(this.musicGain);
      nSrc.start(now);
      nSrc.stop(now + 0.08);
    }
  }

  _playBrassNote(freq, duration = 0.45, vol = 0.085) {
    if (!this.ctx || !this.musicEnabled || !freq) return;
    const now = this.ctx.currentTime;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(650, now);
    filt.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
    filt.frequency.exponentialRampToValueAtTime(750, now + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.06);
    env.gain.setValueAtTime(vol * 0.85, now + duration * 0.7);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Dual slightly detuned sawtooth + sub triangle for epic orchestral brass feel
    [-4, 4].forEach((detune) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.value = detune;
      osc.connect(filt);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    });

    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq * 0.5, now);
    sub.connect(filt);
    sub.start(now);
    sub.stop(now + duration + 0.03);

    filt.connect(env);
    env.connect(this.musicGain);
  }

  _playSnare(accent = false) {
    if (!this.ctx || !this.musicEnabled) return;
    const now = this.ctx.currentTime;
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = this.noiseBuffer;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.value = 1900;
    nFilt.Q.value = 0.8;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(accent ? 0.11 : 0.055, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (accent ? 0.12 : 0.07));
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(this.musicGain);
    nSrc.start(now);
    nSrc.stop(now + 0.13);
  }

  _startWarDrumsLoop() {
    // 16-step Epic Army Fight March (D-minor heroic brass + military snare + taiko drums)
    // Frequencies: D3=146.83, F3=174.61, G3=196.00, A3=220.00, Bb3=233.08, C4=261.63, D4=293.66
    const drumPat  = [2, 0, 1, 0,  2, 1, 1, 0,  2, 0, 1, 0,  2, 1, 2, 1];
    const snarePat = [0, 1, 1, 0,  1, 0, 1, 1,  0, 1, 1, 0,  1, 1, 1, 1];
    const brassMel = [
      146.83, 0, 220.00, 0,  233.08, 0, 220.00, 0,
      196.00, 0, 220.00, 0,  261.63, 0, 293.66, 0,
      146.83, 0, 220.00, 0,  293.66, 0, 261.63, 0,
      233.08, 0, 220.00, 0,  174.61, 0, 196.00, 0
    ];

    this.drumTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const dStep = this.stepIndex % drumPat.length;
      const mStep = this.stepIndex % brassMel.length;

      if (drumPat[dStep] === 1) this._playWarDrum(false);
      else if (drumPat[dStep] === 2) this._playWarDrum(true);

      if (snarePat[dStep] === 1) this._playSnare(dStep % 4 === 0);

      const note = brassMel[mStep];
      if (note > 0) this._playBrassNote(note, 0.44, 0.08);

      this.stepIndex++;
    }, 235);
  }

  play(kind) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (kind === 'step') {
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
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.09);
    } else if (kind === 'pistol' || kind === 'gun') {
      // Crisp 9mm Pistol crack + metallic click
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2200, now);
      filt.Q.value = 0.9;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.42, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.sfxGain);
      nSrc.start(now);
      nSrc.stop(now + 0.15);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
      oGain.gain.setValueAtTime(0.32, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(oGain);
      oGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === 'ak47') {
      // Punchy heavy 7.62mm AK-47 rifle bark
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(3400, now);
      filt.frequency.exponentialRampToValueAtTime(380, now + 0.13);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.48, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.sfxGain);
      nSrc.start(now);
      nSrc.stop(now + 0.15);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      oGain.gain.setValueAtTime(0.36, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(oGain);
      oGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'laser') {
      // Sniper red laser lock-on tone
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.setValueAtTime(1850, now + 0.12);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (kind === 'sniper') {
      // Supersonic Sniper crack + canyon echo
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(5200, now);
      filt.frequency.exponentialRampToValueAtTime(240, now + 0.55);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.62, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.sfxGain);
      nSrc.start(now);
      nSrc.stop(now + 0.62);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
      oGain.gain.setValueAtTime(0.42, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(oGain);
      oGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'launcher') {
      // Rocket Launcher whoosh ignition
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(420, now);
      filt.frequency.exponentialRampToValueAtTime(1600, now + 0.38);
      filt.Q.value = 1.4;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.sfxGain);
      nSrc.start(now);
      nSrc.stop(now + 0.44);
    } else if (kind === 'boom') {
      // Heavy Grenade / Missile Explosion
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1400, now);
      filt.frequency.exponentialRampToValueAtTime(120, now + 0.85);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.68, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      nSrc.connect(filt);
      filt.connect(nGain);
      nGain.connect(this.sfxGain);
      nSrc.start(now);
      nSrc.stop(now + 0.92);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(22, now + 0.55);
      oGain.gain.setValueAtTime(0.62, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(oGain);
      oGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.62);
    } else if (kind === 'win') {
      [261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(0.22, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.35);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.36);
      });
    }
  }
}

export const warzoneAudio = new WarzoneAudioEngine();
