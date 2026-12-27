import React, { useEffect, useState } from 'react';
import { Check, Move, RotateCcw, Sliders, X } from 'lucide-react';
import { LanguageCode, TouchControlId, TouchHudConfig } from '../game/types';
import {
  cloneDefaultTouchHud,
  getTouchHudPreset,
  sanitizeTouchHud,
  TOUCH_CONTROL_IDS,
  type TouchHudPresetId,
} from '../game/storage';
import { getMenuStrings, getTouchControlLabel } from '../i18n/menuTranslations';

interface HudEditorModalProps {
  isOpen: boolean;
  lang: LanguageCode;
  initialHud: TouchHudConfig;
  initialOpacity?: number;
  initialCompact?: boolean;
  onSave: (hud: TouchHudConfig, opacity: number, compact: boolean) => void;
  onClose: () => void;
}

export function HudEditorModal({
  isOpen,
  lang,
  initialHud,
  initialOpacity = 0.92,
  initialCompact = false,
  onSave,
  onClose,
}: HudEditorModalProps) {
  const [hud, setHud] = useState<TouchHudConfig>(() => sanitizeTouchHud(initialHud));
  const [opacity, setOpacity] = useState<number>(initialOpacity);
  const [compact, setCompact] = useState<boolean>(initialCompact);
  const [selectedId, setSelectedId] = useState<TouchControlId>('joystick');
  const [snapGrid, setSnapGrid] = useState(true);
  const m = getMenuStrings(lang);

  useEffect(() => {
    if (!isOpen) return;
    setHud(sanitizeTouchHud(initialHud));
    setOpacity(Math.max(0.35, Math.min(1, initialOpacity)));
    setCompact(Boolean(initialCompact));
  }, [isOpen, initialHud, initialOpacity, initialCompact]);

  if (!isOpen) return null;

  const currentBtn = hud[selectedId];

  const updateSelected = (patch: Partial<typeof currentBtn>) => {
    setHud((prev) => {
      const copy = { ...prev };
      const item = { ...copy[selectedId], ...patch };
      if (snapGrid) {
        item.xPct = Math.round(item.xPct / 2) * 2;
        item.yPct = Math.round(item.yPct / 2) * 2;
      }
      copy[selectedId] = item;
      return sanitizeTouchHud(copy);
    });
  };

  const handleReset = () => {
    setHud(cloneDefaultTouchHud());
    setOpacity(0.92);
    setCompact(false);
  };

  const applyPreset = (id: TouchHudPresetId) => {
    const preset = getTouchHudPreset(id);
    setHud(preset.hud);
    setOpacity(preset.opacity);
    setCompact(preset.compact);
  };

  const handlePointerMovePreview = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const minX = selectedId === 'joystick' ? 8 : 6;
    const maxX = selectedId === 'joystick' ? 40 : 95;
    const minY = 26;
    const maxY = 92;
    updateSelected({
      xPct: Math.max(minX, Math.min(maxX, rawX)),
      yPct: Math.max(minY, Math.min(maxY, rawY)),
    });
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 backdrop-blur-sm p-2.5 sm:p-3 select-none">
      <div className="flex flex-col h-[92dvh] max-h-[92dvh] w-[96vw] max-w-5xl rounded-lg border border-[var(--theme-border-strong)] bg-[#120f0c] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#3a3229] bg-[#1a1512] px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sliders className="h-4 w-4 text-[#f5c784] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[#fef3c7] truncate">{m.hudEditorTitle}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSnapGrid(!snapGrid)}
              className={`px-2.5 py-1 text-[11px] border transition-colors ${
                snapGrid
                  ? 'border-[#d99b4c] bg-[#2a1f14] text-[#f5d29c]'
                  : 'border-[#383028] bg-[#100d0a] text-[#a89d8e]'
              }`}
            >
              {m.hudSnapGrid}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1 text-[11px] border border-[#524436] bg-[#1c1612] text-[#d4c5b2] hover:border-[#d99b4c] flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              {m.hudResetDefaults}
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(hud, opacity, compact);
                onClose();
              }}
              className="px-3 py-1 text-[11px] font-semibold border border-[#d99b4c] bg-[#4a3015] text-[#fef3c7] hover:bg-[#633f1b] flex items-center gap-1 shadow"
            >
              <Check className="h-3.5 w-3.5" />
              {m.hudSaveLayout}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="p-1 text-[#a89d8e] hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Interactive preview area + Control sidebar */}
        <div className="grid grid-cols-1 md:grid-cols-4 flex-1 overflow-hidden">
          {/* Interactive Screen Preview (3 cols) */}
          <div
            className="md:col-span-3 relative bg-[#090706] border-r border-[#3a3229] overflow-hidden cursor-crosshair touch-none"
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rawX = ((e.clientX - rect.left) / rect.width) * 100;
              const rawY = ((e.clientY - rect.top) / rect.height) * 100;
              let closest: TouchControlId = selectedId;
              let minDst = 999;
              for (const id of TOUCH_CONTROL_IDS) {
                const c = hud[id];
                const dst = Math.hypot(c.xPct - rawX, c.yPct - rawY);
                if (dst < minDst) {
                  minDst = dst;
                  closest = id;
                }
              }
              setSelectedId(closest);
            }}
            onPointerMove={handlePointerMovePreview}
          >
            {/* Safe zone exclusion band (top 26%) */}
            <div className="absolute top-0 left-0 right-0 h-[26%] border-b border-dashed border-[#f87171]/40 bg-[#7f1d1d]/12 flex items-center justify-center px-3 pointer-events-none">
              <span className="text-[10px] font-semibold text-[#fca5a5] bg-[#180808]/80 px-2.5 py-0.5 border border-[#f87171]/30">
                {m.hudSafeZoneNote}
              </span>
            </div>

            {/* Subtle grid lines when Snap Grid is enabled */}
            {snapGrid && (
              <div
                className="pointer-events-none absolute inset-0 opacity-15"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #d99b4c 1px, transparent 1px), linear-gradient(to bottom, #d99b4c 1px, transparent 1px)',
                  backgroundSize: '10% 10%',
                }}
              />
            )}

            {/* Unified Upper-Left Interact / Door Pill Safe Marker */}
            <div
              className="pointer-events-none absolute left-3.5 top-[25%] px-2.5 py-1 rounded-full border border-dashed border-[#f5c784]/75 bg-[#2a1d0f]/75 text-[9px] text-[#f5d29c]"
              style={{ opacity: Math.max(0.65, opacity) }}
            >
              {m.enterDoorPrompt}
            </div>

            {/* All Control Nodes Preview */}
            {TOUCH_CONTROL_IDS.map((id) => {
              const cfg = hud[id];
              const isSelected = id === selectedId;
              const isStick = id === 'joystick';
              const effScale = cfg.scale * (compact ? 0.86 : 1);
              return (
                <div
                  key={id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(id);
                  }}
                  style={{
                    left: `${cfg.xPct}%`,
                    top: `${cfg.yPct}%`,
                    transform: `translate(-50%, -50%) scale(${effScale.toFixed(3)})`,
                    opacity: cfg.visible ? opacity : 0.25,
                  }}
                  className={`absolute flex flex-col items-center justify-center rounded-full border-2 text-[9px] font-semibold cursor-move transition-shadow ${
                    isStick ? 'h-[76px] w-[76px]' : id === 'attack' ? 'h-14 w-14' : 'h-11 w-11'
                  } ${
                    isSelected
                      ? 'border-[#f5c784] bg-[#5c3c16]/90 text-[#fef3c7] shadow-[0_0_20px_rgba(245,199,132,0.6)] z-20'
                      : 'border-[#8a7a66] bg-[#221c17]/85 text-[#e0d6c8] z-10'
                  }`}
                >
                  <Move className="h-3 w-3 shrink-0 text-[#f5c784]" />
                  <span className="truncate max-w-[90%] text-[7.5px] leading-tight mt-0.5">
                    {getTouchControlLabel(lang, id).split(' ')[0]}
                  </span>
                </div>
              );
            })}

            <div className="pointer-events-none absolute bottom-2 left-3 text-[10px] text-[#a89c8a] bg-[#120f0c]/88 px-2.5 py-0.5 border border-[#3a3229]">
              {m.hudEditorHint}
            </div>
          </div>

          {/* Control Settings Sidebar (1 col) */}
          <div className="bg-[#14100d] p-3.5 flex flex-col gap-3 overflow-y-auto">
            {/* Layout Presets */}
            <div className="flex flex-col gap-1.5 pb-2.5 border-b border-[#3a3229]">
              <span className="text-[10.5px] font-semibold text-[#e0d6c8]">
                {lang === 'ar' ? 'تخطيطات جاهزة' : 'Layout Presets'}
              </span>
              <div className="grid grid-cols-3 gap-1">
                {([
                  { id: 'default', en: 'Default', ar: 'افتراضي' },
                  { id: 'compact', en: 'Compact', ar: 'مدمج' },
                  { id: 'pro_claw', en: 'Pro Claw', ar: 'مخلب' },
                ] as const).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className="px-1.5 py-1.5 text-[10px] font-semibold border border-[#524436] bg-[#1c1612] text-[#f5d29c] hover:border-[#d99b4c] hover:bg-[#2a1f14] transition-colors rounded"
                  >
                    {lang === 'ar' ? p.ar : p.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Global Opacity & Compact HUD */}
            <div className="flex flex-col gap-2.5 pb-3 border-b border-[#3a3229]">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] text-[#d4c5b2]">
                  <span>{m.hudOpacityLabel}</span>
                  <span className="font-mono-num">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.35"
                  max="1"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="accent-[#d99b4c] cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between gap-2 cursor-pointer text-[11px] text-[#e0d6c8]">
                <span>{m.hudCompactLabel}</span>
                <input
                  type="checkbox"
                  checked={compact}
                  onChange={(e) => setCompact(e.target.checked)}
                  className="h-4 w-4 rounded border-[#3a3229] accent-[#d99b4c]"
                />
              </label>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold text-[#e0d6c8]">{m.hudSelectControl}</h3>
              <p className="text-[11px] text-[#f5c784] font-medium">{getTouchControlLabel(lang, selectedId)}</p>
            </div>

            {/* Control Switcher List */}
            <div className="flex flex-col gap-0.5 max-h-[120px] overflow-y-auto border border-[#3a3229] p-1 bg-[#0d0a08]">
              {TOUCH_CONTROL_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className={`px-2 py-1 text-[10px] text-start transition-colors flex items-center justify-between ${
                    selectedId === id
                      ? 'bg-[#332415] text-[#fef3c7] border-l-2 border-[#d99b4c]'
                      : 'text-[#b8af9f] hover:bg-[#1f1914]'
                  }`}
                >
                  <span>{getTouchControlLabel(lang, id)}</span>
                  {!hud[id].visible && <span className="text-[9px] text-[#f87171]">×</span>}
                </button>
              ))}
            </div>

            {/* Selected Control Sliders */}
            <div className="flex flex-col gap-2.5 border-t border-[#3a3229] pt-2.5">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] text-[#d4c5b2]">
                  <span>{m.hudScaleLabel}</span>
                  <span className="font-mono-num">{currentBtn.scale.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.7"
                  max="1.45"
                  step="0.05"
                  value={currentBtn.scale}
                  onChange={(e) => updateSelected({ scale: parseFloat(e.target.value) })}
                  className="accent-[#d99b4c] cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] text-[#d4c5b2]">
                  <span>{lang === 'ar' ? 'أفقي (X)' : 'X'}</span>
                  <span className="font-mono-num">{Math.round(currentBtn.xPct)}%</span>
                </div>
                <input
                  type="range"
                  min={selectedId === 'joystick' ? 8 : 6}
                  max={selectedId === 'joystick' ? 40 : 95}
                  value={currentBtn.xPct}
                  onChange={(e) => updateSelected({ xPct: parseFloat(e.target.value) })}
                  className="accent-[#d99b4c] cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] text-[#d4c5b2]">
                  <span>{lang === 'ar' ? 'عمودي (Y)' : 'Y'}</span>
                  <span className="font-mono-num">{Math.round(currentBtn.yPct)}%</span>
                </div>
                <input
                  type="range"
                  min="26"
                  max="92"
                  value={currentBtn.yPct}
                  onChange={(e) => updateSelected({ yPct: parseFloat(e.target.value) })}
                  className="accent-[#d99b4c] cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentBtn.visible}
                  onChange={(e) => updateSelected({ visible: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-[#3a3229] accent-[#d99b4c]"
                />
                <span className="text-[11px] text-[#e0d6c8]">{m.hudVisibleLabel}</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
