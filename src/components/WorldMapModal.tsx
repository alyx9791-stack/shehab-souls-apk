import { useMemo } from 'react';
import { BookOpen, Compass, Flame, Key, Lock, Skull, Sparkles, X } from 'lucide-react';
import { BOSS_TIERS } from '../game/bosses';
import { getNpcsInRoom } from '../game/expansions';
import { LanguageCode, SaveData, ShrineId } from '../game/types';
import {
  getTotalLoreNotes,
  getTotalSecretWalls,
  getWorldCompletionPct,
  SHRINES,
  WORLD_ROOMS,
} from '../game/world';
import {
  getBossLocalized,
  getExpansionStrings,
  getKeyLabel,
  getNpcText,
  getRoomNameLocalized,
  getTierName,
  getUiStrings,
  getWorldStrings,
} from '../i18n';

interface WorldMapModalProps {
  open: boolean;
  save: SaveData;
  lang: LanguageCode;
  canFastTravel: boolean;
  onFastTravel?: (shrineId: ShrineId) => void;
  onClose: () => void;
}

const CELL_W = 86;
const CELL_H = 54;
const ROOM_W = 58;
const ROOM_H = 30;
const PAD = 38;

export function WorldMapModal({
  open,
  save,
  lang,
  canFastTravel,
  onFastTravel,
  onClose,
}: WorldMapModalProps) {
  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const e = getExpansionStrings(lang);

  const layout = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const r of WORLD_ROOMS) {
      if (r.mapX < minX) minX = r.mapX;
      if (r.mapX > maxX) maxX = r.mapX;
      if (r.mapY < minY) minY = r.mapY;
      if (r.mapY > maxY) maxY = r.mapY;
    }
    const cols = maxX - minX + 1;
    const rows = maxY - minY + 1;
    const width = cols * CELL_W + PAD * 2;
    const height = rows * CELL_H + PAD * 2;

    const pos = new Map<string, { cx: number; cy: number }>();
    for (const r of WORLD_ROOMS) {
      pos.set(r.id, {
        cx: PAD + (r.mapX - minX) * CELL_W + CELL_W / 2,
        cy: PAD + (r.mapY - minY) * CELL_H + CELL_H / 2,
      });
    }

    const tierColor = new Map<number, string>(BOSS_TIERS.map((bt) => [bt.id, bt.accentHex]));

    // Deduplicate room-to-room edges
    const seen = new Set<string>();
    const edges: Array<{
      key: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      locked: boolean;
      isShortcut: boolean;
      discovered: boolean;
    }> = [];

    for (const r of WORLD_ROOMS) {
      const p1 = pos.get(r.id)!;
      for (const ex of r.exits) {
        const pair = [r.id, ex.toRoomId].sort().join('__');
        if (seen.has(pair)) continue;
        const p2 = pos.get(ex.toRoomId);
        if (!p2) continue;
        seen.add(pair);
        const target = WORLD_ROOMS.find((rm) => rm.id === ex.toRoomId);
        const rDisc = save.discoveredRooms.includes(r.id);
        const tDisc = target ? save.discoveredRooms.includes(target.id) : false;
        const locked = Boolean(ex.requiresKey && !save.unlockedKeys.includes(ex.requiresKey));
        const isShortcut = Boolean(ex.shortcutId);
        edges.push({
          key: pair,
          x1: p1.cx,
          y1: p1.cy,
          x2: p2.cx,
          y2: p2.cy,
          locked,
          isShortcut,
          discovered: rDisc || tDisc,
        });
      }
    }

    return { width, height, pos, edges, tierColor };
  }, [save.discoveredRooms, save.unlockedKeys]);

  if (!open) return null;

  const completionPct = getWorldCompletionPct(save);
  const totalWalls = getTotalSecretWalls();
  const totalLore = getTotalLoreNotes();

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/86 backdrop-blur-sm p-2 sm:p-5">
      <div className="w-full max-w-5xl max-h-[94dvh] flex flex-col obsidian-panel animate-panel-enter overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#c69a52]/20 bg-[#14100d]/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="h-5 w-5 text-[#e6b355] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-semibold tracking-[0.1em] text-[#f3ece0] truncate">
                {w.worldMap}
              </h2>
              <p className="text-[10px] sm:text-xs text-[#9c9284] font-mono-num truncate">
                {w.progress} {completionPct}% · {w.roomsFound} {save.discoveredRooms.length}/{WORLD_ROOMS.length} ·{' '}
                {w.shrinesLit} {save.discoveredShrines.length}/{SHRINES.length} · {w.secrets}{' '}
                {save.brokenWalls.length}/{totalWalls} · {w.loreNotes} {save.readLore.length}/{totalLore}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center obsidian-btn-ghost shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Region strip */}
        <div className="flex items-center gap-2 px-4 py-2 overflow-x-auto no-scrollbar border-b border-[#261f19] bg-[#110e0b]">
          {BOSS_TIERS.map((tier) => (
            <div key={tier.id} className="flex items-center gap-1.5 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 text-[#bfb3a0]">
              <span className="inline-block h-2.5 w-2.5 border border-black/50" style={{ backgroundColor: tier.accentHex }} />
              <span>{getTierName(lang, tier.id)}</span>
            </div>
          ))}
        </div>

        {/* Interactive SVG map (locked dir="ltr" so spatial grid stays accurate in Arabic RTL) */}
        <div dir="ltr" className="relative flex-1 overflow-auto bg-[#0a0807] p-2">
          <div className="min-w-fit mx-auto flex justify-center">
            <svg
              width={layout.width}
              height={layout.height}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="block select-none"
            >
              {/* Faint gothic blueprint grid */}
              <defs>
                <pattern id="mapGrid" width="43" height="27" patternUnits="userSpaceOnUse">
                  <path d="M 43 0 L 0 0 0 27" fill="none" stroke="#221b15" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width={layout.width} height={layout.height} fill="url(#mapGrid)" />

              {/* Connections */}
              {layout.edges.map((e) => (
                <line
                  key={e.key}
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke={
                    e.locked
                      ? '#b84237'
                      : e.isShortcut
                        ? '#73ba8e'
                        : e.discovered
                          ? '#7a6852'
                          : '#2e2720'
                  }
                  strokeWidth={e.discovered ? 2.4 : 1.4}
                  strokeDasharray={e.locked ? '4 3' : e.isShortcut ? '2 3' : undefined}
                  opacity={e.discovered ? 0.92 : 0.45}
                />
              ))}

              {/* Rooms */}
              {WORLD_ROOMS.map((room) => {
                const p = layout.pos.get(room.id)!;
                const discovered = save.discoveredRooms.includes(room.id);
                const isCurrent = save.currentRoomId === room.id;
                const isShrine = Boolean(room.shrineId);
                const shrineLit = room.shrineId ? save.discoveredShrines.includes(room.shrineId) : false;
                const hasBoss = Boolean(room.bossId);
                const bossSlain = room.bossId ? save.defeatedBosses.includes(room.bossId) : false;
                const hasGuilt = save.guilt?.roomId === room.id;
                const roomNpcs = getNpcsInRoom(room.id);
                const accent = layout.tierColor.get(room.regionTier) ?? '#d99b4c';
                const travelable = Boolean(canFastTravel && room.shrineId && shrineLit && onFastTravel);

                const bossName = room.bossId ? getBossLocalized(lang, room.bossId).name : '';
                const npcNames = roomNpcs.map((n) => getNpcText(lang, n.id).name).join(', ');
                const localizedRoom = getRoomNameLocalized(lang, room.id, room.name);
                const titleText = discovered
                  ? `${localizedRoom}${hasBoss ? ` — ${bossName}` : ''}${roomNpcs.length > 0 ? ` (${npcNames})` : ''}`
                  : w.undiscovered;

                return (
                  <g
                    key={room.id}
                    transform={`translate(${p.cx - ROOM_W / 2}, ${p.cy - ROOM_H / 2})`}
                    onClick={() => {
                      if (travelable && room.shrineId && onFastTravel) {
                        onFastTravel(room.shrineId);
                      }
                    }}
                    className={travelable ? 'cursor-pointer' : undefined}
                  >
                    <title>{titleText}</title>
                    <rect
                      width={ROOM_W}
                      height={ROOM_H}
                      rx={2}
                      fill={
                        isCurrent
                          ? '#2f2214'
                          : discovered
                            ? '#1d1712'
                            : '#100d0b'
                      }
                      stroke={
                        isCurrent
                          ? '#f5c784'
                          : travelable
                            ? '#f5b971'
                            : discovered
                              ? accent
                              : '#2c251f'
                      }
                      strokeWidth={isCurrent ? 2.4 : travelable ? 1.8 : 1.2}
                      strokeDasharray={room.isSecret && !discovered ? '3 2' : undefined}
                      opacity={discovered || isCurrent ? 1 : 0.42}
                    />

                    {/* Subtle top accent strip */}
                    {discovered && (
                      <rect
                        x={1}
                        y={1}
                        width={ROOM_W - 2}
                        height={3}
                        fill={accent}
                        opacity={0.75}
                      />
                    )}

                    {/* Room Icon */}
                    {isShrine && (
                      <circle
                        cx={ROOM_W / 2}
                        cy={ROOM_H / 2 + 1}
                        r={5}
                        fill={shrineLit ? '#f5b971' : '#574a3e'}
                      />
                    )}
                    {hasBoss && !isShrine && discovered && (
                      <circle
                        cx={ROOM_W / 2}
                        cy={ROOM_H / 2 + 1}
                        r={5}
                        fill={bossSlain ? '#5ea87d' : '#c94134'}
                        stroke="#0c0908"
                        strokeWidth={1}
                      />
                    )}
                    {!hasBoss && !isShrine && room.isSecret && discovered && (
                      <rect
                        x={ROOM_W / 2 - 4}
                        y={ROOM_H / 2 - 3}
                        width={8}
                        height={8}
                        fill="#a488d9"
                        transform={`rotate(45 ${ROOM_W / 2} ${ROOM_H / 2 + 1})`}
                      />
                    )}
                    {hasGuilt && (
                      <circle
                        cx={ROOM_W - 8}
                        cy={9}
                        r={4}
                        fill="#6de0ff"
                        stroke="#0b0907"
                        strokeWidth={1}
                      />
                    )}
                    {roomNpcs.length > 0 && discovered && (
                      <rect
                        x={ROOM_W - 11}
                        y={ROOM_H - 11}
                        width={6}
                        height={6}
                        fill="#7bd39c"
                        stroke="#0b0907"
                        strokeWidth={0.8}
                        transform={`rotate(45 ${ROOM_W - 8} ${ROOM_H - 8})`}
                      />
                    )}
                    {isCurrent && (
                      <circle
                        cx={10}
                        cy={ROOM_H / 2 + 1}
                        r={3.5}
                        fill="#fff5dc"
                      />
                    )}
                    {!discovered && !isCurrent && (
                      <text
                        x={ROOM_W / 2}
                        y={ROOM_H / 2 + 4}
                        textAnchor="middle"
                        fontSize={10}
                        fill="#453b31"
                      >
                        ?
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Bottom Legend + Keys Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-[#c69a52]/20 bg-[#14100d]/90 text-[10px] sm:text-xs text-[#b5aa99]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#fff5dc]" />
              {w.currentLocation}
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 text-[#f5b971]" />
              {w.shrineLegend}
            </span>
            <span className="inline-flex items-center gap-1">
              <Skull className="h-3 w-3 text-[#c94134]" />
              {w.bossRoomLegend}
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[#a488d9]" />
              {w.secretRoomLegend}
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-[#b84237]" />
              {w.lockedGateLegend}
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="h-3 w-3 text-[#73ba8e]" />
              {w.shortcutLegend}
            </span>
            {save.guilt && (
              <span className="inline-flex items-center gap-1 text-[#7ce2ff]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#6de0ff]" />
                {e.shadeMapMarker} ({save.guilt.embers.toLocaleString()})
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[#9ce0b8]">
              <span className="h-2 w-2 rotate-45 bg-[#7bd39c]" />
              NPC
            </span>
          </div>

          {save.unlockedKeys.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[#e8c682]">
              <Key className="h-3 w-3" />
              {save.unlockedKeys.map((k) => (
                <span key={k} className="px-1.5 py-0.5 border border-[#735c36] bg-[#1e1811] text-[10px]">
                  {getKeyLabel(lang, k)}
                </span>
              ))}
            </div>
          )}

          {canFastTravel && (
            <span className="text-[11px] text-[#f5b971]">{w.clickShrineTravel}</span>
          )}
        </div>
      </div>
    </div>
  );
}
