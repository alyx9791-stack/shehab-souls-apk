import { SWORD_SKINS } from './progression';
import {
  ResourceBag,
  SkinRarity,
  SkinTierRank,
  StarterEvolutionStage,
  SwordSkinDef,
  SwordSkinId,
} from './types';

export interface SwordTraits {
  rarity: SkinRarity;
  tierRank: SkinTierRank;
  /** Strictly ascending ranking score (1 = weakest -> 11 = strongest) */
  powerScore: number;
  damagePct: number;
  /** Duration multiplier (>1 heavier/slower, <1 lighter/faster) */
  swingTimeMult: number;
  speedTagAr: string;
  speedTagEn: string;
  poiseBreak: number;
  staminaCost: number;
  heavyStaminaCost: number;
  reachMult: number;
  /** Anticipation wind-up before active hitbox frame (seconds) */
  lightWindupSec: number;
  heavyWindupSec: number;
  /** Impact hitstop duration (seconds) */
  hitstopSec: number;
  heavyHitstopSec: number;
  /** Subtle directional camera kick on contact */
  impactShake: number;
  skillNameAr: string;
  skillNameEn: string;
  skillDescAr: string;
  skillDescEn: string;
}

export interface StarterSwordEvolutionInfo {
  stage: StarterEvolutionStage;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  upgradeAsh: number;
  upgradeMaterials: Partial<ResourceBag>;
  traits: SwordTraits;
}

export const STARTER_SWORD_EVOLUTION_STAGES: Record<StarterEvolutionStage, StarterSwordEvolutionInfo> = {
  1: {
    stage: 1,
    titleAr: 'الطور ١: النصل المصدوع',
    titleEn: 'Tier 1: Fractured Blade',
    descAr: 'سيف فارس الكسوف البدائي المصدوع بحدّ فيروزي خافت وثقل فولاذي متين.',
    descEn: 'Cracked starter greatsword with faint cyan fissure glow and deliberate heavy swing.',
    upgradeAsh: 0,
    upgradeMaterials: {},
    traits: {
      rarity: 'common',
      tierRank: 'D',
      powerScore: 1,
      damagePct: 4,
      swingTimeMult: 1.24,
      speedTagAr: 'ثقيل متصدع',
      speedTagEn: 'Heavy Cracked',
      poiseBreak: 20,
      staminaCost: 14,
      heavyStaminaCost: 28,
      reachMult: 1.06,
      lightWindupSec: 0.145,
      heavyWindupSec: 0.34,
      hitstopSec: 0.052,
      heavyHitstopSec: 0.092,
      impactShake: 6.8,
      skillNameAr: 'صدع الكسوف ١',
      skillNameEn: 'Eclipse Fracture I',
      skillDescAr: 'نصل عظيم متصدع يشتعل بطاقة سماوية أولية ويهز الخصم عند الالتحام.',
      skillDescEn: 'Fractured steel greatsword pulsing with faint cyan energy and solid poise shatter.',
    },
  },
  2: {
    stage: 2,
    titleAr: 'الطور ٢: الكسوف المسقي',
    titleEn: 'Tier 2: Tempered Eclipse',
    descAr: 'حدّ فولاذي أردوازي مصقول تتشابك فيه عروق فيروزية مضاعفة مع مدى وثقل أكبر.',
    descEn: 'Tempered slate-steel blade etched with dual cyan veins, wider reach, and deeper impact.',
    upgradeAsh: 2200,
    upgradeMaterials: {
      ironShards: 7,
      boneShards: 5,
    },
    traits: {
      rarity: 'epic',
      tierRank: 'B',
      powerScore: 6,
      damagePct: 19,
      swingTimeMult: 1.22,
      speedTagAr: 'فولاذ مسقي',
      speedTagEn: 'Tempered Heavy',
      poiseBreak: 29,
      staminaCost: 15,
      heavyStaminaCost: 30,
      reachMult: 1.13,
      lightWindupSec: 0.142,
      heavyWindupSec: 0.33,
      hitstopSec: 0.064,
      heavyHitstopSec: 0.106,
      impactShake: 8.8,
      skillNameAr: 'تشقّق السماء ٢',
      skillNameEn: 'Celestial Rift II',
      skillDescAr: 'يعمّق تجمّد الضربة وشرار الكسوف الفيروزي ويزيد كسر توازن الزعماء.',
      skillDescEn: 'Amplified hit-stop, azure arc sparks, and fierce posture damage on heavy cleaves.',
    },
  },
  3: {
    stage: 3,
    titleAr: 'الطور ٣: سيف سيادة الكسوف',
    titleEn: 'Tier 3: Eclipse Sovereign Blade',
    descAr: 'السيف العظيم المكتمل بشروخ طاقة سماوية متّقدة، مدى مهيب، وذروة الضرر الثقيل.',
    descEn: 'Fully awakened greatsword blazing with celestial cyan fractures, extended arc, and S-tier power.',
    upgradeAsh: 6400,
    upgradeMaterials: {
      ironShards: 12,
      cinderRelics: 5,
      shrineOfferings: 2,
    },
    traits: {
      rarity: 'legendary',
      tierRank: 'S',
      powerScore: 11,
      damagePct: 37,
      swingTimeMult: 1.18,
      speedTagAr: 'سيادة أسطورية',
      speedTagEn: 'Sovereign Claymore',
      poiseBreak: 40,
      staminaCost: 16,
      heavyStaminaCost: 32,
      reachMult: 1.2,
      lightWindupSec: 0.138,
      heavyWindupSec: 0.315,
      hitstopSec: 0.076,
      heavyHitstopSec: 0.122,
      impactShake: 10.8,
      skillNameAr: 'حكم الكسوف الأسمى ٣',
      skillNameEn: 'Sovereign Eclipse III',
      skillDescAr: 'موجات قطع سماوية متوهجة مع أقصى تجمّد ضربة واهتزاز كاميرا وكسر توازن قاتل.',
      skillDescEn: 'Radiant cyan crescent arcs with apex hit-stop, tremor, and crushing S-tier poise break.',
    },
  },
};

