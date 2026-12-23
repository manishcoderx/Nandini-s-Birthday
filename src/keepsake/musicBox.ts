/**
 * Gentle procedural Web Audio music-box & felt-piano synthesizer
 * with strictly isolated letter waltz vs. cake page Happy Birthday buses.
 * Zero external audio files; instant playback on Android phones.
 */

export type MusicMode = 'letter' | 'cake';

interface MelodyNote {
  beat: number;
  freq: number;
  dur: number;
  vel: number;
}

interface ChordBar {
  bass: number;
  arp: [number, number, number];
}

// Gentle romantic waltz (3/4 feel, ~74 BPM -> 1 beat = ~0.81s, 16 bars ~39s loop)
const BEAT_SEC = 0.81;

const CHORD_PROGRESSION: ChordBar[] = [
  { bass: 174.61, arp: [261.63, 329.63, 440.0] }, // Fmaj7
  { bass: 146.83, arp: [220.0, 261.63, 349.23] }, // Dm7
  { bass: 116.54, arp: [233.08, 293.66, 349.23] }, // Bbmaj7
  { bass: 130.81, arp: [233.08, 261.63, 392.0] }, // C7sus4 -> C
  { bass: 164.81, arp: [246.94, 329.63, 392.0] }, // Em7 / Am color
  { bass: 146.83, arp: [220.0, 293.66, 349.23] }, // Dm
  { bass: 196.0, arp: [233.08, 293.66, 392.0] }, // Gm7
  { bass: 130.81, arp: [261.63, 329.63, 392.0] }, // C
  { bass: 174.61, arp: [261.63, 349.23, 440.0] }, // Fmaj7
  { bass: 164.81, arp: [246.94, 329.63, 440.0] }, // Am/E
  { bass: 146.83, arp: [261.63, 329.63, 349.23] }, // Dm9
  { bass: 116.54, arp: [220.0, 293.66, 349.23] }, // Bbmaj7
  { bass: 196.0, arp: [233.08, 293.66, 392.0] }, // Gm7
  { bass: 130.81, arp: [233.08, 261.63, 329.63] }, // C9
  { bass: 174.61, arp: [220.0, 261.63, 329.63] }, // Fmaj7
  { bass: 174.61, arp: [261.63, 329.63, 440.0] }, // Fmaj7 resolve
];

// Singing antique music-box melody layered lightly over the 3/4 waltz (beats 0..47)
const MELODY_NOTES: MelodyNote[] = [
  // Phrase A — tender opening
  { beat: 0, freq: 523.25, dur: 1.8, vel: 0.036 },
  { beat: 2, freq: 587.33, dur: 1.1, vel: 0.03 },
  { beat: 3, freq: 659.25, dur: 2.1, vel: 0.038 },
  { beat: 5, freq: 523.25, dur: 1.2, vel: 0.028 },
  { beat: 6, freq: 587.33, dur: 1.9, vel: 0.036 },
  { beat: 8, freq: 440.0, dur: 1.2, vel: 0.028 },
  { beat: 9, freq: 523.25, dur: 2.5, vel: 0.034 },

  // Phrase B — warm longing
  { beat: 12, freq: 493.88, dur: 1.7, vel: 0.034 },
  { beat: 14, freq: 523.25, dur: 1.1, vel: 0.03 },
  { beat: 15, freq: 587.33, dur: 2.1, vel: 0.036 },
  { beat: 17, freq: 698.46, dur: 1.3, vel: 0.036 },
  { beat: 18, freq: 659.25, dur: 1.9, vel: 0.034 },
  { beat: 20, freq: 587.33, dur: 1.2, vel: 0.028 },
  { beat: 21, freq: 523.25, dur: 2.4, vel: 0.034 },

  // Phrase C — lifting birthday wish
  { beat: 24, freq: 659.25, dur: 1.5, vel: 0.038 },
  { beat: 25.5, freq: 698.46, dur: 0.9, vel: 0.03 },
  { beat: 26, freq: 783.99, dur: 1.1, vel: 0.038 },
  { beat: 27, freq: 880.0, dur: 2.2, vel: 0.04 },
  { beat: 29, freq: 783.99, dur: 1.2, vel: 0.032 },
  { beat: 30, freq: 698.46, dur: 1.9, vel: 0.038 },
  { beat: 32, freq: 659.25, dur: 1.2, vel: 0.03 },
  { beat: 33, freq: 587.33, dur: 2.1, vel: 0.034 },

  // Phrase D — quiet loving resolution
  { beat: 36, freq: 659.25, dur: 1.4, vel: 0.034 },
  { beat: 38, freq: 587.33, dur: 1.1, vel: 0.03 },
  { beat: 39, freq: 523.25, dur: 1.9, vel: 0.036 },
  { beat: 41, freq: 440.0, dur: 1.2, vel: 0.028 },
  { beat: 42, freq: 523.25, dur: 2.4, vel: 0.034 },
  { beat: 45, freq: 698.46, dur: 2.9, vel: 0.032 },
];

