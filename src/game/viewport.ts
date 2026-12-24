import { OrientationMode } from './types';

type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
  unlock?: () => void;
};

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
};

type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function getActualOrientation(): 'landscape' | 'portrait' {
  if (typeof window === 'undefined') return 'landscape';
  const vv = window.visualViewport;
  const w = vv?.width ?? window.innerWidth;
  const h = vv?.height ?? window.innerHeight;
  return w >= h ? 'landscape' : 'portrait';
}

export async function tryLockOrientation(
  mode: OrientationMode
): Promise<'locked' | 'unlocked' | 'unsupported'> {
  if (typeof window === 'undefined' || !window.screen?.orientation) {
    return 'unsupported';
  }
  const orientation = window.screen.orientation as ScreenOrientationWithLock;
  try {
    if (mode === 'auto') {
      if (typeof orientation.unlock === 'function') {
        orientation.unlock();
        return 'unlocked';
      }
      return 'unsupported';
    }
    if (typeof orientation.lock === 'function') {
      await orientation.lock(mode);
      return 'locked';
    }
  } catch {
    // Expected on iOS Safari, desktop browsers, or sandboxed iframes
    return 'unsupported';
  }
  return 'unsupported';
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  const el = document.documentElement as WebkitElement;
  return Boolean(
    (doc.fullscreenEnabled !== false && typeof el.requestFullscreen === 'function') ||
      typeof el.webkitRequestFullscreen === 'function'
  );
}

export async function toggleFullscreen(
  targetEl?: HTMLElement | null
): Promise<'entered' | 'exited' | 'blocked'> {
  if (typeof document === 'undefined') return 'blocked';
  const doc = document as WebkitDocument;

  if (isFullscreenActive()) {
    try {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
        return 'exited';
      }
      if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
        return 'exited';
      }
    } catch {
      return 'blocked';
    }
  }

  const el = (targetEl ?? document.documentElement) as WebkitElement;
  try {
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen();
      return isFullscreenActive() ? 'entered' : 'blocked';
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen();
      return 'entered';
    }
  } catch {
    return 'blocked';
  }
  return 'blocked';
}

export function subscribeFullscreenChange(cb: (active: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => cb(isFullscreenActive());
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}
