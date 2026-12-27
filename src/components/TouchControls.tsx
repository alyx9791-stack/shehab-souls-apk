import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Crown, DoorOpen, Flame, Hand, Lock, Shield, Sparkles, Swords, Wind, Zap } from 'lucide-react';
import { ASH_SPELLS } from '../game/expansions';
import {
  AshSpellId,
  LanguageCode,
  NpcId,
  PlayerAction,
  TouchControlId,
  TouchHudConfig,
  TraversalAbilityId,
  WorldInteractPrompt,
} from '../game/types';
import { getExpansionStrings, getNpcText, getProgressionStrings, getSpellText, getUiStrings, getWorldStrings } from '../i18n';
import { sanitizeTouchHud } from '../game/storage';
import { getInteractAnchorStyle } from '../game/uiConstants';
import { getMenuStrings } from '../i18n/menuTranslations';

interface TouchControlsProps {
  visible: boolean;
  lang: LanguageCode;
  flasks: number;
  maxFlasks: number;
  parryAlert: boolean;
  riposteReady: boolean;
  lowStamina: boolean;
  dashReady: boolean;
  focus?: number;
  unlockedAbilities?: TraversalAbilityId[];
  unlockedSpells?: AshSpellId[];
  spellCooldowns?: Record<AshSpellId, number>;
  interactPrompt?: WorldInteractPrompt | null;
  touchHud?: TouchHudConfig;
  hudOpacity?: number;
  hudCompact?: boolean;
  hasTopTracker?: boolean;
  isSprinting?: boolean;
  isCrawling?: boolean;
  onMove: (x: number, y: number) => void;
  onAction: (action: PlayerAction) => void;
  onGuardChange: (held: boolean) => void;
  onCrawlChange: (held: boolean) => void;
  onSprintChange: (held: boolean) => void;
  onJumpRelease: () => void;
  isHeadbuttOnly?: boolean;
  isKickGas?: boolean;
  isBoxing?: boolean;
  knuckleCounterReady?: boolean;
  gasCooldownPct?: number;
}

interface FixedStickState {
  active: boolean;
  dx: number;
  dy: number;
}

const STICK_RADIUS = 44;

