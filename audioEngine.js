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
    this.musicVolume = 0.35;
    this.sfxVolume = 1.0;
    this.paused = false;
    this.appBackgrounded = false;
    this.started = false;
    this.bgmAttempted = false;
    this.sfxQueueStarted = false;
    this.sfxStaggerTimers = [];
    this.drumTimer = null;
    this.stepIndex = 0;
    this.sfxBuffers = {};
    this.bgmAudio = null;
    this.usingMp3 = false;
    this.arenaThemeId = 'default';
  }

  setArenaTheme(themeId = 'default') {
    this.arenaThemeId = themeId || 'default';
    if (this.drumTimer) {
      clearInterval(this.drumTimer);
      this.drumTimer = null;
      if (this.started && !this.usingMp3) this._startWarDrumsLoop();
    }
  }

  async _loadSfxBuffer(name, url) {
    if (!this.ctx || this.sfxBuffers[name]) return;
    try {
      const res = await fetch(url);
      if (!res.ok || !this.ctx) return;
      const arr = await res.arrayBuffer();
      if (!this.ctx) return;
      this.sfxBuffers[name] = await this.ctx.decodeAudioData(arr);
    } catch (_) {}
  }

  _startStaggeredSfxPreload(baseDelayMs = 1200) {
    if (this.sfxQueueStarted) return;
    this.sfxQueueStarted = true;
    const queue = [
      ['pistol', './audio/pistol.mp3', baseDelayMs],
      ['ak47', './audio/ak47.mp3', baseDelayMs + 350],
      ['sniper', './audio/sniper.mp3', baseDelayMs + 750],
      ['boom', './audio/boom.mp3', baseDelayMs + 1150]
    ];
    for (const [name, url, delay] of queue) {
      this.sfxStaggerTimers.push(setTimeout(() => this._loadSfxBuffer(name, url), delay));
    }
  }

  init(opts = {}) {
    const preloadCombatSfx = opts.preloadCombatSfx !== false;
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.appBackgrounded) {
        this.ctx.resume().catch(() => {});
      }
      if (preloadCombatSfx && !this.sfxQueueStarted) this._startStaggeredSfxPreload(1200);
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = (this.musicEnabled && !this.paused && !this.appBackgrounded) ? Math.min(1, this.musicVolume * 1.45) : 0;
    this.musicGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = (this.sfxEnabled && !this.paused && !this.appBackgrounded) ? Math.min(2.2, this.sfxVolume * 1.8) : 0;
    this.sfxGain.connect(this.ctx.destination);

    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Only preload combat weapon MP3s inside matches, deferred so 3D models get full bandwidth first!
    if (preloadCombatSfx) this._startStaggeredSfxPreload(1200);
  }

  startAmbienceAndMusic(opts = {}) {
    this.init(opts);
    if (!this.ctx) return;

    // Retry unlocking/resuming if user interacted before audio finished unlocking
    if (this.ctx.state === 'suspended' && !this.appBackgrounded) {
      this.ctx.resume().then(() => {
        this._syncMusicOutput();
        this._syncSfxOutput();
        if (!this.started) this.startAmbienceAndMusic();
      }).catch(() => {});
    }

    if (this.started) {
      if (this.musicEnabled && !this.paused && !this.appBackgrounded) {
        if (this.bgmAudio && this.bgmAudio.paused) {
          this.bgmAudio.play().catch(() => {});
        } else if (!this.usingMp3 && !this.drumTimer) {
          this._startWarDrumsLoop();
        }
      }
      return;
    }

    const start = () => {
      if (this.started) return;
      this.started = true;
      this._startDesertWind();
      this._tryStartBgmMp3();
    };

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(start).catch(() => {});
    } else {
      start();
    }
  }

  _tryStartBgmMp3() {
    if (this.bgmAudio) {
      this.bgmAudio.volume = Math.min(1, this.musicVolume * 1.15);
      if (this.musicEnabled && !this.paused && !this.appBackgrounded) {
        this.bgmAudio.play().catch(() => {
          if (!this.drumTimer) this._startWarDrumsLoop();
        });
      }
      return;
    }
    const audio = new Audio('./audio/bgm.mp3');
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = Math.min(1, this.musicVolume * 1.15);
    this.bgmAudio = audio;
    audio.addEventListener('error', () => {
      this.usingMp3 = false;
      this.bgmAudio = null;
      if (!this.drumTimer) this._startWarDrumsLoop();
    }, { once: true });
    audio.play().then(() => {
      this.usingMp3 = true;
      if (this.drumTimer) {
        clearInterval(this.drumTimer);
        this.drumTimer = null;
      }
      if (!this.musicEnabled || this.paused || this.appBackgrounded) audio.pause();
    }).catch(() => {
      this.usingMp3 = false;
      if (!this.drumTimer) this._startWarDrumsLoop();
    });
  }

  _syncMusicOutput() {
    const active = this.musicEnabled && !this.paused && !this.appBackgrounded;
    if (this.bgmAudio) {
      this.bgmAudio.volume = Math.min(1, this.musicVolume * 1.15);
      if (active) {
        this.bgmAudio.play().then(() => { this.usingMp3 = true; }).catch(() => {});
      } else {
        this.bgmAudio.pause();
      }
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(active ? Math.min(1, this.musicVolume * 1.45) : 0, this.ctx.currentTime, 0.05);
    }
  }

  setMusicEnabled(val) {
    this.musicEnabled = Boolean(val);
    this._syncMusicOutput();
    if (this.musicEnabled && this.started) this.startAmbienceAndMusic();
  }

  _syncSfxOutput() {
    if (this.sfxGain && this.ctx) {
      const target = (this.sfxEnabled && !this.paused && !this.appBackgrounded) ? Math.min(2.2, this.sfxVolume * 1.8) : 0;
      this.sfxGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
  }

  setSfxEnabled(val) {
    this.sfxEnabled = val;
    this._syncSfxOutput();
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this._syncMusicOutput();
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this._syncSfxOutput();
  }

  setPaused(p) {
    this.paused = p;
    this._syncMusicOutput();
    this._syncSfxOutput();
  }

  setBackgrounded(hidden) {
    this.appBackgrounded = Boolean(hidden);
    this._syncMusicOutput();
    this._syncSfxOutput();
    if (this.ctx) {
      if (this.appBackgrounded && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!this.appBackgrounded && !this.paused && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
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

  _playBrassNote(freq, duration = 0.55, vol = 0.08) {
    if (!this.ctx || !this.musicEnabled || !freq) return;
    const now = this.ctx.currentTime;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(480, now);
    filt.frequency.exponentialRampToValueAtTime(900, now + 0.16);
    filt.frequency.exponentialRampToValueAtTime(360, now + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Warm smooth triangle + sine sub (no harsh sawtooth buzz)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.connect(filt);
    osc.start(now);
    osc.stop(now + duration + 0.03);

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, now);
    sub.connect(filt);
    sub.start(now);
    sub.stop(now + duration + 0.03);

    filt.connect(env);
    env.connect(this.musicGain);
  }

  _startWarDrumsLoop() {
    // Per-arena cinematic ostinato & taiko cadence (fallback if no bgm.mp3)
    const THEMES = {
      'board-wiz': {
        ms: 255,
        drum: [2, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0, 0, 0],
        notes: [146.83, 220.00, 233.08, 220.00, 174.61, 220.00, 196.00, 164.81, 146.83, 220.00, 261.63, 233.08, 220.00, 174.61, 155.56, 146.83]
      },
      'board-space': {
        ms: 205,
        drum: [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 1, 0, 1],
        notes: [130.81, 196.00, 261.63, 196.00, 146.83, 220.00, 293.66, 220.00, 164.81, 246.94, 329.63, 246.94, 196.00, 293.66, 261.63, 196.00]
      },
      'board-zombie': {
        ms: 300,
        drum: [2, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 0, 0],
        notes: [110.00, 0, 116.54, 0, 110.00, 0, 103.83, 0, 98.00, 0, 110.00, 0, 116.54, 0, 98.00, 0]
      },
      'board-pirate': {
        ms: 215,
        drum: [2, 0, 0, 1, 0, 1, 2, 0, 1, 0, 2, 0, 1, 1, 0, 0],
        notes: [146.83, 174.61, 220.00, 174.61, 196.00, 220.00, 261.63, 220.00, 146.83, 196.00, 220.00, 174.61, 164.81, 196.00, 220.00, 146.83]
      },
      'board-rpg': {
        ms: 225,
        drum: [2, 0, 0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 0, 1, 0],
        notes: [146.83, 220.00, 293.66, 220.00, 185.00, 220.00, 277.18, 220.00, 196.00, 246.94, 293.66, 246.94, 220.00, 277.18, 329.63, 293.66]
      },
      'default': {
        ms: 220,
        drum: [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0],
        notes: [146.83, 220.00, 146.83, 220.00, 174.61, 220.00, 174.61, 220.00, 196.00, 293.66, 196.00, 293.66, 220.00, 293.66, 261.63, 293.66]
      }
    };
    const cfg = THEMES[this.arenaThemeId] || THEMES['default'];

    this.drumTimer = setInterval(() => {
      if (!this.musicEnabled || this.paused || this.appBackgrounded || this.usingMp3 || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.stepIndex % 16;

      if (cfg.drum[step] === 1) this._playWarDrum(false);
      else if (cfg.drum[step] === 2) this._playWarDrum(true);

      this._playBrassNote(cfg.notes[step], 0.48, 0.075);
      this.stepIndex++;
    }, cfg.ms);
  }

  play(kind) {
    if (!this.sfxEnabled || this.paused || this.appBackgrounded) return;
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      // Resume on tap & fire the sound right away instead of silently dropping it!
      this.ctx.resume().then(() => this._playNow(kind)).catch(() => {});
      return;
    }
    this._playNow(kind);
  }

  _playNow(kind) {
    if (!this.sfxEnabled || this.paused || this.appBackgrounded || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Play real decoded MP3 buffer if loaded (with generous clip durations so shots never cut short)
    const bufKey = kind === 'gun' ? 'pistol' : kind;
    if (this.sfxBuffers[bufKey]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.sfxBuffers[bufKey];
      // Subtle pitch variety so consecutive captures/shots never sound robotic
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
      const g = this.ctx.createGain();
      g.gain.value = bufKey === 'boom' ? 1.3 : (bufKey === 'sniper' ? 1.2 : 1.15);
      src.connect(g);
      g.connect(this.sfxGain);
      const maxDur = bufKey === 'ak47' ? 0.36 : (bufKey === 'sniper' ? 1.0 : (bufKey === 'pistol' ? 0.65 : 1.5));
      src.start(now, 0, Math.min(src.buffer.duration, maxDur));
      return;
    }

    if (kind === 'step') {
      // Realistic 3-layer tactical boot footstep on dirt/concrete with left/right variation
      const pitchVar = 0.9 + Math.random() * 0.2;

      // 1. Heavy boot heel thump (low-end body)
      const osc = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.065);
      thumpGain.gain.setValueAtTime(0.42, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(thumpGain);
      thumpGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.075);

      // 2. Rubber sole impact (low-mid crunch)
      const soleSrc = this.ctx.createBufferSource();
      soleSrc.buffer = this.noiseBuffer;
      const soleFilter = this.ctx.createBiquadFilter();
      soleFilter.type = 'lowpass';
      soleFilter.frequency.setValueAtTime(520 * pitchVar, now);
      soleFilter.frequency.exponentialRampToValueAtTime(180, now + 0.06);
      const soleGain = this.ctx.createGain();
      soleGain.gain.setValueAtTime(0.36, now);
      soleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      soleSrc.connect(soleFilter);
      soleFilter.connect(soleGain);
      soleGain.connect(this.sfxGain);
      soleSrc.start(now, Math.random() * 0.5);
      soleSrc.stop(now + 0.07);

      // 3. Gravel / dirt scuff (short high-mid grit right after heel strike)
      const gritSrc = this.ctx.createBufferSource();
      gritSrc.buffer = this.noiseBuffer;
      const gritFilter = this.ctx.createBiquadFilter();
      gritFilter.type = 'bandpass';
      gritFilter.frequency.value = 1950 * pitchVar;
      gritFilter.Q.value = 1.4;
      const gritGain = this.ctx.createGain();
      gritGain.gain.setValueAtTime(0.001, now);
      gritGain.gain.linearRampToValueAtTime(0.20, now + 0.015);
      gritGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      gritSrc.connect(gritFilter);
      gritFilter.connect(gritGain);
      gritGain.connect(this.sfxGain);
      gritSrc.start(now, Math.random() * 0.5);
      gritSrc.stop(now + 0.08);
    } else if (kind === 'check') {
      // Crisp metallic "tring!" alert bell for King Check
      const freqs = [1568, 2349, 3136];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.setValueAtTime(f * 1.03, now + 0.06);
        const peak = idx === 0 ? 0.24 : idx === 1 ? 0.14 : 0.08;
        g.gain.setValueAtTime(peak, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.46);
      });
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
        gain.gain.setValueAtTime(0.24, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.38);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.4);
      });
    } else if (kind === 'lose') {
      [293.66, 261.63, 220.0, 174.61].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 620;
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.14, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.38);
        osc.connect(filt);
        filt.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.4);
      });
    } else if (kind === 'popup') {
      // Crisp rising double-chime for modals, alerts & unlock popups
      [[523.25, 0, 0.12], [783.99, 0.06, 0.18]].forEach(([freq, delay, dur]) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.18, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      });
    } else if (kind === 'reward') {
      // Celebratory golden chime arpeggio for purchases, unlocks & milestones
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        gain.gain.setValueAtTime(0.22, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.32);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.34);
      });
    } else if (kind === 'coin') {
      // Crisp bright metallic coin ding
      [[987.77, 0, 0.08], [1318.51, 0.055, 0.22]].forEach(([freq, delay, dur]) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.2, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      });
    } else if (kind === 'chat') {
      // Soft pop notification for incoming chat/emoji reactions
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'click') {
      // Subtle crisp tactical button tap
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }
}

export const warzoneAudio = new WarzoneAudioEngine();
