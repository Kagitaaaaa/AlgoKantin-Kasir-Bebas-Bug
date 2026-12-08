(function initSfx8Bit(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  const BGM_SOURCES = [
    { src: './assets/audio/bgm-cozy-market.ogg', type: 'audio/ogg' },
    { src: './assets/audio/bgm-cozy-market.mp3', type: 'audio/mpeg' },
  ];

  // Fallback gentle cozy synth progression if the browser cannot play the audio file.
  const STEP_SEC = 60 / 110 / 2;
  const MELODY_HZ = [
    523.25, 0, 659.25, 587.33, 523.25, 659.25, 783.99, 0,
    880.0, 783.99, 659.25, 523.25, 587.33, 0, 0, 0,
  ];
  const PENTATONIC_STEPS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  class Sfx8Bit {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxBus = null;
      this.fallbackBus = null;
      this.noiseBuffer = null;

      this.muted = false;
      this.bgmEnabled = true;
      this.sfxVolume = 0.34;
      this.bgmTargetVolume = 0.24;

      this.bgmAudio = null;
      this.bgmDuckTimer = null;
      this.fallbackTimer = null;
      this.fallbackStep = 0;
      this.fallbackNextTime = 0;
      this.usingFallbackBgm = false;
      this.unlocked = false;

      this.initBgmElement();
    }

    initBgmElement() {
      if (typeof document === 'undefined') return;
      const audio = document.createElement('audio');
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.bgmTargetVolume;
      BGM_SOURCES.forEach((entry) => {
        const srcEl = document.createElement('source');
        srcEl.src = entry.src;
        srcEl.type = entry.type;
        audio.appendChild(srcEl);
      });
      audio.addEventListener('error', () => {
        this.usingFallbackBgm = true;
        if (this.unlocked && this.bgmEnabled) {
          this.startFallbackBgm();
        }
      });
      this.bgmAudio = audio;
    }

    ensureContext() {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -8;
        limiter.ratio.value = 6;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1;

        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = this.muted ? 0 : this.sfxVolume;

        this.fallbackBus = this.ctx.createGain();
        this.fallbackBus.gain.value = 0.1;

        this.sfxBus.connect(this.masterGain);
        this.fallbackBus.connect(this.masterGain);
        this.masterGain.connect(limiter);
        limiter.connect(this.ctx.destination);

        const sampleLen = Math.floor(this.ctx.sampleRate * 0.12);
        this.noiseBuffer = this.ctx.createBuffer(1, sampleLen, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < sampleLen; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      if (this.bgmEnabled) {
        this.playBgm();
      }
      return this.ctx;
    }

    playBgm() {
      if (!this.bgmEnabled) return;
      if (this.bgmAudio && !this.usingFallbackBgm) {
        this.bgmAudio.volume = this.bgmTargetVolume;
        if (this.bgmAudio.paused) {
          const promise = this.bgmAudio.play();
          if (promise && typeof promise.catch === 'function') {
            promise.catch(() => {
              // Autoplay blocked or decode issue; only switch to fallback if media actually failed.
              if (this.bgmAudio.error) {
                this.usingFallbackBgm = true;
                this.startFallbackBgm();
              }
            });
          }
        }
      } else if (this.usingFallbackBgm) {
        this.startFallbackBgm();
      }
    }

    pauseBgm() {
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
      this.stopFallbackBgm();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.sfxBus && this.ctx) {
        this.sfxBus.gain.setTargetAtTime(
          this.muted ? 0 : this.sfxVolume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    setBgmEnabled(enabled) {
      this.bgmEnabled = Boolean(enabled);
      if (this.bgmEnabled) {
        if (this.unlocked) {
          this.playBgm();
        }
      } else {
        this.pauseBgm();
      }
    }

    duckBgm(durationMs) {
      if (!this.bgmEnabled) return;
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.volume = this.bgmTargetVolume * 0.42;
        if (this.bgmDuckTimer) global.clearTimeout(this.bgmDuckTimer);
        this.bgmDuckTimer = global.setTimeout(() => {
          if (this.bgmAudio && this.bgmEnabled) {
            this.bgmAudio.volume = this.bgmTargetVolume;
          }
        }, durationMs || 700);
      }
    }

    startFallbackBgm() {
      if (this.fallbackTimer || !this.ctx || !this.fallbackBus) return;
      this.fallbackNextTime = this.ctx.currentTime + 0.05;
      const tick = () => {
        if (!this.bgmEnabled || !this.ctx) {
          this.stopFallbackBgm();
          return;
        }
        while (this.fallbackNextTime < this.ctx.currentTime + 0.16) {
          const hz = MELODY_HZ[this.fallbackStep];
          if (hz > 0) {
            const osc = this.ctx.createOscillator();
            const env = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(hz, this.fallbackNextTime);
            env.gain.setValueAtTime(0.0001, this.fallbackNextTime);
            env.gain.linearRampToValueAtTime(0.24, this.fallbackNextTime + 0.015);
            env.gain.exponentialRampToValueAtTime(0.0001, this.fallbackNextTime + STEP_SEC * 0.9);
            osc.connect(env);
            env.connect(this.fallbackBus);
            osc.start(this.fallbackNextTime);
            osc.stop(this.fallbackNextTime + STEP_SEC);
          }
          this.fallbackNextTime += STEP_SEC;
          this.fallbackStep = (this.fallbackStep + 1) % MELODY_HZ.length;
        }
      };
      tick();
      this.fallbackTimer = global.setInterval(tick, 60);
    }

    stopFallbackBgm() {
      if (this.fallbackTimer) {
        global.clearInterval(this.fallbackTimer);
        this.fallbackTimer = null;
      }
    }

    scheduleNoiseHit(bus, startTime, duration, peak, hpCutoff) {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(hpCutoff || 2200, startTime);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      src.connect(filter);
      filter.connect(env);
      env.connect(bus);
      src.start(startTime);
      src.stop(startTime + duration + 0.02);
    }

    playTone(freq, duration, type, delaySec, gainScale, slideToHz) {
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxBus || this.muted) return;
      const now = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type || 'square';
      const jitter = 1 + (Math.random() - 0.5) * 0.04;
      osc.frequency.setValueAtTime(freq * jitter, now);
      if (slideToHz) {
        osc.frequency.exponentialRampToValueAtTime(slideToHz * jitter, now + duration);
      }
      const peak = Math.min(0.65, gainScale || 0.32);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(env);
      env.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    playClick() {
      this.playTone(620, 0.045, 'triangle', 0, 0.28, 860);
      this.playTone(980, 0.03, 'square', 0.01, 0.12);
    }

    playDrop() {
      // Cozy tactile wood-snap when dropping a draggable flowchart block
      this.playTone(440, 0.055, 'triangle', 0, 0.32, 660);
      this.playTone(880, 0.06, 'sine', 0.03, 0.22);
    }

    playChime() {
      this.playTone(659.25, 0.07, 'triangle', 0, 0.22);
      this.playTone(880.0, 0.09, 'sine', 0.05, 0.22);
    }

    playFootstep() {
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxBus || this.muted) return;
      const base = 175 + Math.random() * 45;
      this.playTone(base, 0.038, 'triangle', 0, 0.14, base * 0.65);
      this.scheduleNoiseHit(this.sfxBus, ctx.currentTime, 0.025, 0.07, 1300);
    }

    playScan() {
      this.playTone(1180, 0.055, 'square', 0, 0.2);
      this.playTone(1480, 0.065, 'square', 0.065, 0.2);
    }

    playStep(stepIndex) {
      const idx = Math.max(0, Number(stepIndex) || 0) % PENTATONIC_STEPS.length;
      const hz = PENTATONIC_STEPS[idx];
      this.playTone(hz, 0.08, 'triangle', 0, 0.28);
      this.playTone(hz * 1.5, 0.055, 'sine', 0.04, 0.16);
    }

    playOverwrite() {
      this.duckBgm(500);
      this.playTone(840, 0.09, 'sawtooth', 0, 0.28, 420);
      this.playTone(540, 0.14, 'sawtooth', 0.08, 0.3, 210);
    }

    playReceipt() {
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxBus || this.muted) return;
      const now = ctx.currentTime;
      for (let i = 0; i < 4; i += 1) {
        this.scheduleNoiseHit(this.sfxBus, now + i * 0.036, 0.022, 0.12, 2600);
      }
      this.playTone(1046.5, 0.16, 'sine', 0.15, 0.28);
      this.playTone(1567.98, 0.24, 'triangle', 0.17, 0.26);
      this.playTone(2093.0, 0.28, 'sine', 0.19, 0.2);
    }

    playOk() {
      this.duckBgm(750);
      this.playTone(523.25, 0.09, 'square', 0, 0.24);
      this.playTone(659.25, 0.09, 'square', 0.075, 0.24);
      this.playTone(783.99, 0.1, 'square', 0.15, 0.26);
      this.playTone(1046.5, 0.24, 'triangle', 0.225, 0.34);
      this.playTone(1318.5, 0.24, 'sine', 0.25, 0.22);
    }

    playMissionWin() {
      this.duckBgm(1100);
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const delays = [0, 0.08, 0.16, 0.24, 0.36, 0.46];
      notes.forEach((hz, i) => {
        this.playTone(hz, i === notes.length - 1 ? 0.38 : 0.12, 'triangle', delays[i], 0.32);
      });
    }

    playMissionTransition() {
      this.duckBgm(850);
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      const delays = [0, 0.06, 0.12, 0.18, 0.25];
      notes.forEach((hz, i) => {
        const isLast = i === notes.length - 1;
        this.playTone(hz, isLast ? 0.28 : 0.09, isLast ? 'triangle' : 'square', delays[i], isLast ? 0.28 : 0.18);
      });
    }

    playBug() {
      this.duckBgm(700);
      this.playTone(392.0, 0.11, 'triangle', 0, 0.32, 349.23);
      this.playTone(329.63, 0.13, 'sawtooth', 0.11, 0.22, 277.18);
      this.playTone(261.63, 0.26, 'triangle', 0.23, 0.3, 196.0);
    }
  }

  AK.Sfx8Bit = Sfx8Bit;
})(window);
