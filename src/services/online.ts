import { SaveData } from '../game/types';

/**
 * Lightweight, offline-first asynchronous online service for Shehab Souls.
 * Supports either a simple REST API or Supabase PostgREST directly via fetch,
 * with zero extra npm dependencies and full Capacitor Android compatibility.
 *
 * When VITE_ONLINE_API_URL is unset, all remote calls are gracefully disabled
 * and the game stays 100% playable offline with local persistence.
 */

export type OnlineConnectionStatus = 'online' | 'offline' | 'syncing';
export type LeaderboardMetric = 'fastest_time' | 'fewest_deaths';
export type OnlineProvider = 'rest' | 'supabase';

export interface OnlineProfile {
  playerId: string;
  displayName: string;
  linkedAccountHint?: string;
}

export interface LeaderboardEntry {
  playerId: string;
  displayName: string;
  clearTimeSec: number;
  deaths: number;
  bossesSlain: number;
  ngPlusCycle: number;
  level: number;
  updatedAt: string;
}

export interface CloudSaveEnvelope {
  playerId: string;
  displayName: string;
  updatedAt: string;
  version: number;
  saveData: SaveData;
}

export interface ZoneMessage {
  id: string;
  roomId: string;
  playerId: string;
  displayName: string;
  text: string;
  praises: number;
  createdAt: string;
}

export interface GhostSample {
  x: number;
  y: number;
  facing: 1 | -1;
  t: number;
}

export interface GhostRun {
  id: string;
  roomId: string;
  playerId: string;
  displayName: string;
  durationSec: number;
  samples: GhostSample[];
  createdAt: string;
}

type PendingAction =
  | {
      id: string;
      kind: 'leaderboard_submit';
      dedupeKey: string;
      payload: LeaderboardEntry;
      attempts: number;
      createdAt: number;
    }
  | {
      id: string;
      kind: 'cloud_save';
      dedupeKey: string;
      payload: CloudSaveEnvelope;
      attempts: number;
      createdAt: number;
    }
  | {
      id: string;
      kind: 'zone_message_post';
      dedupeKey: string;
      payload: Omit<ZoneMessage, 'id' | 'praises' | 'createdAt'>;
      attempts: number;
      createdAt: number;
    }
  | {
      id: string;
      kind: 'ghost_upload';
      dedupeKey: string;
      payload: Omit<GhostRun, 'id' | 'createdAt'>;
      attempts: number;
      createdAt: number;
    };

interface OnlineStore {
  profile: OnlineProfile;
  queue: PendingAction[];
  leaderboardCache: {
    fastest_time: LeaderboardEntry[];
    fewest_deaths: LeaderboardEntry[];
    fetchedAt: string | null;
  };
  messagesCache: Record<string, ZoneMessage[]>;
  ghostsCache: Record<string, GhostRun[]>;
  lastCloudSyncAt: string | null;
}

export interface OnlineStateSnapshot {
  status: OnlineConnectionStatus;
  configured: boolean;
  provider: OnlineProvider;
  profile: OnlineProfile;
  pendingCount: number;
  lastSyncAt: string | null;
  lastCloudSyncAt: string | null;
  lastError: string | null;
  leaderboardFetchedAt: string | null;
}

const ONLINE_STORAGE_KEY = 'shehab_souls_online_v1';
const REQUEST_TIMEOUT_MS = 9000;
const MAX_RETRY_ATTEMPTS = 3;
const MAX_QUEUE_SIZE = 40;
const MAX_MESSAGE_LENGTH = 80;
const MAX_NAME_LENGTH = 24;
const MAX_GHOST_SAMPLES = 60;
const DEBOUNCE_WINDOW_MS = 2500;

function readEnv(key: string): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, unknown> }).env;
    const val = env?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

function getConfig(): {
  apiUrl: string;
  apiKey: string;
  provider: OnlineProvider;
  configured: boolean;
} {
  const rawUrl = readEnv('VITE_ONLINE_API_URL').replace(/\/+$/, '');
  const apiKey = readEnv('VITE_ONLINE_API_KEY');
  const rawProvider = readEnv('VITE_ONLINE_PROVIDER').toLowerCase();

  let provider: OnlineProvider = 'rest';
  if (rawProvider === 'supabase') {
    provider = 'supabase';
  } else if (rawProvider === 'rest') {
    provider = 'rest';
  } else if (rawUrl.includes('supabase.co') || rawUrl.includes('/rest/v1')) {
    provider = 'supabase';
  }

  return {
    apiUrl: rawUrl,
    apiKey,
    provider,
    configured: /^https?:\/\//i.test(rawUrl),
  };
}

