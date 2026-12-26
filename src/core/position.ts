export interface Point {
  x: number;
  y: number;
}

export interface NextPositionInput {
  current: Point;
  target: Point;
  /** 0 = snap to target; (0, 1] = fraction of remaining distance covered per 60Hz frame. */
  smoothing: number;
  /** Seconds since the previous frame. Default 1/60. */
  dt?: number;
}

/** Below this remaining distance (px) the cursor settles onto the target. */
const SETTLE_THRESHOLD = 4.5;

export function nextPosition({ current, target, smoothing, dt = 1 / 60 }: NextPositionInput): Point {
  if (smoothing <= 0 || smoothing >= 1) {
    return { x: target.x, y: target.y };
  }

  const dx = target.x - current.x;
  const dy = target.y - current.y;

  if (Math.hypot(dx, dy) < SETTLE_THRESHOLD) {
    return { x: target.x, y: target.y };
  }

  // Scale by elapsed time so the catch-up speed doesn't depend on refresh rate.
  const fraction = 1 - (1 - smoothing) ** (dt * 60);
  return {
    x: current.x + dx * fraction,
    y: current.y + dy * fraction,
  };
}
