/**
 * Real-time co-op room & authoritative boss transport for Shehab Souls
 * (Vite/React + Capacitor Android).
 *
 * Resolution order:
 * 1. If VITE_ONLINE_API_URL is configured, uses it (supports Supabase or custom REST).
 * 2. Otherwise automatically connects to the built-in same-origin Express server (`/api`)
 *    with SSE push streaming + 16-18 Hz peer & authoritative boss relay.
 * 3. If offline or unreachable, falls back gracefully without freezing or crashing.
 */

export type RoomRole = 'host' | 'guest';
export type RoomMode = 'online' | 'local';
export type RoomStatus = 'idle' | 'waiting' | 'connected';
export type ConnectionState = 'online' | 'offline' | 'connecting' | 'reconnecting';
export type RoomProvider = 'builtin' | 'rest' | 'supabase';
export type PeerAction =
  | 'idle'
  | 'run'
  | 'sprint'
  | 'slide'
  | 'crawl'
  | 'door'
  | 'jump'
  | 'dash'
  | 'attack'
  | 'heal'
  | 'dead';
export type BossEventKind =
  | 'boss_spawn'
  | 'boss_intro_skip'
  | 'boss_phase'
  | 'boss_attack'
  | 'boss_stagger'
  | 'boss_defeated'
  | 'boss_reset';
export type RoomEventKind =
  | 'connected'
  | 'peer_joined'
  | 'peer_left'
  | 'reconnecting'
  | 'closed';

export interface PeerPlayerState {
  playerId: string;
  role: RoomRole;
  name: string;
  skin: string;
  roomId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  action: PeerAction;
  hp: number;
  maxHp: number;
  updatedAtMs: number;
}

export interface BossHazardSync {
  id: number;
  kind: 'wave' | 'ring' | 'pool' | 'meteor' | 'pillar' | 'bolt' | 'boomerang' | 'shock';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  warmup: number;
  damage: number;
  color: string;
  pogoable?: boolean;
}

export interface BossAttackSync {
  type: string;
  phase: 'windup' | 'active' | 'recover';
  timer: number;
  windup: number;
  active: number;
  recover: number;
  facingDir: 1 | -1;
  rangeX: number;
  rangeY: number;
  innerRadius: number;
  damage: number;
  parryable: boolean;
  unblockable?: boolean;
  counterHint?: 'jump' | 'slide' | 'dash';
}

export interface BossSyncState {
  roomId: string;
  bossId: string;
  active: boolean;
  dead: boolean;
  introActive?: boolean;
  hp: number;
  maxHp: number;
  posture: number;
  maxPosture: number;
  phase: 1 | 2;
  phaseTransitioning: boolean;
  staggered: boolean;
  fainted: boolean;
  dazePct: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hitFlash: number;
  attack: BossAttackSync | null;
  hazards: BossHazardSync[];
  seq?: number;
  updatedAtMs?: number;
}

export interface BossEventMessage {
  kind: BossEventKind;
  roomId: string;
  bossId: string;
  boss?: BossSyncState | null;
  attackType?: string;
  phase?: 1 | 2;
  elapsedSec?: number;
  seq?: number;
}

export interface BossHitMessage {
  hitId: string;
  attackerId?: string;
  roomId: string;
  bossId: string;
  damage: number;
  posture: number;
  heavy: boolean;
  labelOverride?: string;
  ts?: number;
}

export interface RoomWorldState {
  openedDoors: string[];
  openedShortcuts: string[];
  unlockedKeys: string[];
}

export interface LocalSyncPayload {
  name: string;
  skin: string;
  roomId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  action: PeerAction;
  hp: number;
  maxHp: number;
}

export interface ActiveRoom {
  code: string;
  role: RoomRole;
  status: Exclude<RoomStatus, 'idle'>;
  mode: RoomMode;
  peerCount: number;
  maxPeers: number;
  hostRoomId: string | null;
  createdAt: string;
}

export interface RoomEventNotice {
  kind: RoomEventKind;
  seq: number;
}

export interface RoomSnapshot {
  connection: ConnectionState;
  configured: boolean;
  room: ActiveRoom | null;
  playerId: string;
  peers: PeerPlayerState[];
  closedNotice: boolean;
  lastEvent: RoomEventNotice | null;
}

export interface RoomActionResult {
  ok: boolean;
  room?: ActiveRoom;
  warningCode?: 'network_fallback';
  errorCode?:
    | 'invalid_code'
    | 'offline'
    | 'not_found'
    | 'room_full'
    | 'timeout'
    | 'server_error';
}

const ROOM_STORAGE_KEY = 'shehab_souls_room_v1';
const PLAYER_ID_KEY = 'shehab_souls_room_pid_v1';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
const REQUEST_TIMEOUT_MS = 8500;
const SYNC_TIMEOUT_MS = 3000;
const SYNC_MIN_INTERVAL_MS = 55; // ~18 Hz cap
const MAX_RETRIES = 2;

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
  provider: RoomProvider;
  configured: boolean;
} {
  const explicitUrl = readEnv('VITE_ONLINE_API_URL').replace(/\/+$/, '');
  const apiKey = readEnv('VITE_ONLINE_API_KEY');
  const rawProvider = readEnv('VITE_ONLINE_PROVIDER').toLowerCase();

  if (/^https?:\/\//i.test(explicitUrl)) {
    let provider: RoomProvider = 'rest';
    if (rawProvider === 'supabase') {
      provider = 'supabase';
    } else if (rawProvider === 'rest') {
      provider = 'rest';
    } else if (explicitUrl.includes('supabase.co') || explicitUrl.includes('/rest/v1')) {
      provider = 'supabase';
    }
    return {
      apiUrl: explicitUrl,
      apiKey,
      provider,
      configured: true,
    };
  }

  if (typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol)) {
    return {
      apiUrl: `${window.location.origin}/api`,
      apiKey: '',
      provider: 'builtin',
      configured: true,
    };
  }

  return {
    apiUrl: '',
    apiKey: '',
    provider: 'builtin',
    configured: false,
  };
}

