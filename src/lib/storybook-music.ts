/**
 * Background music for the storybook.
 * Default: an original little waltz, synthesised in the browser (plucked harp + celesta bells).
 * Optional: a licensed MP3 from a URL or a local file, played through an <audio> element.
 * Nothing here runs until play() is called from a tap, as phones require.
 */
type Voice = "harp" | "bell";
interface NoteEvent {
  beat: number;
  midi: number;
  dur: number;
  voice: Voice;
}

const BPM = 88;
const BEAT = 60 / BPM;
const BEATS_PER_BAR = 3;

// Sixteen bars in D major. [low, middle, high] harp notes per bar.
const HARP_BARS: [number, number, number][] = [
  [62, 69, 78], // D
  [59, 66, 74], // Bm
  [55, 62, 71], // G
  [57, 64, 73], // A
  [62, 69, 78], // D
  [54, 61, 69], // F#m
  [55, 62, 71], // G
  [57, 64, 73], // A
  [59, 66, 74], // Bm
  [55, 62, 71], // G
  [54, 62, 69], // D/F#
  [52, 59, 67], // Em
  [55, 62, 71], // G
  [57, 64, 73], // A
  [62, 69, 78], // D
  [62, 69, 76], // D (turnaround)
];

// Celesta melody per bar: [midi, beat within bar, length in beats].
const BELL_BARS: [number, number, number][][] = [
  [[78, 0, 2], [81, 2, 1]],
  [[83, 0, 1.5], [81, 1.5, 0.5], [78, 2, 1]],
  [[79, 0, 1], [83, 1, 1], [86, 2, 1]],
  [[85, 0, 2], [76, 2, 1]],
  [[78, 0, 1], [74, 1, 1], [81, 2, 1]],
  [[85, 0, 1], [81, 1, 1], [78, 2, 1]],
  [[79, 0, 2], [83, 2, 1]],
  [[81, 0, 3]],
  [[86, 0, 1], [85, 1, 1], [83, 2, 1]],
  [[83, 0, 2], [79, 2, 1]],
  [[81, 0, 1], [78, 1, 1], [74, 2, 1]],
  [[76, 0, 2], [79, 2, 1]],
  [[83, 0, 1], [81, 1, 1], [79, 2, 1]],
  [[76, 0, 1], [81, 1, 1], [85, 2, 1]],
  [[86, 0, 3]],
  [[81, 1, 0.5], [74, 2, 1]],
];

const EVENTS: NoteEvent[] = [];
HARP_BARS.forEach((bar, i) => {
  bar.forEach((midi, step) => {
    EVENTS.push({ beat: i * BEATS_PER_BAR + step, midi, dur: 2.4, voice: "harp" });
  });
});
BELL_BARS.forEach((bar, i) => {
  for (const [midi, beat, dur] of bar) {
    EVENTS.push({ beat: i * BEATS_PER_BAR + beat, midi, dur: dur + 1.2, voice: "bell" });
  }
});
EVENTS.sort((a, b) => a.beat - b.beat);
const LOOP_SECONDS = HARP_BARS.length * BEATS_PER_BAR * BEAT;

const SYNTH_LEVEL = 0.2;
const FILE_LEVEL = 0.45;
const FADE_SECONDS = 1.2;

