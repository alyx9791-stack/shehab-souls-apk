import {
  Bell,
  Crown,
  Diamond,
  Eye,
  Flame,
  Hammer,
  KeyRound,
  Lamp,
  Link2,
  Moon,
  Mountain,
  Skull,
  Snowflake,
  Sun,
  Swords,
  Feather,
  Cog,
} from 'lucide-react';
import { BossDefinition } from '../game/types';

interface BossCrestProps {
  boss: BossDefinition;
  unlocked: boolean;
}

export function BossCrest({ boss, unlocked }: BossCrestProps) {
  if (boss.portraitUrl) {
    return (
      <img
        src={boss.portraitUrl}
        alt={`${boss.name}, ${boss.title}`}
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover transition-transform duration-300 ${
          unlocked ? 'group-hover:scale-105' : 'grayscale brightness-50'
        }`}
      />
    );
  }

  const renderGlyph = () => {
    const cls = 'h-12 w-12 drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]';
    switch (boss.crestIcon) {
      case 'wing':
        return <Feather className={cls} />;
      case 'flame':
        return <Flame className={cls} />;
      case 'bell':
        return <Bell className={cls} />;
      case 'skull':
        return <Skull className={cls} />;
      case 'chain':
        return <Link2 className={cls} />;
      case 'lantern':
        return <Lamp className={cls} />;
      case 'crown':
        return <Crown className={cls} />;
      case 'snowflake':
        return <Snowflake className={cls} />;
      case 'diamond':
        return <Diamond className={cls} />;
      case 'mountain':
        return <Mountain className={cls} />;
      case 'moon':
      case 'eclipse':
        return <Moon className={cls} />;
      case 'anvil':
      case 'hammer':
        return <Hammer className={cls} />;
      case 'gear':
        return <Cog className={cls} />;
      case 'eye':
        return <Eye className={cls} />;
      case 'key':
        return <KeyRound className={cls} />;
      case 'sun':
        return <Sun className={cls} />;
      case 'fang':
        return (
          <svg viewBox="0 0 48 48" className={cls} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 10 L17 34 L21 16" />
            <path d="M36 10 L31 34 L27 16" />
            <path d="M10 10 C18 6, 30 6, 38 10" />
            <path d="M22 24 L24 38 L26 24" />
          </svg>
        );
      case 'wyrm':
        return (
          <svg viewBox="0 0 48 48" className={cls} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 34 C10 20, 26 22, 26 14 C26 9, 34 8, 37 14 C34 14, 32 16, 32 19 C32 28, 16 28, 18 38" />
            <path d="M30 8 L33 4" />
            <path d="M14 38 L26 38" />
          </svg>
        );
      case 'web':
        return (
          <svg viewBox="0 0 48 48" className={cls} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <circle cx="24" cy="24" r="7" />
            <circle cx="24" cy="24" r="15" />
            <path d="M24 4 L24 44 M4 24 L44 24 M10 10 L38 38 M38 10 L10 38" />
          </svg>
        );
      case 'thorn':
        return (
          <svg viewBox="0 0 48 48" className={cls} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="24" cy="24" rx="15" ry="11" />
            <path d="M14 14 L11 8 M24 13 L24 6 M34 14 L37 8 M13 33 L10 40 M24 35 L24 42 M35 33 L38 40" />
          </svg>
        );
      case 'whip':
        return (
          <svg viewBox="0 0 48 48" className={cls} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M10 38 L18 28" />
            <path d="M18 28 C28 18, 12 10, 26 8 C38 6, 40 22, 30 28 C24 32, 28 38, 38 36" />
          </svg>
        );
      default:
        return <Swords className={cls} />;
    }
  };

  return (
    <div
      className={`relative h-full w-full flex items-center justify-center overflow-hidden transition-transform duration-300 ${
        unlocked ? 'group-hover:scale-105' : 'grayscale brightness-50'
      }`}
      style={{
        background: `radial-gradient(circle at 50% 38%, ${boss.accentSoft} 0%, ${boss.cloakColor} 62%, #0e0c0b 100%)`,
      }}
    >
      {/* Subtle geometric rune ring behind crest */}
      <svg
        viewBox="0 0 120 120"
        className="absolute h-[78%] w-[78%] opacity-40"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="46" fill="none" stroke={boss.accentHex} strokeWidth="0.8" />
        <circle
          cx="60"
          cy="60"
          r="34"
          fill="none"
          stroke={boss.armorTrim}
          strokeWidth="0.6"
          strokeDasharray="3 5"
        />
        <polygon
          points="60,8 106,60 60,112 14,60"
          fill="none"
          stroke={boss.accentHex}
          strokeWidth="0.7"
          opacity="0.7"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center gap-1" style={{ color: boss.armorTrim }}>
        {renderGlyph()}
      </div>
    </div>
  );
}
