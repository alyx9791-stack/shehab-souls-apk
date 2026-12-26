import {
  Compass,
  Flame,
  Gamepad2,
  Key,
  Maximize2,
  Minimize2,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getBossById } from '../game/bosses';
import { BUFF_META } from '../game/progression';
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
  getNpcText,
  getProgressionStrings,
  getResourceLabel,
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
  activeRoomCode?: string | null;
  activeRoomConnected?: boolean;
  activeRoomPeerCount?: number;
  activeRoomMaxPeers?: number;
  onOpenRoom?: () => void;
  onSkipBossIntro?: () => void;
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
  activeRoomCode,
  activeRoomConnected,
  activeRoomPeerCount,
  activeRoomMaxPeers,
  onOpenRoom,
  onSkipBossIntro,
}: BossHudProps) {
  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const v = getViewportStrings(lang);
  const p = getProgressionStrings(lang);
  const e = getExpansionStrings(lang);
  const m = getMenuStrings(lang);
  const boss = getBossById(hud.bossId);
  const bossLoc = getBossLocalized(lang, hud.bossId);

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
        return 'PERFECT UNBLOCKABLE COUNTER';
      case 'note_finisher_executed':
        return 'CINEMATIC FINISHER';
      case 'note_clean_kill':
        return 'CLEAN KILL (+35% ASH)';
      case 'note_curse_bound':
        return 'BLOOD COVENANT BOUND';
      case 'note_curse_cleansed':
        return 'CURSE CLEANSED';
      case 'note_puzzle_solved':
        return 'PUZZLE SOLVED (+750 ASH)';
      case 'note_new_record':
        return 'NEW PERSONAL BEST TIME!';
      default:
        return 'NOTATION';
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
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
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
                  className="absolute inset-y-0 start-0 bg-gradient-to-r from-[#28593d] to-[#52a373]"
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
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center">
                <div className="font-display text-[11px] sm:text-xs font-semibold tracking-wider text-[#efe8dc]/95 truncate max-w-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                  {hud.roomName}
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
                <span>{activeRoomCode}</span>
                {activeRoomPeerCount !== undefined && (
                  <span className="text-[#c8bfb0] text-[9px] sm:text-[10px]">
                    {activeRoomPeerCount}/{activeRoomMaxPeers ?? 2}
                  </span>
                )}
              </button>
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
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#f5b971]" />
              )}
              <span>
                {hud.toast.kind === 'key'
                  ? formatStr(w.keyGranted, { key: hud.toast.label ?? '' })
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

      {/* Cinematic Skippable Boss Intro Nameplate (lower-third, leaves boss silhouette unobstructed) */}
      {hud.bossIntroActive && hud.bossActive && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[18%] sm:bottom-[10%] z-30 flex flex-col items-center px-4 gap-2">
          <div className="pointer-events-auto relative w-full max-w-md px-5 py-2.5 text-center bg-gradient-to-r from-transparent via-[#090706]/92 to-transparent border-y border-[#d99b4c]/55">
            <p className="font-display text-base sm:text-2xl font-bold tracking-[0.14em] text-[#f5d29c] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] truncate">
              {bossLoc.name}
            </p>
            <p className="text-[10px] sm:text-xs tracking-[0.18em] uppercase text-[#c7baa6] truncate mt-0.5">
              {bossLoc.title}
            </p>
            <div className="mt-1.5 h-[2px] w-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#d99b4c] to-[#f7dc8d]"
                style={{ width: `${Math.round(Math.max(0, Math.min(1, hud.bossIntroProgress ?? 0)) * 100)}%` }}
              />
            </div>
            {onSkipBossIntro && (
              <button
                type="button"
                onClick={onSkipBossIntro}
                className="mt-2 px-3.5 py-1 rounded-full border border-[#d99b4c]/70 bg-[#1e160e]/92 text-[10px] font-semibold tracking-[0.14em] text-[#f5d29c] hover:bg-[#332415] transition-colors"
              >
                {m.skipIntroBtn}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom: Left-Side Desktop Interact Prompt + Subtle Control Hint */}
      {!touchActive && (!hud.deathLifecycle || hud.deathLifecycle === 'alive') && hud.hp > 0 && (
        <div className="hud-desktop-hint pb-3 px-4 flex items-end justify-between gap-4">
          <div className="flex items-center">
            {hud.interactPrompt && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#d99b4c]/80 bg-[#16110c]/92 text-xs text-[#f5e3c1] shadow-lg whitespace-nowrap">
                <span className="px-1.5 py-0.5 rounded bg-[#2e2318] border border-[#b58742]/70 font-mono-num text-[10px] text-[#f5c784]">
                  E
                </span>
                <span className="font-medium">
                  {hud.interactPrompt.kind === 'npc'
                    ? `${e.talkPrompt} · ${getNpcText(lang, hud.interactPrompt.id as NpcId).name}`
                    : hud.interactPrompt.kind === 'door'
                      ? m.enterDoorPrompt
                      : hud.interactPrompt.label}
                </span>
              </div>
            )}
          </div>
          <p className="text-[10px] sm:text-[11px] font-mono-num text-[#b8ae9f]/65 tracking-wide text-end drop-shadow truncate">
            {w.worldHint} · {p.crawlHint} · [1/2/3] {e.spellsTitle}
          </p>
        </div>
      )}
    </div>
  );
}
