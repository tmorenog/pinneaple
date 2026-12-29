// Tiny Web Audio synth: cartoon sound effects, per-character "voice blips" while text
// types out, meows, and a looping cheerful tune for each area. No audio files needed.
import { useGame } from '../store/game';

type MusicMood = 'menu' | 'house' | 'town' | 'festival' | 'paradise' | 'contest' | 'ending' | 'none';

class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  mood: MusicMood = 'none';
  private nextBar = 0;
  private bar = 0;
  private timer: number | null = null;

  /** Must be called from a tap/click (browsers block sound until then). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      // a gentle limiter so overlapping notes can't clip into a harsh glitch
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.knee.value = 24; comp.ratio.value = 12;
      comp.attack.value = 0.003; comp.release.value = 0.25;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.applyVolumes();
      if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 120);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const s = useGame.getState().settings;
    this.sfxBus.gain.value = s.sfx;
    this.musicBus.gain.value = s.music * 0.32;
  }

  private tone(o: { f: number; to?: number; type?: OscillatorType; g?: number; a?: number; d?: number; at?: number; bus?: GainNode; q?: number }) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.at || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.d || 0.2));
    const a = o.a ?? 0.005, d = o.d ?? 0.2, gain = o.g ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    osc.connect(g);
    g.connect(o.bus || this.sfxBus);
    osc.start(t);
    osc.stop(t + a + d + 0.05);
  }

  private noise(o: { d?: number; g?: number; at?: number; f?: number; q?: number; type?: BiquadFilterType; bus?: GainNode }) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.at || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * (o.d || 0.1)));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.value = o.f || 2000;
    f.Q.value = o.q || 1;
    const g = c.createGain();
    g.gain.value = o.g ?? 0.2;
    src.connect(f);
    f.connect(g);
    g.connect(o.bus || this.sfxBus);
    src.start(t);
  }

  // ------------------------------------------------------------------ sound effects
  meow(pitch = 1, len = 0.45, vol = 0.32) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    const vib = c.createOscillator();
    const vg = c.createGain();
    vib.frequency.value = 6;
    vg.gain.value = 8 * pitch;
    vib.connect(vg);
    vg.connect(osc.frequency);
    const f0 = 540 * pitch;
    osc.frequency.setValueAtTime(f0 * 0.8, t);
    osc.frequency.linearRampToValueAtTime(f0 * 1.25, t + len * 0.35);
    osc.frequency.linearRampToValueAtTime(f0 * 0.75, t + len);
    const f1 = c.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 5;
    f1.frequency.setValueAtTime(400, t);
    f1.frequency.linearRampToValueAtTime(950, t + len * 0.35);
    f1.frequency.linearRampToValueAtTime(520, t + len);
    const f2 = c.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 7;
    f2.frequency.setValueAtTime(2200, t);
    f2.frequency.linearRampToValueAtTime(1300, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol, t + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(f1);
    osc.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    vib.start(t);
    osc.stop(t + len + 0.05);
    vib.stop(t + len + 0.05);
  }
  bark() {
    this.tone({ f: 300, to: 160, type: 'square', g: 0.12, d: 0.12 });
    this.noise({ d: 0.1, g: 0.15, f: 900, q: 2 });
    this.tone({ f: 320, to: 170, type: 'square', g: 0.1, d: 0.12, at: 0.18 });
  }
  pop() { this.tone({ f: 500, to: 1100, type: 'sine', g: 0.25, d: 0.09 }); }
  click() { this.tone({ f: 900, to: 700, type: 'triangle', g: 0.12, d: 0.05 }); }
  boing() { this.tone({ f: 180, to: 520, type: 'sine', g: 0.25, d: 0.3 }); this.tone({ f: 260, to: 700, type: 'triangle', g: 0.08, d: 0.25, at: 0.05 }); }
  swoosh() { this.noise({ d: 0.3, g: 0.18, f: 1200, q: 0.7, type: 'bandpass' }); }
  thud() { this.tone({ f: 120, to: 50, type: 'sine', g: 0.4, d: 0.25 }); this.noise({ d: 0.08, g: 0.15, f: 400 }); }
  crash() { for (let i = 0; i < 6; i++) this.tone({ f: 1800 + Math.random() * 2400, to: 900, type: 'triangle', g: 0.07, d: 0.25, at: i * 0.035 }); this.noise({ d: 0.35, g: 0.2, f: 3000, q: 0.6 }); }
  sparkle() { [0, 4, 7, 12, 16].forEach((n, i) => this.tone({ f: 1046 * 2 ** (n / 12), type: 'sine', g: 0.1, d: 0.25, at: i * 0.05 })); }
  ding() { this.tone({ f: 1318, type: 'sine', g: 0.18, d: 0.5 }); this.tone({ f: 1976, type: 'sine', g: 0.08, d: 0.6, at: 0.07 }); }
  squeak() { this.tone({ f: 1400, to: 2400, type: 'square', g: 0.06, d: 0.08 }); this.tone({ f: 2200, to: 1500, type: 'square', g: 0.05, d: 0.08, at: 0.09 }); }
  purr(len = 1.2) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 26;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    const g = c.createGain();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 1.6;
    lg.gain.value = 0.06;
    lfo.connect(lg);
    lg.connect(g.gain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.2);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + len);
    lfo.stop(t + len);
  }
  task() { [0, 4, 7, 12].forEach((n, i) => this.tone({ f: 784 * 2 ** (n / 12), type: 'triangle', g: 0.13, d: 0.18, at: i * 0.07 })); }
  fanfare() {
    const seq = [0, 4, 7, 12, 7, 12, 16, 19];
    seq.forEach((n, i) => {
      this.tone({ f: 523 * 2 ** (n / 12), type: 'square', g: 0.07, d: i === seq.length - 1 ? 0.9 : 0.16, at: i * 0.13 });
      this.tone({ f: 523 * 2 ** (n / 12) / 2, type: 'triangle', g: 0.1, d: 0.16, at: i * 0.13 });
    });
    this.noise({ d: 0.6, g: 0.1, f: 6000, q: 0.5, at: 0.9 });
  }
  door(open = true) {
    this.tone({ f: open ? 220 : 340, to: open ? 340 : 160, type: 'sawtooth', g: 0.05, d: 0.6 });
    if (!open) this.thud();
  }
  slam() { this.thud(); this.noise({ d: 0.25, g: 0.3, f: 700, q: 0.8 }); }
  choir() { [0, 4, 7, 11, 14].forEach((n, i) => this.tone({ f: 392 * 2 ** (n / 12), type: 'sine', g: 0.07, a: 0.4, d: 2.4, at: i * 0.08 })); }
  sigh() { this.noise({ d: 0.9, g: 0.14, f: 700, q: 0.4, type: 'lowpass' }); }
  gasp() { this.noise({ d: 0.25, g: 0.18, f: 1500, q: 0.8 }); }
  splat() { this.noise({ d: 0.18, g: 0.25, f: 500, q: 1.5 }); this.tone({ f: 200, to: 80, type: 'sine', g: 0.2, d: 0.15 }); }
  hairball() { for (let i = 0; i < 3; i++) this.tone({ f: 140 + i * 30, to: 90, type: 'sawtooth', g: 0.08, d: 0.18, at: i * 0.22 }); this.splat(); }
  ring() { for (let i = 0; i < 8; i++) this.tone({ f: i % 2 ? 1500 : 1800, type: 'square', g: 0.04, d: 0.06, at: i * 0.07 }); }
  cheer() { for (let i = 0; i < 14; i++) this.noise({ d: 0.4, g: 0.05, f: 900 + Math.random() * 1600, q: 2, at: Math.random() * 0.6 }); this.fanfare(); }
  /** One "letter" of a character's voice while text is typing. */
  blip(speaker: string) {
    const pitch: Record<string, number> = { narrator: 180, cat: 760, lucky: 330, cherry: 620, owner: 260, host: 400, god: 110, contestant: 520 };
    const f = (pitch[speaker] || 400) * (0.9 + Math.random() * 0.25);
    this.tone({ f, type: speaker === 'narrator' || speaker === 'god' ? 'triangle' : 'square', g: speaker === 'narrator' ? 0.05 : 0.03, d: 0.045 });
  }

  // ------------------------------------------------------------------ music
  setMusic(m: MusicMood) {
    if (m === this.mood) return;
    this.mood = m;
    if (this.ctx) this.nextBar = this.ctx.currentTime + 0.1;
    this.bar = 0;
  }

  private schedule() {
    const c = this.ctx;
    if (!c || this.mood === 'none') return;
    // If the clock fell behind (tab was backgrounded and the timer throttled), skip the
    // backlog and resync — otherwise we'd dump many overlapping bars "in the past" at once.
    if (this.nextBar < c.currentTime) this.nextBar = c.currentTime + 0.05;
    while (this.nextBar < c.currentTime + 0.4) {
      this.playBar(Math.max(0, this.nextBar - c.currentTime));
      const bpm = this.mood === 'paradise' ? 70 : this.mood === 'festival' || this.mood === 'contest' ? 132 : this.mood === 'menu' ? 116 : 108;
      this.nextBar += (60 / bpm) * 4;
      this.bar++;
    }
  }

  private playBar(at: number) {
    const m = this.mood;
    const bpm = m === 'paradise' ? 70 : m === 'festival' || m === 'contest' ? 132 : m === 'menu' ? 116 : 108;
    const beat = 60 / bpm;
    const bus = this.musicBus;
    // chord progressions (semitones from C)
    const progs: Record<string, number[][]> = {
      menu: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]],
      house: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
      town: [[2, 5, 9], [7, 11, 14], [0, 4, 7], [9, 12, 16]],
      festival: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
      contest: [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
      paradise: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]],
      ending: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
    };
    const chord = (progs[m] || progs.house)[this.bar % 4];
    const root = 130.81; // C3
    const F = (n: number, oct = 0) => root * 2 ** (n / 12 + oct);
    if (m === 'paradise') {
      chord.forEach((n) => this.tone({ f: F(n, 1), type: 'sine', g: 0.05, a: 0.6, d: beat * 4, at, bus }));
      this.tone({ f: F(chord[0], -1), type: 'triangle', g: 0.07, a: 0.3, d: beat * 4, at, bus });
      for (let i = 0; i < 4; i++) this.tone({ f: F(chord[i % chord.length], 2), type: 'sine', g: 0.03, d: 0.6, at: at + i * beat, bus });
      return;
    }
    // bass
    for (let i = 0; i < 4; i++) this.tone({ f: F(i % 2 ? chord[2] : chord[0], -1), type: 'triangle', g: 0.13, d: beat * 0.7, at: at + i * beat, bus });
    // ukulele-ish strums on the off-beats
    for (let i = 0; i < 4; i++) {
      chord.forEach((n, k) => this.tone({ f: F(n, 1), type: 'triangle', g: 0.035, d: beat * 0.35, at: at + i * beat + beat * 0.5 + k * 0.012, bus }));
    }
    // melody: a bouncy little motif varied per bar
    const mel = [[7, 9, 7, 4], [12, 11, 9, 7], [4, 7, 9, 12], [11, 9, 7, 2]][this.bar % 4];
    const scale = (n: number) => chord[0] + n;
    mel.forEach((n, i) => {
      if ((this.bar + i) % 5 === 4) return;
      this.tone({ f: F(scale(n), 2), type: m === 'festival' || m === 'contest' ? 'square' : 'sine', g: m === 'festival' ? 0.03 : 0.05, d: beat * 0.45, at: at + i * beat, bus });
    });
    // light drums
    for (let i = 0; i < 4; i++) {
      if (i % 2 === 0) this.tone({ f: 110, to: 50, type: 'sine', g: 0.16, d: 0.12, at: at + i * beat, bus });
      else this.noise({ d: 0.07, g: 0.07, f: 5000, q: 0.7, at: at + i * beat, bus });
      this.noise({ d: 0.03, g: 0.025, f: 9000, q: 0.5, at: at + i * beat + beat / 2, bus });
    }
  }
}

export const audio = new Audio();
export type { MusicMood };
