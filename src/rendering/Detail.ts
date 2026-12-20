export type DetailMode = 'auto' | 'high' | 'eco';

/** Slow changes and separate thresholds prevent resolution thrashing.
 * Only foreground frames count. The UI is always drawn at native resolution. */
export class Detail {
  private interval = 0;
  private frames = 0;
  private tier = 0;
  private fastIntervals = 0;
  public mode: DetailMode = 'auto';

  public select(mode: DetailMode): void {
    this.mode = mode;
    this.tier = mode === 'eco' ? 2 : 0;
    this.interval = this.frames = this.fastIntervals = 0;
  }

  public get density(): number { return [1, 0.73, 0.46, 0.32][this.tier]; }

  public ratio(width: number, height: number, deviceRatio: number): number {
    const pixelLimit = this.mode === 'high' ? 8_400_000 : 4_200_000;
    const native = Math.min(deviceRatio, 2, Math.sqrt(pixelLimit / Math.max(1, width * height)));
    return Math.min(this.mode === 'eco' ? 1 : 2, native * [1, 0.84, 0.70, 0.58][this.tier]);
  }

  /** A still image can use the full automatic pixel budget even on a slow GPU.
   * Never downgrade an existing high-resolution display for a photo. */
  public photoRatio(width: number, height: number, current: number): number {
    return Math.max(current, Math.min(2, Math.sqrt(4_200_000 / Math.max(1, width * height))));
  }

  public sample(dt: number): boolean {
    if (this.mode !== 'auto' || dt <= 0) return false;
    // A shader compilation or photo may cost a second on its own. Require
    // repeated slow frames before reducing the quality of the next scene.
    this.interval += Math.min(dt, 1 / 8);
    this.frames++;
    if (this.interval < 1.5) return false;
    const fps = this.frames / this.interval;
    this.frames = this.interval = 0;
    this.fastIntervals = fps > 55 ? this.fastIntervals + 1 : 0;
    const before = this.tier;
    if (fps < 27) this.tier = Math.min(3, this.tier + (fps < 17 ? 2 : 1));
    if (this.fastIntervals >= 5) {
      this.tier = Math.max(0, this.tier - 1);
      this.fastIntervals = 0;
    }
    return this.tier !== before;
  }
}
