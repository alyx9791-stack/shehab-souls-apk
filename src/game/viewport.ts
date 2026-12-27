type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'landscape-secondary' | 'portrait') => Promise<void>;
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

type CapacitorWindow = Window & {
  Capacitor?: {
    Plugins?: {
      ScreenOrientation?: {
        lock?: (options: { orientation: string }) => Promise<void>;
      };
      StatusBar?: {
        hide?: () => Promise<void>;
        setOverlaysWebView?: (options: { overlay: boolean }) => Promise<void>;
      };
    };
  };
};

export async function hideSystemBars(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const statusBar = (window as CapacitorWindow).Capacitor?.Plugins?.StatusBar;
    if (statusBar) {
      if (typeof statusBar.setOverlaysWebView === 'function') {
        await statusBar.setOverlaysWebView({ overlay: true });
      }
      if (typeof statusBar.hide === 'function') {
        await statusBar.hide();
      }
    }
  } catch {
    // Ignore when running on desktop browsers or without StatusBar plugin
  }
}

export function getActualOrientation(): 'landscape' | 'portrait' {
  if (typeof window === 'undefined') return 'landscape';
  const vv = window.visualViewport;
  const w = vv?.width ?? window.innerWidth;
  const h = vv?.height ?? window.innerHeight;
  return w >= h ? 'landscape' : 'portrait';
}

export async function tryLockLandscape(): Promise<'locked' | 'unsupported'> {
  if (typeof window === 'undefined') return 'unsupported';
  void hideSystemBars();

  try {
    const capPlugin = (window as CapacitorWindow).Capacitor?.Plugins?.ScreenOrientation;
    if (capPlugin && typeof capPlugin.lock === 'function') {
      await capPlugin.lock({ orientation: 'landscape' });
      return 'locked';
    }
  } catch {
    // Fall through to Web Screen Orientation API
  }

  try {
    const orientation = window.screen?.orientation as ScreenOrientationWithLock | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      return 'locked';
    }
  } catch {
    // Expected on desktop browsers, iOS Safari, or sandboxed iframes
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

  const el = (document.documentElement ?? targetEl) as WebkitElement;
  try {
    void hideSystemBars();
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen();
      void tryLockLandscape();
      return isFullscreenActive() ? 'entered' : 'blocked';
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen();
      void tryLockLandscape();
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
