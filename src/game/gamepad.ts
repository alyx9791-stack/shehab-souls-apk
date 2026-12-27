import type { PlayerAction } from './types';

export interface GamepadCallbacks {
  onMove: (x: number, y: number) => void;
  onAction: (action: PlayerAction) => void;
  onJumpRelease: () => void;
  onGuardChange: (held: boolean) => void;
  onCrawlChange: (held: boolean) => void;
  onSprintChange: (held: boolean) => void;
  onPause: () => void;
  onMap: () => void;
  isGameplayActive: () => boolean;
}

const STICK_DEADZONE = 0.22;
const TRIGGER_THRESHOLD = 0.45;

function applyDeadzone(val: number, deadzone = STICK_DEADZONE): number {
  const abs = Math.abs(val);
  if (abs <= deadzone) return 0;
  const scaled = (abs - deadzone) / (1 - deadzone);
  return Math.sign(val) * Math.min(1, scaled);
}

function getPrimaryGamepad(): Gamepad | null {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const pads = navigator.getGamepads();
    if (!pads) return null;
    for (let i = 0; i < pads.length; i += 1) {
      const gp = pads[i];
      if (gp && gp.connected) return gp;
    }
  } catch {
    // Some Android WebViews throw on getGamepads() when restricted
  }
  return null;
}

export function isGamepadConnected(): boolean {
  return getPrimaryGamepad() !== null;
}

/**
 * Safely trigger subtle haptic rumble on supported controllers (Xbox, DualSense, Bluetooth Android pads).
 */
export function triggerGamepadRumble(
  durationMs = 80,
  weakMagnitude = 0.25,
  strongMagnitude = 0.4
): void {
  try {
    const gp = getPrimaryGamepad() as (Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: {
            startDelay: number;
            duration: number;
            weakMagnitude: number;
            strongMagnitude: number;
          }
        ) => Promise<string> | void;
      };
    }) | null;
    const actuator = gp?.vibrationActuator;
    if (!actuator || typeof actuator.playEffect !== 'function') return;
    void actuator.playEffect('dual-rumble', {
      startDelay: 0,
      duration: Math.max(15, Math.min(450, Math.round(durationMs))),
      weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
      strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
    });
  } catch {
    // Gracefully ignore unsupported actuators
  }
}

/**
 * Lightweight requestAnimationFrame gamepad poller mapped to standard W3C layout:
 * - Left Stick / D-Pad Left-Right: Move
 * - A (0): Jump
 * - B (1): Dash / Roll
 * - X (2): Primary Attack
 * - Y (3): Heavy Attack
 * - LB (4): Parry / Hold Guard
 * - RB (5): Flask Heal
 * - LT (6): Hold Crawl
 * - RT (7): Hold Sprint
 * - Back/Select (8): Map
 * - Start/Menu (9): Pause
 * - D-Pad Up (12) / RS Click (11): Interact (Enter Door / Talk / Lever)
 * - D-Pad Left (14) / Right (15) / Down (13): Spells 1 / 2 / 3 (Down while airborne also slams via engine)
 */
export function startGamepadPolling(callbacks: GamepadCallbacks): () => void {
  let rafId = 0;
  let stopped = false;

  const prevButtons: boolean[] = [];
  let lastMoveX = 0;
  let lastMoveY = 0;
  let hadMove = false;
  let prevGuard = false;
  let prevCrawl = false;
  let prevSprint = false;
  let prevJump = false;

  const btnDown = (gp: Gamepad, idx: number): boolean => {
    const b = gp.buttons[idx];
    if (!b) return false;
    return b.pressed || b.value >= TRIGGER_THRESHOLD;
  };

  const resetHeld = () => {
    if (hadMove) {
      hadMove = false;
      lastMoveX = 0;
      lastMoveY = 0;
      callbacks.onMove(0, 0);
    }
    if (prevGuard) {
      prevGuard = false;
      callbacks.onGuardChange(false);
    }
    if (prevCrawl) {
      prevCrawl = false;
      callbacks.onCrawlChange(false);
    }
    if (prevSprint) {
      prevSprint = false;
      callbacks.onSprintChange(false);
    }
    if (prevJump) {
      prevJump = false;
      callbacks.onJumpRelease();
    }
  };

  const tick = () => {
    if (stopped) return;
    const gp = getPrimaryGamepad();

    if (!gp) {
      if (hadMove || prevGuard || prevCrawl || prevSprint || prevJump) {
        resetHeld();
      }
      prevButtons.length = 0;
      rafId = window.requestAnimationFrame(tick);
      return;
    }

    const pressed = (idx: number): boolean => btnDown(gp, idx) && !prevButtons[idx];
    const startPressed = pressed(9);
    const selectPressed = pressed(8);

    if (startPressed) {
      callbacks.onPause();
    } else if (selectPressed) {
      callbacks.onMap();
    }

    if (callbacks.isGameplayActive()) {
      // Analog stick movement (never overrides touch/keyboard when idle at zero)
      const mx = applyDeadzone(gp.axes[0] ?? 0);
      const my = applyDeadzone(gp.axes[1] ?? 0);

      if (Math.abs(mx - lastMoveX) > 0.04 || Math.abs(my - lastMoveY) > 0.04) {
        if (mx !== 0 || my !== 0 || hadMove) {
          callbacks.onMove(mx, my);
          hadMove = mx !== 0 || my !== 0;
        }
        lastMoveX = mx;
        lastMoveY = my;
      }

      // Hold actions
      const jumpNow = btnDown(gp, 0);
      if (jumpNow && !prevJump) callbacks.onAction('jump');
      if (!jumpNow && prevJump) callbacks.onJumpRelease();
      prevJump = jumpNow;

      const guardNow = btnDown(gp, 4);
      if (guardNow && !prevGuard) callbacks.onAction('parry');
      if (guardNow !== prevGuard) {
        prevGuard = guardNow;
        callbacks.onGuardChange(guardNow);
      }

      const crawlNow = btnDown(gp, 6);
      if (crawlNow !== prevCrawl) {
        prevCrawl = crawlNow;
        callbacks.onCrawlChange(crawlNow);
      }

      const sprintNow = btnDown(gp, 7);
      if (sprintNow !== prevSprint) {
        prevSprint = sprintNow;
        callbacks.onSprintChange(sprintNow);
      }

      // Tap combat & world actions
      if (pressed(1)) callbacks.onAction('roll');
      if (pressed(2)) callbacks.onAction('attack');
      if (pressed(3)) callbacks.onAction('heavy');
      if (pressed(5)) callbacks.onAction('heal');
      if (pressed(11) || pressed(12)) callbacks.onAction('interact');
      if (pressed(14)) callbacks.onAction('spell_wave');
      if (pressed(15)) callbacks.onAction('spell_burst');
      if (pressed(13)) callbacks.onAction('spell_mend');
      if (pressed(10)) callbacks.onAction('slam');
    } else if (hadMove || prevGuard || prevCrawl || prevSprint || prevJump) {
      resetHeld();
    }

    const len = gp.buttons.length;
    for (let i = 0; i < len; i += 1) {
      prevButtons[i] = btnDown(gp, i);
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    stopped = true;
    window.cancelAnimationFrame(rafId);
    resetHeld();
  };
}
