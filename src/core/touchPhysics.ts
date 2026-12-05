export interface VelocitySample {
  x: number;
  y: number;
  t: number;
}

export interface MomentumStepResult {
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  stopped: boolean;
}

export type SwipeDirection = 'left' | 'right' | 'up' | 'down' | null;

const FRICTION_PER_FRAME = 0.94;
const STOP_THRESHOLD = 0.18;

export function computeReleaseVelocity(samples: VelocitySample[]): { vx: number; vy: number } {
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const latest = samples[samples.length - 1];
  // Look back ~80ms for smooth gesture velocity
  let anchor = samples[0];
  for (let i = samples.length - 2; i >= 0; i--) {
    if (latest.t - samples[i].t >= 40) {
      anchor = samples[i];
      break;
    }
    anchor = samples[i];
  }
  const dt = Math.max(8, latest.t - anchor.t);
  // Convert px/ms into px per 16.6ms frame, inverted for scroll direction
  const scale = 16.67 / dt;
  const vx = Math.max(-45, Math.min(45, -(latest.x - anchor.x) * scale));
  const vy = Math.max(-45, Math.min(45, -(latest.y - anchor.y) * scale));
  return { vx, vy };
}

export function stepMomentumDecay(
  vx: number,
  vy: number,
  dtMs = 16.67
): MomentumStepResult {
  const factor = Math.pow(FRICTION_PER_FRAME, dtMs / 16.67);
  const nextVx = vx * factor;
  const nextVy = vy * factor;
  const stopped =
    Math.abs(nextVx) < STOP_THRESHOLD && Math.abs(nextVy) < STOP_THRESHOLD;

  return {
    dx: stopped ? 0 : nextVx,
    dy: stopped ? 0 : nextVy,
    vx: stopped ? 0 : nextVx,
    vy: stopped ? 0 : nextVy,
    stopped,
  };
}

export function detectSwipeDirection(
  dx: number,
  dy: number,
  threshold = 42
): SwipeDirection {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < threshold && absY < threshold) return null;
  if (absX > absY * 1.25) {
    return dx > 0 ? 'right' : 'left';
  }
  if (absY > absX * 1.25) {
    return dy > 0 ? 'down' : 'up';
  }
  return null;
}