export function TouchControls({
  visible,
  lang,
  flasks,
  parryAlert,
  riposteReady,
  lowStamina,
  dashReady,
  focus = 0,
  unlockedAbilities = [],
  unlockedSpells = ['vengeful_wave'],
  spellCooldowns = { vengeful_wave: 0, ember_burst: 0, mending_focus: 0 },
  interactPrompt,
  touchHud,
  hudOpacity = 0.92,
  hudCompact = false,
  hasTopTracker = false,
  isSprinting = false,
  isCrawling = false,
  onMove,
  onAction,
  onGuardChange,
  onCrawlChange,
  onSprintChange,
  onJumpRelease,
  isHeadbuttOnly = false,
  isKickGas = false,
  isBoxing = false,
  knuckleCounterReady = false,
  gasCooldownPct = 0,
}: TouchControlsProps) {
  const stickPointerId = useRef<number | null>(null);
  const stickCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickOuterRef = useRef<HTMLDivElement | null>(null);
  const [stick, setStick] = useState<FixedStickState>({
    active: false,
    dx: 0,
    dy: 0,
  });

  if (!visible) return null;

  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const p = getProgressionStrings(lang);
  const e = getExpansionStrings(lang);
  const m = getMenuStrings(lang);
  const hasSlam = unlockedAbilities.includes('ground_slam');
  const hud = sanitizeTouchHud(touchHud);
  const baseOpacity = Math.max(0.35, Math.min(1, hudOpacity));
  const compactScale = hudCompact ? 0.86 : 1;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const rawX = clientX - stickCenterRef.current.x;
    const rawY = clientY - stickCenterRef.current.y;
    const dist = Math.hypot(rawX, rawY);
    const maxR = STICK_RADIUS * hud.joystick.scale * compactScale;
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(rawY, rawX);
    const dx = dist > 0.001 ? Math.cos(angle) * Math.min(dist, STICK_RADIUS) : 0;
    const dy = dist > 0.001 ? Math.sin(angle) * Math.min(dist, STICK_RADIUS) : 0;
    setStick({ active: true, dx, dy });
    const norm = maxR > 1 ? clamped / maxR : 0;
    onMove(
      dist > 0.001 ? Math.cos(angle) * norm : 0,
      dist > 0.001 ? Math.sin(angle) * norm : 0
    );
  };

  const handleStickDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    ev.preventDefault();
    ev.stopPropagation();
    const el = stickOuterRef.current ?? ev.currentTarget;
    const rect = el.getBoundingClientRect();
    stickCenterRef.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    ev.currentTarget.setPointerCapture(ev.pointerId);
    stickPointerId.current = ev.pointerId;
    updateStickFromClient(ev.clientX, ev.clientY);
  };

  const handleStickMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== ev.pointerId) return;
    ev.preventDefault();
    updateStickFromClient(ev.clientX, ev.clientY);
  };

  const handleStickEnd = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== ev.pointerId) return;
    stickPointerId.current = null;
    setStick({ active: false, dx: 0, dy: 0 });
    onMove(0, 0);
  };

  const fire = (action: PlayerAction) => (ev: React.PointerEvent) => {
    ev.preventDefault();
    ev.stopPropagation();
    onAction(action);
  };

  const getButtonStyle = (id: TouchControlId): React.CSSProperties => {
    const cfg = hud[id];
    const op = cfg.opacity !== undefined ? Math.max(0.35, Math.min(1, cfg.opacity)) : baseOpacity;
    return {
      left: `clamp(max(36px, env(safe-area-inset-left) + 28px), ${cfg.xPct}%, calc(100% - max(36px, env(safe-area-inset-right) + 28px)))`,
      top: `clamp(26%, ${cfg.yPct}%, calc(100% - max(36px, env(safe-area-inset-bottom) + 28px)))`,
      transform: `translate(-50%, -50%) scale(${(cfg.scale * compactScale).toFixed(3)})`,
      opacity: op,
      display: cfg.visible ? 'flex' : 'none',
    };
  };

  const stickOpacity =
    hud.joystick.opacity !== undefined
      ? Math.max(0.35, Math.min(1, hud.joystick.opacity))
      : baseOpacity;

  return (
    <div dir="ltr" className="pointer-events-none fixed inset-0 z-[40] select-none touch-none">
      {/* Unified Upper-Left Interact / Door / Sealed Pill (above virtual joystick, clear of top bar, tracker, and combat buttons) */}
      {interactPrompt && (
        <button
          type="button"
          onPointerDown={fire('interact')}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          aria-label={interactPrompt.kind === 'door' ? m.enterDoorPrompt : interactPrompt.label}
          style={getInteractAnchorStyle(hudCompact, hasTopTracker, Math.max(0.92, baseOpacity))}
          className={`pointer-events-auto absolute z-[45] flex min-h-[38px] max-w-[min(250px,42vw)] items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-[0_6px_20px_rgba(0,0,0,0.72)] transition-transform active:scale-95 ${
            interactPrompt.kind === 'door'
              ? 'border-[#f5c784] bg-gradient-to-r from-[#5a3915]/96 to-[#241509]/95 text-[#fef3c7]'
              : interactPrompt.kind === 'locked_gate'
                ? 'border-[#ef6f5a]/90 bg-gradient-to-r from-[#3a1612]/96 to-[#1d0b09]/95 text-[#fde68a]'
                : 'border-[#c99b56]/90 bg-gradient-to-r from-[#2e2012]/96 to-[#16100a]/95 text-[#fef3c7]'
          }`}
        >
          {interactPrompt.kind === 'door' ? (
            <DoorOpen className="h-4 w-4 shrink-0 text-[#f5c784]" />
          ) : interactPrompt.kind === 'locked_gate' ? (
            <Lock className="h-4 w-4 shrink-0 text-[#fca5a5]" />
          ) : (
            <Hand className="h-3.5 w-3.5 shrink-0 text-[#f5c784]" />
          )}
          <span className="font-display text-[11px] font-bold tracking-[0.04em] leading-tight text-start truncate">
            {interactPrompt.kind === 'npc'
              ? getNpcText(lang, interactPrompt.id as NpcId).name
              : interactPrompt.kind === 'door'
                ? m.enterDoorPrompt
                : interactPrompt.label || w.btnInteract}
          </span>
        </button>
      )}

      {/* Fixed Left-Side Analog Joystick (anchored, safe-area padded, zero drift/clipping) */}
      {hud.joystick.visible && (
        <div
          ref={stickOuterRef}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickEnd}
          onPointerCancel={handleStickEnd}
          aria-label="Movement and aim joystick"
          style={{
            left: `clamp(max(62px, env(safe-area-inset-left) + 56px), ${hud.joystick.xPct}%, 40%)`,
            top: `clamp(40%, ${hud.joystick.yPct}%, calc(100% - max(62px, env(safe-area-inset-bottom) + 54px)))`,
            transform: `translate(-50%, -50%) scale(${(hud.joystick.scale * compactScale).toFixed(3)})`,
            opacity: stickOpacity,
          }}
          className={`pointer-events-auto absolute h-[110px] w-[110px] rounded-full border-2 flex items-center justify-center transition-colors ${
            stick.active
              ? 'border-[#e8b45c]/80 bg-[#120e0a]/62 shadow-[0_0_20px_rgba(232,180,92,0.28)]'
              : 'border-[#d4cec3]/32 bg-[#0d0c0b]/38 shadow-[0_4px_18px_rgba(0,0,0,0.45)]'
          }`}
        >
          {/* Inner subtle ring guide */}
          <span className="pointer-events-none absolute inset-[14px] rounded-full border border-[#d4cec3]/14" />
          {/* Cardinal notches */}
          <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border-l border-t border-[#e6dfd4]/40" />
          <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border-r border-b border-[#e6dfd4]/40" />
          <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rotate-45 border-l border-b border-[#e6dfd4]/40" />
          <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rotate-45 border-r border-t border-[#e6dfd4]/40" />

          {/* Fixed-Center Thumb Cap */}
          <div
            className={`pointer-events-none h-11 w-11 rounded-full border-2 shadow-lg transition-colors ${
              stick.active
                ? 'border-[#f5d29c] bg-gradient-to-b from-[#5a4227]/95 to-[#281d11]/95'
                : 'border-[#d4cec3]/55 bg-gradient-to-b from-[#302922]/85 to-[#17130f]/88'
            }`}
            style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }}
          />
        </div>
      )}

      {/* Left Cluster: Sprint Button */}
      <button
        type="button"
        onPointerDown={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          ev.currentTarget.setPointerCapture(ev.pointerId);
          onSprintChange(true);
        }}
        onPointerUp={() => onSprintChange(false)}
        onPointerCancel={() => onSprintChange(false)}
        onPointerLeave={() => onSprintChange(false)}
        aria-label={m.btnSprint}
        style={getButtonStyle('sprint')}
        className={`pointer-events-auto absolute flex h-[50px] w-[50px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
          isSprinting
            ? 'border-[#f59e0b] bg-gradient-to-b from-[#78350f]/95 to-[#291004]/98 text-[#fef3c7] shadow-[0_0_22px_rgba(245,158,11,0.7)]'
            : 'border-[#d99b4c]/70 bg-gradient-to-b from-[#2b1f14]/90 to-[#120c08]/92 text-[#f5d29c] shadow-[0_0_12px_rgba(217,155,76,0.22)]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        <Wind className="h-4 w-4" />
        <span className="text-[8px] font-bold tracking-wider mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[44px]">
          {m.btnSprint}
        </span>
      </button>

      {/* Right Cluster: Hold-to-Crawl Button (completely decoupled from Dash) */}
      <button
        type="button"
        onPointerDown={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          ev.currentTarget.setPointerCapture(ev.pointerId);
          onCrawlChange(true);
        }}
        onPointerUp={() => onCrawlChange(false)}
        onPointerCancel={() => onCrawlChange(false)}
        onPointerLeave={() => onCrawlChange(false)}
        aria-label={p.btnCrawl}
        style={getButtonStyle('slide')}
        className={`pointer-events-auto absolute flex h-[46px] w-[46px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
          isCrawling
            ? 'border-[#7dd3fc] bg-gradient-to-b from-[#17364f]/95 to-[#0b1926]/98 text-[#e0f2fe] shadow-[0_0_18px_rgba(125,211,252,0.5)]'
            : 'border-[#b8a586]/65 bg-gradient-to-b from-[#252019]/90 to-[#120f0c]/92 text-[#e8d9bd] shadow-[0_0_12px_rgba(184,165,134,0.18)]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        <ArrowDown className="h-[17px] w-[17px]" />
        <span className="text-[7px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[40px]">
          {p.btnCrawl}
        </span>
      </button>

      {/* Right Cluster: Dash / Roll Button */}
      <button
        type="button"
        onPointerDown={fire('roll')}
        aria-label={t.btnRoll}
        style={getButtonStyle('roll')}
        className={`pointer-events-auto absolute flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
          lowStamina || !dashReady
            ? 'border-[#4f544f]/40 bg-[#111211]/58 text-[#727671]'
            : 'border-[#6cb389]/75 bg-gradient-to-b from-[#17281f]/90 to-[#0c1410]/92 text-[#d4ebdd] shadow-[0_0_14px_rgba(108,179,137,0.24)]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        <Wind className="h-[18px] w-[18px]" />
        <span className="text-[8px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[46px]">
          {t.btnRoll}
        </span>
      </button>

      {/* Right Cluster: Jump Button */}
      <button
        type="button"
        onPointerDown={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          ev.currentTarget.setPointerCapture(ev.pointerId);
          onAction('jump');
        }}
        onPointerUp={onJumpRelease}
        onPointerCancel={onJumpRelease}
        onPointerLeave={onJumpRelease}
        aria-label={t.btnJump}
        style={getButtonStyle('jump')}
        className="pointer-events-auto absolute flex h-[58px] w-[58px] flex-col items-center justify-center rounded-full border border-[#c2b8a8]/70 bg-gradient-to-b from-[#26211c]/90 to-[#120f0c]/92 text-[#efe8dc] shadow-lg transition-transform active:scale-90"
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        <ArrowUp className="h-5 w-5" />
        <span className="text-[8.5px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[50px]">
          {t.btnJump}
        </span>
      </button>

      {/* Right Cluster: Primary Attack Button */}
      <button
        type="button"
        onPointerDown={fire('attack')}
        aria-label={riposteReady ? t.btnCrit : isKickGas ? p.btnKick : isBoxing ? p.btnPunch : isHeadbuttOnly ? p.btnHeadbutt : t.btnAtk}
        style={getButtonStyle('attack')}
        className={`pointer-events-auto absolute flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
          riposteReady
            ? 'border-[#fcd34d] bg-gradient-to-b from-[#9a3412]/94 to-[#451a03]/96 text-[#fef3c7] shadow-[0_0_28px_rgba(251,191,36,0.75)]'
            : isBoxing
              ? knuckleCounterReady
                ? 'border-[#fde68a] bg-gradient-to-b from-[#b45309]/95 to-[#451a03]/96 text-[#fffbeb] shadow-[0_0_24px_rgba(251,191,36,0.72)]'
                : 'border-[#f59e0b]/85 bg-gradient-to-b from-[#3d1c0c]/94 to-[#180a05]/96 text-[#fef3c7] shadow-[0_0_18px_rgba(245,158,11,0.34)]'
              : isKickGas
                ? 'border-[#a3e635]/85 bg-gradient-to-b from-[#263814]/94 to-[#10170a]/96 text-[#ecfccb] shadow-[0_0_18px_rgba(163,230,53,0.3)]'
                : isHeadbuttOnly
                  ? 'border-[#e0a048]/85 bg-gradient-to-b from-[#452414]/94 to-[#1d0e08]/96 text-[#ffe0a6] shadow-[0_0_18px_rgba(224,160,72,0.3)]'
                  : 'border-[#e0d9cc]/80 bg-gradient-to-b from-[#332a24]/92 to-[#17120e]/94 text-[#f8f3eb] shadow-[0_0_16px_rgba(224,217,204,0.18)]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[4px] rounded-full border border-white/12" />
        {isBoxing ? <Hand className="h-6 w-6" /> : isKickGas ? <Zap className="h-6 w-6" /> : isHeadbuttOnly ? <Crown className="h-6 w-6" /> : <Swords className="h-6 w-6" />}
        <span className="text-[9px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-1 truncate max-w-[58px]">
          {riposteReady ? t.btnCrit : isKickGas ? p.btnKick : isBoxing ? p.btnPunch : isHeadbuttOnly ? p.btnHeadbutt : t.btnAtk}
        </span>
      </button>

      {/* Right Cluster: Heavy Attack Button */}
      <button
        type="button"
        onPointerDown={fire('heavy')}
        aria-label={isKickGas ? p.btnGas : isBoxing ? p.btnHaymaker : isHeadbuttOnly ? p.btnRam : t.btnHvy}
        style={getButtonStyle('heavy')}
        className={`pointer-events-auto absolute flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
          lowStamina
            ? 'border-[#5c5349]/40 bg-[#12100e]/60 text-[#736b60]'
            : isKickGas
              ? gasCooldownPct > 0
                ? 'border-[#4d6e22]/60 bg-gradient-to-b from-[#17200d]/85 to-[#0c1108]/92 text-[#9ec46a]'
                : 'border-[#a3e635]/85 bg-gradient-to-b from-[#253812]/92 to-[#101809]/95 text-[#ecfccb] shadow-[0_0_16px_rgba(163,230,53,0.34)]'
              : isBoxing
                ? 'border-[#f97316]/85 bg-gradient-to-b from-[#3d1c0c]/92 to-[#1b0b05]/95 text-[#fed7aa] shadow-[0_0_16px_rgba(249,115,22,0.34)]'
                : 'border-[#c4955c]/75 bg-gradient-to-b from-[#2a2017]/90 to-[#140f0b]/92 text-[#f2e2c6] shadow-[0_0_12px_rgba(196,149,92,0.2)]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        {isKickGas ? <Wind className="h-[17px] w-[17px]" /> : <Zap className="h-[17px] w-[17px]" />}
        <span className="text-[8px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[44px]">
          {isKickGas ? p.btnGas : isBoxing ? p.btnHaymaker : isHeadbuttOnly ? p.btnRam : t.btnHvy}
        </span>
      </button>

      {/* Right Cluster: Parry / Guard Button */}
      <button
        type="button"
        onPointerDown={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          ev.currentTarget.setPointerCapture(ev.pointerId);
          onAction('parry');
          onGuardChange(true);
        }}
        onPointerUp={() => onGuardChange(false)}
        onPointerCancel={() => onGuardChange(false)}
        onPointerLeave={() => onGuardChange(false)}
        aria-label={isHeadbuttOnly ? p.btnCrown : t.btnParry}
        style={getButtonStyle('parry')}
        className={`pointer-events-auto absolute flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
          parryAlert
            ? 'border-[#f5fbff] bg-gradient-to-b from-[#6ea6c4]/75 to-[#203645]/92 text-white shadow-[0_0_24px_rgba(198,232,250,0.8)]'
            : isBoxing
              ? 'border-[#f59e0b]/80 bg-gradient-to-b from-[#331b0e]/92 to-[#170b06]/94 text-[#fde68a] shadow-[0_0_14px_rgba(245,158,11,0.28)]'
              : isHeadbuttOnly
                ? 'border-[#d99b4c]/75 bg-gradient-to-b from-[#2b1f12]/92 to-[#140e08]/94 text-[#f5d29c] shadow-[0_0_12px_rgba(217,155,76,0.25)]'
                : 'border-[#8ab4c9]/60 bg-gradient-to-b from-[#1a2228]/90 to-[#0d1114]/92 text-[#cce2ed] shadow-[0_0_10px_rgba(138,180,201,0.16)]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        {isHeadbuttOnly ? <Crown className="h-[17px] w-[17px]" /> : <Shield className="h-[17px] w-[17px]" />}
        <span className="text-[8px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[44px]">
          {isHeadbuttOnly ? p.btnCrown : t.btnParry}
        </span>
      </button>

      {/* Right Cluster: Heal Flask Button */}
      <button
        type="button"
        onPointerDown={fire('heal')}
        disabled={flasks <= 0}
        aria-label={t.flaskShort}
        style={getButtonStyle('heal')}
        className={`pointer-events-auto absolute flex h-[46px] w-[46px] flex-col items-center justify-center rounded-full border shadow-inner transition-all active:scale-90 ${
          flasks > 0
            ? 'border-[#e08b36]/80 bg-gradient-to-b from-[#2b1e14]/90 to-[#140e09]/92 text-[#f7c47c] shadow-[0_0_14px_rgba(224,139,54,0.28)]'
            : 'border-[#5c5349]/30 bg-[#12100e]/50 text-[#6e655c]'
        }`}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
        <Flame className="h-4 w-4" />
        <span className="font-mono-num text-[10px] leading-none mt-0.5 font-semibold">{flasks}</span>
      </button>

      {/* Right Cluster: Spells & Slam Slot */}
      <div
        className="pointer-events-auto absolute flex items-center gap-1.5 z-30"
        style={getButtonStyle('spells')}
      >
        {ASH_SPELLS.filter((sp) => unlockedSpells.includes(sp.id)).map((sp) => {
          const cd = spellCooldowns[sp.id] ?? 0;
          const ready = focus >= sp.focusCost && cd <= 0;
          const action: PlayerAction =
            sp.id === 'vengeful_wave'
              ? 'spell_wave'
              : sp.id === 'ember_burst'
                ? 'spell_burst'
                : 'spell_mend';
          return (
            <button
              key={sp.id}
              type="button"
              onPointerDown={fire(action)}
              disabled={!ready}
              aria-label={getSpellText(lang, sp.id).name}
              className={`flex h-[32px] px-2 items-center gap-1 rounded-full border text-[9px] font-mono-num font-semibold transition-all active:scale-90 ${
                ready
                  ? 'border-[#7ce2ff]/80 bg-[#11242e]/92 text-[#dff7ff] shadow-[0_0_10px_rgba(124,226,255,0.3)]'
                  : 'border-[#4a433b]/45 bg-[#12100e]/65 text-[#756c61]'
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" style={{ color: ready ? sp.color : undefined }} />
              <span>{sp.hotkey}</span>
            </button>
          );
        })}

        {hasSlam && (
          <button
            type="button"
            onPointerDown={fire('slam')}
            aria-label={e.btnSlam}
            className="flex h-[32px] px-2 items-center gap-1 rounded-full border border-[#f5b971]/80 bg-[#2a1c10]/92 text-[9px] font-semibold text-[#fae2ba] shadow-[0_0_10px_rgba(245,185,113,0.28)] active:scale-90"
          >
            <ArrowDown className="h-3 w-3 shrink-0" />
            <span>{e.btnSlam}</span>
          </button>
        )}
      </div>
    </div>
  );
}
