/** Modes of a struck bell: ratio to the strike note, level, seconds to fade. */
const BELL = [
  [0.5, 0.34, 9.5], [1, 0.3, 7.5], [1.2, 0.2, 5.6], [1.5, 0.11, 4.2], [2, 0.2, 3.6],
  [2.52, 0.08, 2.6], [3.01, 0.09, 2.1], [4.17, 0.05, 1.3], [5.43, 0.03, 0.8],
] as const;

/** Open fifths and a ninth on D: neither major nor minor, so it never tells you how to feel. */
const DRONE = [
  [36.71, 0.16], [73.42, 0.13], [110, 0.075], [146.83, 0.05], [164.81, 0.022], [220, 0.018],
] as const;

/** D pentatonic, two octaves, for rooms and for letters. */
const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880, 987.77];

/**
 * The sound of the house, synthesised as it plays: nothing to download.
 * Works on any BaseAudioContext, so it can also be rendered offline.
 */
export class HouseSound {
  private readonly out: GainNode;
  private readonly dry: GainNode;
  private readonly hall: GainNode;
  private readonly noise: AudioBuffer;
  private rising: { gain: GainNode; stop: () => void } | null = null;

  constructor(private readonly ctx: BaseAudioContext) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    this.out.connect(limiter).connect(ctx.destination);
    this.dry = ctx.createGain();
    this.dry.connect(this.out);
    this.noise = this.makeNoise(2);
    this.hall = ctx.createGain();
    const reverb = ctx.createConvolver();
    reverb.buffer = this.makeHall(5.5);
    this.hall.gain.value = 0.75;
    this.hall.connect(reverb).connect(this.out);
    this.hum();
  }

  /** Fades the whole house in or out. */
  volume(to: number, seconds = 1.6) {
    const now = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setValueAtTime(this.out.gain.value, now);
    this.out.gain.linearRampToValueAtTime(to, now + seconds);
  }

  /** The hammer goes up: a held breath, climbing an octave. */
  raise() {
    if (this.rising) return;
    const { ctx } = this;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 1.5);
    gain.connect(this.dry);
    gain.connect(this.hall);
    const sources: AudioScheduledSourceNode[] = [];
    for (const [from, level] of [[73.42, 0.7], [110.3, 0.4], [146.4, 0.3]] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      g.gain.value = level;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(from * 2, now + 1.8);
      osc.connect(g).connect(gain);
      osc.start(now);
      sources.push(osc);
    }
    const air = this.breath(now, 300, 2600, 1.8);
    air.gain.connect(gain);
    sources.push(air.source);
    this.rising = { gain, stop: () => sources.forEach((s) => s.stop(ctx.currentTime + 0.3)) };
  }

  release() {
    if (!this.rising) return;
    const now = this.ctx.currentTime;
    const { gain, stop } = this.rising;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.07);
    stop();
    this.rising = null;
  }

  /** The hammer falls: wood, weight, then a bell the size of the room. */
  strike(power = 1) {
    const { ctx } = this;
    const now = ctx.currentTime + 0.01;
    const knock = ctx.createBufferSource();
    knock.buffer = this.noise;
    const wood = ctx.createBiquadFilter();
    wood.type = 'bandpass';
    wood.frequency.value = 820;
    wood.Q.value = 2.2;
    this.shape(knock.connect(wood), now, 0.9 * power, 0.002, 0.07);
    knock.start(now, 0.3, 0.2);

    const thump = ctx.createOscillator();
    thump.frequency.setValueAtTime(128, now);
    thump.frequency.exponentialRampToValueAtTime(41, now + 0.16);
    this.shape(thump, now, 0.75 * power, 0.003, 0.7);
    thump.start(now);
    thump.stop(now + 1.2);

    for (const [ratio, level, fade] of BELL) {
      for (const drift of [-0.35, 0.35]) {
        const osc = ctx.createOscillator();
        osc.frequency.value = 146.83 * ratio + drift;
        this.shape(osc, now, level * 0.3 * power, 0.004, fade * (0.6 + 0.4 * power));
        osc.start(now);
        osc.stop(now + fade * 1.4);
      }
    }
  }

  /** A plucked thread: rooms, and the letters of a name. */
  pluck(step: number, level = 0.07) {
    const now = this.ctx.currentTime + 0.005;
    const f = SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length];
    for (const [ratio, gain, fade] of [[1, 1, 1.7], [2.004, 0.34, 1], [3.01, 0.13, 0.5]] as const) {
      const osc = this.ctx.createOscillator();
      osc.frequency.value = f * ratio;
      this.shape(osc, now, level * gain, 0.004, fade);
      osc.start(now);
      osc.stop(now + fade * 1.5);
    }
  }

  /** One day passing under the needle. */
  tick() {
    const now = this.ctx.currentTime;
    const click = this.ctx.createBufferSource();
    click.buffer = this.noise;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 3300;
    band.Q.value = 5;
    this.shape(click.connect(band), now, 0.09, 0.001, 0.022, 0.15);
    click.start(now, Math.random(), 0.06);
  }

  /** Attack and exponential fade, sent to the room and to its echo. */
  private shape(from: AudioNode, at: number, level: number, attack: number, fade: number, echo = 0.55) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + fade);
    from.connect(g);
    g.connect(this.dry);
    const send = this.ctx.createGain();
    send.gain.value = echo;
    g.connect(send).connect(this.hall);
  }

  /** The hum of an empty building: slow beating drones under a thread of air. */
  private hum() {
    const { ctx } = this;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 420;
    const swell = ctx.createOscillator();
    const depth = ctx.createGain();
    swell.frequency.value = 0.045;
    depth.gain.value = 170;
    swell.connect(depth).connect(low.frequency);
    swell.start();
    low.connect(this.dry);
    low.connect(this.hall);
    for (const [f, level] of DRONE) {
      for (const drift of [-0.11, 0.13]) {
        const osc = ctx.createOscillator();
        osc.type = f < 120 ? 'triangle' : 'sine';
        osc.frequency.value = f + drift * (f / 110);
        const g = ctx.createGain();
        g.gain.value = level * 0.2;
        osc.connect(g).connect(low);
        osc.start();
      }
    }
    const air = ctx.createBufferSource();
    air.buffer = this.noise;
    air.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.value = 0.006;
    air.connect(band).connect(g).connect(this.hall);
    air.start();
  }

  private breath(at: number, from: number, to: number, seconds: number) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + seconds);
    const gain = this.ctx.createGain();
    gain.gain.value = 0.28;
    source.connect(band).connect(gain);
    source.start(at);
    return { source, gain };
  }

  private makeNoise(seconds: number) {
    const { sampleRate } = this.ctx;
    const buffer = this.ctx.createBuffer(1, sampleRate * seconds, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** An impulse response for a large stone room: noise that dies away and darkens. */
  private makeHall(seconds: number) {
    const { sampleRate } = this.ctx;
    const buffer = this.ctx.createBuffer(2, sampleRate * seconds, sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        const dull = 0.45 * Math.pow(1 - t, 2) + 0.03;
        smooth += (Math.random() * 2 - 1 - smooth) * dull;
        data[i] = smooth * Math.pow(1 - t, 3.2) * Math.min(1, i / (sampleRate * 0.012));
      }
    }
    return buffer;
  }
}