function generateAnonymousId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `ashen_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    }
  } catch {
    // Fallback below
  }
  const partA = Math.random().toString(36).slice(2, 8);
  const partB = Date.now().toString(36).slice(-6);
  return `ashen_${partA}${partB}`;
}

export function sanitizeDisplayName(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}\s._-]/gu, '').trim().slice(0, MAX_NAME_LENGTH);
  return cleaned || 'Ashen Pilgrim';
}

export function sanitizeZoneMessage(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim().slice(0, MAX_MESSAGE_LENGTH);
}

export function sanitizePlayerId(id: string): string | null {
  const cleaned = id.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return cleaned.length >= 6 ? cleaned : null;
}

function createDefaultStore(): OnlineStore {
  return {
    profile: {
      playerId: generateAnonymousId(),
      displayName: 'Ashen Pilgrim',
    },
    queue: [],
    leaderboardCache: {
      fastest_time: [],
      fewest_deaths: [],
      fetchedAt: null,
    },
    messagesCache: {},
    ghostsCache: {},
    lastCloudSyncAt: null,
  };
}

function loadStore(): OnlineStore {
  const fallback = createDefaultStore();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(ONLINE_STORAGE_KEY);
    if (!raw) {
      persistStore(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<OnlineStore>;
    const validId = parsed.profile?.playerId ? sanitizePlayerId(parsed.profile.playerId) : null;
    const profile: OnlineProfile = {
      playerId: validId ?? fallback.profile.playerId,
      displayName: sanitizeDisplayName(parsed.profile?.displayName ?? 'Ashen Pilgrim'),
      linkedAccountHint:
        typeof parsed.profile?.linkedAccountHint === 'string'
          ? parsed.profile.linkedAccountHint.slice(0, 64)
          : undefined,
    };

    const queue = Array.isArray(parsed.queue)
      ? parsed.queue.filter(
          (item): item is PendingAction =>
            Boolean(item && typeof item === 'object' && 'id' in item && 'kind' in item && 'dedupeKey' in item)
        )
      : [];

    return {
      profile,
      queue: queue.slice(-MAX_QUEUE_SIZE),
      leaderboardCache: {
        fastest_time: Array.isArray(parsed.leaderboardCache?.fastest_time)
          ? parsed.leaderboardCache.fastest_time.slice(0, 50)
          : [],
        fewest_deaths: Array.isArray(parsed.leaderboardCache?.fewest_deaths)
          ? parsed.leaderboardCache.fewest_deaths.slice(0, 50)
          : [],
        fetchedAt:
          typeof parsed.leaderboardCache?.fetchedAt === 'string' ? parsed.leaderboardCache.fetchedAt : null,
      },
      messagesCache:
        parsed.messagesCache && typeof parsed.messagesCache === 'object' ? parsed.messagesCache : {},
      ghostsCache:
        parsed.ghostsCache && typeof parsed.ghostsCache === 'object' ? parsed.ghostsCache : {},
      lastCloudSyncAt: typeof parsed.lastCloudSyncAt === 'string' ? parsed.lastCloudSyncAt : null,
    };
  } catch {
    return fallback;
  }
}

function persistStore(store: OnlineStore): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ONLINE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function normalizeErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'AbortError') return 'Request timed out';
    return err.message.slice(0, 110);
  }
  return 'Network unavailable';
}

class OnlineService {
  private store: OnlineStore;
  private status: OnlineConnectionStatus;
  private lastSyncAt: string | null = null;
  private lastError: string | null = null;
  private listeners = new Set<(snap: OnlineStateSnapshot) => void>();
  private inFlight = new Set<string>();
  private lastActionTime = new Map<string, number>();
  private flushing = false;
  private initialized = false;

  constructor() {
    this.store = loadStore();
    const cfg = getConfig();
    this.status = cfg.configured && isBrowserOnline() ? 'online' : 'offline';
    this.lastSyncAt = this.store.lastCloudSyncAt;
  }

  public init(): () => void {
    if (this.initialized || typeof window === 'undefined') {
      return () => {};
    }
    this.initialized = true;

    const handleOnline = () => {
      const cfg = getConfig();
      if (cfg.configured) {
        this.lastError = null;
        this.setStatus('online');
        void this.flushQueue();
      }
    };

    const handleOffline = () => {
      this.setStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (getConfig().configured && isBrowserOnline() && this.store.queue.length > 0) {
      void this.flushQueue();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      this.initialized = false;
    };
  }

  public getSnapshot(): OnlineStateSnapshot {
    const cfg = getConfig();
    return {
      status: this.status,
      configured: cfg.configured,
      provider: cfg.provider,
      profile: { ...this.store.profile },
      pendingCount: this.store.queue.length,
      lastSyncAt: this.lastSyncAt,
      lastCloudSyncAt: this.store.lastCloudSyncAt,
      lastError: this.lastError,
      leaderboardFetchedAt: this.store.leaderboardCache.fetchedAt,
    };
  }

  public subscribe(listener: (snap: OnlineStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Guard subscriber errors so UI never breaks
      }
    }
  }

  private setStatus(next: OnlineConnectionStatus): void {
    this.status = next;
    this.emit();
  }

  public clearError(): void {
    this.lastError = null;
    this.emit();
  }

  public getProfile(): OnlineProfile {
    return { ...this.store.profile };
  }

  public setDisplayName(name: string): OnlineProfile {
    this.store.profile.displayName = sanitizeDisplayName(name);
    persistStore(this.store);
    this.emit();
    return { ...this.store.profile };
  }

  public restorePlayerId(rawId: string): { ok: boolean; error?: string; profile?: OnlineProfile } {
    const clean = sanitizePlayerId(rawId);
    if (!clean) {
      return { ok: false, error: 'ID must be at least 6 letters or numbers.' };
    }
    this.store.profile.playerId = clean;
    persistStore(this.store);
    this.emit();
    return { ok: true, profile: { ...this.store.profile } };
  }

  public resetAnonymousId(): OnlineProfile {
    this.store.profile.playerId = generateAnonymousId();
    this.store.profile.linkedAccountHint = undefined;
    persistStore(this.store);
    this.emit();
    return { ...this.store.profile };
  }

  public async copyPlayerId(): Promise<boolean> {
    const text = this.store.profile.playerId;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(el);
      return copied;
    } catch {
      return false;
    }
  }

  public getCachedLeaderboard(metric: LeaderboardMetric): LeaderboardEntry[] {
    return [...this.store.leaderboardCache[metric]];
  }

  public getCachedMessages(roomId: string): ZoneMessage[] {
    return [...(this.store.messagesCache[roomId] ?? [])];
  }

  public getCachedGhosts(roomId: string): GhostRun[] {
    return [...(this.store.ghostsCache[roomId] ?? [])];
  }

  /**
   * Builds a safe leaderboard entry from the local SaveData snapshot.
   */
  public buildEntryFromSave(save: SaveData): LeaderboardEntry {
    return {
      playerId: this.store.profile.playerId,
      displayName: this.store.profile.displayName,
      clearTimeSec: Math.max(1, Math.round(save.playTimeSec)),
      deaths: Math.max(0, Math.floor(save.totalDeaths)),
      bossesSlain: save.defeatedBosses.length,
      ngPlusCycle: Math.max(0, Math.floor(save.ngPlusCycle ?? 0)),
      level: Math.max(1, Math.floor(save.level ?? 1)),
      updatedAt: new Date().toISOString(),
    };
  }

  private buildHeaders(extra?: Record<string, string>): Record<string, string> {
    const cfg = getConfig();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...extra,
    };
    if (cfg.apiKey) {
      if (cfg.provider === 'supabase') {
        headers.apikey = cfg.apiKey;
        headers.Authorization = `Bearer ${cfg.apiKey}`;
      } else {
        headers['x-api-key'] = cfg.apiKey;
      }
    }
    return headers;
  }

  private endpoint(path: string): string {
    const cfg = getConfig();
    if (cfg.provider === 'supabase' && !cfg.apiUrl.includes('/rest/v1')) {
      return `${cfg.apiUrl}/rest/v1${path}`;
    }
    return `${cfg.apiUrl}${path}`;
  }

  private async fetchWithRetry(
    url: string,
    init: RequestInit,
    attempts = MAX_RETRY_ATTEMPTS
  ): Promise<Response> {
    let lastErr: unknown = new Error('Request failed');
    for (let i = 0; i < attempts; i++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const res = await fetch(url, { ...init, signal: controller.signal });
        window.clearTimeout(timeoutId);
        if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
          return res;
        }
        lastErr = new Error(`Server error (${res.status})`);
      } catch (err) {
        window.clearTimeout(timeoutId);
        lastErr = err;
      }
      if (i < attempts - 1) {
        const delay = Math.min(4000, 450 * Math.pow(2, i)) + Math.random() * 180;
        await sleep(delay);
      }
    }
    throw lastErr;
  }

  private isDebounced(key: string): boolean {
    const now = Date.now();
    const prev = this.lastActionTime.get(key) ?? 0;
    if (now - prev < DEBOUNCE_WINDOW_MS) return true;
    this.lastActionTime.set(key, now);
    return false;
  }

  private enqueue(action: Omit<PendingAction, 'id' | 'attempts' | 'createdAt'>): void {
    // Replace existing pending entry with the same dedupeKey so queue stays compact
    const nextQueue = this.store.queue.filter((q) => q.dedupeKey !== action.dedupeKey);
    nextQueue.push({
      ...action,
      id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      attempts: 0,
      createdAt: Date.now(),
    } as PendingAction);
    this.store.queue = nextQueue.slice(-MAX_QUEUE_SIZE);
    persistStore(this.store);
    this.emit();
  }

  private removeFromQueueByKey(dedupeKey: string): void {
    const before = this.store.queue.length;
    this.store.queue = this.store.queue.filter((q) => q.dedupeKey !== dedupeKey);
    if (this.store.queue.length !== before) {
      persistStore(this.store);
    }
  }

  /**
   * Flushes queued offline actions when online & configured.
   */
  public async flushQueue(): Promise<{ flushed: number; remaining: number }> {
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline() || this.flushing || this.store.queue.length === 0) {
      return { flushed: 0, remaining: this.store.queue.length };
    }

    this.flushing = true;
    this.setStatus('syncing');
    let flushed = 0;

    try {
      const snapshot = [...this.store.queue];
      for (const item of snapshot) {
        if (!isBrowserOnline()) break;
        const ok = await this.executeQueuedAction(item);
        if (ok) {
          this.removeFromQueueByKey(item.dedupeKey);
          flushed += 1;
        } else {
          const target = this.store.queue.find((q) => q.id === item.id);
          if (target) {
            target.attempts += 1;
            if (target.attempts >= 5) {
              // Drop permanently failing stale payloads to avoid infinite loops
              this.removeFromQueueByKey(item.dedupeKey);
            }
          }
          persistStore(this.store);
        }
      }
      if (flushed > 0) {
        this.lastSyncAt = new Date().toISOString();
        this.lastError = null;
      }
      this.setStatus(isBrowserOnline() ? 'online' : 'offline');
    } catch (err) {
      this.lastError = normalizeErrorMessage(err);
      this.setStatus('offline');
    } finally {
      this.flushing = false;
      this.emit();
    }

    return { flushed, remaining: this.store.queue.length };
  }

  private async executeQueuedAction(item: PendingAction): Promise<boolean> {
    try {
      if (item.kind === 'leaderboard_submit') {
        const res = await this.sendLeaderboard(item.payload);
        return res;
      }
      if (item.kind === 'cloud_save') {
        return await this.sendCloudSave(item.payload);
      }
      if (item.kind === 'zone_message_post') {
        return await this.sendZoneMessage(item.payload);
      }
      if (item.kind === 'ghost_upload') {
        return await this.sendGhostRun(item.payload);
      }
      return true;
    } catch (err) {
      this.lastError = normalizeErrorMessage(err);
      return false;
    }
  }

  private async sendLeaderboard(entry: LeaderboardEntry): Promise<boolean> {
    const cfg = getConfig();
    if (cfg.provider === 'supabase') {
      const res = await this.fetchWithRetry(this.endpoint('/shehab_leaderboard'), {
        method: 'POST',
        headers: this.buildHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify({
          player_id: entry.playerId,
          display_name: entry.displayName,
          clear_time_sec: entry.clearTimeSec,
          deaths: entry.deaths,
          bosses_slain: entry.bossesSlain,
          ng_plus_cycle: entry.ngPlusCycle,
          level: entry.level,
          updated_at: entry.updatedAt,
        }),
      });
      return res.ok;
    }
    const res = await this.fetchWithRetry(this.endpoint('/leaderboard'), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify(entry),
    });
    return res.ok;
  }

  private async sendCloudSave(envelope: CloudSaveEnvelope): Promise<boolean> {
    const cfg = getConfig();
    if (cfg.provider === 'supabase') {
      const res = await this.fetchWithRetry(this.endpoint('/shehab_cloud_saves'), {
        method: 'POST',
        headers: this.buildHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify({
          player_id: envelope.playerId,
          display_name: envelope.displayName,
          updated_at: envelope.updatedAt,
          version: envelope.version,
          save_data: envelope.saveData,
        }),
      });
      if (res.ok) {
        this.store.lastCloudSyncAt = envelope.updatedAt;
        persistStore(this.store);
      }
      return res.ok;
    }
    const res = await this.fetchWithRetry(this.endpoint(`/saves/${encodeURIComponent(envelope.playerId)}`), {
      method: 'PUT',
      headers: this.buildHeaders(),
      body: JSON.stringify(envelope),
    });
    if (res.ok) {
      this.store.lastCloudSyncAt = envelope.updatedAt;
      persistStore(this.store);
    }
    return res.ok;
  }

  private async sendZoneMessage(
    payload: Omit<ZoneMessage, 'id' | 'praises' | 'createdAt'>
  ): Promise<boolean> {
    const cfg = getConfig();
    if (cfg.provider === 'supabase') {
      const res = await this.fetchWithRetry(this.endpoint('/shehab_zone_messages'), {
        method: 'POST',
        headers: this.buildHeaders({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          room_id: payload.roomId,
          player_id: payload.playerId,
          display_name: payload.displayName,
          text: payload.text,
        }),
      });
      return res.ok;
    }
    const res = await this.fetchWithRetry(this.endpoint('/messages'), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify(payload),
    });
    return res.ok;
  }

  private async sendGhostRun(payload: Omit<GhostRun, 'id' | 'createdAt'>): Promise<boolean> {
    const cfg = getConfig();
    if (cfg.provider === 'supabase') {
      const res = await this.fetchWithRetry(this.endpoint('/shehab_ghosts'), {
        method: 'POST',
        headers: this.buildHeaders({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          room_id: payload.roomId,
          player_id: payload.playerId,
          display_name: payload.displayName,
          duration_sec: payload.durationSec,
          samples: payload.samples,
        }),
      });
      return res.ok;
    }
    const res = await this.fetchWithRetry(this.endpoint('/ghosts'), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify(payload),
    });
    return res.ok;
  }

  private upsertLocalLeaderboardEntry(entry: LeaderboardEntry): void {
    const updateList = (list: LeaderboardEntry[], metric: LeaderboardMetric) => {
      const withoutSelf = list.filter((e) => e.playerId !== entry.playerId);
      const merged = [...withoutSelf, entry];
      merged.sort((a, b) => {
        if (metric === 'fastest_time') {
          if (b.bossesSlain !== a.bossesSlain) return b.bossesSlain - a.bossesSlain;
          return a.clearTimeSec - b.clearTimeSec;
        }
        if (b.bossesSlain !== a.bossesSlain) return b.bossesSlain - a.bossesSlain;
        return a.deaths - b.deaths;
      });
      return merged.slice(0, 50);
    };

    this.store.leaderboardCache.fastest_time = updateList(
      this.store.leaderboardCache.fastest_time,
      'fastest_time'
    );
    this.store.leaderboardCache.fewest_deaths = updateList(
      this.store.leaderboardCache.fewest_deaths,
      'fewest_deaths'
    );
    persistStore(this.store);
  }

  /**
   * Submits player leaderboard entry (debounced, offline-queued, non-blocking).
   */
  public async submitLeaderboard(
    save: SaveData,
    opts?: { bypassDebounce?: boolean }
  ): Promise<{ ok: boolean; queued: boolean; error?: string }> {
    const entry = this.buildEntryFromSave(save);
    this.upsertLocalLeaderboardEntry(entry);

    const dedupeKey = `lb_${entry.playerId}`;
    if (!opts?.bypassDebounce && this.isDebounced(dedupeKey)) {
      return { ok: true, queued: false };
    }

    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      this.enqueue({ kind: 'leaderboard_submit', dedupeKey, payload: entry });
      if (!cfg.configured) {
        return { ok: true, queued: false };
      }
      this.setStatus('offline');
      return { ok: false, queued: true, error: 'Offline — queued for automatic sync.' };
    }

    if (this.inFlight.has(dedupeKey)) {
      return { ok: true, queued: false };
    }
    this.inFlight.add(dedupeKey);
    this.setStatus('syncing');

    try {
      const ok = await this.sendLeaderboard(entry);
      if (ok) {
        this.removeFromQueueByKey(dedupeKey);
        this.lastSyncAt = new Date().toISOString();
        this.lastError = null;
        this.setStatus('online');
        return { ok: true, queued: false };
      }
      throw new Error('Could not submit score.');
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      this.lastError = msg;
      this.enqueue({ kind: 'leaderboard_submit', dedupeKey, payload: entry });
      this.setStatus('offline');
      return { ok: false, queued: true, error: msg };
    } finally {
      this.inFlight.delete(dedupeKey);
    }
  }

  /**
   * Fetches leaderboard entries with automatic fallback to local cache.
   */
  public async fetchLeaderboard(
    metric: LeaderboardMetric
  ): Promise<{ entries: LeaderboardEntry[]; fromCache: boolean; error?: string }> {
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      this.setStatus('offline');
      return { entries: this.getCachedLeaderboard(metric), fromCache: true };
    }

    const key = `fetch_lb_${metric}`;
    if (this.inFlight.has(key)) {
      return { entries: this.getCachedLeaderboard(metric), fromCache: true };
    }
    this.inFlight.add(key);
    this.setStatus('syncing');

    try {
      let entries: LeaderboardEntry[] = [];
      if (cfg.provider === 'supabase') {
        const order =
          metric === 'fastest_time'
            ? 'bosses_slain.desc,clear_time_sec.asc'
            : 'bosses_slain.desc,deaths.asc';
        const res = await this.fetchWithRetry(
          this.endpoint(`/shehab_leaderboard?select=*&order=${order}&limit=50`),
          { method: 'GET', headers: this.buildHeaders() }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        entries = (Array.isArray(rows) ? rows : []).map((r) => ({
          playerId: String(r.player_id ?? ''),
          displayName: sanitizeDisplayName(String(r.display_name ?? 'Ashen Pilgrim')),
          clearTimeSec: Math.max(0, Number(r.clear_time_sec) || 0),
          deaths: Math.max(0, Number(r.deaths) || 0),
          bossesSlain: Math.max(0, Number(r.bosses_slain) || 0),
          ngPlusCycle: Math.max(0, Number(r.ng_plus_cycle) || 0),
          level: Math.max(1, Number(r.level) || 1),
          updatedAt: String(r.updated_at ?? new Date().toISOString()),
        }));
      } else {
        const res = await this.fetchWithRetry(
          this.endpoint(`/leaderboard?metric=${encodeURIComponent(metric)}&limit=50`),
          { method: 'GET', headers: this.buildHeaders() }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as LeaderboardEntry[] | { entries?: LeaderboardEntry[] };
        const list = Array.isArray(data) ? data : Array.isArray(data?.entries) ? data.entries : [];
        entries = list.map((r) => ({
          playerId: String(r.playerId ?? ''),
          displayName: sanitizeDisplayName(String(r.displayName ?? 'Ashen Pilgrim')),
          clearTimeSec: Math.max(0, Number(r.clearTimeSec) || 0),
          deaths: Math.max(0, Number(r.deaths) || 0),
          bossesSlain: Math.max(0, Number(r.bossesSlain) || 0),
          ngPlusCycle: Math.max(0, Number(r.ngPlusCycle) || 0),
          level: Math.max(1, Number(r.level) || 1),
          updatedAt: String(r.updatedAt ?? new Date().toISOString()),
        }));
      }

      this.store.leaderboardCache[metric] = entries;
      this.store.leaderboardCache.fetchedAt = new Date().toISOString();
      this.lastSyncAt = this.store.leaderboardCache.fetchedAt;
      this.lastError = null;
      persistStore(this.store);
      this.setStatus('online');
      return { entries, fromCache: false };
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      this.lastError = msg;
      this.setStatus('offline');
      return { entries: this.getCachedLeaderboard(metric), fromCache: true, error: msg };
    } finally {
      this.inFlight.delete(key);
    }
  }

  /**
   * Uploads a cloud save snapshot for the current playerId.
   */
  public async uploadCloudSave(
    save: SaveData
  ): Promise<{ ok: boolean; queued: boolean; error?: string }> {
    const envelope: CloudSaveEnvelope = {
      playerId: this.store.profile.playerId,
      displayName: this.store.profile.displayName,
      updatedAt: new Date().toISOString(),
      version: 1,
      saveData: save,
    };
    const dedupeKey = `save_${envelope.playerId}`;

    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      this.enqueue({ kind: 'cloud_save', dedupeKey, payload: envelope });
      if (!cfg.configured) {
        return { ok: false, queued: false, error: 'Online backend not configured.' };
      }
      this.setStatus('offline');
      return { ok: false, queued: true, error: 'Offline — cloud save queued.' };
    }

    if (this.inFlight.has(dedupeKey)) {
      return { ok: true, queued: false };
    }
    this.inFlight.add(dedupeKey);
    this.setStatus('syncing');

    try {
      const ok = await this.sendCloudSave(envelope);
      if (!ok) throw new Error('Cloud save rejected.');
      this.removeFromQueueByKey(dedupeKey);
      this.lastSyncAt = envelope.updatedAt;
      this.lastError = null;
      this.setStatus('online');
      return { ok: true, queued: false };
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      this.lastError = msg;
      this.enqueue({ kind: 'cloud_save', dedupeKey, payload: envelope });
      this.setStatus('offline');
      return { ok: false, queued: true, error: msg };
    } finally {
      this.inFlight.delete(dedupeKey);
    }
  }

  /**
   * Downloads the cloud save envelope for the active playerId.
   */
  public async downloadCloudSave(): Promise<{
    envelope: CloudSaveEnvelope | null;
    error?: string;
  }> {
    const cfg = getConfig();
    if (!cfg.configured) {
      return { envelope: null, error: 'Online backend not configured.' };
    }
    if (!isBrowserOnline()) {
      this.setStatus('offline');
      return { envelope: null, error: 'Offline — cannot reach cloud save.' };
    }

    const playerId = this.store.profile.playerId;
    const key = `dl_save_${playerId}`;
    if (this.inFlight.has(key)) {
      return { envelope: null };
    }
    this.inFlight.add(key);
    this.setStatus('syncing');

    try {
      if (cfg.provider === 'supabase') {
        const res = await this.fetchWithRetry(
          this.endpoint(`/shehab_cloud_saves?player_id=eq.${encodeURIComponent(playerId)}&limit=1`),
          { method: 'GET', headers: this.buildHeaders() }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        const row = rows?.[0];
        if (!row || !row.save_data) {
          this.setStatus('online');
          return { envelope: null };
        }
        const env: CloudSaveEnvelope = {
          playerId: String(row.player_id ?? playerId),
          displayName: sanitizeDisplayName(String(row.display_name ?? this.store.profile.displayName)),
          updatedAt: String(row.updated_at ?? new Date().toISOString()),
          version: Number(row.version) || 1,
          saveData: row.save_data as SaveData,
        };
        this.store.lastCloudSyncAt = env.updatedAt;
        this.lastSyncAt = new Date().toISOString();
        this.lastError = null;
        persistStore(this.store);
        this.setStatus('online');
        return { envelope: env };
      }

      const res = await this.fetchWithRetry(
        this.endpoint(`/saves/${encodeURIComponent(playerId)}`),
        { method: 'GET', headers: this.buildHeaders() }
      );
      if (res.status === 404) {
        this.setStatus('online');
        return { envelope: null };
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as CloudSaveEnvelope | { saveData?: SaveData; updatedAt?: string };
      if (!data || !('saveData' in data) || !data.saveData) {
        this.setStatus('online');
        return { envelope: null };
      }
      const env: CloudSaveEnvelope = {
        playerId,
        displayName: this.store.profile.displayName,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
        version: 1,
        saveData: data.saveData,
      };
      this.store.lastCloudSyncAt = env.updatedAt;
      this.lastSyncAt = new Date().toISOString();
      this.lastError = null;
      persistStore(this.store);
      this.setStatus('online');
      return { envelope: env };
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      this.lastError = msg;
      this.setStatus('offline');
      return { envelope: null, error: msg };
    } finally {
      this.inFlight.delete(key);
    }
  }

  /**
   * Fetches async Souls-style zone messages for a specific room.
   */
  public async fetchZoneMessages(
    roomId: string
  ): Promise<{ messages: ZoneMessage[]; fromCache: boolean; error?: string }> {
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      return { messages: this.getCachedMessages(roomId), fromCache: true };
    }

    const key = `msg_${roomId}`;
    if (this.inFlight.has(key)) {
      return { messages: this.getCachedMessages(roomId), fromCache: true };
    }
    this.inFlight.add(key);

    try {
      let messages: ZoneMessage[] = [];
      if (cfg.provider === 'supabase') {
        const res = await this.fetchWithRetry(
          this.endpoint(
            `/shehab_zone_messages?room_id=eq.${encodeURIComponent(roomId)}&order=created_at.desc&limit=20`
          ),
          { method: 'GET', headers: this.buildHeaders() }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        messages = (Array.isArray(rows) ? rows : []).map((r) => ({
          id: String(r.id ?? ''),
          roomId: String(r.room_id ?? roomId),
          playerId: String(r.player_id ?? ''),
          displayName: sanitizeDisplayName(String(r.display_name ?? 'Ashen Pilgrim')),
          text: sanitizeZoneMessage(String(r.text ?? '')),
          praises: Math.max(0, Number(r.praises) || 0),
          createdAt: String(r.created_at ?? new Date().toISOString()),
        }));
      } else {
        const res = await this.fetchWithRetry(
          this.endpoint(`/messages?roomId=${encodeURIComponent(roomId)}&limit=20`),
          { method: 'GET', headers: this.buildHeaders() }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ZoneMessage[] | { messages?: ZoneMessage[] };
        const list = Array.isArray(data) ? data : Array.isArray(data?.messages) ? data.messages : [];
        messages = list.map((m) => ({
          id: String(m.id ?? ''),
          roomId: String(m.roomId ?? roomId),
          playerId: String(m.playerId ?? ''),
          displayName: sanitizeDisplayName(String(m.displayName ?? 'Ashen Pilgrim')),
          text: sanitizeZoneMessage(String(m.text ?? '')),
          praises: Math.max(0, Number(m.praises) || 0),
          createdAt: String(m.createdAt ?? new Date().toISOString()),
        }));
      }

      this.store.messagesCache[roomId] = messages;
      persistStore(this.store);
      this.lastError = null;
      this.setStatus('online');
      return { messages, fromCache: false };
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      this.lastError = msg;
      return { messages: this.getCachedMessages(roomId), fromCache: true, error: msg };
    } finally {
      this.inFlight.delete(key);
    }
  }

  /**
   * Posts a lightweight async zone hint (cached locally & queued if offline).
   */
  public async postZoneMessage(
    roomId: string,
    rawText: string
  ): Promise<{ ok: boolean; queued: boolean; message?: ZoneMessage; error?: string }> {
    const text = sanitizeZoneMessage(rawText);
    if (text.length < 3) {
      return { ok: false, queued: false, error: 'Message must be at least 3 characters.' };
    }

    const payload = {
      roomId,
      playerId: this.store.profile.playerId,
      displayName: this.store.profile.displayName,
      text,
    };

    const localMsg: ZoneMessage = {
      ...payload,
      id: `local_${Date.now().toString(36)}`,
      praises: 0,
      createdAt: new Date().toISOString(),
    };
    const prev = this.store.messagesCache[roomId] ?? [];
    this.store.messagesCache[roomId] = [localMsg, ...prev].slice(0, 20);
    persistStore(this.store);

    const dedupeKey = `msg_post_${roomId}_${text.toLowerCase()}`;
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      if (cfg.configured) {
        this.enqueue({ kind: 'zone_message_post', dedupeKey, payload });
      }
      return { ok: true, queued: cfg.configured, message: localMsg };
    }

    if (this.inFlight.has(dedupeKey)) {
      return { ok: true, queued: false, message: localMsg };
    }
    this.inFlight.add(dedupeKey);

    try {
      const ok = await this.sendZoneMessage(payload);
      if (!ok) throw new Error('Message upload failed.');
      this.removeFromQueueByKey(dedupeKey);
      this.lastSyncAt = new Date().toISOString();
      this.lastError = null;
      this.emit();
      return { ok: true, queued: false, message: localMsg };
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      this.lastError = msg;
      this.enqueue({ kind: 'zone_message_post', dedupeKey, payload });
      this.emit();
      return { ok: false, queued: true, message: localMsg, error: msg };
    } finally {
      this.inFlight.delete(dedupeKey);
    }
  }

  /**
   * Uploads a compact async ghost/shadow path sample (never blocks gameplay).
   */
  public async uploadGhostRun(
    roomId: string,
    samples: GhostSample[],
    durationSec: number
  ): Promise<void> {
    if (!roomId || samples.length < 2) return;
    const trimmed = samples.slice(0, MAX_GHOST_SAMPLES).map((s) => ({
      x: Math.round(s.x),
      y: Math.round(s.y),
      facing: s.facing,
      t: Number(s.t.toFixed(2)),
    }));
    const payload = {
      roomId,
      playerId: this.store.profile.playerId,
      displayName: this.store.profile.displayName,
      durationSec: Math.max(0.5, Number(durationSec.toFixed(2))),
      samples: trimmed,
    };

    const dedupeKey = `ghost_${roomId}_${this.store.profile.playerId}`;
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      if (cfg.configured) {
        this.enqueue({ kind: 'ghost_upload', dedupeKey, payload });
      }
      return;
    }
    try {
      await this.sendGhostRun(payload);
    } catch {
      this.enqueue({ kind: 'ghost_upload', dedupeKey, payload });
    }
  }

  /**
   * Fetches compact async ghost replays for a zone (falls back to cache).
   */
  public async fetchGhostRuns(roomId: string): Promise<GhostRun[]> {
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      return this.getCachedGhosts(roomId);
    }
    try {
      let ghosts: GhostRun[] = [];
      if (cfg.provider === 'supabase') {
        const res = await this.fetchWithRetry(
          this.endpoint(
            `/shehab_ghosts?room_id=eq.${encodeURIComponent(roomId)}&order=created_at.desc&limit=5`
          ),
          { method: 'GET', headers: this.buildHeaders() },
          2
        );
        if (!res.ok) return this.getCachedGhosts(roomId);
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        ghosts = (Array.isArray(rows) ? rows : []).map((r) => ({
          id: String(r.id ?? ''),
          roomId: String(r.room_id ?? roomId),
          playerId: String(r.player_id ?? ''),
          displayName: sanitizeDisplayName(String(r.display_name ?? 'Ashen Phantom')),
          durationSec: Math.max(0.5, Number(r.duration_sec) || 1),
          samples: Array.isArray(r.samples) ? (r.samples as GhostSample[]).slice(0, MAX_GHOST_SAMPLES) : [],
          createdAt: String(r.created_at ?? new Date().toISOString()),
        }));
      } else {
        const res = await this.fetchWithRetry(
          this.endpoint(`/ghosts?roomId=${encodeURIComponent(roomId)}&limit=5`),
          { method: 'GET', headers: this.buildHeaders() },
          2
        );
        if (!res.ok) return this.getCachedGhosts(roomId);
        const data = (await res.json()) as GhostRun[] | { ghosts?: GhostRun[] };
        const list = Array.isArray(data) ? data : Array.isArray(data?.ghosts) ? data.ghosts : [];
        ghosts = list.slice(0, 5);
      }
      this.store.ghostsCache[roomId] = ghosts;
      persistStore(this.store);
      return ghosts;
    } catch {
      return this.getCachedGhosts(roomId);
    }
  }
}

export const onlineService = new OnlineService();