export const SWORD_TRAITS_MAP: Record<SwordSkinId, SwordTraits> = {
  eclipse_greatsword: STARTER_SWORD_EVOLUTION_STAGES[1].traits,
  pilgrim_nail: {
    rarity: 'common',
    tierRank: 'D',
    powerScore: 1,
    damagePct: 0,
    swingTimeMult: 1.18,
    speedTagAr: 'متوازن',
    speedTagEn: 'Balanced',
    poiseBreak: 14,
    staminaCost: 13,
    heavyStaminaCost: 26,
    reachMult: 1.0,
    lightWindupSec: 0.13,
    heavyWindupSec: 0.31,
    hitstopSec: 0.048,
    heavyHitstopSec: 0.084,
    impactShake: 5.8,
    skillNameAr: 'ضربة العزم',
    skillNameEn: 'Steady Cut',
    skillDescAr: 'إيقاع ثابت يوازن بين الضربة والصدّ المدروس.',
    skillDescEn: 'Measured rhythm balancing committed swings and timely parries.',
  },
  iron_cleaver: {
    rarity: 'uncommon',
    tierRank: 'C',
    powerScore: 2,
    damagePct: 8,
    swingTimeMult: 1.32,
    speedTagAr: 'ثقيل جداً',
    speedTagEn: 'Heavy',
    poiseBreak: 25,
    staminaCost: 16,
    heavyStaminaCost: 31,
    reachMult: 1.06,
    lightWindupSec: 0.165,
    heavyWindupSec: 0.365,
    hitstopSec: 0.064,
    heavyHitstopSec: 0.102,
    impactShake: 7.8,
    skillNameAr: 'كاسر الدروع',
    skillNameEn: 'Armor Splitter',
    skillDescAr: 'هجوم ثقيل بطيء يضاعف كسر توازن الأعداء المدرّعين.',
    skillDescEn: 'Slow heavy cleaves inflict extra stagger against guarded foes.',
  },
  verdigris_fang: {
    rarity: 'uncommon',
    tierRank: 'C',
    powerScore: 3,
    damagePct: 6,
    swingTimeMult: 1.08,
    speedTagAr: 'رشيق',
    speedTagEn: 'Nimble',
    poiseBreak: 14,
    staminaCost: 11,
    heavyStaminaCost: 23,
    reachMult: 1.02,
    lightWindupSec: 0.112,
    heavyWindupSec: 0.28,
    hitstopSec: 0.044,
    heavyHitstopSec: 0.076,
    impactShake: 5.0,
    skillNameAr: 'ناب متسلسل',
    skillNameEn: 'Biting Cadence',
    skillDescAr: 'استهلاك تحمّل أقل وإيقاع حاد يتيح المراوغة بعد الضربة.',
    skillDescEn: 'Reduced stamina drain enabling clean follow-ups and timely evades.',
  },
  frost_needle: {
    rarity: 'rare',
    tierRank: 'B',
    powerScore: 4,
    damagePct: 10,
    swingTimeMult: 1.06,
    speedTagAr: 'حاد ودقيق',
    speedTagEn: 'Crisp',
    poiseBreak: 19,
    staminaCost: 12,
    heavyStaminaCost: 24,
    reachMult: 1.1,
    lightWindupSec: 0.115,
    heavyWindupSec: 0.285,
    hitstopSec: 0.05,
    heavyHitstopSec: 0.082,
    impactShake: 6.0,
    skillNameAr: 'طعنة الصقيع',
    skillNameEn: 'Rime Lunge',
    skillDescAr: 'مدى طعن دقيق يعاقب الثغرات فوراً بعد الصد.',
    skillDescEn: 'Precision thrust reach punishing openings right after parry.',
  },
  gilded_rapier: {
    rarity: 'rare',
    tierRank: 'B',
    powerScore: 5,
    damagePct: 14,
    swingTimeMult: 1.26,
    speedTagAr: 'مهيب',
    speedTagEn: 'Weighted',
    poiseBreak: 26,
    staminaCost: 15,
    heavyStaminaCost: 29,
    reachMult: 1.14,
    lightWindupSec: 0.15,
    heavyWindupSec: 0.34,
    hitstopSec: 0.06,
    heavyHitstopSec: 0.096,
    impactShake: 7.5,
    skillNameAr: 'قوس الذهب',
    skillNameEn: 'Gilded Sweep',
    skillDescAr: 'قوس ضربة واسع يصيب الأعداء من مسافة آمنة.',
    skillDescEn: 'Extended golden arc cleaving targets at safe reach.',
  },
  blood_reaver: {
    rarity: 'epic',
    tierRank: 'A',
    powerScore: 6,
    damagePct: 19,
    swingTimeMult: 1.22,
    speedTagAr: 'متوازن وثقيل',
    speedTagEn: 'Vicious',
    poiseBreak: 28,
    staminaCost: 15,
    heavyStaminaCost: 29,
    reachMult: 1.12,
    lightWindupSec: 0.145,
    heavyWindupSec: 0.33,
    hitstopSec: 0.066,
    heavyHitstopSec: 0.102,
    impactShake: 8.2,
    skillNameAr: 'نهم الدماء',
    skillNameEn: 'Crimson Rend',
    skillDescAr: 'شفرة مسنّنة عالية الضرر تفتك بصلابة الزعماء.',
    skillDescEn: 'Serrated heavy edges shred boss posture and health.',
  },
  thorn_lance: {
    rarity: 'epic',
    tierRank: 'A',
    powerScore: 7,
    damagePct: 21,
    swingTimeMult: 1.34,
    speedTagAr: 'رمحي ثقيل',
    speedTagEn: 'Heavy Pole',
    poiseBreak: 33,
    staminaCost: 16,
    heavyStaminaCost: 31,
    reachMult: 1.2,
    lightWindupSec: 0.168,
    heavyWindupSec: 0.37,
    hitstopSec: 0.07,
    heavyHitstopSec: 0.108,
    impactShake: 8.8,
    skillNameAr: 'اختراق الأشواك',
    skillNameEn: 'Thorn Impale',
    skillDescAr: 'أوسع مدى بين الأسلحة مع كسر توازن ساحق.',
    skillDescEn: 'Longest weapon reach with devastating stagger force.',
  },
  void_scythe: {
    rarity: 'mythic',
    tierRank: 'A',
    powerScore: 8,
    damagePct: 24,
    swingTimeMult: 1.2,
    speedTagAr: 'قاطع مهيب',
    speedTagEn: 'Reaping',
    poiseBreak: 29,
    staminaCost: 14,
    heavyStaminaCost: 28,
    reachMult: 1.18,
    lightWindupSec: 0.14,
    heavyWindupSec: 0.32,
    hitstopSec: 0.064,
    heavyHitstopSec: 0.1,
    impactShake: 8.4,
    skillNameAr: 'حصاد الفراغ',
    skillNameEn: 'Void Harvest',
    skillDescAr: 'قوس هلالي بنفسجي عريض يوازن القوة والالتزام.',
    skillDescEn: 'Wide violet crescent uniting deliberate tempo and high damage.',
  },
  sun_greatsword: {
    rarity: 'legendary',
    tierRank: 'S',
    powerScore: 9,
    damagePct: 28,
    swingTimeMult: 1.34,
    speedTagAr: 'سيف عظيم',
    speedTagEn: 'Colossal',
    poiseBreak: 36,
    staminaCost: 17,
    heavyStaminaCost: 33,
    reachMult: 1.2,
    lightWindupSec: 0.17,
    heavyWindupSec: 0.38,
    hitstopSec: 0.076,
    heavyHitstopSec: 0.116,
    impactShake: 10.0,
    skillNameAr: 'لهيب الفجر',
    skillNameEn: 'Solar Cleave',
    skillDescAr: 'ضربات نارية مدمّرة تهزّ الكاميرا وتحطم التوازن.',
    skillDescEn: 'Blazing greatsword arcs delivering massive shock and stagger.',
  },
  cinder_sovereign: {
    rarity: 'legendary',
    tierRank: 'S',
    powerScore: 10,
    damagePct: 32,
    swingTimeMult: 1.3,
    speedTagAr: 'ملكي ثقيل',
    speedTagEn: 'Sovereign',
    poiseBreak: 40,
    staminaCost: 16,
    heavyStaminaCost: 31,
    reachMult: 1.22,
    lightWindupSec: 0.16,
    heavyWindupSec: 0.365,
    hitstopSec: 0.08,
    heavyHitstopSec: 0.122,
    impactShake: 10.8,
    skillNameAr: 'حكم الجمر',
    skillNameEn: 'Cinder Verdict',
    skillDescAr: 'أقوى نصل للزعماء: ضرر متصاعد وصدمة ثقيلة بكل ضربة.',
    skillDescEn: 'Supreme endgame blade with crushing posture break and impact.',
  },
  minecraft_blade: {
    rarity: 'legendary',
    tierRank: 'S',
    powerScore: 11,
    damagePct: 36,
    swingTimeMult: 1.14,
    speedTagAr: 'أسطوري فائق',
    speedTagEn: 'Apex',
    poiseBreak: 42,
    staminaCost: 12,
    heavyStaminaCost: 25,
    reachMult: 1.24,
    lightWindupSec: 0.128,
    heavyWindupSec: 0.305,
    hitstopSec: 0.076,
    heavyHitstopSec: 0.118,
    impactShake: 10.6,
    skillNameAr: 'شظية السيادة',
    skillNameEn: 'Diamond Sovereign',
    skillDescAr: 'نصل المالك الخارق: ضرر، مدى، وتوازن مثالي في قمة التصنيف.',
    skillDescEn: 'Owner apex blade uniting peak damage, reach, and balance.',
  },
};

export function normalizeStarterSwordStage(stage?: number): StarterEvolutionStage {
  if (stage === 2 || stage === 3) return stage;
  return 1;
}

export function getSwordTraits(
  id: SwordSkinId,
  starterSwordStage: StarterEvolutionStage = 1
): SwordTraits {
  if (id === 'eclipse_greatsword') {
    const stage = normalizeStarterSwordStage(starterSwordStage);
    return STARTER_SWORD_EVOLUTION_STAGES[stage].traits;
  }
  return SWORD_TRAITS_MAP[id] ?? SWORD_TRAITS_MAP.eclipse_greatsword;
}

export function getSwordsRankedWorstToBest(
  starterSwordStage: StarterEvolutionStage = 1
): SwordSkinDef[] {
  return [...SWORD_SKINS].sort(
    (a, b) =>
      getSwordTraits(a.id, starterSwordStage).powerScore -
      getSwordTraits(b.id, starterSwordStage).powerScore
  );
}

