import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Compass,
  Crown,
  Eye,
  EyeOff,
  Flame,
  HeartPulse,
  Keyboard,
  KeyRound,
  Lock,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Sword,
  Swords,
  TrendingUp,
  Unlock,
  X,
} from 'lucide-react';
import {
  getOwnerAdminStrings,
  OWNER_PASSCODE,
  OWNER_WATERMARK,
  OwnerAdminState,
} from '../game/ownerAdmin';
import { InGameKeyboard } from './InGameKeyboard';
import {
  CHARACTER_SKINS,
  MAX_LEVEL,
  SWORD_QUESTS,
  SWORD_SKINS,
} from '../game/progression';
import { SHRINES, WORLD_ROOMS } from '../game/world';
import { getBossLocalized, getTierName } from '../i18n';
import { BossTierId, LanguageCode, RELICS, SaveData } from '../game/types';

interface OwnerPasscodeModalProps {
  open: boolean;
  lang: LanguageCode;
  onSuccess: () => void;
  onClose: () => void;
}

export function OwnerPasscodeModal({
  open,
  lang,
  onSuccess,
  onClose,
}: OwnerPasscodeModalProps) {
  const s = getOwnerAdminStrings(lang);
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const openedAtRef = useRef<number>(0);

  const attemptSubmit = (current: string) => {
    if (current.trim().toLowerCase() === OWNER_PASSCODE.toLowerCase()) {
      setValue('');
      setError(false);
      setShowPass(false);
      onSuccess();
    } else {
      setError(true);
    }
  };

  useEffect(() => {
    if (!open) {
      setValue('');
      setError(false);
      setShowPass(false);
      return;
    }
    openedAtRef.current = Date.now();
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        attemptSubmit(value);
      } else if (ev.key === 'Backspace') {
        ev.preventDefault();
        setValue((prev) => prev.slice(0, -1));
        setError(false);
      } else if (/^[a-zA-Z0-9]$/.test(ev.key)) {
        ev.preventDefault();
        setValue((prev) => (prev.length < 18 ? prev + ev.key : prev));
        setError(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open || typeof document === 'undefined') return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    attemptSubmit(value);
  };

  const handleBackdropClick = () => {
    if (Date.now() - openedAtRef.current < 350) return;
    onClose();
  };

  const maskedText = showPass ? value : '•'.repeat(value.length);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/82 backdrop-blur-md p-2 sm:p-3 overflow-hidden"
      onClick={handleBackdropClick}
    >
      <div
        className="w-full max-w-[560px] max-h-[96dvh] overflow-hidden obsidian-panel animate-panel-enter p-2.5 sm:p-3.5 flex flex-col gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound className="h-4 w-4 shrink-0" style={{ color: 'var(--theme-accent-bright)' }} />
            <h2 className="font-display text-sm sm:text-base font-semibold tracking-wider text-[#f3ece0] truncate">
              {s.passcodeTitle}
            </h2>
            <span className="hidden sm:inline text-[10px] text-[#94a3b8] truncate">
              · {s.passcodeSubtitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.cancel}
            className="flex h-8 w-8 items-center justify-center obsidian-btn-ghost shrink-0 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 min-h-0">
          <div className="relative flex items-center shrink-0">
            <input
              type="text"
              readOnly
              inputMode="none"
              tabIndex={-1}
              value={maskedText}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onFocus={(e) => e.currentTarget.blur()}
              placeholder={s.passcodePlaceholder}
              dir="ltr"
              style={{
                borderColor: error ? '#e05b4f' : 'var(--theme-border-strong)',
                color: 'var(--theme-accent-bright)',
                background: 'linear-gradient(180deg, rgba(6,10,18,0.88), rgba(10,16,28,0.92))',
              }}
              className="pointer-events-none select-none w-full h-[36px] sm:h-[40px] px-3 pe-10 rounded-lg border text-center font-mono-num text-sm sm:text-base tracking-[0.26em] placeholder:tracking-normal placeholder:text-xs placeholder:text-[#64748b] focus:outline-none shadow-[inset_0_1px_4px_rgba(0,0,0,0.5)]"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showPass ? 'Hide passcode' : 'Show passcode'}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowPass((v) => !v);
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="absolute end-1 h-8 w-8 flex items-center justify-center rounded-md text-[#94a3b8] hover:text-[#f8fafc] transition-colors"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <p className="text-[11px] text-[#f87171] font-medium leading-none text-center shrink-0">
              {s.passcodeInvalid}
            </p>
          )}

          <InGameKeyboard
            lang={lang}
            value={value}
            maxLength={18}
            allowCaseToggle
            defaultUppercase={false}
            compact
            onChange={(next) => {
              setValue(next);
              if (error) setError(false);
            }}
            onSubmit={() => attemptSubmit(value)}
            submitLabel={s.unlockSubmit}
          />
        </form>
      </div>
    </div>,
    document.body
  );
}

