/** Optional, locally synthesized ambient chord. No network or autoplay. */
export class Soundscape {
  private ctx?: AudioContext;
  private gain?: GainNode;
  private voices: OscillatorNode[] = [];
  public enabled = false;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.ctx?.suspend();
      else if (this.enabled) void this.ctx?.resume();
    });
  }

  public async toggle(): Promise<boolean> {
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext();
      this.gain = ctx.createGain();
      this.gain.gain.value = 0;
      this.gain.connect(ctx.destination);
      this.voices = [55, 82.41, 110.14, 164.81, 246.94].map((frequency, i) => {
        const tone = ctx.createOscillator();
        const level = ctx.createGain();
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        tone.frequency.value = frequency;
        level.gain.value = 0.09 / (1 + 0.55 * i);
        lfo.frequency.value = 0.036 + i * 0.011;
        depth.gain.value = level.gain.value * 0.77;
        lfo.connect(depth).connect(level.gain);
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = (i % 2 ? -1 : 1) * i * 0.14;
        tone.connect(level).connect(stereo).connect(this.gain!);
        lfo.start();
        tone.start();
        return tone;
      });
    }
    const ctx = this.ctx;
    if (ctx.state === 'suspended') await ctx.resume();
    this.enabled = !this.enabled;
    this.gain!.gain.setTargetAtTime(this.enabled ? 0.62 : 0, ctx.currentTime, this.enabled ? 0.64 : 0.055);
    if (!this.enabled) window.setTimeout(() => {
      if (!this.enabled) void ctx.suspend();
    }, 480);
    return this.enabled;
  }

  public tune(index: number): void {
    if (!this.ctx || !this.enabled) return;
    const pitch = [0, 2, 4, 7, -3, 5, -5][index % 7];
    for (const voice of this.voices) voice.detune.setTargetAtTime(pitch * 100, this.ctx.currentTime, 1.2);
  }
}
