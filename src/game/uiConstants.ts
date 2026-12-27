import type { CSSProperties } from 'react';

export const APP_VERSION = '1.0.4';

/**
 * Shared physical upper-left safe-zone anchor for EVERY in-world interact prompt
 * (side doors, elevated center doors, boss gates, locked gates, levers, NPCs, pickups).
 *
 * Always positioned in physical upper-left coordinates above the virtual joystick
 * and below the top utility/vitals bar (and clear of the centered story tracker
 * and right-side combat button cluster) in both normal and fullscreen sensorLandscape.
 */
export function getInteractAnchorStyle(
  hudCompact: boolean,
  hasTopTracker = false,
  baseOpacity = 0.96
): CSSProperties {
  const topExpr = hasTopTracker
    ? hudCompact
      ? 'clamp(88px, 26dvh, 126px)'
      : 'clamp(96px, 27dvh, 138px)'
    : hudCompact
      ? 'clamp(68px, 21dvh, 108px)'
      : 'clamp(76px, 23dvh, 118px)';

  return {
    left: 'max(14px, env(safe-area-inset-left))',
    top: topExpr,
    opacity: Math.max(0.9, Math.min(1, baseOpacity)),
  };
}
