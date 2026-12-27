import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

type PeerAction =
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
type BossEventKind =
  | 'boss_spawn'
  | 'boss_intro_skip'
  | 'boss_phase'
  | 'boss_attack'
  | 'boss_stagger'
  | 'boss_defeated'
  | 'boss_reset';

interface RoomWorldState {
  openedDoors: string[];
  openedShortcuts: string[];
  unlockedKeys: string[];
}

interface PeerRecord {
  playerId: string;
  role: 'host' | 'guest';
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

interface BossHazardSync {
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

interface BossAttackSync {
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

interface BossSyncState {
  roomId: string;
  bossId: string;
  active: boolean;
  dead: boolean;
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
  seq: number;
  updatedAtMs: number;
}

interface RoomRecord {
  code: string;
  hostId: string;
  guestId: string | null;
  hostRoomId: string | null;
  status: 'waiting' | 'connected';
  peers: Map<string, PeerRecord>;
  boss: BossSyncState | null;
  bossSeq: number;
  worldState: RoomWorldState;
  processedHitIds: string[];
  processedHitSet: Set<string>;
  createdAt: string;
  updatedAt: string;
  lastActivityMs: number;
}

interface SseClient {
  playerId: string;
  res: Response;
}

const PORT = Number(process.env.PORT) || 3000;
const MAX_ROOMS = 500;
const MAX_PEERS = 2;
const MAX_HIT_IDS = 300;
const MAX_HAZARDS = 16;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const CODE_RE = /^[A-Z0-9]{6}$/;
const PLAYER_ID_RE = /^[a-zA-Z0-9_-]{6,48}$/;
const ROOM_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const SKIN_RE = /^[a-zA-Z0-9_-]{1,40}$/;
const HIT_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;
const VALID_ACTIONS = new Set<PeerAction>([
  'idle',
  'run',
  'sprint',
  'slide',
  'crawl',
  'door',
  'jump',
  'dash',
  'attack',
  'heal',
  'dead',
]);
const VALID_BOSS_EVENTS = new Set<BossEventKind>([
  'boss_spawn',
  'boss_intro_skip',
  'boss_phase',
  'boss_attack',
  'boss_stagger',
  'boss_defeated',
  'boss_reset',
]);
const VALID_HAZARD_KINDS = new Set<BossHazardSync['kind']>([
  'wave',
  'ring',
  'pool',
  'meteor',
  'pillar',
  'bolt',
  'boomerang',
  'shock',
]);

const rooms = new Map<string, RoomRecord>();
const sseClients = new Map<string, Set<SseClient>>();

function sanitizeCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toUpperCase();
  return CODE_RE.test(clean) ? clean : null;
}

function sanitizePlayerId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return PLAYER_ID_RE.test(clean) ? clean : null;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[^\p{L}\p{N}\s._-]/gu, '').trim().slice(0, 24);
  return clean || fallback;
}

function sanitizeRoomId(raw: unknown, fallback = 'courtyard_shrine'): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim();
  return ROOM_ID_RE.test(clean) ? clean : fallback;
}

function sanitizeSkin(raw: unknown, fallback = 'ash_knight'): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim();
  return SKIN_RE.test(clean) ? clean : fallback;
}

function sanitizeBossId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return ROOM_ID_RE.test(clean) ? clean : null;
}

const WORLD_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const MAX_WORLD_IDS = 128;

function sanitizeWorldIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!WORLD_ID_RE.test(clean) || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= MAX_WORLD_IDS) break;
  }
  return out;
}

function mergeWorldState(
  target: RoomWorldState,
  incoming: { openedDoors?: unknown; openedShortcuts?: unknown; unlockedKeys?: unknown }
): boolean {
  let changed = false;
  const mergeList = (dest: string[], raw: unknown) => {
    const clean = sanitizeWorldIds(raw);
    if (clean.length === 0) return;
    const set = new Set(dest);
    for (const id of clean) {
      if (!set.has(id) && dest.length < MAX_WORLD_IDS) {
        dest.push(id);
        set.add(id);
        changed = true;
      }
    }
  };
  mergeList(target.openedDoors, incoming.openedDoors);
  mergeList(target.openedShortcuts, incoming.openedShortcuts);
  mergeList(target.unlockedKeys, incoming.unlockedKeys);
  return changed;
}

