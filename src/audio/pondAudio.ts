import type { BgmTrackId } from '../types/pond';

export const BGM_TRACKS: Array<{ id: BgmTrackId; name: string; mood: string }> = [
  { id: 'lotus', name: '睡莲晨曲', mood: '清澈五声八音盒' },
  { id: 'rain', name: '雨打浮萍', mood: '柔和雨声与琴键' },
  { id: 'firefly', name: '萤火夏夜', mood: '静谧竖琴夜曲' },
];

// Frequency helper (MIDI note -> Hz)
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface TrackPattern {
  stepMs: number;
  melody: Array<number | null>;
  chords: Array<number[] | null>;
  wave: OscillatorType;
  ambientRain: boolean;
}

const PATTERNS: Record<BgmTrackId, TrackPattern> = {
  lotus: {
    stepMs: 420,
    wave: 'triangle',
    ambientRain: false,
    // Gentle C major pentatonic lullaby
    melody: [
      72, null, 76, 79, 81, null, 79, null,
      76, null, 74, 72, 74, null, null, null,
      79, null, 81, 84, 81, null, 79, 76,
      74, null, 76, 72, 72, null, null, null,
    ],
    chords: [
      [48, 55, 60], null, null, null, [53, 60, 65], null, null, null,
      [55, 62, 67], null, null, null, [48, 55, 60], null, null, null,
      [57, 64, 69], null, null, null, [53, 60, 65], null, null, null,
      [55, 59, 62], null, null, null, [48, 55, 60], null, null, null,
    ],
  },
  rain: {
    stepMs: 500,
    wave: 'sine',
    ambientRain: true,
    // Cozy F major lo-fi music box
    melody: [
      77, null, 76, null, 72, null, 69, null,
      70, null, 72, 74, 72, null, null, null,
      81, null, 79, null, 77, null, 74, null,
      72, null, 70, 69, 65, null, null, null,
    ],
    chords: [
      [53, 60, 65], null, null, null, [50, 57, 62], null, null, null,
      [46, 53, 58], null, null, null, [48, 55, 60], null, null, null,
      [53, 60, 65], null, null, null, [57, 64, 69], null, null, null,
      [46, 53, 58], null, null, null, [53, 57, 60], null, null, null,
    ],
  },
  firefly: {
    stepMs: 460,
    wave: 'sine',
    ambientRain: false,
    // Dreamy nocturnal harp arpeggios
    melody: [
      69, 72, 76, 79, 76, null, 72, null,
      67, 71, 74, 79, 74, null, null, null,
      65, 69, 72, 76, 74, null, 72, null,
      64, 67, 71, 74, 72, null, null, null,
    ],
    chords: [
      [45, 52, 57], null, null, null, null, null, null, null,
      [43, 50, 55], null, null, null, null, null, null, null,
      [41, 48, 53], null, null, null, null, null, null, null,
      [40, 47, 52], null, null, null, null, null, null, null,
    ],
  },
};

export class PondAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private timerId: number | null = null;
  private stepIndex = 0;

  private bgmEnabled = false;
  private sfxEnabled = true;
  private track: BgmTrackId = 'lotus';
  private volume = 0.45;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.42;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  public setTrack(track: BgmTrackId) {
    if (this.track === track) return;
    this.track = track;
    this.stepIndex = 0;
    if (this.bgmEnabled) {
      this.restartScheduler();
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.restartScheduler();
    } else {
      this.stopScheduler();
    }
  }

  private restartScheduler() {
    this.stopScheduler();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pattern = PATTERNS[this.track];
    if (pattern.ambientRain) {
      this.startRainBed(ctx);
    }

    this.playStep();
    this.timerId = window.setInterval(() => {
      this.playStep();
    }, pattern.stepMs);
  }

  private stopScheduler() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.stopRainBed();
  }

  private startRainBed(ctx: AudioContext) {
    this.stopRainBed();
    if (!this.bgmGain) return;
    // Small 2-second loopable soft noise buffer (~176KB) for gentle rain/stream ambience
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish smoothing filter
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.5;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.08;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    source.start();

    this.rainNode = source;
    this.rainGain = gain;
  }

  private stopRainBed() {
    if (this.rainNode) {
      try {
        this.rainNode.stop();
        this.rainNode.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.rainNode = null;
    }
    if (this.rainGain) {
      this.rainGain.disconnect();
      this.rainGain = null;
    }
  }

  private playStep() {
    if (!this.bgmEnabled || !this.ctx || !this.bgmGain || document.hidden) return;
    const pattern = PATTERNS[this.track];
    const idx = this.stepIndex % pattern.melody.length;
    const now = this.ctx.currentTime;

    const note = pattern.melody[idx];
    if (note !== null) {
      this.triggerSoftNote(midiToFreq(note), pattern.wave, 0.22, 0.95, now, this.bgmGain);
    }

    const chord = pattern.chords[idx];
    if (chord) {
      for (const midi of chord) {
        this.triggerSoftNote(midiToFreq(midi), 'sine', 0.085, 2.2, now, this.bgmGain);
      }
    }

    this.stepIndex = (this.stepIndex + 1) % pattern.melody.length;
  }

  private triggerSoftNote(
    freq: number,
    type: OscillatorType,
    peakGain: number,
    duration: number,
    startTime: number,
    dest: AudioNode,
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const lpf = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(2200, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  public playSfx(kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    switch (kind) {
      case 'plop': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.085);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      }
      case 'bubble': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.06);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.09);
        break;
      }
      case 'chime': {
        this.triggerSoftNote(midiToFreq(76), 'triangle', 0.18, 0.35, now, this.sfxGain);
        this.triggerSoftNote(midiToFreq(83), 'sine', 0.14, 0.45, now + 0.07, this.sfxGain);
        break;
      }
      case 'bloom': {
        this.triggerSoftNote(midiToFreq(72), 'sine', 0.15, 0.45, now, this.sfxGain);
        this.triggerSoftNote(midiToFreq(76), 'sine', 0.15, 0.45, now + 0.08, this.sfxGain);
        this.triggerSoftNote(midiToFreq(79), 'triangle', 0.16, 0.6, now + 0.16, this.sfxGain);
        break;
      }
      case 'quack': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(510, now);
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.11);
        filter.type = 'bandpass';
        filter.frequency.value = 1200;
        filter.Q.value = 2.4;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      }
      case 'puff': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.24, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.13);
        break;
      }
      case 'splash': {
        const len = Math.floor(ctx.sampleRate * 0.14);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        src.start(now);
        break;
      }
    }
  }

  public dispose() {
    this.stopScheduler();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