// Gentle "Happy Birthday to You" arrangement (in F major) exclusive to the Cake page
const BIRTHDAY_BEAT_SEC = 0.44;
const BIRTHDAY_LOOP_SEC = 28.4 * BIRTHDAY_BEAT_SEC;

const BIRTHDAY_MELODY: ReadonlyArray<[number, number, number]> = [
  // Happy birthday to you
  [0.0, 261.63, 0.7], [0.75, 261.63, 0.4], [1.15, 293.66, 1.0], [2.15, 261.63, 1.0],
  [3.15, 349.23, 1.0], [4.15, 329.63, 2.0],
  // Happy birthday to you
  [6.4, 261.63, 0.7], [7.15, 261.63, 0.4], [7.55, 293.66, 1.0], [8.55, 261.63, 1.0],
  [9.55, 392.0, 1.0], [10.55, 349.23, 2.0],
  // Happy birthday dear Nandini
  [12.8, 261.63, 0.7], [13.55, 261.63, 0.4], [13.95, 523.25, 1.0], [14.95, 440.0, 1.0],
  [15.95, 349.23, 1.0], [16.95, 329.63, 1.0], [17.95, 293.66, 1.8],
  // Happy birthday to you
  [20.0, 466.16, 0.7], [20.75, 466.16, 0.4], [21.15, 440.0, 1.0], [22.15, 349.23, 1.0],
  [23.15, 392.0, 1.0], [24.15, 349.23, 2.8],
];

const BIRTHDAY_CHORDS: ReadonlyArray<[number, number, number]> = [
  [1.15, 174.61, 2.6],
  [4.15, 130.81, 2.4],
  [7.55, 130.81, 2.6],
  [10.55, 174.61, 2.4],
  [13.95, 116.54, 3.0],
  [17.95, 174.61, 2.1],
  [21.15, 130.81, 2.2],
  [24.15, 174.61, 3.6],
];

class MusicBoxAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fxBus: AudioNode | null = null;
  private letterBus: GainNode | null = null;
  private cakeBus: GainNode | null = null;
  private enabled = false;
  private mode: MusicMode = 'letter';
  private loopTimer: number | null = null;
  private cakeLoopTimer: number | null = null;
  private nextBarIndex = 0;
  private nextBarTime = 0;
  private visibilityBound = false;

  public getMode(): MusicMode {
    return this.mode;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Switches strictly between the letter's calm 3/4 waltz and the cake page's
   * exclusive "Happy Birthday to You" loop. The inactive bus is silenced instantly
   * so both tracks never overlap.
   */
  public setMode(nextMode: MusicMode): void {
    if (this.mode === nextMode) {
      if (this.enabled) this.syncActiveLoop();
      return;
    }
    this.mode = nextMode;

    if (!this.ctx || !this.letterBus || !this.cakeBus) {
      this.stopLetterLoop();
      this.stopCakeLoop();
      return;
    }

    const now = this.ctx.currentTime;
    if (nextMode === 'cake') {
      this.stopLetterLoop();
      this.letterBus.gain.cancelScheduledValues(now);
      this.letterBus.gain.setTargetAtTime(0.0001, now, 0.04);
      this.cakeBus.gain.cancelScheduledValues(now);
      this.cakeBus.gain.setTargetAtTime(1.0, now, 0.06);
      if (this.enabled) {
        this.startCakeLoop();
      }
    } else {
      this.stopCakeLoop();
      this.cakeBus.gain.cancelScheduledValues(now);
      this.cakeBus.gain.setTargetAtTime(0.0001, now, 0.04);
      this.letterBus.gain.cancelScheduledValues(now);
      this.letterBus.gain.setTargetAtTime(1.0, now, 0.08);
      if (this.enabled) {
        this.startLetterLoop();
      }
    }
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    const ctx = next ? this.ensureContext() : this.ctx;
    if (!ctx || !this.masterGain || !this.letterBus || !this.cakeBus) return;

    const now = ctx.currentTime;
    if (next) {
      this.letterBus.gain.cancelScheduledValues(now);
      this.cakeBus.gain.cancelScheduledValues(now);
      this.letterBus.gain.setValueAtTime(this.mode === 'letter' ? 1.0 : 0.0001, now);
      this.cakeBus.gain.setValueAtTime(this.mode === 'cake' ? 1.0 : 0.0001, now);
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.88, now, 0.22);
      this.syncActiveLoop();
    } else {
      this.stopLetterLoop();
      this.stopCakeLoop();
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.14);
    }
  }

  private syncActiveLoop(): void {
    if (this.mode === 'cake') {
      this.stopLetterLoop();
      this.startCakeLoop();
    } else {
      this.stopCakeLoop();
      this.startLetterLoop();
    }
  }

  private handleVisibility = (): void => {
    if (!this.ctx || !this.masterGain) return;
    if (document.hidden) {
      this.stopLetterLoop();
      this.stopCakeLoop();
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
    } else if (this.enabled) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.masterGain.gain.setTargetAtTime(0.88, this.ctx.currentTime, 0.22);
      this.nextBarTime = this.ctx.currentTime + 0.1;
      this.syncActiveLoop();
    }
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.0001;

      const letterBus = ctx.createGain();
      letterBus.gain.value = this.mode === 'letter' ? 1.0 : 0.0001;

      const cakeBus = ctx.createGain();
      cakeBus.gain.value = this.mode === 'cake' ? 1.0 : 0.0001;

      // Silky lowpass keeps phone speakers warm and never tinny
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 2600;
      warmth.Q.value = 0.6;

      // Soft candlelit room echo (filtered feedback delay)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1550;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.26;
      const wet = ctx.createGain();
      wet.gain.value = 0.34;

      letterBus.connect(warmth);
      cakeBus.connect(warmth);
      warmth.connect(master);
      warmth.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(delay);
      delayFilter.connect(wet);
      wet.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.fxBus = warmth;
      this.letterBus = letterBus;
      this.cakeBus = cakeBus;

      if (!this.visibilityBound) {
        document.addEventListener('visibilitychange', this.handleVisibility);
        this.visibilityBound = true;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startLetterLoop(): void {
    if (this.loopTimer !== null || this.mode !== 'letter') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.nextBarIndex = 0;
    this.nextBarTime = ctx.currentTime + 0.08;
    this.scheduleAhead();

    this.loopTimer = window.setInterval(() => {
      if (!this.enabled || this.mode !== 'letter' || document.hidden) return;
      this.scheduleAhead();
    }, 350);
  }

  private stopLetterLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private startCakeLoop(): void {
    if (this.cakeLoopTimer !== null || this.mode !== 'cake') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.cakeBus) return;

    const schedulePass = () => {
      if (!this.enabled || this.mode !== 'cake' || document.hidden) return;
      const c = this.ctx;
      if (!c || !this.cakeBus) return;
      this.scheduleBirthdayPhrase(c.currentTime + 0.14, this.cakeBus);
    };

    schedulePass();
    this.cakeLoopTimer = window.setInterval(schedulePass, Math.round(BIRTHDAY_LOOP_SEC * 1000));
  }

  private stopCakeLoop(): void {
    if (this.cakeLoopTimer !== null) {
      window.clearInterval(this.cakeLoopTimer);
      this.cakeLoopTimer = null;
    }
  }

  private scheduleAhead(): void {
    const ctx = this.ctx;
    if (!ctx || !this.letterBus || this.mode !== 'letter') return;
    if (this.nextBarTime < ctx.currentTime) {
      this.nextBarTime = ctx.currentTime + 0.06;
    }
    const horizon = ctx.currentTime + 1.4;

    while (this.nextBarTime < horizon) {
      const barIdx = this.nextBarIndex % CHORD_PROGRESSION.length;
      const bar = CHORD_PROGRESSION[barIdx];
      const barStart = this.nextBarTime;

      this.playPadTone(bar.bass, barStart, BEAT_SEC * 3.15, 0.044, this.letterBus);
      this.playFeltNote(bar.arp[0], barStart + BEAT_SEC * 0.0, BEAT_SEC * 1.9, 0.025, this.letterBus);
      this.playFeltNote(bar.arp[1], barStart + BEAT_SEC * 1.0, BEAT_SEC * 1.7, 0.022, this.letterBus);
      this.playFeltNote(bar.arp[2], barStart + BEAT_SEC * 2.0, BEAT_SEC * 1.8, 0.024, this.letterBus);

      const beatMin = barIdx * 3;
      const beatMax = beatMin + 3;
      for (const note of MELODY_NOTES) {
        if (note.beat >= beatMin && note.beat < beatMax) {
          const offsetSec = (note.beat - beatMin) * BEAT_SEC;
          this.playMusicBoxTone(note.freq, barStart + offsetSec, note.dur * BEAT_SEC, note.vel, this.letterBus);
        }
      }

      this.nextBarIndex = (barIdx + 1) % CHORD_PROGRESSION.length;
      this.nextBarTime += BEAT_SEC * 3;
    }
  }

  private scheduleBirthdayPhrase(start: number, target: AudioNode): void {
    for (const [b, freq, dur] of BIRTHDAY_CHORDS) {
      this.playPadTone(freq, start + b * BIRTHDAY_BEAT_SEC, dur * BIRTHDAY_BEAT_SEC * 1.25, 0.036, target);
    }
    for (const [b, freq, dur] of BIRTHDAY_MELODY) {
      this.playMusicBoxTone(freq * 2, start + b * BIRTHDAY_BEAT_SEC, dur * BIRTHDAY_BEAT_SEC * 1.45, 0.035, target);
      this.playFeltNote(freq, start + b * BIRTHDAY_BEAT_SEC, dur * BIRTHDAY_BEAT_SEC * 1.2, 0.022, target);
    }
  }

  private playPadTone(
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
    target: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const lp = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.16;

    osc.connect(lp);
    osc2.connect(osc2Gain);
    osc2Gain.connect(lp);
    lp.connect(gain);
    gain.connect(target);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + durationSec + 0.08);
    osc2.stop(startTime + durationSec + 0.08);
  }

  private playFeltNote(
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
    target: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(target);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.08);
  }

  private playMusicBoxTone(
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
    target: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const detuneOsc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const detuneGain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    detuneOsc.type = 'sine';
    detuneOsc.frequency.setValueAtTime(freq * 1.0022, startTime);
    detuneGain.gain.value = 0.25;

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    overGain.gain.setValueAtTime(0.0001, startTime);
    overGain.gain.linearRampToValueAtTime(peakGain * 0.2, startTime + 0.012);
    overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 0.45);

    osc.connect(gain);
    detuneOsc.connect(detuneGain);
    detuneGain.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(target);

    osc.start(startTime);
    detuneOsc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + durationSec + 0.08);
    detuneOsc.stop(startTime + durationSec + 0.08);
    overtone.stop(startTime + durationSec * 0.55 + 0.08);
  }

  private playChime(freq: number, delaySec: number, durationSec: number, peakGain: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;
    this.playMusicBoxTone(freq, ctx.currentTime + delaySec, durationSec, peakGain, this.fxBus);
  }

  public playWishChime(): void {
    const notes = [523.25, 659.25, 783.99, 880.0, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.playChime(f, idx * 0.12, 1.85, 0.045);
    });
  }

  public playBalloonPop(): void {
    this.playBalloonPopVaried(0);
  }

  public playBalloonPopVaried(seedOffset: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitchShift = 1 + ((seedOffset % 5) - 2) * 0.08;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 * pitchShift, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.085);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.fxBus);
    osc.start(now);
    osc.stop(now + 0.12);

    const sparkleNotes = [783.99, 880.0, 987.77, 1046.5, 1174.66];
    this.playChime(sparkleNotes[Math.abs(seedOffset) % sparkleNotes.length], 0.025, 0.45, 0.026);
  }

  public playCakeSlice(withChord = true): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;

    // Gentle filtered swoosh representing a golden knife gliding through soft frosting
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      output[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.32);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.fxBus);
    noise.start(now);
    noise.stop(now + 0.36);

    if (withChord) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playChime(f, 0.12 + idx * 0.08, 1.5, 0.036);
      });
    } else {
      // Soft delicate single shimmer for the first cut seam
      this.playChime(659.25, 0.08, 0.85, 0.026);
    }
  }

  /**
   * Restarts the cake-page "Happy Birthday to You" phrase cleanly on the isolated cakeBus.
   */
  public playBirthdaySong(): void {
    if (!this.enabled || this.mode !== 'cake') return;
    this.stopCakeLoop();
    this.startCakeLoop();
  }

  public dispose(): void {
    this.stopLetterLoop();
    this.stopCakeLoop();
    this.enabled = false;
    if (this.visibilityBound) {
      document.removeEventListener('visibilitychange', this.handleVisibility);
      this.visibilityBound = false;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.fxBus = null;
      this.letterBus = null;
      this.cakeBus = null;
    }
  }
}

export const musicBox = new MusicBoxAudio();