function sanitizeColor(raw: unknown): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.trim())) {
    return raw.trim();
  }
  return '#e89552';
}

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeHazards(raw: unknown): BossHazardSync[] {
  if (!Array.isArray(raw)) return [];
  const out: BossHazardSync[] = [];
  for (const item of raw.slice(0, MAX_HAZARDS)) {
    if (!item || typeof item !== 'object') continue;
    const h = item as Record<string, unknown>;
    const kind =
      typeof h.kind === 'string' && VALID_HAZARD_KINDS.has(h.kind as BossHazardSync['kind'])
        ? (h.kind as BossHazardSync['kind'])
        : 'wave';
    out.push({
      id: Math.round(clampNum(h.id, 0, 1_000_000_000, 0)),
      kind,
      x: Math.round(clampNum(h.x, -2000, 12000, 0) * 10) / 10,
      y: Math.round(clampNum(h.y, -2000, 4000, 0) * 10) / 10,
      vx: Math.round(clampNum(h.vx, -2500, 2500, 0)),
      vy: Math.round(clampNum(h.vy, -2500, 2500, 0)),
      w: Math.round(clampNum(h.w, 0, 1200, 40)),
      h: Math.round(clampNum(h.h, 0, 1200, 40)),
      radius: Math.round(clampNum(h.radius, 0, 800, 20)),
      maxRadius: Math.round(clampNum(h.maxRadius, 0, 1000, 120)),
      life: Number(clampNum(h.life, 0, 30, 1).toFixed(2)),
      maxLife: Number(clampNum(h.maxLife, 0.05, 30, 1).toFixed(2)),
      warmup: Number(clampNum(h.warmup, 0, 10, 0).toFixed(2)),
      damage: Math.round(clampNum(h.damage, 0, 999, 10)),
      color: sanitizeColor(h.color),
      pogoable: Boolean(h.pogoable),
    });
  }
  return out;
}

function sanitizeAttack(raw: unknown): BossAttackSync | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  const phase: BossAttackSync['phase'] =
    a.phase === 'active' || a.phase === 'recover' ? a.phase : 'windup';
  const counterHint: BossAttackSync['counterHint'] =
    a.counterHint === 'jump' || a.counterHint === 'slide' || a.counterHint === 'dash'
      ? a.counterHint
      : undefined;
  return {
    type: typeof a.type === 'string' ? a.type.slice(0, 40) : 'slash',
    phase,
    timer: Number(clampNum(a.timer, 0, 15, 0).toFixed(2)),
    windup: Number(clampNum(a.windup, 0, 10, 0.4).toFixed(2)),
    active: Number(clampNum(a.active, 0, 10, 0.2).toFixed(2)),
    recover: Number(clampNum(a.recover, 0, 10, 0.4).toFixed(2)),
    facingDir: a.facingDir === -1 ? -1 : 1,
    rangeX: Math.round(clampNum(a.rangeX, 0, 1200, 120)),
    rangeY: Math.round(clampNum(a.rangeY, 0, 800, 90)),
    innerRadius: Math.round(clampNum(a.innerRadius, 0, 400, 0)),
    damage: Math.round(clampNum(a.damage, 0, 999, 15)),
    parryable: Boolean(a.parryable),
    unblockable: Boolean(a.unblockable),
    counterHint,
  };
}

