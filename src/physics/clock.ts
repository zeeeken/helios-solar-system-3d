/**
 * Foreground-accurate frame clock for FPS measurement and simulation time stepping.
 * - Uses actual foreground frame intervals (no 50ms clamp that distorts low-FPS readings or real-time speed).
 * - Handles hidden-tab / OS sleep recovery separately so returning to foreground never causes a time jump.
 */
export interface FrameTickResult {
  /** Real foreground elapsed seconds for this frame (0 on recovery/background frames) */
  foregroundDtSec: number;
  /** Visual/camera damping delta seconds (clamped for smooth animation) */
  visualDtSec: number;
  /** Simulation delta in Julian Days (respects isPlaying, daysPerSec, timeDirection) */
  simDeltaDays: number;
  /** Smoothed real foreground FPS */
  fps: number;
  /** Whether this frame was a background recovery frame (simulation skipped) */
  recoveredFromBackground: boolean;
}

export class SimulationClock {
  private lastTimestampMs: number | null = null;
  private smoothFrameDtSec = 1 / 60;
  private hasFpsSample = false;
  private hidden = false;
  private pendingRecovery = false;
  /** Gap above which an un-notified pause (e.g. OS sleep/debugger) is treated as background recovery */
  private readonly backgroundGapThresholdSec: number;

  constructor(backgroundGapThresholdSec = 1.5) {
    this.backgroundGapThresholdSec = backgroundGapThresholdSec;
  }

  public setDocumentHidden(isHidden: boolean): void {
    if (isHidden) {
      this.hidden = true;
      this.pendingRecovery = true;
    } else {
      this.hidden = false;
      this.pendingRecovery = true;
    }
  }

  public reset(nowMs?: number): void {
    this.lastTimestampMs = nowMs ?? null;
    this.pendingRecovery = false;
  }

  public tick(
    nowMs: number,
    isPlaying: boolean,
    daysPerSec: number,
    timeDirection: 1 | -1
  ): FrameTickResult {
    if (this.hidden) {
      this.lastTimestampMs = nowMs;
      this.pendingRecovery = true;
      return {
        foregroundDtSec: 0,
        visualDtSec: 0,
        simDeltaDays: 0,
        fps: 1 / this.smoothFrameDtSec,
        recoveredFromBackground: true,
      };
    }

    if (this.lastTimestampMs === null) {
      this.lastTimestampMs = nowMs;
      return {
        foregroundDtSec: 0,
        visualDtSec: 0.016,
        simDeltaDays: 0,
        fps: 1 / this.smoothFrameDtSec,
        recoveredFromBackground: false,
      };
    }

    const rawDtSec = Math.max(0, (nowMs - this.lastTimestampMs) / 1000);
    this.lastTimestampMs = nowMs;

    // Tab resume or long OS suspend gap: skip advancing physics & avoid skewing FPS
    if (this.pendingRecovery || rawDtSec > this.backgroundGapThresholdSec) {
      this.pendingRecovery = false;
      return {
        foregroundDtSec: 0,
        visualDtSec: 0.016,
        simDeltaDays: 0,
        fps: 1 / this.smoothFrameDtSec,
        recoveredFromBackground: true,
      };
    }

    if (rawDtSec > 0.0001) {
      // Average frame time (not 1/dt) for an unbiased FPS readout at both 10 FPS and 240 FPS
      if (!this.hasFpsSample) {
        this.smoothFrameDtSec = rawDtSec;
        this.hasFpsSample = true;
      } else {
        this.smoothFrameDtSec = this.smoothFrameDtSec * 0.82 + rawDtSec * 0.18;
      }
    }

    const simDeltaDays = isPlaying ? rawDtSec * daysPerSec * timeDirection : 0;
    const visualDtSec = Math.min(rawDtSec, 0.1);

    return {
      foregroundDtSec: rawDtSec,
      visualDtSec,
      simDeltaDays,
      fps: 1 / Math.max(this.smoothFrameDtSec, 1e-4),
      recoveredFromBackground: false,
    };
  }
}
