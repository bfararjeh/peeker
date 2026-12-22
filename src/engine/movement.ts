import { SwingPool, SwingType } from '../types';

/**
 * Authentic Valorant Ground Movement Constants
 * - Rifle run speed: 5.4 m/s (Vandal/Phantom/Guardian/Sheriff equipped)
 * - Fast acceleration: reaches 5.4 m/s in ~0.14s (~38 m/s^2)
 * - Crisp Valorant deceleration / counter-strafe stop: stops in ~0.095s (~58 m/s^2)
 * - Deadzone speed: <= 1.35 m/s (25% of run speed)
 */
export const VALORANT_RUN_SPEED = 5.4;
export const VALORANT_ACCEL = 39.0;
export const VALORANT_COUNTER_STRAFE_DECEL = 60.0;
export const VALORANT_CROUCH_SPEED = 2.1;

export interface MovementSegment {
  /** Target offset along the peek axis (0 = corner edge; negative = behind cover; positive = exposed) */
  targetOffset: number;
  /** Desired speed along this segment (m/s) */
  speed: number;
  /** Duration to hold position once stopped at targetOffset (seconds) */
  holdSeconds: number;
  /** Whether agent crouches during hold */
  crouchOnHold: boolean;
}

export interface EnemyMotionState {
  /** Position along peek axis (meters). < 0 is behind cover, 0 is exact corner plane, > 0 is exposed. */
  offset: number;
  /** Current signed velocity along peek axis (m/s) */
  velocity: number;
  /** Current crouch ratio 0 (standing) .. 1 (crouched) */
  crouch: number;
  /** Whether the agent has cleared cover and is swinging/holding */
  active: boolean;
  /** Current segment index */
  segmentIndex: number;
  /** Hold timer on current segment */
  holdTimer: number;
  /** Whether currently stopped on current segment */
  holding: boolean;
  /** Accumulated stride distance for footstep & leg animation */
  strideDistance: number;
  /** Swing type for reporting */
  swingType: SwingType;
}

export function pickSwingType(pool: SwingPool): SwingType {
  const r = Math.random();
  switch (pool) {
    case 'wide':
      return 'wide';
    case 'short':
      return 'short';
    case 'wide-short':
      return r < 0.5 ? 'wide' : 'short';
    case 'all-jiggle':
      if (r < 0.4) return 'wide';
      if (r < 0.8) return 'short';
      return r < 0.92 ? 'jiggle-wide' : 'jiggle-short';
  }
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Generates an authentic Valorant peek trajectory along the corner's peek axis.
 * offset = 0 represents the exact corner plane where the center of the agent clears the wall.
 * Because agent torso half-width is ~0.24m, their shoulder first peeks out around offset = -0.22m.
 * Starting at -2.1m gives them >1.5m of runway so they hit full 5.4 m/s BEFORE clearing the wall!
 */
export function buildPeekPlan(
  swingType: SwingType,
  maxWideDistance: number
): { startOffset: number; segments: MovementSegment[] } {
  const startOffset = -randRange(1.9, 2.5);
  const clampedMaxWide = Math.max(2.1, Math.min(maxWideDistance, 3.6));

  if (swingType === 'wide') {
    const wideTarget = randRange(Math.min(2.1, clampedMaxWide * 0.72), clampedMaxWide);
    const shouldCrouch = Math.random() < 0.25;
    // After stopping wide, if player hasn't killed them yet, they do realistic Valorant A-D micro-strafes!
    const followStrafeDir = Math.random() < 0.5 ? -1 : 1;
    const strafeTarget = Math.max(
      0.8,
      Math.min(clampedMaxWide, wideTarget + followStrafeDir * randRange(0.7, 1.25))
    );
    return {
      startOffset,
      segments: [
        {
          targetOffset: wideTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.55, 0.95),
          crouchOnHold: shouldCrouch,
        },
        {
          targetOffset: strafeTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.5, 0.85),
          crouchOnHold: false,
        },
        {
          targetOffset: wideTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: 99,
          crouchOnHold: false,
        },
      ],
    };
  }

  if (swingType === 'short') {
    // Tight / narrow Valorant clear: steps just past the corner (0.48m to 0.92m) and counter-strafes dead!
    const shortTarget = randRange(0.48, 0.92);
    const followTarget = Math.min(clampedMaxWide, shortTarget + randRange(0.9, 1.5));
    return {
      startOffset,
      segments: [
        {
          targetOffset: shortTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.65, 1.1),
          crouchOnHold: Math.random() < 0.15,
        },
        {
          targetOffset: followTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.55, 0.9),
          crouchOnHold: false,
        },
        {
          targetOffset: shortTarget + 0.3,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: 99,
          crouchOnHold: false,
        },
      ],
    };
  }

  // Jiggle-peek (shoulder bait) then commit!
  const baitExposure = randRange(0.12, 0.28); // Just shoulder/edge of head clears corner
  const retreatOffset = -randRange(0.9, 1.35);
  const commitTarget =
    swingType === 'jiggle-wide'
      ? randRange(Math.min(2.2, clampedMaxWide * 0.75), clampedMaxWide)
      : randRange(0.55, 0.95);

  return {
    startOffset,
    segments: [
      {
        targetOffset: baitExposure,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: 0.02, // Instant counter-strafe back behind cover
        crouchOnHold: false,
      },
      {
        targetOffset: retreatOffset,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.18, 0.42),
        crouchOnHold: false,
      },
      {
        targetOffset: commitTarget,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.7, 1.15),
        crouchOnHold: swingType === 'jiggle-wide' && Math.random() < 0.25,
      },
      {
        targetOffset: Math.max(0.6, commitTarget - 0.85),
        speed: VALORANT_RUN_SPEED,
        holdSeconds: 99,
        crouchOnHold: false,
      },
    ],
  };
}

