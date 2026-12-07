// Calm royalty-free Web Audio lo-fi ambient player (no autoplay) + optional typewriter sound effects

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicPlaying = false;
    this.musicTimer = null;
    this.masterGain = null;
    this.typewriterSoundEnabled = false;
    this.chordStep = 0;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMusic() {
    if (this.musicPlaying) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  startMusic() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.musicPlaying) return;
    this.musicPlaying = true;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 1.4);

    // Warm lowpass filter for soft lo-fi character
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    filter.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
    this.musicFilter = filter;

    // Gentle midnight lo-fi progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63, 329.63],
      [130.81, 164.81, 196.0, 246.94],
    ];

    const playChord = () => {
      if (!this.musicPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = chords[this.chordStep % chords.length];
      this.chordStep += 1;

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        // Subtle detune for cozy lo-fi tape warmth
        osc.frequency.setValueAtTime(freq * (1 + (idx - 1.5) * 0.0012), now);

        const start = now + idx * 0.045;
        noteGain.gain.setValueAtTime(0.0001, start);
        noteGain.gain.linearRampToValueAtTime(0.18 / notes.length, start + 0.35);
        noteGain.gain.exponentialRampToValueAtTime(0.0008, start + 3.7);

        osc.connect(noteGain);
        noteGain.connect(this.musicFilter);
        osc.start(start);
        osc.stop(start + 3.8);
      });
    };

    playChord();
    this.musicTimer = window.setInterval(playChord, 3800);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.masterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      } catch {
        // ignore
      }
    }
  }

  playKeyClick(kind = 'char') {
    if (!this.typewriterSoundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Soft vintage carriage return bell ding
      const bell = ctx.createOscillator();
      const gain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(1680, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.65);
      bell.connect(gain);
      gain.connect(ctx.destination);
      bell.start(now);
      bell.stop(now + 0.66);
      return;
    }

    // Crisp soft mechanical key tap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = kind === 'space' ? 140 : kind === 'backspace' ? 190 : 240 + Math.random() * 45;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.032);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }
}

export const soundEngine = new SoundEngine();