const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class StorybookMusic {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wet: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private suspendTimer: ReturnType<typeof setTimeout> | null = null;
  private loopStart = 0;
  private index = 0;
  private element: HTMLAudioElement | null = null;
  private elementSrc: string | null = null;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  /** Call from a tap/click. `src` = optional MP3 address; falls back to the built-in melody. */
  play(src: string | null): void {
    this.ensureContext(); // created inside the gesture so the fallback can always sound
    if (src) {
      this.stopSynth(0.3);
      this.playFile(src);
    } else {
      this.stopFile();
      this.startSynth();
    }
  }

  pause(): void {
    this.stopSynth(0.6);
    if (this.element) this.fadeElement(0, () => this.element?.pause());
  }

  dispose(): void {
    this.stopFile();
    if (this.timer) clearInterval(this.timer);
    if (this.suspendTimer) clearTimeout(this.suspendTimer);
    this.timer = null;
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.master = null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 5200;
    master.connect(tone).connect(ctx.destination);

    // A soft echo so the notes shimmer a little.
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = BEAT / 2;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2400;
    wet.connect(delay).connect(damp).connect(feedback).connect(delay);
    damp.connect(master);

    this.ctx = ctx;
    this.master = master;
    this.wet = wet;
    return ctx;
  }

  private startSynth(): void {
    const ctx = this.ensureContext();
    const master = this.master;
    if (!ctx || !master) return;
    if (this.suspendTimer) clearTimeout(this.suspendTimer);
    this.suspendTimer = null;
    void ctx.resume().catch(() => undefined);
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(SYNTH_LEVEL, now + FADE_SECONDS);
    if (this.timer) return;
    if (this.loopStart === 0) this.loopStart = now + 0.15;
    this.timer = setInterval(() => this.schedule(), 80);
    this.schedule();
  }

  private stopSynth(fade: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + fade);
    // The clock stops while suspended, so the tune picks up where it left off.
    this.suspendTimer = setTimeout(() => void ctx.suspend().catch(() => undefined), fade * 1000 + 80);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const horizon = ctx.currentTime + 0.35;
    for (;;) {
      const event = EVENTS[this.index];
      if (!event) {
        this.index = 0;
        this.loopStart += LOOP_SECONDS;
        continue;
      }
      const time = this.loopStart + event.beat * BEAT;
      if (time > horizon) break;
      if (time >= ctx.currentTime - 0.05) this.note(event, Math.max(time, ctx.currentTime));
      this.index += 1;
    }
  }

  private note(event: NoteEvent, time: number): void {
    const ctx = this.ctx;
    const master = this.master;
    const wet = this.wet;
    if (!ctx || !master || !wet) return;
    const hz = midiToHz(event.midi);
    const length = event.dur * BEAT;
    const env = ctx.createGain();
    const peak = event.voice === "harp" ? 0.5 : 0.34;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(peak, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + length);
    env.connect(master);
    env.connect(wet);

    const partials: [OscillatorType, number, number][] =
      event.voice === "harp"
        ? [
            ["triangle", 1, 1],
            ["sine", 2, 0.28],
          ]
        : [
            ["sine", 1, 1],
            ["sine", 4, 0.14],
          ];
    for (const [type, ratio, level] of partials) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz * ratio;
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain).connect(env);
      osc.start(time);
      osc.stop(time + length + 0.05);
    }
  }

  private playFile(src: string): void {
    if (!this.element || this.elementSrc !== src) {
      this.stopFile();
      const element = new Audio(src);
      element.loop = true;
      element.preload = "auto";
      element.volume = 0;
      // A missing or blocked file quietly falls back to the built-in melody.
      element.addEventListener("error", () => {
        if (this.element === element) {
          this.stopFile();
          this.startSynth();
        }
      });
      this.element = element;
      this.elementSrc = src;
    }
    const element = this.element;
    element
      .play()
      .then(() => this.fadeElement(FILE_LEVEL))
      .catch(() => {
        if (this.element === element) {
          this.stopFile();
          this.startSynth();
        }
      });
  }

  private stopFile(): void {
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    this.fadeTimer = null;
    if (this.element) {
      this.element.pause();
      this.element.removeAttribute("src");
      this.element.load();
    }
    this.element = null;
    this.elementSrc = null;
  }

  private fadeElement(target: number, done?: () => void): void {
    const element = this.element;
    if (!element) return;
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    const step = (target - element.volume) / 12;
    let ticks = 0;
    this.fadeTimer = setInterval(() => {
      ticks += 1;
      element.volume = Math.min(1, Math.max(0, ticks >= 12 ? target : element.volume + step));
      if (ticks >= 12) {
        if (this.fadeTimer) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        done?.();
      }
    }, 60);
  }
}