export class EnemyMovementController {
  public state: EnemyMotionState;
  private segments: MovementSegment[] = [];
  private onFootstep?: () => void;
  private lastStepDistance = 0;

  constructor(onFootstep?: () => void) {
    this.onFootstep = onFootstep;
    this.state = {
      offset: -2.2,
      velocity: 0,
      crouch: 0,
      active: false,
      segmentIndex: 0,
      holdTimer: 0,
      holding: false,
      strideDistance: 0,
      swingType: 'wide',
    };
  }

  public reset(swingType: SwingType, maxWideDistance: number): void {
    const plan = buildPeekPlan(swingType, maxWideDistance);
    this.segments = plan.segments;
    this.lastStepDistance = 0;
    this.state = {
      offset: plan.startOffset,
      velocity: 0,
      crouch: 0,
      active: false,
      segmentIndex: 0,
      holdTimer: 0,
      holding: false,
      strideDistance: 0,
      swingType,
    };
  }

  public startSwing(): void {
    this.state.active = true;
  }

  public update(dt: number): void {
    if (!this.state.active || this.segments.length === 0) return;

    const seg = this.segments[Math.min(this.state.segmentIndex, this.segments.length - 1)];

    // Smooth crouch interpolation (Valorant crouch transition ~0.12s)
    const targetCrouch = this.state.holding && seg.crouchOnHold ? 1 : 0;
    const crouchRate = 8.5;
    if (this.state.crouch < targetCrouch) {
      this.state.crouch = Math.min(targetCrouch, this.state.crouch + crouchRate * dt);
    } else if (this.state.crouch > targetCrouch) {
      this.state.crouch = Math.max(targetCrouch, this.state.crouch - crouchRate * dt);
    }

    if (this.state.holding) {
      // Crisp counter-strafe deceleration to exact zero
      if (Math.abs(this.state.velocity) > 0.001) {
        const sign = Math.sign(this.state.velocity);
        const nextVel = this.state.velocity - sign * VALORANT_COUNTER_STRAFE_DECEL * dt;
        if (Math.sign(nextVel) !== sign || Math.abs(nextVel) < 0.08) {
          this.state.velocity = 0;
        } else {
          this.state.velocity = nextVel;
          this.state.offset += this.state.velocity * dt;
        }
      }

      this.state.holdTimer += dt;
      if (this.state.holdTimer >= seg.holdSeconds) {
        if (this.state.segmentIndex < this.segments.length - 1) {
          this.state.segmentIndex++;
          this.state.holding = false;
          this.state.holdTimer = 0;
        }
      }
      return;
    }

    const diff = seg.targetOffset - this.state.offset;
    const dir = Math.sign(diff);
    const dist = Math.abs(diff);

    // Compute stopping distance under Valorant counter-strafe deceleration: v^2 / (2 * a)
    const currentSpeed = Math.abs(this.state.velocity);
    const stoppingDist = (currentSpeed * currentSpeed) / (2 * VALORANT_COUNTER_STRAFE_DECEL);

    if (dist <= Math.max(0.02, stoppingDist)) {
      // Initiate counter-strafe stop right on target!
      this.state.holding = true;
      this.state.holdTimer = 0;
      // Apply one frame of deceleration
      const sign = Math.sign(this.state.velocity);
      const nextVel = this.state.velocity - sign * VALORANT_COUNTER_STRAFE_DECEL * dt;
      if (Math.sign(nextVel) !== sign || Math.abs(nextVel) < 0.1) {
        this.state.velocity = 0;
        this.state.offset = seg.targetOffset;
      } else {
        this.state.velocity = nextVel;
        this.state.offset += this.state.velocity * dt;
      }
    } else {
      // Accelerate sharply toward target speed in `dir`
      const maxSpeed = this.state.crouch > 0.3 ? VALORANT_CROUCH_SPEED : seg.speed;
      const desiredVel = dir * maxSpeed;
      const velDiff = desiredVel - this.state.velocity;
      // Counter-strafing (reversing direction) uses higher decel rate
      const reversing = Math.sign(this.state.velocity) !== 0 && Math.sign(this.state.velocity) !== dir;
      const accel = reversing ? VALORANT_COUNTER_STRAFE_DECEL : VALORANT_ACCEL;
      const maxStep = accel * dt;

      if (Math.abs(velDiff) <= maxStep) {
        this.state.velocity = desiredVel;
      } else {
        this.state.velocity += Math.sign(velDiff) * maxStep;
      }

      const prevOffset = this.state.offset;
      this.state.offset += this.state.velocity * dt;

      // Prevent overshooting target in a single frame
      if ((dir > 0 && this.state.offset > seg.targetOffset) || (dir < 0 && this.state.offset < seg.targetOffset)) {
        this.state.offset = seg.targetOffset;
        this.state.holding = true;
        this.state.holdTimer = 0;
      }

      const moved = Math.abs(this.state.offset - prevOffset);
      this.state.strideDistance += moved;

      // Valorant footstep cadence ~1.65m per step while running at 5.4m/s (~3.2 steps/sec)
      if (this.state.strideDistance - this.lastStepDistance >= 1.65 && Math.abs(this.state.velocity) > 3.2) {
        this.lastStepDistance = this.state.strideDistance;
        this.onFootstep?.();
      }
    }
  }
}