interface OwnerAdminModalProps {
  open: boolean;
  lang: LanguageCode;
  save: SaveData;
  adminState: OwnerAdminState;
  onUnlockAllSkins: () => void;
  onOpenWardrobe: () => void;
  onGrantMaxResources: () => void;
  onAddLevel: () => void;
  onAddXp: () => void;
  onSetMaxLevel: () => void;
  onCompleteAllQuests: () => void;
  onDiscoverAllShrines: () => void;
  onUnlockMaxBuild: () => void;
  onToggleUnlockGatesOnTeleport: () => void;
  onTeleportToZone: (roomId: string) => void;
  onToggleGodMode: () => void;
  onToggleOneHitKill: () => void;
  onResetHealPlayer: () => void;
  onLockAdmin: () => void;
  onClose: () => void;
}

const TIER_FILTERS: BossTierId[] = [1, 2, 3, 4, 5, 6];

export function OwnerAdminModal({
  open,
  lang,
  save,
  adminState,
  onUnlockAllSkins,
  onOpenWardrobe,
  onGrantMaxResources,
  onAddLevel,
  onAddXp,
  onSetMaxLevel,
  onCompleteAllQuests,
  onDiscoverAllShrines,
  onUnlockMaxBuild,
  onToggleUnlockGatesOnTeleport,
  onTeleportToZone,
  onToggleGodMode,
  onToggleOneHitKill,
  onResetHealPlayer,
  onLockAdmin,
  onClose,
}: OwnerAdminModalProps) {
  const s = getOwnerAdminStrings(lang);
  const [notice, setNotice] = useState<string | null>(null);
  const [zoneSearch, setZoneSearch] = useState('');
  const [searchPadOpen, setSearchPadOpen] = useState(false);
  const [tierFilter, setTierFilter] = useState<BossTierId | 'all'>('all');
  const timerRef = useRef<number | null>(null);
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    if (!open) {
      setNotice(null);
      setZoneSearch('');
      setSearchPadOpen(false);
      return;
    }
    openedAtRef.current = Date.now();
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [open, onClose]);

  const filteredRooms = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    return WORLD_ROOMS.filter((room) => {
      if (tierFilter !== 'all' && room.regionTier !== tierFilter) return false;
      if (!q) return true;
      const tierLocal = getTierName(lang, room.regionTier).toLowerCase();
      const tierEn = getTierName('en', room.regionTier).toLowerCase();
      const tierAr = getTierName('ar', room.regionTier).toLowerCase();
      const bossLocal = room.bossId ? getBossLocalized(lang, room.bossId).name.toLowerCase() : '';
      const bossTitle = room.bossId ? getBossLocalized(lang, room.bossId).title.toLowerCase() : '';
      return (
        room.name.toLowerCase().includes(q) ||
        room.id.toLowerCase().includes(q) ||
        tierLocal.includes(q) ||
        tierEn.includes(q) ||
        tierAr.includes(q) ||
        bossLocal.includes(q) ||
        bossTitle.includes(q)
      );
    });
  }, [zoneSearch, tierFilter, lang]);

  if (!open || typeof document === 'undefined') return null;

  const flashNotice = (label: string) => {
    setNotice(`${label} · ${s.feedbackApplied}`);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setNotice(null), 1800);
  };

  const handleBackdropClick = () => {
    if (Date.now() - openedAtRef.current < 420) return;
    onClose();
  };

  const skinsCount = `${save.unlockedSkins.length}/${CHARACTER_SKINS.length}`;
  const swordsCount = `${save.unlockedSwordSkins.length}/${SWORD_SKINS.length}`;
  const questsCount = `${save.claimedQuests.length}/${SWORD_QUESTS.length}`;
  const shrinesCount = `${save.discoveredShrines.length}/${SHRINES.length}`;
  const unlockedRelicCount = RELICS.filter(
    (r) => r.id !== 'none' && (save.defeatedBosses.includes(r.unlockedBy!) || save.unlockedRelics?.includes(r.id))
  ).length;
  const totalRelics = RELICS.filter((r) => r.id !== 'none').length;

  return createPortal(
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center bg-black/84 backdrop-blur-md p-2 sm:p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="w-full max-w-xl max-h-[94dvh] obsidian-panel animate-panel-enter flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-[#c69a52]/20 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Crown className="h-4 w-4 text-[#f0b45a] shrink-0" />
              <h2 className="font-display text-sm sm:text-lg font-semibold tracking-wider text-[#f5efe4] truncate">
                {s.adminTitle}
              </h2>
              <span
                dir="ltr"
                style={{
                  borderColor: 'var(--theme-border-strong)',
                  color: 'var(--theme-accent-bright)',
                  background: 'rgba(15, 23, 42, 0.72)',
                }}
                className="px-1.5 py-0.5 rounded border text-[10px] font-mono-num tracking-wider shrink-0"
              >
                {OWNER_WATERMARK}
              </span>
            </div>
            <p className="text-[11px] text-[#a89f91] mt-0.5 truncate">{s.adminSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.close}
            className="flex h-9 w-9 items-center justify-center obsidian-btn-ghost shrink-0 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Actions Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar touch-auto p-4 sm:p-5 flex flex-col gap-4">
          {/* Status Strip */}
          <div className="grid grid-cols-4 gap-2 px-3 py-2 border border-[#c69a52]/20 bg-[#0c0a08]/90 text-[11px] font-mono-num">
            <div>
              <div className="text-[#8e8373]">LV</div>
              <div className="text-[#f5d29c] font-semibold">
                {save.level}/{MAX_LEVEL}
              </div>
            </div>
            <div>
              <div className="text-[#8e8373]">SKINS</div>
              <div className="text-[#f3ece0]">
                {skinsCount} · {swordsCount}
              </div>
            </div>
            <div>
              <div className="text-[#8e8373]">QUESTS</div>
              <div className="text-[#f3ece0]">{questsCount}</div>
            </div>
            <div>
              <div className="text-[#8e8373]">SHRINES</div>
              <div className="text-[#f3ece0]">{shrinesCount}</div>
            </div>
          </div>

          {notice && (
            <div className="px-3 py-2 border border-[#52a373]/65 bg-[#122118] text-xs text-[#a4e3be] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="truncate">{notice}</span>
            </div>
          )}

          {/* Section 1: Stage / Zone Teleport */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbb68e] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#7ce2ff] shrink-0" />
              <span>{s.sectionTeleport}</span>
            </h3>

            {/* Search (uses custom in-game keyboard so native Android IME never opens) */}
            <div className="flex flex-col gap-1.5">
              <div className="relative flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-[#8e8373] pointer-events-none absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    readOnly
                    inputMode="none"
                    tabIndex={-1}
                    value={zoneSearch}
                    onFocus={(e) => e.currentTarget.blur()}
                    onClick={() => setSearchPadOpen((v) => !v)}
                    placeholder={s.teleportSearchPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    style={{
                      borderColor: searchPadOpen ? 'var(--theme-border-strong)' : undefined,
                    }}
                    className="select-none cursor-pointer w-full min-h-[40px] ps-9 pe-8 bg-[#090807] border border-[#5a4a37]/75 focus:outline-none text-xs text-[#f5efe4] placeholder:text-[#6f6559]"
                  />
                  {zoneSearch && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoneSearch('');
                      }}
                      aria-label={s.close}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#9c9284] hover:text-[#f5efe4]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle keyboard"
                  onClick={() => setSearchPadOpen((v) => !v)}
                  style={
                    searchPadOpen
                      ? {
                          background: 'linear-gradient(180deg, var(--theme-btn-pri-top), var(--theme-btn-pri-bot))',
                          borderColor: 'var(--theme-btn-pri-border)',
                          color: '#f8fafc',
                        }
                      : undefined
                  }
                  className="h-[40px] w-[40px] shrink-0 border border-[#5a4a37]/75 bg-[#090807] text-[#cbb68e] flex items-center justify-center"
                >
                  <Keyboard className="h-4 w-4" />
                </button>
              </div>
              {searchPadOpen && (
                <InGameKeyboard
                  lang={lang}
                  value={zoneSearch}
                  onChange={setZoneSearch}
                  showSpace
                  compact
                  onSubmit={() => setSearchPadOpen(false)}
                  submitLabel={lang === 'ar' ? 'تم' : 'DONE'}
                />
              )}
            </div>

            {/* Region / Tier Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setTierFilter('all')}
                className={`px-2.5 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  tierFilter === 'all'
                    ? 'border-[#d99b4c] bg-[#2a1e11] text-[#f5d896]'
                    : 'border-[#3d342a] bg-[#0f0c09] text-[#a89f91] hover:border-[#6e5c47]'
                }`}
              >
                {s.allTiersFilter}
              </button>
              {TIER_FILTERS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-2.5 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    tierFilter === tier
                      ? 'border-[#d99b4c] bg-[#2a1e11] text-[#f5d896]'
                      : 'border-[#3d342a] bg-[#0f0c09] text-[#a89f91] hover:border-[#6e5c47]'
                  }`}
                >
                  {getTierName(lang, tier)}
                </button>
              ))}
            </div>

            {/* Unlock Zone & Adjacent Gates Toggle */}
            <button
              type="button"
              onClick={onToggleUnlockGatesOnTeleport}
              className={`min-h-[44px] px-3 py-1.5 border text-start transition-colors flex items-center justify-between gap-2.5 ${
                adminState.unlockGatesOnTeleport
                  ? 'border-[#5aa5c7]/80 bg-[#0f1f29] text-[#c7ebfc]'
                  : 'border-[#4a3e31]/70 bg-[#120f0c] text-[#e6dfd4] hover:border-[#786651]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Unlock
                  className={`h-3.5 w-3.5 shrink-0 ${
                    adminState.unlockGatesOnTeleport ? 'text-[#7ce2ff]' : 'text-[#9c9284]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold truncate">{s.unlockAdjacentToggle}</div>
                  <div className="text-[10px] text-[#9c9284] truncate">{s.unlockAdjacentDesc}</div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 text-[10px] font-mono-num font-bold border shrink-0 ${
                  adminState.unlockGatesOnTeleport
                    ? 'border-[#5aa5c7] bg-[#5aa5c7] text-[#08131a]'
                    : 'border-[#3d342a] bg-[#0c0a08] text-[#8e8373]'
                }`}
              >
                {adminState.unlockGatesOnTeleport ? s.onLabel : s.offLabel}
              </span>
            </button>

            {/* Scrollable Stage List */}
            <div className="max-h-56 overflow-y-auto no-scrollbar touch-auto border border-[#c69a52]/20 bg-[#0b0907]/90 divide-y divide-[#332a20]/70">
              {filteredRooms.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-[#8e8373]">
                  {s.noMatchingZones}
                </div>
              ) : (
                filteredRooms.map((room) => {
                  const isCurrent = save.currentRoomId === room.id;
                  const tierLabel = getTierName(lang, room.regionTier);
                  const bossName = room.bossId ? getBossLocalized(lang, room.bossId).name : null;
                  const typeBadge = room.isHub
                    ? s.zoneHubBadge
                    : room.bossId
                      ? s.zoneBossBadge
                      : s.zoneAreaBadge;
                  return (
                    <div
                      key={room.id}
                      className={`px-3 py-2 flex items-center justify-between gap-2.5 ${
                        isCurrent ? 'bg-[#1f170e]' : 'hover:bg-[#15110d]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold text-[#f3ece0] truncate">
                            {room.name}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[9px] font-mono-num uppercase border shrink-0 ${
                              room.isHub
                                ? 'border-[#d99b4c]/55 text-[#f5d29c] bg-[#241a0f]'
                                : room.bossId
                                  ? 'border-[#b84438]/55 text-[#f2aba3] bg-[#24110f]'
                                  : 'border-[#4d4338]/70 text-[#b7ac9b] bg-[#14110e]'
                            }`}
                          >
                            {typeBadge}
                          </span>
                          {isCurrent && (
                            <span className="px-1.5 py-0.5 text-[9px] font-mono-num uppercase border border-[#52a373]/70 bg-[#12241a] text-[#9de4b9] shrink-0">
                              {s.currentZoneBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#9c9284] truncate mt-0.5">
                          <span>{tierLabel}</span>
                          {bossName ? <span> · {bossName}</span> : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTeleportToZone(room.id)}
                        className="min-h-[34px] px-2.5 text-[11px] font-semibold obsidian-btn-secondary hover:border-[#d99b4c] whitespace-nowrap shrink-0 flex items-center gap-1"
                      >
                        <Compass className="h-3 w-3 text-[#7ce2ff] shrink-0" />
                        <span>{s.teleportBtn}</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Section 2: Skins & Resources */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbb68e]">
              {s.sectionUnlocks}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onUnlockAllSkins();
                  flashNotice(s.unlockAllSkins);
                }}
                className="min-h-[44px] px-3 obsidian-btn-primary text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="truncate">{s.unlockAllSkins}</span>
              </button>
              <button
                type="button"
                onClick={onOpenWardrobe}
                className="min-h-[44px] px-3 obsidian-btn-secondary text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Sword className="h-4 w-4 shrink-0 text-[#f5c784]" />
                <span className="truncate">{s.openWardrobe}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onGrantMaxResources();
                flashNotice(s.grantMaxResources);
              }}
              className="min-h-[44px] px-3 obsidian-btn-secondary text-xs font-medium flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Flame className="h-4 w-4 text-[#f5b971] shrink-0" />
                <span className="truncate">{s.grantMaxResources}</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#f5d29c] shrink-0">
                {unlockedRelicCount}/{totalRelics}
              </span>
            </button>
          </div>

          {/* Section 3: Level, XP, Quests & Shrines */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbb68e]">
              {s.sectionProgression}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onAddLevel();
                  flashNotice(s.addOneLevel);
                }}
                className="min-h-[44px] px-2 obsidian-btn-secondary text-xs font-mono-num font-medium flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <TrendingUp className="h-3.5 w-3.5 text-[#f5c784] shrink-0" />
                <span>{s.addOneLevel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddXp();
                  flashNotice(s.addThousandXp);
                }}
                className="min-h-[44px] px-2 obsidian-btn-secondary text-xs font-mono-num font-medium flex items-center justify-center whitespace-nowrap"
              >
                {s.addThousandXp}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetMaxLevel();
                  flashNotice(s.maxLevelBtn);
                }}
                className="min-h-[44px] px-2 obsidian-btn-secondary text-xs font-medium flex items-center justify-center whitespace-nowrap"
              >
                {s.maxLevelBtn}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onCompleteAllQuests();
                  flashNotice(s.completeAllQuests);
                }}
                className="min-h-[44px] px-3 obsidian-btn-secondary text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4 text-[#e8c682] shrink-0" />
                <span className="truncate">{s.completeAllQuests}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDiscoverAllShrines();
                  flashNotice(s.discoverAllShrines);
                }}
                className="min-h-[44px] px-3 obsidian-btn-secondary text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Compass className="h-4 w-4 text-[#7ce2ff] shrink-0" />
                <span className="truncate">{s.discoverAllShrines}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onUnlockMaxBuild();
                flashNotice(s.unlockMaxBuild);
              }}
              className="min-h-[44px] px-3 obsidian-btn-secondary text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Crown className="h-4 w-4 text-[#f5c784] shrink-0" />
              <span className="truncate">{s.unlockMaxBuild}</span>
            </button>
          </div>

          {/* Section 4: Combat Cheats & Player Recovery */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbb68e]">
              {s.sectionCombat}
            </h3>

            <button
              type="button"
              onClick={onToggleGodMode}
              className={`min-h-[48px] px-3.5 py-2 border text-start transition-colors flex items-center justify-between gap-3 ${
                adminState.godMode
                  ? 'border-[#d99b4c] bg-[#291e12] text-[#f5d896]'
                  : 'border-[#4a3e31]/70 bg-[#120f0c] text-[#e6dfd4] hover:border-[#786651]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldAlert
                  className={`h-4 w-4 shrink-0 ${
                    adminState.godMode ? 'text-[#f5c784]' : 'text-[#9c9284]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{s.godMode}</div>
                  <div className="text-[11px] text-[#9c9284] truncate">{s.godModeDesc}</div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 text-[10px] font-mono-num font-bold border shrink-0 ${
                  adminState.godMode
                    ? 'border-[#d99b4c] bg-[#d99b4c] text-[#140e08]'
                    : 'border-[#3d342a] bg-[#0c0a08] text-[#8e8373]'
                }`}
              >
                {adminState.godMode ? s.onLabel : s.offLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleOneHitKill}
              className={`min-h-[48px] px-3.5 py-2 border text-start transition-colors flex items-center justify-between gap-3 ${
                adminState.oneHitKill
                  ? 'border-[#d64538] bg-[#281210] text-[#f7c5be]'
                  : 'border-[#4a3e31]/70 bg-[#120f0c] text-[#e6dfd4] hover:border-[#786651]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Swords
                  className={`h-4 w-4 shrink-0 ${
                    adminState.oneHitKill ? 'text-[#e85d50]' : 'text-[#9c9284]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{s.oneHitKill}</div>
                  <div className="text-[11px] text-[#9c9284] truncate">{s.oneHitKillDesc}</div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 text-[10px] font-mono-num font-bold border shrink-0 ${
                  adminState.oneHitKill
                    ? 'border-[#d64538] bg-[#d64538] text-[#140a09]'
                    : 'border-[#3d342a] bg-[#0c0a08] text-[#8e8373]'
                }`}
              >
                {adminState.oneHitKill ? s.onLabel : s.offLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetHealPlayer();
                flashNotice(s.resetHealPlayer);
              }}
              className="min-h-[44px] px-3 obsidian-btn-secondary text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <HeartPulse className="h-4 w-4 text-[#7bd39c] shrink-0" />
              <span>{s.resetHealPlayer}</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#c69a52]/20 bg-[#0c0a08]/85 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onLockAdmin}
            className="min-h-[44px] px-3.5 text-xs font-medium border border-[#8f2e24]/75 bg-[#24110f] hover:bg-[#361714] text-[#f2b3ab] flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>{s.lockAdminMenu}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 text-xs font-semibold obsidian-btn-ghost whitespace-nowrap"
          >
            {s.close}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
