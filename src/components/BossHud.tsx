import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Compass,
  Flame,
  Gamepad2,
  Key,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getBossById } from '../game/bosses';
import type { StoryPathGuidance, WaypointHint } from '../game/gateGuidance';
import { BUFF_META } from '../game/progression';
import { getTitleById, getTitleName } from '../game/titlesRewards';
import { getInteractAnchorStyle } from '../game/uiConstants';
import {
  AshSpellId,
  BossBannerState,
  BuffKind,
  CharmId,
  HudSnapshot,
  LanguageCode,
  NpcId,
  StatusNoteKey,
  TraversalAbilityId,
} from '../game/types';
import {
  formatStr,
  getAbilityText,
  getBossLocalized,
  getBuffLabel,
  getCharmText,
  getExpansionStrings,
  getExtraStatusNote,
  getNpcText,
  getProgressionStrings,
  getResourceLabel,
  getRoomNameByEnglish,
  getSpellText,
  getTierName,
  getUiStrings,
  getViewportStrings,
  getWorldStrings,
} from '../i18n';
import { getMenuStrings } from '../i18n/menuTranslations';

interface BossHudProps {
  hud: HudSnapshot;
  lang: LanguageCode;
  embers: number;
  muted: boolean;
  touchActive: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onToggleFullscreen: () => void;
  onOpenMap: () => void;
  onPause: () => void;
  onInteract?: () => void;
  activeRoomCode?: string | null;
  activeRoomRole?: 'host' | 'guest' | null;
  activeRoomConnected?: boolean;
  activeRoomPeerCount?: number;
  activeRoomMaxPeers?: number;
  onOpenRoom?: () => void;
  onLeaveRoom?: () => void;
  onSkipBossIntro?: () => void;
  equippedTitleId?: string;
  waypointHint?: WaypointHint | null;
  onClearWaypoint?: () => void;
  storyGuidance?: StoryPathGuidance | null;
}