function sanitizeBossState(raw: unknown, room: RoomRecord): BossSyncState | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Record<string, unknown>;
  const bossId = sanitizeBossId(b.bossId);
  if (!bossId) return null;
  room.bossSeq += 1;
  const maxHp = Math.round(clampNum(b.maxHp, 1, 999999, 500));
  return {
    roomId: sanitizeRoomId(b.roomId, room.hostRoomId ?? 'courtyard_shrine'),
    bossId,
    active: Boolean(b.active),
    dead: Boolean(b.dead),
    hp: Math.round(clampNum(b.hp, 0, maxHp, maxHp)),
    maxHp,
    posture: Math.round(clampNum(b.posture, 0, 5000, 0)),
    maxPosture: Math.round(clampNum(b.maxPosture, 1, 5000, 100)),
    phase: b.phase === 2 ? 2 : 1,
    phaseTransitioning: Boolean(b.phaseTransitioning),
    staggered: Boolean(b.staggered),
    fainted: Boolean(b.fainted),
    dazePct: Number(clampNum(b.dazePct, 0, 1, 0).toFixed(2)),
    x: Math.round(clampNum(b.x, -2000, 12000, 240) * 10) / 10,
    y: Math.round(clampNum(b.y, -2000, 4000, 440) * 10) / 10,
    vx: Math.round(clampNum(b.vx, -2500, 2500, 0)),
    vy: Math.round(clampNum(b.vy, -2500, 2500, 0)),
    facing: b.facing === -1 ? -1 : 1,
    hitFlash: Number(clampNum(b.hitFlash, 0, 1, 0).toFixed(2)),
    attack: sanitizeAttack(b.attack),
    hazards: sanitizeHazards(b.hazards),
    seq: room.bossSeq,
    updatedAtMs: Date.now(),
  };
}

function recordHitId(room: RoomRecord, hitId: string): boolean {
  if (room.processedHitSet.has(hitId)) return false;
  room.processedHitSet.add(hitId);
  room.processedHitIds.push(hitId);
  if (room.processedHitIds.length > MAX_HIT_IDS) {
    const dropped = room.processedHitIds.shift();
    if (dropped) room.processedHitSet.delete(dropped);
  }
  return true;
}

function toPublicPeers(room: RoomRecord) {
  return Array.from(room.peers.values()).map((p) => ({
    playerId: p.playerId,
    role: p.role,
    name: p.name,
    skin: p.skin,
    roomId: p.roomId,
    x: p.x,
    y: p.y,
    vx: p.vx,
    vy: p.vy,
    facing: p.facing,
    action: p.action,
    hp: p.hp,
    maxHp: p.maxHp,
    updatedAtMs: p.updatedAtMs,
  }));
}

function toPublicRoom(room: RoomRecord) {
  return {
    code: room.code,
    status: room.status,
    hasGuest: Boolean(room.guestId),
    peerCount: room.peers.size,
    maxPeers: MAX_PEERS,
    hostRoomId: room.hostRoomId,
    boss: room.boss,
    worldState: room.worldState,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

function makeDefaultPeer(
  playerId: string,
  role: 'host' | 'guest',
  name: string,
  roomId: string,
  skin: string
): PeerRecord {
  return {
    playerId,
    role,
    name,
    skin,
    roomId,
    x: role === 'host' ? 220 : 270,
    y: 440,
    vx: 0,
    vy: 0,
    facing: 1,
    action: 'idle',
    hp: 100,
    maxHp: 100,
    updatedAtMs: Date.now(),
  };
}

function broadcastRoomEvent(
  code: string,
  event: string,
  payload: unknown,
  excludePlayerId?: string,
  onlyPlayerId?: string
): void {
  const clients = sseClients.get(code);
  if (!clients || clients.size === 0) return;
  const chunk = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (excludePlayerId && client.playerId === excludePlayerId) continue;
    if (onlyPlayerId && client.playerId !== onlyPlayerId) continue;
    try {
      client.res.write(chunk);
    } catch {
      clients.delete(client);
    }
  }
}

function pruneExpiredRooms(): void {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.lastActivityMs > ROOM_TTL_MS) {
      rooms.delete(code);
      broadcastRoomEvent(code, 'room:closed', { code, reason: 'expired' });
      sseClients.delete(code);
    }
  }
  if (rooms.size > MAX_ROOMS) {
    const oldest = Array.from(rooms.values()).sort(
      (a, b) => a.lastActivityMs - b.lastActivityMs
    );
    const excess = rooms.size - MAX_ROOMS;
    for (let i = 0; i < excess; i++) {
      const target = oldest[i];
      rooms.delete(target.code);
      broadcastRoomEvent(target.code, 'room:closed', { code: target.code, reason: 'evicted' });
      sseClients.delete(target.code);
    }
  }
}

