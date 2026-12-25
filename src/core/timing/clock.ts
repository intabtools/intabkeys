/** Injectable monotonic clock abstraction so core timing stays deterministic and DOM-free. */
export interface MonotonicClock {
  now(): number;
}

export class SessionTimer {
  private readonly clock: MonotonicClock;
  private startedAt: number | null = null;
  private pausedAt: number | null = null;
  private frozenElapsedMs: number | null = null;
  private accumulatedPausedMs = 0;
  private pausedEver = false;

  constructor(clock: MonotonicClock) {
    this.clock = clock;
  }

  start(): void {
    if (this.startedAt !== null) return;
    this.startedAt = this.clock.now();
    this.pausedAt = null;
    this.frozenElapsedMs = null;
    this.accumulatedPausedMs = 0;
    this.pausedEver = false;
  }

  pause(atTimestamp?: number): boolean {
    if (this.startedAt === null || this.pausedAt !== null || this.frozenElapsedMs !== null) {
      return false;
    }
    const candidate = atTimestamp ?? this.clock.now();
    this.pausedAt = Math.max(this.startedAt, Math.min(candidate, this.clock.now()));
    this.pausedEver = true;
    return true;
  }

  resume(): boolean {
    if (this.startedAt === null || this.pausedAt === null || this.frozenElapsedMs !== null) {
      return false;
    }
    const now = this.clock.now();
    const delta = Math.max(0, now - this.pausedAt);
    this.accumulatedPausedMs += delta;
    this.pausedAt = null;
    return true;
  }

  stop(limitMs: number | null = null): number {
    if (this.frozenElapsedMs !== null) {
      return this.frozenElapsedMs;
    }
    const elapsed = this.getActiveElapsedMs(limitMs);
    this.frozenElapsedMs = elapsed;
    this.pausedAt = null;
    return elapsed;
  }

  reset(): void {
    this.startedAt = null;
    this.pausedAt = null;
    this.frozenElapsedMs = null;
    this.accumulatedPausedMs = 0;
    this.pausedEver = false;
  }

  get isStarted(): boolean {
    return this.startedAt !== null;
  }

  get isPaused(): boolean {
    return this.pausedAt !== null;
  }

  get wasPaused(): boolean {
    return this.pausedEver;
  }

  get pausedDurationMs(): number {
    if (this.pausedAt === null) {
      return this.accumulatedPausedMs;
    }
    return this.accumulatedPausedMs + Math.max(0, this.clock.now() - this.pausedAt);
  }

  getActiveElapsedMs(limitMs: number | null = null): number {
    if (this.frozenElapsedMs !== null) {
      return this.frozenElapsedMs;
    }
    if (this.startedAt === null) {
      return 0;
    }
    const effectiveNow = this.pausedAt ?? this.clock.now();
    const raw = Math.max(0, effectiveNow - this.startedAt - this.accumulatedPausedMs);
    if (limitMs !== null && raw > limitMs) {
      return limitMs;
    }
    return raw;
  }
}