function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(raw: string): boolean {
  return normalizeRoomCode(raw).length === ROOM_CODE_LENGTH;
}

export function generateRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
  } catch {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

function loadOrCreatePlayerId(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = window.localStorage.getItem(PLAYER_ID_KEY);
      if (existing && /^[a-zA-Z0-9_-]{6,48}$/.test(existing)) return existing;
    }
  } catch {
    // Ignore storage access errors
  }
  let id = '';
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      id = `p_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    }
  } catch {
    // Fallback below
  }
  if (!id) {
    id = `p_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-6)}`;
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PLAYER_ID_KEY, id);
    }
  } catch {
    // Ignore storage write errors
  }
  return id;
}

function loadSavedRoom(): ActiveRoom | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveRoom>;
    if (!parsed || typeof parsed.code !== 'string' || !isValidRoomCode(parsed.code)) {
      return null;
    }
    return {
      code: normalizeRoomCode(parsed.code),
      role: parsed.role === 'guest' ? 'guest' : 'host',
      status: parsed.status === 'connected' ? 'connected' : 'waiting',
      mode: parsed.mode === 'online' ? 'online' : 'local',
      peerCount: typeof parsed.peerCount === 'number' ? Math.max(1, parsed.peerCount) : 1,
      maxPeers: 2,
      hostRoomId: typeof parsed.hostRoomId === 'string' ? parsed.hostRoomId : null,
      createdAt:
        typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function persistRoom(room: ActiveRoom | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!room) {
      window.localStorage.removeItem(ROOM_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(room));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function mapFetchError(err: unknown): 'timeout' | 'server_error' {
  if (err instanceof Error && err.name === 'AbortError') return 'timeout';
  return 'server_error';
}

class RoomsService {
  private playerId: string;
  private room: ActiveRoom | null;
  private connection: ConnectionState;
  private closedNotice = false;
  private peersMap = new Map<string, PeerPlayerState>();
  private latestBoss: BossSyncState | null = null;
  private latestWorldState: RoomWorldState = {
    openedDoors: [],
    openedShortcuts: [],
    unlockedKeys: [],
  };
  private lastEvent: RoomEventNotice | null = null;
  private eventSeq = 0;

  private listeners = new Set<(snap: RoomSnapshot) => void>();
  private peerListeners = new Set<(peers: PeerPlayerState[]) => void>();
  private bossStateListeners = new Set<(boss: BossSyncState | null) => void>();
  private bossEventListeners = new Set<(ev: BossEventMessage) => void>();
  private bossHitListeners = new Set<(hit: BossHitMessage) => void>();
  private worldStateListeners = new Set<(world: RoomWorldState) => void>();

  private initialized = false;
  private inFlight = false;
  private syncInFlight = false;
  private lastSyncSentMs = 0;
  private bossSyncInFlight = false;
  private lastBossSyncSentMs = 0;
  private eventSource: EventSource | null = null;
  private eventSourceCode: string | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private readonly MAX_RECONNECT_ATTEMPTS = 3;
  private readonly RECONNECT_TIMEOUT_MS = 10000;
  private reconnectDeadlineTimer: number | null = null;

  constructor() {
    this.playerId = loadOrCreatePlayerId();
    this.room = loadSavedRoom();
    const cfg = getConfig();
    this.connection = cfg.configured && isBrowserOnline() ? 'online' : 'offline';
  }

  private clearReconnectTimers(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.reconnectDeadlineTimer !== null) {
      window.clearTimeout(this.reconnectDeadlineTimer);
      this.reconnectDeadlineTimer = null;
    }
  }

  private scheduleReconnect(code: string): void {
    if (!this.room || this.room.mode !== 'online' || this.room.code !== code) return;
    if (!getConfig().configured || !isBrowserOnline()) {
      this.clearReconnectTimers();
      this.reconnectAttempts = 0;
      this.connection = 'offline';
      this.emit();
      return;
    }
    if (this.reconnectAttempts >= this.MAX_RECONNECT_ATTEMPTS) {
      this.clearReconnectTimers();
      this.reconnectAttempts = 0;
      this.connection = 'offline';
      this.emit();
      return;
    }
    if (this.reconnectTimer !== null) return;

    this.reconnectAttempts += 1;
    const delayMs = Math.min(4000, 1500 * this.reconnectAttempts);

    if (this.reconnectDeadlineTimer === null) {
      this.reconnectDeadlineTimer = window.setTimeout(() => {
        this.reconnectDeadlineTimer = null;
        if (this.connection === 'reconnecting' || this.connection === 'connecting') {
          this.clearReconnectTimers();
          this.disconnectEventStream();
          this.reconnectAttempts = 0;
          this.connection = 'offline';
          this.emit();
        }
      }, this.RECONNECT_TIMEOUT_MS);
    }

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.room || this.room.mode !== 'online' || this.room.code !== code) return;
      void this.refreshRoom();
    }, delayMs);
  }

  public init(): () => void {
    if (this.initialized || typeof window === 'undefined') {
      return () => {};
    }
    this.initialized = true;

    const handleOnline = () => {
      this.clearReconnectTimers();
      this.reconnectAttempts = 0;
      this.connection = getConfig().configured ? 'online' : 'offline';
      this.emit();
      if (this.room?.mode === 'online') {
        void this.refreshRoom();
        this.connectEventStream(this.room.code);
      }
    };
    const handleOffline = () => {
      this.clearReconnectTimers();
      this.reconnectAttempts = 0;
      this.disconnectEventStream();
      this.connection = 'offline';
      this.emit();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (this.room?.mode === 'online' && getConfig().configured && isBrowserOnline()) {
      void this.refreshRoom();
      this.connectEventStream(this.room.code);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      this.clearReconnectTimers();
      this.disconnectEventStream();
      this.initialized = false;
    };
  }

  public clearClosedNotice(): void {
    if (!this.closedNotice) return;
    this.closedNotice = false;
    this.emit();
  }

  private pushEvent(kind: RoomEventKind): void {
    this.eventSeq += 1;
    this.lastEvent = { kind, seq: this.eventSeq };
  }

  public getRemotePeers(): PeerPlayerState[] {
    return Array.from(this.peersMap.values());
  }

  public getLatestBoss(): BossSyncState | null {
    return this.latestBoss;
  }

  public getSnapshot(): RoomSnapshot {
    const cfg = getConfig();
    return {
      connection: this.connection,
      configured: cfg.configured,
      room: this.room ? { ...this.room } : null,
      playerId: this.playerId,
      peers: this.getRemotePeers(),
      closedNotice: this.closedNotice,
      lastEvent: this.lastEvent ? { ...this.lastEvent } : null,
    };
  }

  public subscribe(listener: (snap: RoomSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribePeers(listener: (peers: PeerPlayerState[]) => void): () => void {
    this.peerListeners.add(listener);
    listener(this.getRemotePeers());
    return () => {
      this.peerListeners.delete(listener);
    };
  }

  public subscribeBossState(listener: (boss: BossSyncState | null) => void): () => void {
    this.bossStateListeners.add(listener);
    if (this.latestBoss) {
      listener(this.latestBoss);
    }
    return () => {
      this.bossStateListeners.delete(listener);
    };
  }

  public subscribeBossEvent(listener: (ev: BossEventMessage) => void): () => void {
    this.bossEventListeners.add(listener);
    return () => {
      this.bossEventListeners.delete(listener);
    };
  }

  public getLatestWorldState(): RoomWorldState {
    return {
      openedDoors: [...this.latestWorldState.openedDoors],
      openedShortcuts: [...this.latestWorldState.openedShortcuts],
      unlockedKeys: [...this.latestWorldState.unlockedKeys],
    };
  }

  public subscribeBossHit(listener: (hit: BossHitMessage) => void): () => void {
    this.bossHitListeners.add(listener);
    return () => {
      this.bossHitListeners.delete(listener);
    };
  }

  public subscribeWorldState(listener: (world: RoomWorldState) => void): () => void {
    this.worldStateListeners.add(listener);
    if (
      this.latestWorldState.openedDoors.length > 0 ||
      this.latestWorldState.openedShortcuts.length > 0 ||
      this.latestWorldState.unlockedKeys.length > 0
    ) {
      listener(this.getLatestWorldState());
    }
    return () => {
      this.worldStateListeners.delete(listener);
    };
  }

  private mergeAndEmitWorldState(raw?: Partial<RoomWorldState> | null): void {
    if (!raw || typeof raw !== 'object') return;
    let changed = false;
    const mergeList = (dest: string[], src?: unknown) => {
      if (!Array.isArray(src)) return;
      const seen = new Set(dest);
      for (const item of src) {
        if (typeof item === 'string' && item.length > 0 && !seen.has(item)) {
          dest.push(item);
          seen.add(item);
          changed = true;
        }
      }
    };
    mergeList(this.latestWorldState.openedDoors, raw.openedDoors);
    mergeList(this.latestWorldState.openedShortcuts, raw.openedShortcuts);
    mergeList(this.latestWorldState.unlockedKeys, raw.unlockedKeys);
    if (!changed) return;
    const snap = this.getLatestWorldState();
    for (const listener of this.worldStateListeners) {
      try {
        listener(snap);
      } catch {
        // Keep other listeners safe
      }
    }
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Keep other listeners safe
      }
    }
  }

  private emitPeers(): void {
    const peers = this.getRemotePeers();
    for (const listener of this.peerListeners) {
      try {
        listener(peers);
      } catch {
        // Keep other listeners safe
      }
    }
  }

  private emitBossState(boss: BossSyncState | null): void {
    this.latestBoss = boss;
    for (const listener of this.bossStateListeners) {
      try {
        listener(boss);
      } catch {
        // Keep other listeners safe
      }
    }
  }

  private emitBossEvent(ev: BossEventMessage): void {
    if (ev.boss) {
      this.latestBoss = ev.boss;
    } else if (ev.kind === 'boss_reset') {
      this.latestBoss = null;
    }
    for (const listener of this.bossEventListeners) {
      try {
        listener(ev);
      } catch {
        // Keep other listeners safe
      }
    }
  }

  private emitBossHit(hit: BossHitMessage): void {
    for (const listener of this.bossHitListeners) {
      try {
        listener(hit);
      } catch {
        // Keep other listeners safe
      }
    }
  }

  private applyPeersFromServer(rawPeers: unknown): void {
    if (!Array.isArray(rawPeers)) return;
    const next = new Map<string, PeerPlayerState>();
    for (const item of rawPeers) {
      if (!item || typeof item !== 'object') continue;
      const p = item as Partial<PeerPlayerState>;
      if (!p.playerId || p.playerId === this.playerId) continue;
      next.set(p.playerId, {
        playerId: p.playerId,
        role: p.role === 'host' ? 'host' : 'guest',
        name: typeof p.name === 'string' && p.name ? p.name : p.role === 'host' ? 'Host' : 'Knight',
        skin: typeof p.skin === 'string' && p.skin ? p.skin : 'eclipse_knight',
        roomId: typeof p.roomId === 'string' && p.roomId ? p.roomId : 'courtyard_shrine',
        x: typeof p.x === 'number' && Number.isFinite(p.x) ? p.x : 220,
        y: typeof p.y === 'number' && Number.isFinite(p.y) ? p.y : 440,
        vx: typeof p.vx === 'number' && Number.isFinite(p.vx) ? p.vx : 0,
        vy: typeof p.vy === 'number' && Number.isFinite(p.vy) ? p.vy : 0,
        facing: p.facing === -1 ? -1 : 1,
        action:
          p.action === 'run' ||
          p.action === 'sprint' ||
          p.action === 'slide' ||
          p.action === 'crawl' ||
          p.action === 'door' ||
          p.action === 'jump' ||
          p.action === 'dash' ||
          p.action === 'attack' ||
          p.action === 'heal' ||
          p.action === 'dead'
            ? p.action
            : 'idle',
        hp: typeof p.hp === 'number' && Number.isFinite(p.hp) ? p.hp : 100,
        maxHp: typeof p.maxHp === 'number' && Number.isFinite(p.maxHp) && p.maxHp > 0 ? p.maxHp : 100,
        updatedAtMs: typeof p.updatedAtMs === 'number' ? p.updatedAtMs : Date.now(),
      });
    }
    this.peersMap = next;
    this.emitPeers();
  }

  private setRoom(next: ActiveRoom | null): void {
    this.room = next;
    persistRoom(next);
    if (next && next.mode === 'online') {
      this.closedNotice = false;
      this.connectEventStream(next.code);
    } else {
      this.disconnectEventStream();
      this.peersMap.clear();
      this.latestBoss = null;
      this.latestWorldState = {
        openedDoors: [],
        openedShortcuts: [],
        unlockedKeys: [],
      };
      this.emitPeers();
      this.emitBossState(null);
    }
    this.emit();
  }

  private disconnectEventStream(): void {
    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch {
        // Ignore close errors
      }
      this.eventSource = null;
      this.eventSourceCode = null;
    }
  }

  private connectEventStream(code: string): void {
    const cfg = getConfig();
    if (
      cfg.provider !== 'builtin' ||
      !cfg.configured ||
      typeof EventSource === 'undefined' ||
      !isBrowserOnline()
    ) {
      return;
    }
    if (this.eventSource && this.eventSourceCode === code) {
      return;
    }
    this.disconnectEventStream();

    try {
      const url = this.endpoint(
        `/rooms/${encodeURIComponent(code)}/events?playerId=${encodeURIComponent(this.playerId)}`
      );
      const es = new EventSource(url);
      this.eventSource = es;
      this.eventSourceCode = code;

      es.onopen = () => {
        this.clearReconnectTimers();
        this.reconnectAttempts = 0;
        if (this.connection === 'reconnecting' || this.connection === 'connecting' || this.connection === 'offline') {
          this.connection = 'online';
          this.pushEvent('connected');
          this.emit();
        }
      };

      es.addEventListener('room:updated', (ev) => {
        try {
          const data = JSON.parse((ev as MessageEvent).data) as {
            status?: string;
            hasGuest?: boolean;
            peerCount?: number;
            maxPeers?: number;
            hostRoomId?: string | null;
            boss?: BossSyncState | null;
            worldState?: Partial<RoomWorldState> | null;
            peers?: PeerPlayerState[];
            reason?: string;
            actorId?: string;
          };
          if (this.room && this.room.code === code) {
            const prevStatus = this.room.status;
            const prevCount = this.room.peerCount;
            const nextStatus: 'waiting' | 'connected' =
              data.status === 'connected' || data.hasGuest ? 'connected' : 'waiting';
            const nextCount =
              typeof data.peerCount === 'number'
                ? data.peerCount
                : nextStatus === 'connected'
                  ? 2
                  : 1;

            this.applyPeersFromServer(data.peers);
            if (this.room.role === 'guest' && data.boss) {
              this.emitBossState(data.boss);
            }
            if (data.worldState) {
              this.mergeAndEmitWorldState(data.worldState);
            }
            this.connection = 'online';

            if (data.reason === 'joined' && data.actorId !== this.playerId) {
              this.pushEvent('peer_joined');
            } else if (data.reason === 'left' && data.actorId !== this.playerId) {
              this.pushEvent('peer_left');
            } else if (prevCount < 2 && nextCount >= 2) {
              this.pushEvent('peer_joined');
            } else if (prevCount >= 2 && nextCount < 2) {
              this.pushEvent('peer_left');
            } else if (prevStatus !== nextStatus && nextStatus === 'connected') {
              this.pushEvent('peer_joined');
            }

            this.room = {
              ...this.room,
              status: nextStatus,
              peerCount: nextCount,
              maxPeers: typeof data.maxPeers === 'number' ? data.maxPeers : 2,
              hostRoomId:
                typeof data.hostRoomId === 'string'
                  ? data.hostRoomId
                  : this.room.hostRoomId,
            };
            persistRoom(this.room);
            this.emit();
          }
        } catch {
          // Ignore malformed event payloads
        }
      });

      es.addEventListener('peer:state', (ev) => {
        try {
          const p = JSON.parse((ev as MessageEvent).data) as PeerPlayerState;
          if (!p || !p.playerId || p.playerId === this.playerId) return;
          this.peersMap.set(p.playerId, p);
          if (this.room && this.room.code === code) {
            if (p.role === 'host' && p.roomId && p.roomId !== this.room.hostRoomId) {
              this.room = { ...this.room, hostRoomId: p.roomId };
            }
          }
          if (this.connection !== 'online') {
            this.connection = 'online';
            this.emit();
          }
          this.emitPeers();
        } catch {
          // Ignore malformed frames
        }
      });

      es.addEventListener('boss:state', (ev) => {
        try {
          if (this.room?.role !== 'guest') return;
          const boss = JSON.parse((ev as MessageEvent).data) as BossSyncState;
          if (!boss || !boss.bossId) return;
          this.emitBossState(boss);
        } catch {
          // Ignore malformed frames
        }
      });

      es.addEventListener('boss:event', (ev) => {
        try {
          const msg = JSON.parse((ev as MessageEvent).data) as BossEventMessage;
          if (!msg || !msg.kind) return;
          this.emitBossEvent(msg);
        } catch {
          // Ignore malformed frames
        }
      });

      es.addEventListener('boss:hit', (ev) => {
        try {
          if (!this.room) return;
          const hit = JSON.parse((ev as MessageEvent).data) as BossHitMessage;
          if (!hit || !hit.hitId || !hit.bossId) return;
          if (hit.attackerId && hit.attackerId === this.playerId) return;
          this.emitBossHit(hit);
        } catch {
          // Ignore malformed frames
        }
      });

      es.addEventListener('world:sync', (ev) => {
        try {
          if (!this.room || this.room.code !== code) return;
          const world = JSON.parse((ev as MessageEvent).data) as Partial<RoomWorldState>;
          this.mergeAndEmitWorldState(world);
        } catch {
          // Ignore malformed frames
        }
      });

      es.addEventListener('room:closed', () => {
        if (this.room && this.room.code === code) {
          this.closedNotice = true;
          this.pushEvent('closed');
          this.setRoom(null);
        }
      });

      es.onerror = () => {
        if (this.room && this.room.code === code) {
          this.disconnectEventStream();
          if (this.connection === 'online') {
            this.connection = 'reconnecting';
            this.pushEvent('reconnecting');
            this.emit();
          }
          this.scheduleReconnect(code);
        }
      };
    } catch {
      // Ignore SSE initialization errors on restricted WebViews
    }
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
    retries = MAX_RETRIES,
    timeoutMs = REQUEST_TIMEOUT_MS
  ): Promise<Response> {
    let lastErr: unknown = new Error('Request failed');
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { ...init, signal: controller.signal });
        window.clearTimeout(timeoutId);
        if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
          return res;
        }
        lastErr = new Error(`HTTP ${res.status}`);
      } catch (err) {
        window.clearTimeout(timeoutId);
        lastErr = err;
      }
      if (attempt < retries) {
        await sleep(300 * Math.pow(2, attempt));
      }
    }
    throw lastErr;
  }

  public sendLocalState(payload: LocalSyncPayload, force = false): void {
    const room = this.room;
    if (!room || room.mode !== 'online') return;
    const cfg = getConfig();
    if (!cfg.configured || cfg.provider !== 'builtin' || !isBrowserOnline()) return;

    const now = performance.now();
    if (this.syncInFlight || (!force && now - this.lastSyncSentMs < SYNC_MIN_INTERVAL_MS)) return;

    this.syncInFlight = true;
    this.lastSyncSentMs = now;

    if (room.role === 'host' && payload.roomId) {
      room.hostRoomId = payload.roomId;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

    void fetch(this.endpoint(`/rooms/${encodeURIComponent(room.code)}/sync`), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify({
        playerId: this.playerId,
        ...payload,
      }),
      signal: controller.signal,
    })
      .then((res) => {
        if (res.status === 404 && this.room?.code === room.code) {
          this.closedNotice = true;
          this.pushEvent('closed');
          this.setRoom(null);
        }
      })
      .catch(() => {
        // Silent drop for single high-frequency tick
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        this.syncInFlight = false;
      });
  }

  /** Host-only: publishes authoritative boss state snapshot at ~17 Hz (or immediately on hit/stagger). */
  public sendBossState(boss: BossSyncState | null, force = false): void {
    const room = this.room;
    if (!room || room.mode !== 'online' || room.role !== 'host') return;
    if (boss === null && this.latestBoss === null) return;
    const cfg = getConfig();
    if (!cfg.configured || cfg.provider !== 'builtin' || !isBrowserOnline()) return;

    const now = performance.now();
    const minInterval = force ? 28 : SYNC_MIN_INTERVAL_MS;
    if (this.bossSyncInFlight || now - this.lastBossSyncSentMs < minInterval) return;

    this.bossSyncInFlight = true;
    this.lastBossSyncSentMs = now;
    this.latestBoss = boss;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

    void fetch(this.endpoint(`/rooms/${encodeURIComponent(room.code)}/boss/sync`), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify({
        playerId: this.playerId,
        boss,
      }),
      signal: controller.signal,
    })
      .catch(() => {
        // Non-blocking drop on transient jitter
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        this.bossSyncInFlight = false;
      });
  }

  /** Host-only: publishes discrete authoritative boss event immediately. */
  public sendBossEvent(event: Omit<BossEventMessage, 'seq'>): void {
    const room = this.room;
    if (!room || room.mode !== 'online' || room.role !== 'host') return;
    const cfg = getConfig();
    if (!cfg.configured || cfg.provider !== 'builtin' || !isBrowserOnline()) return;

    if (event.boss) this.latestBoss = event.boss;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    void fetch(this.endpoint(`/rooms/${encodeURIComponent(room.code)}/boss/event`), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify({
        playerId: this.playerId,
        ...event,
      }),
      signal: controller.signal,
    })
      .catch(() => {
        // Non-blocking best-effort broadcast
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });
  }

  /** Guest -> Host: submits deduplicated player damage against the authoritative boss. */
  public sendBossHit(hit: BossHitMessage): void {
    const room = this.room;
    if (!room || room.mode !== 'online') return;
    const cfg = getConfig();
    if (!cfg.configured || cfg.provider !== 'builtin' || !isBrowserOnline()) return;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

    void fetch(this.endpoint(`/rooms/${encodeURIComponent(room.code)}/boss/hit`), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify({
        playerId: this.playerId,
        ...hit,
      }),
      signal: controller.signal,
    })
      .catch(() => {
        // Non-blocking drop on transient jitter
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });
  }

  /** Syncs unlocked doors, shortcut levers, and keys across co-op partners. */
  public sendWorldUnlock(delta: Partial<RoomWorldState>): void {
    const room = this.room;
    if (!room || room.mode !== 'online') return;
    const cfg = getConfig();
    if (!cfg.configured || cfg.provider !== 'builtin' || !isBrowserOnline()) return;

    const payload: Partial<RoomWorldState> = {};
    if (delta.openedDoors && delta.openedDoors.length > 0) payload.openedDoors = delta.openedDoors;
    if (delta.openedShortcuts && delta.openedShortcuts.length > 0) payload.openedShortcuts = delta.openedShortcuts;
    if (delta.unlockedKeys && delta.unlockedKeys.length > 0) payload.unlockedKeys = delta.unlockedKeys;
    if (!payload.openedDoors && !payload.openedShortcuts && !payload.unlockedKeys) return;

    this.mergeAndEmitWorldState(payload);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    void fetch(this.endpoint(`/rooms/${encodeURIComponent(room.code)}/world`), {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify({
        playerId: this.playerId,
        ...payload,
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { worldState?: Partial<RoomWorldState> } | null) => {
        if (body?.worldState) {
          this.mergeAndEmitWorldState(body.worldState);
        }
      })
      .catch(() => {
        // Non-blocking best-effort sync
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });
  }

  public async createRoom(meta?: { name?: string; skin?: string; roomId?: string }): Promise<RoomActionResult> {
    if (this.inFlight && this.room) {
      return { ok: true, room: { ...this.room } };
    }

    this.closedNotice = false;
    const code = generateRoomCode();
    const now = new Date().toISOString();
    const cfg = getConfig();

    const makeLocalFallback = (): RoomActionResult => {
      const localRoom: ActiveRoom = {
        code,
        role: 'host',
        status: 'waiting',
        mode: 'local',
        peerCount: 1,
        maxPeers: 2,
        hostRoomId: meta?.roomId ?? null,
        createdAt: now,
      };
      this.connection = 'offline';
      this.setRoom(localRoom);
      return { ok: true, room: localRoom, warningCode: 'network_fallback' };
    };

    if (!cfg.configured || !isBrowserOnline()) {
      return makeLocalFallback();
    }

    this.inFlight = true;
    this.connection = 'connecting';
    this.emit();

    try {
      const res =
        cfg.provider === 'supabase'
          ? await this.fetchWithRetry(this.endpoint('/shehab_rooms'), {
              method: 'POST',
              headers: this.buildHeaders({ Prefer: 'return=minimal' }),
              body: JSON.stringify({
                code,
                host_id: this.playerId,
                status: 'waiting',
                updated_at: now,
              }),
            })
          : await this.fetchWithRetry(this.endpoint('/rooms'), {
              method: 'POST',
              headers: this.buildHeaders(),
              body: JSON.stringify({
                code,
                hostId: this.playerId,
                name: meta?.name ?? 'Host',
                skin: meta?.skin ?? 'eclipse_knight',
                roomId: meta?.roomId,
              }),
            });

      if (!res.ok) {
        return makeLocalFallback();
      }

      const data = (await res.json().catch(() => ({}))) as {
        room?: { hostRoomId?: string | null; peerCount?: number; maxPeers?: number };
        peers?: PeerPlayerState[];
      };
      if (data.peers) this.applyPeersFromServer(data.peers);

      const onlineRoom: ActiveRoom = {
        code,
        role: 'host',
        status: 'waiting',
        mode: 'online',
        peerCount: typeof data.room?.peerCount === 'number' ? data.room.peerCount : 1,
        maxPeers: typeof data.room?.maxPeers === 'number' ? data.room.maxPeers : 2,
        hostRoomId: data.room?.hostRoomId ?? meta?.roomId ?? null,
        createdAt: now,
      };
      this.connection = 'online';
      this.pushEvent('connected');
      this.setRoom(onlineRoom);
      return { ok: true, room: onlineRoom };
    } catch {
      return makeLocalFallback();
    } finally {
      this.inFlight = false;
    }
  }

  public async joinRoom(
    rawCode: string,
    meta?: { name?: string; skin?: string }
  ): Promise<RoomActionResult> {
    const code = normalizeRoomCode(rawCode);
    if (code.length !== ROOM_CODE_LENGTH) {
      return { ok: false, errorCode: 'invalid_code' };
    }
    if (this.inFlight) {
      return { ok: false, errorCode: 'server_error' };
    }

    this.closedNotice = false;
    const now = new Date().toISOString();
    const cfg = getConfig();

    if (this.room && this.room.code === code && this.room.mode === 'local') {
      return { ok: true, room: { ...this.room }, warningCode: 'network_fallback' };
    }

    if (!cfg.configured || !isBrowserOnline()) {
      this.connection = 'offline';
      this.emit();
      return { ok: false, errorCode: 'offline' };
    }

    this.inFlight = true;
    this.connection = 'connecting';
    this.emit();

    try {
      if (cfg.provider === 'supabase') {
        const lookup = await this.fetchWithRetry(
          this.endpoint(`/shehab_rooms?code=eq.${encodeURIComponent(code)}&limit=1`),
          { method: 'GET', headers: this.buildHeaders() }
        );
        if (!lookup.ok) {
          this.connection = 'offline';
          this.emit();
          return { ok: false, errorCode: 'server_error' };
        }
        const rows = (await lookup.json()) as Array<Record<string, unknown>>;
        const row = Array.isArray(rows) ? rows[0] : undefined;
        if (!row) {
          this.connection = 'online';
          this.emit();
          return { ok: false, errorCode: 'not_found' };
        }
        const existingGuest = typeof row.guest_id === 'string' ? row.guest_id : '';
        if (existingGuest && existingGuest !== this.playerId && row.host_id !== this.playerId) {
          this.connection = 'online';
          this.emit();
          return { ok: false, errorCode: 'room_full' };
        }

        const isHost = row.host_id === this.playerId;
        const patch = await this.fetchWithRetry(
          this.endpoint(`/shehab_rooms?code=eq.${encodeURIComponent(code)}`),
          {
            method: 'PATCH',
            headers: this.buildHeaders({ Prefer: 'return=minimal' }),
            body: JSON.stringify({
              guest_id: isHost ? row.guest_id ?? null : this.playerId,
              status: isHost ? (row.guest_id ? 'connected' : 'waiting') : 'connected',
              updated_at: now,
            }),
          }
        );
        if (!patch.ok) {
          this.connection = 'offline';
          this.emit();
          return { ok: false, errorCode: 'server_error' };
        }

        const joinedRoom: ActiveRoom = {
          code,
          role: isHost ? 'host' : 'guest',
          status: isHost ? (row.guest_id ? 'connected' : 'waiting') : 'connected',
          mode: 'online',
          peerCount: isHost ? (row.guest_id ? 2 : 1) : 2,
          maxPeers: 2,
          hostRoomId: null,
          createdAt: typeof row.updated_at === 'string' ? row.updated_at : now,
        };
        this.connection = 'online';
        this.pushEvent('connected');
        this.setRoom(joinedRoom);
        return { ok: true, room: joinedRoom };
      }

      const res = await this.fetchWithRetry(
        this.endpoint(`/rooms/${encodeURIComponent(code)}/join`),
        {
          method: 'POST',
          headers: this.buildHeaders(),
          body: JSON.stringify({
            playerId: this.playerId,
            name: meta?.name ?? 'Knight',
            skin: meta?.skin ?? 'eclipse_knight',
          }),
        }
      );

      if (res.status === 404) {
        this.connection = 'online';
        this.emit();
        return { ok: false, errorCode: 'not_found' };
      }
      if (res.status === 409) {
        this.connection = 'online';
        this.emit();
        return { ok: false, errorCode: 'room_full' };
      }
      if (!res.ok) {
        this.connection = 'offline';
        this.emit();
        return { ok: false, errorCode: 'server_error' };
      }

      const payload = (await res.json().catch(() => ({}))) as {
        role?: RoomRole;
        room?: {
          status?: string;
          peerCount?: number;
          maxPeers?: number;
          hostRoomId?: string | null;
          boss?: BossSyncState | null;
          createdAt?: string;
        };
        peers?: PeerPlayerState[];
      };

      if (payload.peers) this.applyPeersFromServer(payload.peers);

      const role: RoomRole = payload.role === 'host' ? 'host' : 'guest';
      const status: 'waiting' | 'connected' =
        payload.room?.status === 'waiting' && role === 'host' ? 'waiting' : 'connected';

      const joinedRoom: ActiveRoom = {
        code,
        role,
        status,
        mode: 'online',
        peerCount:
          typeof payload.room?.peerCount === 'number'
            ? payload.room.peerCount
            : status === 'connected'
              ? 2
              : 1,
        maxPeers: typeof payload.room?.maxPeers === 'number' ? payload.room.maxPeers : 2,
        hostRoomId:
          typeof payload.room?.hostRoomId === 'string' ? payload.room.hostRoomId : null,
        createdAt:
          typeof payload.room?.createdAt === 'string' ? payload.room.createdAt : now,
      };
      this.connection = 'online';
      this.pushEvent('connected');
      this.setRoom(joinedRoom);
      if (role === 'guest' && payload.room?.boss) {
        this.emitBossState(payload.room.boss);
      }
      return { ok: true, room: joinedRoom };
    } catch (err) {
      this.connection = 'offline';
      this.emit();
      return { ok: false, errorCode: mapFetchError(err) };
    } finally {
      this.inFlight = false;
    }
  }

  public async refreshRoom(): Promise<ActiveRoom | null> {
    if (!this.room || this.room.mode !== 'online') return this.room;
    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) {
      this.connection = 'offline';
      this.emit();
      return this.room;
    }

    try {
      const code = this.room.code;
      if (cfg.provider === 'supabase') {
        const res = await this.fetchWithRetry(
          this.endpoint(`/shehab_rooms?code=eq.${encodeURIComponent(code)}&limit=1`),
          { method: 'GET', headers: this.buildHeaders() },
          1
        );
        if (!res.ok) return this.room;
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        const row = Array.isArray(rows) ? rows[0] : undefined;
        if (!row) {
          this.closedNotice = true;
          this.pushEvent('closed');
          this.setRoom(null);
          return null;
        }
        const status: 'waiting' | 'connected' =
          row.status === 'connected' || Boolean(row.guest_id) ? 'connected' : 'waiting';
        const updated: ActiveRoom = {
          ...this.room,
          status,
          peerCount: status === 'connected' ? 2 : 1,
        };
        this.connection = 'online';
        this.setRoom(updated);
        return updated;
      }

      const res = await this.fetchWithRetry(
        this.endpoint(`/rooms/${encodeURIComponent(code)}`),
        { method: 'GET', headers: this.buildHeaders() },
        1
      );
      if (res.status === 404) {
        this.closedNotice = true;
        this.pushEvent('closed');
        this.setRoom(null);
        return null;
      }
      if (!res.ok) return this.room;
      const data = (await res.json()) as {
        status?: string;
        guestId?: string | null;
        hasGuest?: boolean;
        peerCount?: number;
        maxPeers?: number;
        hostRoomId?: string | null;
        boss?: BossSyncState | null;
        peers?: PeerPlayerState[];
      };

      if (data.peers) this.applyPeersFromServer(data.peers);
      if (this.room.role === 'guest' && data.boss) {
        this.emitBossState(data.boss);
      }

      const status: 'waiting' | 'connected' =
        data?.status === 'connected' || Boolean(data?.guestId) || Boolean(data?.hasGuest)
          ? 'connected'
          : 'waiting';
      const updated: ActiveRoom = {
        ...this.room,
        status,
        peerCount:
          typeof data.peerCount === 'number'
            ? data.peerCount
            : status === 'connected'
              ? 2
              : 1,
        maxPeers: typeof data.maxPeers === 'number' ? data.maxPeers : 2,
        hostRoomId:
          typeof data.hostRoomId === 'string' ? data.hostRoomId : this.room.hostRoomId,
      };
      this.clearReconnectTimers();
      this.reconnectAttempts = 0;
      this.connection = 'online';
      this.setRoom(updated);
      return updated;
    } catch {
      if (this.reconnectAttempts >= this.MAX_RECONNECT_ATTEMPTS) {
        this.clearReconnectTimers();
        this.reconnectAttempts = 0;
        this.disconnectEventStream();
        this.connection = 'offline';
        this.emit();
      } else {
        this.connection = 'reconnecting';
        this.pushEvent('reconnecting');
        this.emit();
        if (this.room) this.scheduleReconnect(this.room.code);
      }
      return this.room;
    }
  }

  public async retryConnection(): Promise<ActiveRoom | null> {
    if (!this.room || this.room.mode !== 'online') return this.room;
    this.clearReconnectTimers();
    this.reconnectAttempts = 0;
    this.disconnectEventStream();
    if (!getConfig().configured || !isBrowserOnline()) {
      this.connection = 'offline';
      this.emit();
      return this.room;
    }
    this.connection = 'connecting';
    this.emit();
    const updated = await this.refreshRoom();
    const nextConn = this.getSnapshot().connection;
    if (this.room && this.room.mode === 'online' && nextConn === 'online') {
      this.connectEventStream(this.room.code);
    } else if (nextConn === 'connecting') {
      this.connection = 'offline';
      this.emit();
    }
    return updated;
  }

  public async leaveRoom(): Promise<void> {
    const prev = this.room;
    this.clearReconnectTimers();
    this.reconnectAttempts = 0;
    this.closedNotice = false;
    this.setRoom(null);
    if (!prev || prev.mode !== 'online') return;

    const cfg = getConfig();
    if (!cfg.configured || !isBrowserOnline()) return;

    try {
      if (cfg.provider === 'supabase') {
        if (prev.role === 'host') {
          await this.fetchWithRetry(
            this.endpoint(`/shehab_rooms?code=eq.${encodeURIComponent(prev.code)}`),
            { method: 'DELETE', headers: this.buildHeaders() },
            0
          );
        } else {
          await this.fetchWithRetry(
            this.endpoint(`/shehab_rooms?code=eq.${encodeURIComponent(prev.code)}`),
            {
              method: 'PATCH',
              headers: this.buildHeaders({ Prefer: 'return=minimal' }),
              body: JSON.stringify({
                guest_id: null,
                status: 'waiting',
                updated_at: new Date().toISOString(),
              }),
            },
            0
          );
        }
      } else {
        await this.fetchWithRetry(
          this.endpoint(`/rooms/${encodeURIComponent(prev.code)}`),
          {
            method: prev.role === 'host' ? 'DELETE' : 'POST',
            headers: this.buildHeaders(),
            body:
              prev.role === 'host'
                ? undefined
                : JSON.stringify({ action: 'leave', playerId: this.playerId }),
          },
          0
        );
      }
    } catch {
      // Non-blocking best-effort cleanup
    }
  }

  public async copyRoomCode(code: string): Promise<boolean> {
    const clean = normalizeRoomCode(code);
    if (!clean) return false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(clean);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const el = document.createElement('textarea');
      el.value = clean;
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
}

export const roomsService = new RoomsService();