const pruneTimer = setInterval(pruneExpiredRooms, 5 * 60 * 1000);
pruneTimer.unref?.();

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  // Allow same-origin and Capacitor Android WebView requests to /api/*
  app.use('/api', (req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    if (
      origin &&
      (origin.startsWith('capacitor://') ||
        origin.startsWith('http://localhost') ||
        origin.startsWith('https://localhost') ||
        origin === 'null')
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Accept,x-api-key');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Create a room (idempotent for same code + hostId)
  app.post('/api/rooms', (req: Request, res: Response) => {
    pruneExpiredRooms();
    const code = sanitizeCode(req.body?.code);
    const hostId = sanitizePlayerId(req.body?.hostId);
    if (!code || !hostId) {
      res.status(400).json({ error: 'Invalid room code or player ID.' });
      return;
    }

    const hostName = sanitizeName(req.body?.name, 'Host');
    const hostSkin = sanitizeSkin(req.body?.skin);
    const hostRoomId =
      typeof req.body?.roomId === 'string' && ROOM_ID_RE.test(req.body.roomId.trim())
        ? req.body.roomId.trim()
        : null;

    const existing = rooms.get(code);
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    if (existing) {
      if (existing.hostId === hostId) {
        existing.lastActivityMs = nowMs;
        existing.updatedAt = nowIso;
        if (hostRoomId) existing.hostRoomId = hostRoomId;
        res.status(200).json({
          room: toPublicRoom(existing),
          peers: toPublicPeers(existing),
        });
        return;
      }
      res.status(409).json({ error: 'Room code already exists.' });
      return;
    }

    const peers = new Map<string, PeerRecord>();
    peers.set(
      hostId,
      makeDefaultPeer(hostId, 'host', hostName, hostRoomId ?? 'courtyard_shrine', hostSkin)
    );

    const room: RoomRecord = {
      code,
      hostId,
      guestId: null,
      hostRoomId,
      status: 'waiting',
      peers,
      boss: null,
      bossSeq: 0,
      worldState: { openedDoors: [], openedShortcuts: [], unlockedKeys: [] },
      processedHitIds: [],
      processedHitSet: new Set<string>(),
      createdAt: nowIso,
      updatedAt: nowIso,
      lastActivityMs: nowMs,
    };
    rooms.set(code, room);
    res.status(201).json({
      room: toPublicRoom(room),
      peers: toPublicPeers(room),
    });
  });

  // Get room state + full roster + authoritative boss
  app.get('/api/rooms/:code', (req: Request, res: Response) => {
    pruneExpiredRooms();
    const code = sanitizeCode(req.params.code);
    if (!code) {
      res.status(400).json({ error: 'Invalid room code.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    room.lastActivityMs = Date.now();
    res.json({
      ...toPublicRoom(room),
      peers: toPublicPeers(room),
    });
  });

  // Real-time Server-Sent Events stream for instant room, peer, and authoritative boss sync
  app.get('/api/rooms/:code/events', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.query.playerId) ?? '';
    if (!code) {
      res.status(400).end();
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let set = sseClients.get(code);
    if (!set) {
      set = new Set();
      sseClients.set(code, set);
    }
    const client: SseClient = { playerId, res };
    set.add(client);

    // Immediately push current room roster, peer positions, and active boss state
    res.write(
      `event: room:updated\ndata: ${JSON.stringify({
        ...toPublicRoom(room),
        peers: toPublicPeers(room),
        reason: 'sync',
      })}\n\n`
    );
    if (room.boss && playerId !== room.hostId) {
      res.write(`event: boss:state\ndata: ${JSON.stringify(room.boss)}\n\n`);
    }

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      const current = sseClients.get(code);
      if (current) {
        current.delete(client);
        if (current.size === 0) {
          sseClients.delete(code);
        }
      }
    });
  });

  // Join an existing room (idempotent for same guestId or hostId)
  app.post('/api/rooms/:code/join', (req: Request, res: Response) => {
    pruneExpiredRooms();
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    if (!code || !playerId) {
      res.status(400).json({ error: 'Invalid room code or player ID.' });
      return;
    }

    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }

    const name = sanitizeName(req.body?.name, room.hostId === playerId ? 'Host' : 'Knight');
    const skin = sanitizeSkin(req.body?.skin);
    const nowIso = new Date().toISOString();
    room.lastActivityMs = Date.now();
    room.updatedAt = nowIso;

    if (room.hostId === playerId) {
      const existingHost = room.peers.get(playerId);
      if (existingHost) {
        existingHost.name = name;
        existingHost.skin = skin;
        existingHost.updatedAtMs = Date.now();
      } else {
        room.peers.set(
          playerId,
          makeDefaultPeer(playerId, 'host', name, room.hostRoomId ?? 'courtyard_shrine', skin)
        );
      }
      res.json({
        role: 'host',
        room: toPublicRoom(room),
        peers: toPublicPeers(room),
      });
      return;
    }

    if (room.guestId && room.guestId !== playerId) {
      res.status(409).json({ error: 'Room is full.' });
      return;
    }

    const isNewJoin = room.guestId !== playerId;
    room.guestId = playerId;
    room.status = 'connected';
    const spawnRoomId = room.hostRoomId ?? 'courtyard_shrine';

    const existingGuest = room.peers.get(playerId);
    if (existingGuest) {
      existingGuest.name = name;
      existingGuest.skin = skin;
      existingGuest.updatedAtMs = Date.now();
    } else {
      room.peers.set(
        playerId,
        makeDefaultPeer(playerId, 'guest', name, spawnRoomId, skin)
      );
    }

    const pub = toPublicRoom(room);
    const peers = toPublicPeers(room);
    if (isNewJoin) {
      broadcastRoomEvent(code, 'room:updated', {
        ...pub,
        peers,
        reason: 'joined',
        actorId: playerId,
      });
    }
    res.json({ role: 'guest', room: pub, peers });
  });

  // High-frequency real-time player state relay (15-20 Hz)
  app.post('/api/rooms/:code/sync', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    if (!code || !playerId) {
      res.status(400).end();
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).end();
      return;
    }
    if (room.hostId !== playerId && room.guestId !== playerId) {
      res.status(403).end();
      return;
    }

    const role: 'host' | 'guest' = room.hostId === playerId ? 'host' : 'guest';
    const prev = room.peers.get(playerId);
    const rawAction = req.body?.action;
    const action: PeerAction =
      typeof rawAction === 'string' && VALID_ACTIONS.has(rawAction as PeerAction)
        ? (rawAction as PeerAction)
        : prev?.action ?? 'idle';

    const roomId = sanitizeRoomId(req.body?.roomId, prev?.roomId ?? 'courtyard_shrine');
    const nowMs = Date.now();

    const updated: PeerRecord = {
      playerId,
      role,
      name: sanitizeName(req.body?.name, prev?.name ?? (role === 'host' ? 'Host' : 'Knight')),
      skin: sanitizeSkin(req.body?.skin, prev?.skin ?? 'ash_knight'),
      roomId,
      x: Math.round(clampNum(req.body?.x, -2000, 12000, prev?.x ?? 220) * 10) / 10,
      y: Math.round(clampNum(req.body?.y, -2000, 4000, prev?.y ?? 440) * 10) / 10,
      vx: Math.round(clampNum(req.body?.vx, -2500, 2500, 0)),
      vy: Math.round(clampNum(req.body?.vy, -2500, 2500, 0)),
      facing: req.body?.facing === -1 ? -1 : 1,
      action,
      hp: Math.round(clampNum(req.body?.hp, 0, 9999, prev?.hp ?? 100)),
      maxHp: Math.round(clampNum(req.body?.maxHp, 1, 9999, prev?.maxHp ?? 100)),
      updatedAtMs: nowMs,
    };

    room.peers.set(playerId, updated);
    room.lastActivityMs = nowMs;
    if (role === 'host') {
      room.hostRoomId = roomId;
    }

    broadcastRoomEvent(code, 'peer:state', updated, playerId);
    res.status(204).end();
  });

  // Authoritative Host boss state snapshot (15-20 Hz)
  app.post('/api/rooms/:code/boss/sync', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    if (!code || !playerId) {
      res.status(400).end();
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).end();
      return;
    }
    if (room.hostId !== playerId) {
      res.status(403).end();
      return;
    }

    const sanitized = sanitizeBossState(req.body?.boss, room);
    if (!sanitized) {
      if (room.boss !== null) {
        room.boss = null;
        broadcastRoomEvent(code, 'boss:event', {
          kind: 'boss_reset',
          roomId: room.hostRoomId ?? 'courtyard_shrine',
          bossId: '',
          seq: ++room.bossSeq,
        }, playerId);
      }
      res.status(204).end();
      return;
    }

    room.boss = sanitized;
    room.lastActivityMs = Date.now();
    broadcastRoomEvent(code, 'boss:state', sanitized, playerId);
    res.status(204).end();
  });

  // Authoritative Host discrete boss events (spawn, phase, attack, defeated, reset)
  app.post('/api/rooms/:code/boss/event', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    const kind = req.body?.kind;
    if (!code || !playerId || typeof kind !== 'string' || !VALID_BOSS_EVENTS.has(kind as BossEventKind)) {
      res.status(400).json({ error: 'Invalid boss event payload.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    if (room.hostId !== playerId) {
      res.status(403).json({ error: 'Only host can emit authoritative boss events.' });
      return;
    }

    const roomId = sanitizeRoomId(req.body?.roomId, room.hostRoomId ?? 'courtyard_shrine');
    const bossId = sanitizeBossId(req.body?.bossId) ?? '';
    const bossSnap = req.body?.boss ? sanitizeBossState(req.body.boss, room) : null;
    if (bossSnap) {
      room.boss = bossSnap;
    } else if (kind === 'boss_defeated' && room.boss && room.boss.bossId === bossId) {
      room.boss = { ...room.boss, hp: 0, dead: true, active: false, seq: ++room.bossSeq, updatedAtMs: Date.now() };
    } else if (kind === 'boss_reset') {
      room.boss = null;
    }

    const eventPayload = {
      kind,
      roomId,
      bossId,
      boss: bossSnap ?? room.boss,
      attackType: typeof req.body?.attackType === 'string' ? req.body.attackType.slice(0, 40) : undefined,
      phase: req.body?.phase === 2 ? 2 : 1,
      elapsedSec: typeof req.body?.elapsedSec === 'number' && Number.isFinite(req.body.elapsedSec)
        ? Math.max(0, Math.round(req.body.elapsedSec * 10) / 10)
        : undefined,
      seq: ++room.bossSeq,
    };

    room.lastActivityMs = Date.now();
    broadcastRoomEvent(code, 'boss:event', eventPayload, playerId);
    res.json({ ok: true, seq: eventPayload.seq });
  });

  // Authoritative deduplicated hit event (routed to Host so both players damage the same boss)
  app.post('/api/rooms/:code/boss/hit', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    const rawHitId = typeof req.body?.hitId === 'string' ? req.body.hitId.trim() : '';
    const bossId = sanitizeBossId(req.body?.bossId);
    if (!code || !playerId || !HIT_ID_RE.test(rawHitId) || !bossId) {
      res.status(400).json({ error: 'Invalid boss hit payload.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    if (room.hostId !== playerId && room.guestId !== playerId) {
      res.status(403).json({ error: 'Not a member of this room.' });
      return;
    }

    const damage = Math.round(clampNum(req.body?.damage, 0, 50000, 0));
    const posture = Math.round(clampNum(req.body?.posture, 0, 500, 0));
    if (damage <= 0 && posture <= 0) {
      res.status(400).json({ error: 'Hit must apply damage or posture.' });
      return;
    }

    if (!recordHitId(room, rawHitId)) {
      res.json({ ok: true, deduped: true });
      return;
    }

    const hitPayload = {
      hitId: rawHitId,
      attackerId: playerId,
      roomId: sanitizeRoomId(req.body?.roomId, room.hostRoomId ?? 'courtyard_shrine'),
      bossId,
      damage,
      posture,
      heavy: Boolean(req.body?.heavy),
      labelOverride:
        typeof req.body?.labelOverride === 'string'
          ? req.body.labelOverride.slice(0, 24)
          : undefined,
      ts: Date.now(),
    };

    room.lastActivityMs = Date.now();
    // Guest hit -> deliver to Host for authoritative HP/posture/phase/victory calculation
    // Host hit -> relay to Guest (if present) so Guest sees Host's hit numbers/sparks too
    if (playerId !== room.hostId) {
      broadcastRoomEvent(code, 'boss:hit', hitPayload, undefined, room.hostId);
    } else if (room.guestId) {
      broadcastRoomEvent(code, 'boss:hit', hitPayload, undefined, room.guestId);
    }
    res.json({ ok: true, deduped: false });
  });

  // Co-op world lock/unlock state sync (doors, lever shortcuts, and keys)
  app.post('/api/rooms/:code/world', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    if (!code || !playerId) {
      res.status(400).json({ error: 'Invalid world sync payload.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    if (room.hostId !== playerId && room.guestId !== playerId) {
      res.status(403).json({ error: 'Not a member of this room.' });
      return;
    }

    const changed = mergeWorldState(room.worldState, {
      openedDoors: req.body?.openedDoors,
      openedShortcuts: req.body?.openedShortcuts,
      unlockedKeys: req.body?.unlockedKeys,
    });
    room.lastActivityMs = Date.now();
    if (changed) {
      broadcastRoomEvent(code, 'world:sync', room.worldState, playerId);
    }
    res.json({ ok: true, worldState: room.worldState });
  });

  // Guest leaves room (or host closes via POST action)
  app.post('/api/rooms/:code', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    const playerId = sanitizePlayerId(req.body?.playerId);
    if (!code) {
      res.status(400).json({ error: 'Invalid room code.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(200).json({ ok: true });
      return;
    }

    if (playerId && room.hostId === playerId) {
      rooms.delete(code);
      broadcastRoomEvent(code, 'room:closed', { code, reason: 'host_left' });
      sseClients.delete(code);
      res.json({ ok: true });
      return;
    }

    if (!playerId || room.guestId === playerId) {
      const leftId = room.guestId;
      room.guestId = null;
      if (leftId) room.peers.delete(leftId);
      room.status = 'waiting';
      room.updatedAt = new Date().toISOString();
      room.lastActivityMs = Date.now();
      broadcastRoomEvent(code, 'room:updated', {
        ...toPublicRoom(room),
        peers: toPublicPeers(room),
        reason: 'left',
        actorId: leftId,
      });
    }
    res.json({ ok: true });
  });

  // Host deletes room (idempotent no-op if already missing)
  app.delete('/api/rooms/:code', (req: Request, res: Response) => {
    const code = sanitizeCode(req.params.code);
    if (!code) {
      res.status(400).json({ error: 'Invalid room code.' });
      return;
    }
    if (rooms.has(code)) {
      rooms.delete(code);
      broadcastRoomEvent(code, 'room:closed', { code, reason: 'host_left' });
      sseClients.delete(code);
    }
    res.json({ ok: true });
  });

  // Mount Vite middleware in dev, or serve dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(import.meta.dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shehab Souls server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Shehab Souls server:', err);
  process.exit(1);
});