function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function BossHud({
  hud,
  lang,
  embers,
  muted,
  touchActive,
  isFullscreen,
  onToggleMute,
  onToggleTouch,
  onToggleFullscreen,
  onOpenMap,
  onPause,
  onInteract,
  activeRoomCode,
  activeRoomRole,
  activeRoomConnected,
  activeRoomPeerCount,
  activeRoomMaxPeers,
  onOpenRoom,
  onLeaveRoom,
  onSkipBossIntro,
  equippedTitleId,
  waypointHint,
  onClearWaypoint,
  storyGuidance,
}: BossHudProps) {
  const [confirmLeaveRoom, setConfirmLeaveRoom] = useState(false);
  const titleDef = getTitleById(equippedTitleId);
  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const v = getViewportStrings(lang);
  const p = getProgressionStrings(lang);
  const e = getExpansionStrings(lang);
  const m = getMenuStrings(lang);
  const boss = getBossById(hud.bossId);
  const bossLoc = getBossLocalized(lang, hud.bossId);
  const localizedRoomName = getRoomNameByEnglish(lang, hud.roomName);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpTrailPct = Math.max(hpPct, Math.min(100, (hud.hpTrail / hud.maxHp) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const stamTrailPct = Math.max(stamPct, Math.min(100, (hud.staminaTrail / hud.maxStamina) * 100));
  const xpPct = hud.xpToNext > 0 ? Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100)) : 100;
  const focusPct = hud.maxFocus > 0 ? Math.max(0, Math.min(100, (hud.focus / hud.maxFocus) * 100)) : 0;

  const bossHpPct = Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100));
  const bossTrailPct = Math.max(bossHpPct, Math.min(100, (hud.bossHpTrail / hud.bossMaxHp) * 100));
  const posturePct = Math.max(0, Math.min(100, (hud.bossPosture / hud.bossMaxPosture) * 100));

  const resolveNote = (key: StatusNoteKey): string => {
    switch (key) {
      case 'note_parried':
        return t.noteParried;
      case 'note_perfect_dodge':
        return t.notePerfectDodge;
      case 'note_staggered':
        return t.noteStaggered;
      case 'note_riposte':
        return t.noteRiposte;
      case 'note_pogo':
        return t.notePogo;
      case 'note_wall_broken':
        return w.noteWallBroken;
      case 'note_floor_broken':
        return e.noteFloorBroken;
      case 'note_shortcut':
        return w.noteShortcut;
      case 'note_door_opened':
        return w.noteDoorOpened;
      case 'note_key_found':
        return w.noteKeyFound;
      case 'note_guilt_reclaimed':
        return w.noteGuiltReclaimed;
      case 'note_shade_lost':
        return e.shadeLostPrev;
      case 'note_shrine_lit':
        return w.noteShrineLit;
      case 'note_locked':
        return w.noteLocked;
      case 'note_level_up':
        return p.levelUp;
      case 'note_chest_opened':
        return p.chestOpened;
      case 'note_quest_ready':
        return p.questReady;
      case 'note_spell_cast':
        return e.noteSpellCast;
      case 'note_ability_unlocked':
        return e.noteAbilityUnlocked;
      case 'note_charm_found':
        return e.noteCharmFound;
      case 'note_crown_deflect':
        return p.noteCrownDeflect;
      case 'note_guard_break':
        return p.noteGuardBreak;
      case 'note_daze_ko':
        return p.noteDazeKo;
      case 'note_gas_burst':
        return p.noteGasBurst;
      case 'note_knuckle_parry':
        return p.noteKnuckleParry;
      case 'note_unblockable_dodged':
      case 'note_finisher_executed':
      case 'note_clean_kill':
      case 'note_curse_bound':
      case 'note_curse_cleansed':
      case 'note_puzzle_solved':
      case 'note_new_record':
        return getExtraStatusNote(lang, key) ?? '';
      default:
        return lang === 'ar' ? 'إشعار' : 'NOTICE';
    }
  };

  const resolveBannerText = (banner: BossBannerState): string => {
    if (banner.kind === 'victory') return t.vanquished;
    if (banner.kind === 'defeat') return w.youFallenBanner;
    if (banner.kind === 'region') return getTierName(lang, banner.regionTier);
    const loc = getBossLocalized(lang, banner.bossId);
    if (banner.kind === 'phase2') {
      return `${t.phase2} · ${loc.phaseTwoCaption}`;
    }
    return `${loc.name}, ${loc.title}`;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[35] flex flex-col justify-between">
      {/* Responsive top HUD: single-row 3-zone bar in mobile landscape, compact 2-row in portrait */}
      <div className="hud-top-container">
        <div className="hud-top-grid">
          {/* Player Vitals */}
          <div className="hud-vitals flex flex-col gap-1">
            <div className="relative h-2 sm:h-2.5 w-full bg-[#0e0c0a]/90 border border-[#6e5f4d]/75 overflow-hidden shadow-sm">
              <div
                className="absolute inset-y-0 start-0 bg-[#e6b355]/80"
                style={{ width: `${hpTrailPct}%` }}
              />
              <div
                className="absolute inset-y-0 start-0 bg-gradient-to-r from-[#691616] via-[#9e2620] to-[#c43a2f]"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5 w-[86%]">
              <div className="relative h-1.5 flex-1 bg-[#0e0c0a]/90 border border-[#5c5247]/65 overflow-hidden">
                <div
                  className="absolute inset-y-0 start-0 bg-[#c2b270]/70"
                  style={{ width: `${stamTrailPct}%` }}
                />
                <div
                  className={`absolute inset-y-0 start-0 transition-colors ${
                    hud.staminaExhausted
                      ? 'bg-gradient-to-r from-[#7c2d12] to-[#d97706]'
                      : 'bg-gradient-to-r from-[#28593d] to-[#52a373]'
                  }`}
                  style={{ width: `${stamPct}%` }}
                />
              </div>
              <div
                className="relative h-1.5 w-11 sm:w-14 bg-[#0e0c0a]/90 border border-[#3d6d82]/75 overflow-hidden shrink-0"
                title={`${e.focusLabel}: ${Math.round(hud.focus)}/${hud.maxFocus}`}
              >
                <div
                  className="absolute inset-y-0 start-0 bg-gradient-to-r from-[#2b7a9c] to-[#7ce2ff]"
                  style={{ width: `${focusPct}%` }}
                />
              </div>
              <div className="relative h-[3px] w-8 sm:w-10 bg-[#0e0c0a]/90 border border-[#6e5633]/65 overflow-hidden shrink-0">
                <div
                  className="absolute inset-y-0 start-0 bg-gradient-to-r from-[#a67624] to-[#f7dc8d]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] leading-none font-mono-num text-[#d9d2c5]/90 whitespace-nowrap overflow-hidden">
              <span className="text-[#f5d29c] font-semibold">
                {p.levelShort}
                {hud.level}
              </span>
              {hud.ngPlusCycle > 0 && (
                <span className="text-[#e89552] font-semibold">
                  {formatStr(e.ngPlusCycleLabel, { n: hud.ngPlusCycle })}
                </span>
              )}
              <span aria-hidden="true" className="text-[#786e62]">·</span>
              <span>{hud.hp}/{hud.maxHp}</span>
              <span aria-hidden="true" className="text-[#786e62]">·</span>
              <span className="inline-flex items-center gap-0.5 text-[#f5b971]">
                <Flame className="h-2.5 w-2.5" />
                {hud.flasks}
              </span>
              <span aria-hidden="true" className="text-[#786e62]">·</span>
              <span className="text-[#b8ae9f] truncate">{embers} {t.ash}</span>
              {hud.activeBuff && (
                <>
                  <span aria-hidden="true" className="text-[#786e62]">·</span>
                  <span
                    className="font-semibold shrink-0"
                    style={{ color: BUFF_META[hud.activeBuff.kind].color }}
                  >
                    {getBuffLabel(lang, hud.activeBuff.kind)} {Math.ceil(hud.activeBuff.remainingSec)}s
                  </span>
                </>
              )}
              {hud.knuckleCounterReady && (
                <>
                  <span aria-hidden="true" className="text-[#786e62]">·</span>
                  <span className="font-semibold text-[#fbbf24] animate-pulse shrink-0">
                    {p.counterJabReady}
                  </span>
                </>
              )}
            </div>
            {equippedTitleId && (
              <div className="flex items-center">
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-[1px] border text-[9px] leading-tight font-medium max-w-[170px] truncate opacity-90"
                  style={{
                    color: titleDef.textColor,
                    borderColor: titleDef.borderColor,
                    backgroundColor: `${titleDef.bgColor}d9`,
                  }}
                >
                  <Award className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{getTitleName(lang, equippedTitleId)}</span>
                </span>
              </div>
            )}
          </div>

          {/* Center Slot: Boss Bar when actively fighting a guardian, else minimal zone badge */}
          <div className="hud-boss flex flex-col justify-center">
            {hud.bossActive ? (
              <>
                <div className="flex items-baseline justify-between gap-2 mb-0.5">
                  <h2 className="font-display text-[11px] sm:text-xs font-semibold tracking-wider leading-tight text-[#f2ece1] truncate min-w-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                    {hud.bossRushActive && hud.bossRushIndex && hud.bossRushTotal ? (
                      <span className="text-[#f5c784] font-mono-num me-1.5">
                        [{hud.bossRushIndex}/{hud.bossRushTotal}]
                      </span>
                    ) : null}
                    {bossLoc.name}{' '}
                    <span className="text-[#bfb3a0] font-normal hidden md:inline">· {bossLoc.title}</span>
                  </h2>
                  <span className="font-mono-num text-[10px] sm:text-[11px] leading-tight text-[#c5b9a6] shrink-0 whitespace-nowrap">
                    {hud.bossRushActive && hud.bossRushElapsedSec !== undefined
                      ? `${formatTime(hud.bossRushElapsedSec)} · `
                      : ''}
                    {hud.bossPhase === 2 ? t.phase2 : t.phase1} · {hud.bossHp}
                  </span>
                </div>
                <div className="relative h-2 sm:h-2.5 w-full bg-[#0c0a09]/92 border border-[#7c6a52]/75 overflow-hidden shadow-md">
                  <div
                    className="absolute inset-y-0 start-0 bg-[#e8b95b]/80"
                    style={{ width: `${bossTrailPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 start-0 transition-none"
                    style={{
                      width: `${bossHpPct}%`,
                      background:
                        boss.arenaTheme === 'frost'
                          ? 'linear-gradient(90deg, #3c5d6e 0%, #8ec1d9 100%)'
                          : boss.arenaTheme === 'crypt'
                            ? 'linear-gradient(90deg, #5c3510 0%, #e6a435 100%)'
                            : boss.arenaTheme === 'abyss'
                              ? 'linear-gradient(90deg, #521d38 0%, #cc5485 100%)'
                              : boss.arenaTheme === 'crown'
                                ? 'linear-gradient(90deg, #6b4e16 0%, #edd078 100%)'
                                : 'linear-gradient(90deg, #5c1313 0%, #b82f25 100%)',
                    }}
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20" />
                </div>
                <div className="relative h-[3px] w-full bg-[#0a0908]/85 mt-0.5 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-1/2 -translate-x-1/2 transition-all duration-100"
                    style={{
                      width: `${hud.bossStaggered ? 100 : posturePct}%`,
                      backgroundColor: hud.bossStaggered ? '#fbbf24' : '#c99a45',
                    }}
                  />
                </div>
                {((hud.bossDazePct ?? 0) > 0.01 || hud.bossFainted) && (
                  <div className="relative h-[2.5px] w-full bg-[#0a0d08]/85 mt-0.5 overflow-hidden">
                    <div
                      className="absolute inset-y-0 start-0 transition-all duration-100"
                      style={{
                        width: `${hud.bossFainted ? 100 : Math.min(100, Math.round((hud.bossDazePct ?? 0) * 100))}%`,
                        backgroundColor: hud.bossFainted ? '#facc15' : '#a3e635',
                      }}
                    />
                  </div>
                )}
                {hud.bossParryPunish && (
                  <div className="flex justify-center mt-0.5">
                    <span className="px-1.5 py-[1px] border border-[#7dd3fc]/80 bg-[#0c1d28]/90 text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#bae6fd] animate-pulse">
                      {lang === 'ar' ? 'نافذة رد!' : 'COUNTER OPEN'}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center">
                <div className="font-display text-[11px] sm:text-xs font-semibold tracking-wider text-[#efe8dc]/95 truncate max-w-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                  {localizedRoomName}
                </div>
                <div className="font-mono-num text-[10px] leading-tight text-[#b8ae9f]/85 truncate max-w-full">
                  {getTierName(lang, hud.regionTier)} · {hud.completionPct}%
                </div>
              </div>
            )}
          </div>

          {/* Utility Icon Controls */}
          <div className="hud-actions pointer-events-auto flex items-center gap-0.5 sm:gap-1 shrink-0">
            <span className="hidden lg:inline font-mono-num text-[10px] sm:text-[11px] text-[#b8ae9f] me-0.5">
              {formatTime(hud.playTimeSec)}
            </span>
            {activeRoomCode && onOpenRoom && (
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenRoom}
                  aria-label={`${lang === 'ar' ? 'الغرفة' : 'Room'} ${activeRoomCode}`}
                  title={`${lang === 'ar' ? 'الغرفة' : 'Room'} ${activeRoomCode}`}
                  className="flex h-7 sm:h-8 px-1.5 sm:px-2 items-center gap-1 border border-[#c69a52]/65 bg-[#1b150e]/88 text-[#f5d29c] hover:border-[#e6b355] hover:text-white transition-colors font-mono-num text-[10px] sm:text-[11px] tracking-wider shrink-0"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      activeRoomConnected
                        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]'
                        : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  <span dir="ltr">{activeRoomCode}</span>
                  {activeRoomPeerCount !== undefined && (
                    <span dir="ltr" className="text-[#c8bfb0] text-[9px] sm:text-[10px]">
                      {activeRoomPeerCount}/{activeRoomMaxPeers ?? 2}
                    </span>
                  )}
                </button>
                {onLeaveRoom && (
                  <button
                    type="button"
                    onClick={() => setConfirmLeaveRoom((v) => !v)}
                    aria-label={
                      activeRoomRole === 'host'
                        ? lang === 'ar'
                          ? 'إغلاق الغرفة'
                          : 'Close Room'
                        : lang === 'ar'
                          ? 'مغادرة الغرفة'
                          : 'Leave Room'
                    }
                    title={
                      activeRoomRole === 'host'
                        ? lang === 'ar'
                          ? 'إغلاق الغرفة'
                          : 'Close Room'
                        : lang === 'ar'
                          ? 'مغادرة الغرفة'
                          : 'Leave Room'
                    }
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border border-[#8a3c34]/70 bg-[#21100e]/90 text-[#f2bfb6] hover:bg-[#3a1915] hover:text-white transition-colors shrink-0"
                  >
                    <LogOut className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={onOpenMap}
              aria-label={w.map}
              title={w.map}
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border border-[#5c5247]/55 bg-[#12100e]/70 text-[#e6b355] hover:text-white transition-colors"
            >
              <Compass className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? v.exitFullscreen : v.fullscreen}
              title={isFullscreen ? v.exitFullscreen : v.fullscreen}
              className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border transition-colors ${
                isFullscreen
                  ? 'border-[#d99b4c]/70 bg-[#231c15]/80 text-[#f5c784]'
                  : 'border-[#5c5247]/50 bg-[#12100e]/65 text-[#c8bfb0] hover:text-white'
              }`}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleTouch}
              aria-label={t.toggleTouch}
              title={t.toggleTouch}
              className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border transition-colors ${
                touchActive
                  ? 'border-[#d99b4c]/65 bg-[#231c15]/80 text-[#f5c784]'
                  : 'border-[#5c5247]/50 bg-[#12100e]/65 text-[#9c9284] hover:text-[#e6dfd4]'
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={t.toggleMute}
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border border-[#5c5247]/50 bg-[#12100e]/65 text-[#c8bfb0] hover:text-white transition-colors"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label={t.pauseGame}
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border border-[#5c5247]/50 bg-[#12100e]/65 text-[#c8bfb0] hover:text-white transition-colors"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* In-game Close/Leave Room Confirmation Pill */}
        {confirmLeaveRoom && activeRoomCode && onLeaveRoom && (
          <div className="pointer-events-auto flex justify-end px-3 pt-1">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#b84237]/75 bg-[#1c0d0b]/95 shadow-lg text-[11px] text-[#f5d2cc]">
              <span className="font-medium">
                {activeRoomRole === 'host'
                  ? lang === 'ar'
                    ? 'إغلاق الغرفة؟'
                    : 'Close room?'
                  : lang === 'ar'
                    ? 'مغادرة الغرفة؟'
                    : 'Leave room?'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmLeaveRoom(false);
                  onLeaveRoom();
                }}
                className="px-2.5 py-0.5 border border-[#d95f52] bg-[#7a231b] hover:bg-[#962c22] text-white font-semibold"
              >
                {lang === 'ar' ? 'تأكيد' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmLeaveRoom(false)}
                className="px-2 py-0.5 border border-[#5a4e40] bg-[#1a1510] text-[#d4c5b2] hover:text-white"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        )}

        {/* Floating Status Note (Parry / Riposte / Secret / Shortcut / Shrine) */}
        {hud.statusNote && (
          <div className="flex justify-center">
            <div
              key={hud.statusNote.id}
              className={`hud-status-note mt-1 font-display text-xs sm:text-sm font-semibold tracking-[0.14em] leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
                hud.statusNote.tone === 'silver'
                  ? 'text-[#dff2fc]'
                  : hud.statusNote.tone === 'crimson'
                    ? 'text-[#f27468]'
                    : hud.statusNote.tone === 'emerald'
                      ? 'text-[#84dea6]'
                      : 'text-[#fbbf24]'
              }`}
            >
              {resolveNote(hud.statusNote.key)}
            </div>
          </div>
        )}

        {/* Pickup / Key Toast */}
        {hud.toast && (
          <div className="flex justify-center mt-1.5">
            <div
              key={hud.toast.id}
              className="inline-flex items-center gap-1.5 px-3 py-1 border border-[#b58742]/70 bg-[#120e0a]/90 text-[11px] sm:text-xs font-mono-num text-[#f5dca8] shadow-lg"
            >
              {hud.toast.kind === 'key' ? (
                <Key className="h-3.5 w-3.5 text-[#f5c784]" />
              ) : hud.toast.kind === 'checkpoint' ? (
                <Flame className="h-3.5 w-3.5 text-[#7dd3fc]" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#f5b971]" />
              )}
              <span>
                {hud.toast.kind === 'key'
                  ? formatStr(w.keyGranted, { key: hud.toast.label ?? '' })
                  : hud.toast.kind === 'checkpoint'
                    ? lang === 'ar'
                      ? `تم إشعال نقطة حفظ${hud.toast.label ? `: ${hud.toast.label}` : ''}`
                      : `Checkpoint Lit${hud.toast.label ? `: ${hud.toast.label}` : ''}`
                    : hud.toast.kind === 'xp'
                      ? `+${hud.toast.amount} ${p.xpLabel}`
                      : hud.toast.kind === 'skin'
                        ? `+${hud.toast.amount} ${p.toastSkinToken}`
                        : hud.toast.kind === 'flask'
                          ? `+${hud.toast.amount} ${p.toastFlaskRefill}`
                          : hud.toast.kind === 'quest'
                            ? p.toastQuestComplete
                            : hud.toast.kind === 'charm'
                              ? `${getCharmText(lang, (hud.toast.label as CharmId) || 'longnail').name} +`
                              : hud.toast.kind === 'notch'
                                ? `+${hud.toast.amount} ${e.notchesLabel}`
                                : hud.toast.kind === 'ability'
                                  ? `${getAbilityText(lang, (hud.toast.label as TraversalAbilityId) || 'double_jump').name} +`
                                  : hud.toast.kind === 'spell'
                                    ? `${getSpellText(lang, (hud.toast.label as AshSpellId) || 'vengeful_wave').name} +`
                                    : hud.toast.kind === 'shade'
                                      ? formatStr(e.shadeReclaimed, {
                                          ash: hud.toast.amount.toLocaleString(),
                                          xp: hud.toast.label ?? '0',
                                        })
                                      : hud.toast.kind === 'buff'
                                        ? `${getBuffLabel(lang, (hud.toast.label as BuffKind) || 'might')} +`
                                        : `+${hud.toast.amount} ${
                                            hud.toast.kind === 'ash' ? t.ash : getResourceLabel(lang, hud.toast.kind)
                                          }`}
              </span>
            </div>
          </div>
        )}

        {/* Optional Toggleable Objective Waypoint Arrow Pill */}
        {waypointHint && (
          <div className="pointer-events-auto flex justify-center mt-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#c69a52]/70 bg-[#14100b]/92 text-[10.5px] sm:text-xs text-[#f5dca8] shadow-md max-w-[min(62vw,460px)]">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2a1f12] border border-[#d99b4c]/70 text-[#f5c784] shrink-0">
                {waypointHint.direction === 'left' ? (
                  <ArrowLeft className="h-3 w-3" />
                ) : waypointHint.direction === 'right' ? (
                  <ArrowRight className="h-3 w-3" />
                ) : waypointHint.direction === 'top' ? (
                  <ArrowUp className="h-3 w-3" />
                ) : waypointHint.direction === 'bottom' ? (
                  <ArrowDown className="h-3 w-3" />
                ) : (
                  <Target className="h-3 w-3 text-emerald-400" />
                )}
              </span>
              <span className="truncate font-medium">
                {waypointHint.direction === 'here'
                  ? lang === 'ar'
                    ? `الهدف في هذه القاعة: ${waypointHint.label}`
                    : `Target in this room: ${waypointHint.label}`
                  : lang === 'ar'
                    ? `اتجه ${
                        waypointHint.direction === 'left'
                          ? 'يساراً'
                          : waypointHint.direction === 'right'
                            ? 'يميناً'
                            : waypointHint.direction === 'top'
                              ? 'أعلى'
                              : 'أسفل'
                      } نحو ${waypointHint.label}`
                    : `Go ${waypointHint.direction} → ${waypointHint.label}`}
              </span>
              {waypointHint.hops > 0 && (
                <span dir="ltr" className="text-[9.5px] font-mono-num text-[#cbbda7] shrink-0">
                  ({waypointHint.hops})
                </span>
              )}
              {onClearWaypoint && (
                <button
                  type="button"
                  onClick={onClearWaypoint}
                  aria-label={lang === 'ar' ? 'إلغاء التتبع' : 'Stop Tracking'}
                  className="ms-0.5 text-[#b8ae9f] hover:text-white shrink-0"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Story Path Tracker (non-blocking top banner when enabled & outside boss fight) */}
        {storyGuidance && !hud.bossActive && !waypointHint && (
          <div className="pointer-events-none flex justify-center mt-1 px-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 border border-[var(--theme-border)] bg-[#0f0c09]/84 backdrop-blur-sm text-[10.5px] sm:text-xs text-[#f5efe4] shadow-md max-w-[min(62vw,480px)]">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[var(--theme-border-strong)] bg-black/50 text-[var(--theme-accent-bright)] shrink-0">
                {storyGuidance.direction === 'left' ? (
                  <ArrowLeft className="h-3 w-3" />
                ) : storyGuidance.direction === 'right' ? (
                  <ArrowRight className="h-3 w-3" />
                ) : storyGuidance.direction === 'top' ? (
                  <ArrowUp className="h-3 w-3" />
                ) : storyGuidance.direction === 'bottom' ? (
                  <ArrowDown className="h-3 w-3" />
                ) : (
                  <Compass className="h-3 w-3" />
                )}
              </span>
              <span className="text-[var(--theme-accent-bright)] font-semibold shrink-0 hidden sm:inline">
                {storyGuidance.chapter}
              </span>
              <span aria-hidden="true" className="text-[#786e62] hidden sm:inline">·</span>
              <span className="truncate font-medium">{storyGuidance.objective}</span>
              {storyGuidance.hops > 0 && (
                <span dir="ltr" className="text-[9.5px] font-mono-num text-[#cbbda7] shrink-0">
                  ({storyGuidance.hops})
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Non-Blocking Top-Band Souls Banner (never obscures player or boss center) */}
      {hud.bossBanner && hud.bossBanner.kind !== 'intro' && (
        <div className="pointer-events-none fixed inset-x-0 top-[68px] sm:top-[76px] z-20 flex justify-center px-4">
          <div className="w-full max-w-lg py-1.5 px-5 text-center bg-gradient-to-r from-transparent via-[#0c0a08]/88 to-transparent border-y border-[#5c4f41]/45">
            <p
              className={`font-display text-sm sm:text-lg font-semibold tracking-[0.14em] animate-souls-banner px-2 truncate ${
                hud.bossBanner.tone === 'crimson'
                  ? 'text-[#d94a3f]'
                  : hud.bossBanner.tone === 'silver'
                    ? 'text-[#cbe5f2]'
                    : 'text-[#e8c682]'
              }`}
            >
              {resolveBannerText(hud.bossBanner)}
            </p>
          </div>
        </div>
      )}

      {/* Cinematic Skippable Boss Intro Nameplate & Elden Ring Letterbox Cutscene */}
      {hud.bossIntroActive && hud.bossActive && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-0 z-[25] h-12 sm:h-16 bg-black/95 transition-transform duration-300 animate-slide-down border-b border-[#d99b4c]/30" />
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[25] h-12 sm:h-16 bg-black/95 transition-transform duration-300 animate-slide-up border-t border-[#d99b4c]/30" />
          <div className="pointer-events-none fixed inset-x-0 bottom-[14%] sm:bottom-[11%] z-30 flex flex-col items-center px-4 gap-2">
            <div className="pointer-events-auto relative w-full max-w-lg px-6 py-3.5 text-center bg-gradient-to-r from-transparent via-[#090706]/95 to-transparent border-y-2 border-[#d99b4c]/70 shadow-2xl backdrop-blur-sm">
              <div className="absolute inset-0 bg-[#16100b]/40 pointer-events-none" />
              <div className="relative z-10 flex flex-col items-center gap-1">
                {hud.bossIntroStyle && (
                  <p className="text-[9px] sm:text-[10px] tracking-[0.28em] uppercase text-[#d99b4c]/90 font-semibold">
                    {(() => {
                      const ar = lang === 'ar';
                      switch (hud.bossIntroStyle) {
                        case 'feast_devour':
                          return ar ? 'وليمة الهالكين' : 'FEAST OF THE FALLEN';
                        case 'soul_harvest':
                          return ar ? 'حصاد الأرواح' : 'HARVEST OF SOULS';
                        case 'throne_ascent':
                          return ar ? 'صعود العرش' : 'ASCENT FROM THE THRONE';
                        case 'zenith_throne_eclipse':
                          return ar ? 'كسوف الشعلة الأولى' : 'ECLIPSE OF THE FIRST FLAME';
                        case 'scarlet_duelist_bloom':
                          return ar ? 'تفتح نصل القرمز' : 'SCARLET BLOOM AWAKENS';
                        case 'starscourge_gravity':
                          return ar ? 'جاذبية النجوم الساقطة' : 'SCOURGE OF FALLING STARS';
                        case 'serpent_coil':
                          return ar ? 'أفاعي اللهب الأبدي' : 'SERPENTS OF THE ABYSSAL PYRE';
                        case 'orbital_blades':
                          return ar ? 'شظايا السيادة الذهبية' : 'SHATTERED GOLDEN SOVEREIGN';
                        case 'oath_salute':
                          return ar ? 'ملك الخراب المنبوذ' : 'OMEN KING OF RUIN';
                        case 'chain_shatter':
                          return ar ? 'تحطيم الأغلال' : 'CHAINS UNBOUND';
                        case 'bell_toll':
                          return ar ? 'قرع الناقوس الأخير' : 'THE FINAL TOLL';
                        case 'eclipse_tear':
                          return ar ? 'انشقاق الكسوف القرمزي' : 'CRIMSON ECLIPSE REND';
                        default:
                          return ar ? 'سيد الرماد' : 'HEIR OF ASH';
                      }
                    })()}
                  </p>
                )}
                <p className="font-display text-lg sm:text-3xl font-bold tracking-[0.18em] text-[#f5d896] drop-shadow-[0_2px_12px_rgba(0,0,0,0.98)] truncate">
                  {bossLoc.name}
                </p>
                <p className="text-xs sm:text-sm tracking-[0.22em] uppercase text-[#c7b9a6] font-medium truncate">
                  {bossLoc.title}
                </p>
                <div className="mt-2 h-[2.5px] w-full max-w-xs bg-white/10 overflow-hidden rounded-full">
                  <div
                    className="h-full bg-gradient-to-r from-[#d99b4c] via-[#f7dc8d] to-[#d99b4c]"
                    style={{ width: `${Math.round(Math.max(0, Math.min(1, hud.bossIntroProgress ?? 0)) * 100)}%` }}
                  />
                </div>
                {onSkipBossIntro && (
                  <button
                    type="button"
                    onClick={onSkipBossIntro}
                    className="mt-2.5 px-4 py-1.5 rounded border border-[#d99b4c]/80 bg-[#1e160e]/95 text-[11px] font-semibold tracking-[0.16em] text-[#f5d29c] hover:bg-[#332415] hover:text-white transition-colors shadow-md"
                  >
                    {m.skipIntroBtn}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Unified Upper-Left Interact / Door / Sealed Prompt (non-touch / gamepad mode) */}
      {!touchActive && (!hud.deathLifecycle || hud.deathLifecycle === 'alive') && hud.hp > 0 && hud.interactPrompt && (
        <div dir="ltr" className="pointer-events-none fixed inset-0 z-[45]">
          <button
            type="button"
            onClick={() => onInteract?.()}
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            style={getInteractAnchorStyle(false, Boolean(waypointHint || (storyGuidance && !hud.bossActive)), 0.96)}
            className={`pointer-events-auto absolute inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs shadow-[0_6px_20px_rgba(0,0,0,0.72)] max-w-[min(280px,44vw)] transition-transform active:scale-95 ${
              hud.interactPrompt.kind === 'locked_gate'
                ? 'border-[#ef6f5a]/90 bg-gradient-to-r from-[#3a1612]/96 to-[#1d0b09]/95 text-[#fde68a]'
                : hud.interactPrompt.kind === 'door'
                  ? 'border-[#f5c784] bg-gradient-to-r from-[#5a3915]/96 to-[#241509]/95 text-[#fef3c7]'
                  : 'border-[#d99b4c]/85 bg-gradient-to-r from-[#2e2012]/96 to-[#16100a]/95 text-[#fef3c7]'
            }`}
          >
            <span className="px-1.5 py-0.5 rounded bg-[#2e2318] border border-[#b58742]/70 font-mono-num text-[10px] text-[#f5c784] shrink-0">
              E
            </span>
            {hud.interactPrompt.kind === 'locked_gate' && (
              <Lock className="h-3.5 w-3.5 text-[#fca5a5] shrink-0" />
            )}
            <span className="font-medium leading-tight text-start truncate">
              {hud.interactPrompt.kind === 'npc'
                ? `${e.talkPrompt} · ${getNpcText(lang, hud.interactPrompt.id as NpcId).name}`
                : hud.interactPrompt.kind === 'door'
                  ? m.enterDoorPrompt
                  : hud.interactPrompt.label}
            </span>
          </button>
        </div>
      )}

      {/* Bottom: Subtle Desktop Control Hint */}
      {!touchActive && (!hud.deathLifecycle || hud.deathLifecycle === 'alive') && hud.hp > 0 && (
        <div className="hud-desktop-hint pb-3 px-4 flex items-end justify-end gap-4">
          <p className="text-[10px] sm:text-[11px] font-mono-num text-[#b8ae9f]/65 tracking-wide text-end drop-shadow truncate">
            {w.worldHint} · {p.crawlHint} · [1/2/3] {e.spellsTitle}
          </p>
        </div>
      )}
    </div>
  );
}
