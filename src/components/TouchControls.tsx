import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Crown, Flame, Hand, Shield, Sparkles, Swords, Wind, Zap } from 'lucide-react';
import { ASH_SPELLS } from '../game/expansions';
import {
  AshSpellId,
  LanguageCode,
  PlayerAction,
  TraversalAbilityId,
  WorldInteractPrompt,
} from '../game/types';
import { getExpansionStrings, getNpcText, getProgressionStrings, getSpellText, getUiStrings, getWorldStrings } from '../i18n';
import { NpcId } from '../game/types';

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
  onMove: (x: number, y: number) => void;
  onAction: (action: PlayerAction) => void;
  onGuardChange: (held: boolean) => void;
  onCrawlChange: (held: boolean) => void;
  onJumpRelease: () => void;
  isHeadbuttOnly?: boolean;
  isKickGas?: boolean;
  isBoxing?: boolean;
  knuckleCounterReady?: boolean;
  gasCooldownPct?: number;
}

interface StickState {
  active: boolean;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
}

const MAX_RADIUS = 50;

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
  onMove,
  onAction,
  onGuardChange,
  onCrawlChange,
  onJumpRelease,
  isHeadbuttOnly = false,
  isKickGas = false,
  isBoxing = false,
  knuckleCounterReady = false,
  gasCooldownPct = 0,
}: TouchControlsProps) {
  const stickPointerId = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stick, setStick] = useState<StickState>({
    active: false,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
  });

  if (!visible) return null;

  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const p = getProgressionStrings(lang);
  const e = getExpansionStrings(lang);
  const hasSlam = unlockedAbilities.includes('ground_slam');

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;
    stickOriginRef.current = { x: e.clientX, y: e.clientY };
    setStick({
      active: true,
      originX: e.clientX,
      originY: e.clientY,
      dx: 0,
      dy: 0,
    });
    onMove(0, 0);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    const rawX = e.clientX - stickOriginRef.current.x;
    const rawY = e.clientY - stickOriginRef.current.y;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(rawY, rawX);
    const dx = Math.cos(angle) * clamped;
    const dy = Math.sin(angle) * clamped;
    setStick((prev) => ({ ...prev, dx, dy }));
    onMove(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setStick({ active: false, originX: 0, originY: 0, dx: 0, dy: 0 });
    onMove(0, 0);
  };

  const fire = (action: PlayerAction) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAction(action);
  };

  // Explicitly lock dir="ltr" so left thumbstick and right action arc never flip awkwardly in RTL (Arabic)
  return (
    <div dir="ltr" className="pointer-events-none absolute inset-0 z-20 select-none touch-none">
      {/* Left half: floating virtual joystick zone (horizontal move + up/down slash aim & drop-through) */}
      <div
        className="touch-stick-zone pointer-events-auto absolute left-0 top-[26%] bottom-0 w-[44%]"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickEnd}
        onPointerCancel={handleStickEnd}
        aria-label="Movement and aim joystick"
      >
        {!stick.active && (
          <div className="touch-stick-anchor absolute h-[108px] w-[108px] rounded-full border border-[#d4cec3]/18 bg-[#0d0c0b]/25 backdrop-blur-[1px] flex items-center justify-center">
            <span className="absolute top-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border-l border-t border-[#d4cec3]/35" />
            <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border-r border-b border-[#d4cec3]/35" />
            <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rotate-45 border-l border-b border-[#d4cec3]/35" />
            <span className="absolute right-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rotate-45 border-r border-t border-[#d4cec3]/35" />
            <div className="h-10 w-10 rounded-full border border-[#d4cec3]/28 bg-[#24201c]/55" />
          </div>
        )}

        {stick.active && (
          <div
            className="pointer-events-none fixed h-[108px] w-[108px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d99b4c]/55 bg-[#0d0c0b]/45"
            style={{ left: stick.originX, top: stick.originY }}
          >
            <span className="absolute top-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border-l border-t border-[#e6dfd4]/45" />
            <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border-r border-b border-[#e6dfd4]/45" />
            <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rotate-45 border-l border-b border-[#e6dfd4]/45" />
            <span className="absolute right-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rotate-45 border-r border-t border-[#e6dfd4]/45" />
            <div
              className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#e6dfd4]/80 bg-[#3a332b]/85 shadow-lg"
              style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }}
            />
          </div>
        )}
      </div>

      {/* Right thumb compact ergonomic action arc (ATK, JUMP, DASH, CRAWL/SLIDE, HVY, PARRY, FLASK, SPELLS, SLAM + conditional Interact) */}
      <div className="touch-arc-anchor pointer-events-auto absolute flex flex-col items-end">
        <div className="touch-arc-scale relative h-[144px] w-[258px]">
          {interactPrompt && (
            <button
              type="button"
              onPointerDown={fire('interact')}
              aria-label={interactPrompt.label}
              className="absolute right-[66px] bottom-[174px] flex h-[38px] max-w-[180px] items-center gap-1.5 px-3 rounded-full border border-[#f5c784] bg-gradient-to-b from-[#4f3418]/94 to-[#26180a]/96 text-[#fef3c7] shadow-[0_0_20px_rgba(245,185,113,0.45)] transition-transform active:scale-95 whitespace-nowrap"
            >
              <Hand className="h-3.5 w-3.5 shrink-0 text-[#f5c784]" />
              <span className="text-[10px] font-semibold tracking-wide truncate">
                {interactPrompt.kind === 'npc'
                  ? getNpcText(lang, interactPrompt.id as NpcId).name
                  : interactPrompt.kind === 'door'
                    ? w.openDoorPrompt
                    : interactPrompt.label || w.btnInteract}
              </span>
            </button>
          )}

          {/* Compact Focus Spell Quick Strip (above top arc) */}
          <div className="absolute right-[4px] bottom-[138px] flex items-center gap-1.5">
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
                  className={`flex h-[34px] px-2 items-center gap-1 rounded-full border text-[9px] font-mono-num font-semibold transition-all active:scale-90 ${
                    ready
                      ? 'border-[#7ce2ff]/80 bg-[#11242e]/92 text-[#dff7ff] shadow-[0_0_10px_rgba(124,226,255,0.3)]'
                      : 'border-[#4a433b]/45 bg-[#12100e]/65 text-[#756c61] opacity-65'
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
                className="flex h-[34px] px-2 items-center gap-1 rounded-full border border-[#f5b971]/80 bg-[#2a1c10]/92 text-[9px] font-semibold text-[#fae2ba] shadow-[0_0_10px_rgba(245,185,113,0.28)] active:scale-90"
              >
                <ArrowDown className="h-3 w-3 shrink-0" />
                <span>{e.btnSlam}</span>
              </button>
            )}
          </div>

          {/* Flask (top-left) */}
          <button
            type="button"
            onPointerDown={fire('heal')}
            disabled={flasks <= 0}
            aria-label={t.flaskShort}
            className={`absolute right-[128px] bottom-[84px] flex h-[46px] w-[46px] flex-col items-center justify-center rounded-full border shadow-inner transition-all active:scale-90 ${
              flasks > 0
                ? 'border-[#e08b36]/80 bg-gradient-to-b from-[#2b1e14]/90 to-[#140e09]/92 text-[#f7c47c] shadow-[0_0_14px_rgba(224,139,54,0.28)]'
                : 'border-[#5c5349]/30 bg-[#12100e]/50 text-[#6e655c] opacity-65'
            }`}
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
            <Flame className="h-4 w-4" />
            <span className="font-mono-num text-[10px] leading-none mt-0.5 font-semibold">{flasks}</span>
          </button>

          {/* Parry / Guard (top-center) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onAction('parry');
              onGuardChange(true);
            }}
            onPointerUp={() => onGuardChange(false)}
            onPointerCancel={() => onGuardChange(false)}
            onPointerLeave={() => onGuardChange(false)}
            aria-label={isHeadbuttOnly ? p.btnCrown : t.btnParry}
            className={`absolute right-[66px] bottom-[72px] flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
              parryAlert
                ? 'border-[#f5fbff] bg-gradient-to-b from-[#6ea6c4]/75 to-[#203645]/92 text-white scale-105 shadow-[0_0_24px_rgba(198,232,250,0.8)]'
                : isBoxing
                  ? 'border-[#f59e0b]/80 bg-gradient-to-b from-[#331b0e]/92 to-[#170b06]/94 text-[#fde68a] shadow-[0_0_14px_rgba(245,158,11,0.28)]'
                  : isHeadbuttOnly
                    ? 'border-[#d99b4c]/75 bg-gradient-to-b from-[#2b1f12]/92 to-[#140e08]/94 text-[#f5d29c] shadow-[0_0_12px_rgba(217,155,76,0.25)]'
                    : 'border-[#8ab4c9]/60 bg-gradient-to-b from-[#1a2228]/90 to-[#0d1114]/92 text-[#cce2ed] shadow-[0_0_10px_rgba(138,180,201,0.16)]'
            }`}
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
            {isHeadbuttOnly ? <Crown className="h-[18px] w-[18px]" /> : <Shield className="h-[18px] w-[18px]" />}
            <span className="text-[8px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[46px]">
              {isHeadbuttOnly ? p.btnCrown : t.btnParry}
            </span>
          </button>

          {/* Heavy / Ramming Charge / Toxic Gas Burst / Power Haymaker (top-right) */}
          <button
            type="button"
            onPointerDown={fire('heavy')}
            aria-label={isKickGas ? p.btnGas : isBoxing ? p.btnHaymaker : isHeadbuttOnly ? p.btnRam : t.btnHvy}
            className={`absolute right-[4px] bottom-[80px] flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
              lowStamina
                ? 'border-[#5c5349]/40 bg-[#12100e]/60 text-[#736b60] opacity-70'
                : isKickGas
                  ? gasCooldownPct > 0
                    ? 'border-[#4d6e22]/60 bg-gradient-to-b from-[#17200d]/85 to-[#0c1108]/92 text-[#9ec46a] opacity-80'
                    : 'border-[#a3e635]/85 bg-gradient-to-b from-[#253812]/92 to-[#101809]/95 text-[#ecfccb] shadow-[0_0_16px_rgba(163,230,53,0.34)]'
                  : isBoxing
                    ? 'border-[#f97316]/85 bg-gradient-to-b from-[#3d1c0c]/92 to-[#1b0b05]/95 text-[#fed7aa] shadow-[0_0_16px_rgba(249,115,22,0.34)]'
                    : 'border-[#c4955c]/75 bg-gradient-to-b from-[#2a2017]/90 to-[#140f0b]/92 text-[#f2e2c6] shadow-[0_0_12px_rgba(196,149,92,0.2)]'
            }`}
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
            {isKickGas ? <Wind className="h-[18px] w-[18px]" /> : <Zap className="h-[18px] w-[18px]" />}
            <span className="text-[8px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[46px]">
              {isKickGas ? p.btnGas : isBoxing ? p.btnHaymaker : isHeadbuttOnly ? p.btnRam : t.btnHvy}
            </span>
          </button>

          {/* Crawl / Crouch-Slide (outer-left of arc, tap to slide, hold to crawl) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onAction('slide');
              onCrawlChange(true);
            }}
            onPointerUp={() => onCrawlChange(false)}
            onPointerCancel={() => onCrawlChange(false)}
            onPointerLeave={() => onCrawlChange(false)}
            aria-label={p.btnCrawl}
            className="absolute right-[208px] bottom-[18px] flex h-[48px] w-[48px] flex-col items-center justify-center rounded-full border border-[#b8a586]/65 bg-gradient-to-b from-[#252019]/90 to-[#120f0c]/92 text-[#e8d9bd] shadow-[0_0_12px_rgba(184,165,134,0.18)] transition-all active:scale-90"
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
            <ArrowDown className="h-[18px] w-[18px]" />
            <span className="text-[7px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[42px]">
              {p.btnCrawl}
            </span>
          </button>

          {/* Dash / Dodge (bottom-left) */}
          <button
            type="button"
            onPointerDown={fire('roll')}
            aria-label={t.btnRoll}
            className={`absolute right-[144px] bottom-[18px] flex h-[56px] w-[56px] flex-col items-center justify-center rounded-full border transition-all active:scale-90 ${
              lowStamina || !dashReady
                ? 'border-[#4f544f]/40 bg-[#111211]/58 text-[#727671] opacity-60'
                : 'border-[#6cb389]/75 bg-gradient-to-b from-[#17281f]/90 to-[#0c1410]/92 text-[#d4ebdd] shadow-[0_0_14px_rgba(108,179,137,0.24)]'
            }`}
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
            <Wind className="h-5 w-5" />
            <span className="text-[8px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[48px]">
              {t.btnRoll}
            </span>
          </button>

          {/* Jump (bottom-center, holdable for variable jump height) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onAction('jump');
            }}
            onPointerUp={onJumpRelease}
            onPointerCancel={onJumpRelease}
            onPointerLeave={onJumpRelease}
            aria-label={t.btnJump}
            className="absolute right-[78px] bottom-[2px] flex h-[60px] w-[60px] flex-col items-center justify-center rounded-full border border-[#c2b8a8]/70 bg-gradient-to-b from-[#26211c]/90 to-[#120f0c]/92 text-[#efe8dc] shadow-lg transition-transform active:scale-90"
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/10" />
            <ArrowUp className="h-5 w-5" />
            <span className="text-[9px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-0.5 truncate max-w-[52px]">
              {t.btnJump}
            </span>
          </button>

          {/* Primary Attack / Headbutt / Kick / Punch / Riposte (bottom-right primary) */}
          <button
            type="button"
            onPointerDown={fire('attack')}
            aria-label={riposteReady ? t.btnCrit : isKickGas ? p.btnKick : isBoxing ? p.btnPunch : isHeadbuttOnly ? p.btnHeadbutt : t.btnAtk}
            className={`absolute right-0 bottom-0 flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
              riposteReady
                ? 'border-[#fcd34d] bg-gradient-to-b from-[#9a3412]/94 to-[#451a03]/96 text-[#fef3c7] shadow-[0_0_28px_rgba(251,191,36,0.75)] scale-105'
                : isBoxing
                  ? knuckleCounterReady
                    ? 'border-[#fde68a] bg-gradient-to-b from-[#b45309]/95 to-[#451a03]/96 text-[#fffbeb] shadow-[0_0_24px_rgba(251,191,36,0.72)] scale-105'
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
            <span className="text-[9px] font-semibold tracking-wide mt-0.5 whitespace-nowrap px-1 truncate max-w-[60px]">
              {riposteReady ? t.btnCrit : isKickGas ? p.btnKick : isBoxing ? p.btnPunch : isHeadbuttOnly ? p.btnHeadbutt : t.btnAtk}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
