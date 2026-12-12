/**
 * Procedural Web Audio synthesizer for medieval fantasy music and SFX.
 * Requires no external audio files and initializes cleanly on user interaction.
 */
class FantasyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicMode = 'none';
    this.stepIndex = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'triangle', volume = 0.12, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playLetterSuccess(letterIdx) {
    this.init();
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = scale[letterIdx % scale.length];
    this.playTone(freq, 0.35, 'sine', 0.14, 0);
    this.playTone(freq * 1.5, 0.3, 'triangle', 0.07, 0.04);
  }

  playWordComplete(stageNumber) {
    this.init();
    const baseNotes = [523.25, 659.25, 783.99, 1046.5];
    baseNotes.forEach((n, i) => {
      this.playTone(n * (1 + (stageNumber - 1) * 0.08), 0.55, 'triangle', 0.13, i * 0.08);
    });
    this.playTone(1318.5, 0.9, 'sine', 0.1, 0.34);
  }

  playError() {
    this.init();
    this.playTone(185, 0.22, 'sawtooth', 0.08, 0, 130);
  }

  playSwordClash() {
    if (this.muted || !this.ctx) return;
    this.playTone(920, 0.12, 'triangle', 0.06, 0, 340);
    this.playTone(1380, 0.09, 'sine', 0.04, 0.02, 620);
  }

  playMonsterRoar() {
    this.init();
    this.playTone(110, 0.7, 'sawtooth', 0.11, 0, 58);
    this.playTone(82, 0.8, 'triangle', 0.12, 0.05, 45);
  }

  playVictoryFanfare() {
    this.init();
    const fanfare = [
      { f: 523.25, d: 0.25, t: 0 },
      { f: 659.25, d: 0.25, t: 0.18 },
      { f: 783.99, d: 0.25, t: 0.36 },
      { f: 1046.5, d: 0.85, t: 0.54 },
      { f: 880.0, d: 0.35, t: 0.85 },
      { f: 1046.5, d: 1.1, t: 1.15 }
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, n.d, 'triangle', 0.12, n.t);
      this.playTone(n.f * 0.5, n.d, 'sine', 0.08, n.t);
    });
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (mode === 'none') return;

    this.stepIndex = 0;
    const intervalMs = mode === 'battle' ? 280 : 420;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      if (this.musicMode === 'battle') {
        // Heroic medieval minor harp ostinato
        const pattern = [220, 261.63, 329.63, 293.66, 220, 329.63, 392.0, 329.63];
        const f = pattern[this.stepIndex % pattern.length];
        this.playTone(f, 0.35, 'triangle', 0.035);
        if (this.stepIndex % 4 === 0) {
          this.playTone(f * 0.5, 0.5, 'sine', 0.04);
        }
      } else if (this.musicMode === 'romance') {
        // Warm, tender lute/harp progression (Fmaj7 -> G6 -> Em7 -> Am)
        const chords = [
          [349.23, 440.0, 523.25, 659.25],
          [392.0, 493.88, 587.33, 659.25],
          [329.63, 392.0, 493.88, 587.33],
          [220.0, 329.63, 440.0, 523.25]
        ];
        const chord = chords[Math.floor(this.stepIndex / 4) % chords.length];
        const note = chord[this.stepIndex % chord.length];
        this.playTone(note, 0.65, 'sine', 0.045);
        if (this.stepIndex % 4 === 0) {
          this.playTone(chord[0] * 0.5, 1.1, 'triangle', 0.035);
        }
      }
      this.stepIndex += 1;
    }, intervalMs);
  }
}

window.FantasyAudio = FantasyAudio;
