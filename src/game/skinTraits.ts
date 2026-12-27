import { CHARACTER_SKINS } from './progression';
import {
  CharacterSkinDef,
  CharacterSkinId,
  ResourceBag,
  ResourceKey,
  SkinRarity,
  SkinTierRank,
  SkinTraits,
  StarterEvolutionStage,
} from './types';

export interface RarityMeta {
  id: SkinRarity;
  labelAr: string;
  labelEn: string;
  textColor: string;
  borderColor: string;
  bgColor: string;
}

export const RARITY_META: Record<SkinRarity, RarityMeta> = {
  common: {
    id: 'common',
    labelAr: 'شائع',
    labelEn: 'Common',
    textColor: '#c9c2b8',
    borderColor: '#5c554c',
    bgColor: '#1a1816',
  },
  uncommon: {
    id: 'uncommon',
    labelAr: 'غير شائع',
    labelEn: 'Uncommon',
    textColor: '#8ee0a8',
    borderColor: '#3f7a53',
    bgColor: '#122117',
  },
  rare: {
    id: 'rare',
    labelAr: 'نادر',
    labelEn: 'Rare',
    textColor: '#8ad4ff',
    borderColor: '#3d799e',
    bgColor: '#10202b',
  },
  epic: {
    id: 'epic',
    labelAr: 'ملحمي',
    labelEn: 'Epic',
    textColor: '#d7a8ff',
    borderColor: '#7e4eb0',
    bgColor: '#1f142b',
  },
  mythic: {
    id: 'mythic',
    labelAr: 'خرافي',
    labelEn: 'Mythic',
    textColor: '#ff9e7d',
    borderColor: '#b85a3b',
    bgColor: '#29150f',
  },
  legendary: {
    id: 'legendary',
    labelAr: 'أسطوري',
    labelEn: 'Legendary',
    textColor: '#ffe07d',
    borderColor: '#d99e26',
    bgColor: '#291f0a',
  },
};

export interface TierRankMeta {
  tier: SkinTierRank;
  labelAr: string;
  labelEn: string;
  textColor: string;
  borderColor: string;
  bgColor: string;
}

export const TIER_RANK_META: Record<SkinTierRank, TierRankMeta> = {
  D: {
    tier: 'D',
    labelAr: 'ضعيف / المبتدئ',
    labelEn: 'Weak / Starter',
    textColor: '#bfb5a8',
    borderColor: '#595046',
    bgColor: '#181513',
  },
  C: {
    tier: 'C',
    labelAr: 'مقبول / عملي',
    labelEn: 'Decent / Practical',
    textColor: '#8ee0a8',
    borderColor: '#3e7852',
    bgColor: '#122016',
  },
  B: {
    tier: 'B',
    labelAr: 'قوي / متوازن',
    labelEn: 'Strong / Balanced',
    textColor: '#8ad4ff',
    borderColor: '#3b7399',
    bgColor: '#101f2b',
  },
  A: {
    tier: 'A',
    labelAr: 'نخبة / متفوق',
    labelEn: 'Elite / Superior',
    textColor: '#d7a8ff',
    borderColor: '#8450b8',
    bgColor: '#20132e',
  },
  S: {
    tier: 'S',
    labelAr: 'أسطوري / قمة التصنيف',
    labelEn: 'Legendary / Apex Tier',
    textColor: '#ffe07d',
    borderColor: '#e0a526',
    bgColor: '#2b2009',
  },
};

export const TIER_ORDER: SkinTierRank[] = ['D', 'C', 'B', 'A', 'S'];

export interface StarterEvolutionInfo {
  stage: StarterEvolutionStage;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  upgradeAsh: number;
  upgradeResource?: ResourceKey;
  upgradeResourceAmount?: number;
  upgradeMaterials?: Partial<ResourceBag>;
  traits: SkinTraits;
}

export const STARTER_EVOLUTION_STAGES: Record<StarterEvolutionStage, StarterEvolutionInfo> = {
  1: {
    stage: 1,
    titleAr: 'الطور ١: المبتدئ',
    titleEn: 'Stage 1: Initiate',
    descAr: 'درع فولاذي متآكل، عباءة زرقاء ممزقة، وخوذة مسنّنة بشق فيروزي خافت.',
    descEn: 'Weathered steel plate, tattered dark-blue cloak, and ridged helm with faint cyan glow.',
    upgradeAsh: 0,
    traits: {
      rarity: 'common',
      tierRank: 'D',
      powerScore: 1,
      hpBonus: 10,
      staminaBonus: 6,
      damagePct: 3,
      speedPct: 2,
      ashPct: 5,
      parryBonusMs: 6,
      perkAr: 'عزيمة الكسوف ١: درع متوازن ونصل متصدع بوهج سماوي أولي.',
      perkEn: 'Eclipse Vow I: Balanced starter armor with a cracked cyan-veined blade.',
    },
  },
  2: {
    stage: 2,
    titleAr: 'الطور ٢: المصقول',
    titleEn: 'Stage 2: Forged',
    descAr: 'ألواح كتف مدعّمة، عرف مصقول وحواف عباءة متوهجة مع قفزة في القوة.',
    descEn: 'Reinforced pauldrons, double-ridged crest, and luminous cyan cloak trim.',
    upgradeAsh: 2800,
    upgradeResource: 'ironShards',
    upgradeResourceAmount: 6,
    upgradeMaterials: {
      boneShards: 6,
      ironShards: 6,
    },
    traits: {
      rarity: 'rare',
      tierRank: 'B',
      powerScore: 8,
      hpBonus: 54,
      staminaBonus: 26,
      damagePct: 14,
      speedPct: 6,
      ashPct: 14,
      parryBonusMs: 24,
      perkAr: 'عزيمة الكسوف ٢: فولاذ مصقول يكسر التوازن بصلابة وحسم.',
      perkEn: 'Eclipse Vow II: Tempered steel armor boosting vigor, poise, and blade power.',
    },
  },
  3: {
    stage: 3,
    titleAr: 'الطور ٣: سيّد الكسوف',
    titleEn: 'Stage 3: Eclipse Sovereign',
    descAr: 'هالة إكليل الكسوف، نقوش سماوية متشققة عبر الدرع، وأعلى تصنيف قتالي.',
    descEn: 'Eclipse thorn-halo crown, glowing cyan armor runes, and S-tier sovereign might.',
    upgradeAsh: 7200,
    upgradeResource: 'cinderRelics',
    upgradeResourceAmount: 5,
    upgradeMaterials: {
      ironShards: 12,
      cinderRelics: 5,
      shrineOfferings: 3,
    },
    traits: {
      rarity: 'legendary',
      tierRank: 'S',
      powerScore: 15,
      hpBonus: 98,
      staminaBonus: 46,
      damagePct: 26,
      speedPct: 10,
      ashPct: 25,
      parryBonusMs: 42,
      perkAr: 'سيادة الكسوف ٣: قمة التطور — هالة كسوف سماوية وطاقة عظمى للزعماء.',
      perkEn: 'Eclipse Sovereign III: Peak form radiating celestial cyan energy and S-tier power.',
    },
  },
};

/**
 * Distinct gameplay traits, stats, and perks for all characters,
 * strictly ordered Worst -> Best.
 */
export const SKIN_TRAITS_MAP: Record<CharacterSkinId, SkinTraits> = {
  eclipse_knight: STARTER_EVOLUTION_STAGES[1].traits,
  ash_knight: {
    rarity: 'common',
    tierRank: 'D',
    powerScore: 1,
    hpBonus: 0,
    staminaBonus: 0,
    damagePct: 0,
    speedPct: 0,
    ashPct: 0,
    parryBonusMs: 0,
    perkAr: 'أساس متوازن لتعلّم الإيقاع والصد.',
    perkEn: 'Balanced baseline built for learning timing and parries.',
  },
  penitent_iron: {
    rarity: 'common',
    tierRank: 'D',
    powerScore: 2,
    hpBonus: 18,
    staminaBonus: 4,
    damagePct: 0,
    speedPct: 0,
    ashPct: 0,
    parryBonusMs: 10,
    perkAr: 'ثبات حديدي: صحة إضافية وتحسّن طفيف للصد.',
    perkEn: 'Iron Resolve: Extra vitality and a slight parry cushion.',
  },
  thorn_acolyte: {
    rarity: 'uncommon',
    tierRank: 'C',
    powerScore: 3,
    hpBonus: 20,
    staminaBonus: 10,
    damagePct: 3,
    speedPct: 2,
    ashPct: 8,
    parryBonusMs: 0,
    perkAr: 'جامع الصناديق: رماد إضافي من كل خصم.',
    perkEn: 'Chest Seeker: Bonus Ash earned from fallen foes.',
  },
  plague_warden: {
    rarity: 'uncommon',
    tierRank: 'C',
    powerScore: 4,
    hpBonus: 28,
    staminaBonus: 12,
    damagePct: 4,
    speedPct: 0,
    ashPct: 5,
    parryBonusMs: 15,
    perkAr: 'مناعة السقَم: قدرة تحمّل وثبات أعلى في المعارك.',
    perkEn: 'Blight Ward: Improved endurance and defensive steadiness.',
  },
  pale_vessel: {
    rarity: 'uncommon',
    tierRank: 'C',
    powerScore: 5,
    hpBonus: 16,
    staminaBonus: 16,
    damagePct: 5,
    speedPct: 5,
    ashPct: 0,
    parryBonusMs: 20,
    perkAr: 'خفّة الوعاء: حركة أسرع ونافذة صد أوسع.',
    perkEn: 'Vessel Grace: Quicker stride and wider parry window.',
  },
  crimson_martyr: {
    rarity: 'rare',
    tierRank: 'B',
    powerScore: 6,
    hpBonus: 32,
    staminaBonus: 14,
    damagePct: 8,
    speedPct: 2,
    ashPct: 6,
    parryBonusMs: 10,
    perkAr: 'قسم الدم: ضرر هجومي مرتفع مع صحة صلبة.',
    perkEn: 'Blood Oath: Raised strike damage paired with sturdy HP.',
  },
  frost_oracle: {
    rarity: 'rare',
    tierRank: 'B',
    powerScore: 7,
    hpBonus: 28,
    staminaBonus: 20,
    damagePct: 7,
    speedPct: 5,
    ashPct: 10,
    parryBonusMs: 25,
    perkAr: 'بصيرة الجليد: طاقة عالية وصدّ متقن ضد الزعماء.',
    perkEn: 'Glacial Sight: High stamina and crisp parry precision.',
  },
  bone_reaper: {
    rarity: 'rare',
    tierRank: 'B',
    powerScore: 8,
    hpBonus: 36,
    staminaBonus: 18,
    damagePct: 10,
    speedPct: 3,
    ashPct: 12,
    parryBonusMs: 15,
    perkAr: 'حصاد العظام: ضرر قوي ومكاسب رماد أفضل.',
    perkEn: 'Bone Harvest: Strong strikes and richer Ash drops.',
  },
  gilded_seraph: {
    rarity: 'epic',
    tierRank: 'A',
    powerScore: 9,
    hpBonus: 48,
    staminaBonus: 22,
    damagePct: 12,
    speedPct: 5,
    ashPct: 14,
    parryBonusMs: 25,
    perkAr: 'هالة السيرافيم: توازن نخبة بين الهجوم والحماية.',
    perkEn: 'Seraph Aura: Elite balance across offense and defense.',
  },
  abyss_wraith: {
    rarity: 'epic',
    tierRank: 'A',
    powerScore: 10,
    hpBonus: 42,
    staminaBonus: 28,
    damagePct: 14,
    speedPct: 8,
    ashPct: 12,
    parryBonusMs: 20,
    perkAr: 'طيف الهاوية: سرعة فائقة وانقضاض قاتل.',
    perkEn: 'Void Drift: Superior speed and lethal burst damage.',
  },
  anwar_abu_ras: {
    rarity: 'epic',
    tierRank: 'A',
    powerScore: 11,
    hpBonus: 62,
    staminaBonus: 24,
    damagePct: 15,
    speedPct: 4,
    ashPct: 12,
    parryBonusMs: 25,
    perkAr: 'رأس الحديد: نطحات خارقة للدفاع مع صحة هائلة.',
    perkEn: 'Iron Skull: Guard-breaking headbutts with massive HP.',
  },
  adem_tichach: {
    rarity: 'mythic',
    tierRank: 'A',
    powerScore: 12,
    hpBonus: 56,
    staminaBonus: 32,
    damagePct: 16,
    speedPct: 10,
    ashPct: 15,
    parryBonusMs: 25,
    perkAr: 'ركلة الغاز: سرعة قتالية عالية وهجمات محيطة سامة.',
    perkEn: 'Miasma Kick: High tempo mobility with toxic bursts.',
  },
  mohamed_el_muadal: {
    rarity: 'mythic',
    tierRank: 'A',
    powerScore: 13,
    hpBonus: 66,
    staminaBonus: 30,
    damagePct: 18,
    speedPct: 8,
    ashPct: 15,
    parryBonusMs: 30,
    perkAr: 'قبضة الحلبة: ضربات متلاحقة قاسية وصدّ بالقبضات.',
    perkEn: 'Ring Brawler: Heavy combo jabs and knuckle parries.',
  },
  sun_emperor: {
    rarity: 'legendary',
    tierRank: 'S',
    powerScore: 14,
    hpBonus: 72,
    staminaBonus: 34,
    damagePct: 20,
    speedPct: 8,
    ashPct: 20,
    parryBonusMs: 30,
    perkAr: 'مجد الشمس: هيمنة هجومية وحصاد رماد مرتفع.',
    perkEn: 'Solar Reign: Commanding damage and generous Ash yield.',
  },
  pyre_sovereign: {
    rarity: 'legendary',
    tierRank: 'S',
    powerScore: 15,
    hpBonus: 82,
    staminaBonus: 38,
    damagePct: 22,
    speedPct: 9,
    ashPct: 22,
    parryBonusMs: 35,
    perkAr: 'عرش الجمر: قوة قتالية عظمى وصمود أسطوري أمام الزعماء.',
    perkEn: 'Pyre Throne: Peak combat power and legendary resilience.',
  },
  shehab_owner: {
    rarity: 'legendary',
    tierRank: 'S',
    powerScore: 16,
    hpBonus: 95,
    staminaBonus: 44,
    damagePct: 25,
    speedPct: 11,
    ashPct: 25,
    parryBonusMs: 40,
    perkAr: 'قمة التصنيف: أقصى إحصاءات ومزايا لكل الميادين.',
    perkEn: 'Apex Sovereign: Highest stats and mastery in every arena.',
  },
};

export function normalizeStarterStage(stage?: number): StarterEvolutionStage {
  if (stage === 2) return 2;
  if (stage === 3) return 3;
  return 1;
}

export function getSkinTraits(
  id: CharacterSkinId,
  starterStage: StarterEvolutionStage = 1
): SkinTraits {
  if (id === 'eclipse_knight') {
    return STARTER_EVOLUTION_STAGES[normalizeStarterStage(starterStage)].traits;
  }
  return SKIN_TRAITS_MAP[id] ?? SKIN_TRAITS_MAP.eclipse_knight;
}

export function getSkinBonusMultipliers(
  id: CharacterSkinId,
  starterStage: StarterEvolutionStage = 1
): {
  hpBonus: number;
  staminaBonus: number;
  damageMult: number;
  speedMult: number;
  ashMult: number;
  parryBonusSec: number;
} {
  const t = getSkinTraits(id, starterStage);
  return {
    hpBonus: t.hpBonus,
    staminaBonus: t.staminaBonus,
    damageMult: 1 + t.damagePct / 100,
    speedMult: 1 + t.speedPct / 100,
    ashMult: 1 + t.ashPct / 100,
    parryBonusSec: t.parryBonusMs / 1000,
  };
}

/**
 * All character skins sorted strictly Worst -> Best.
 */
export function getCharacterSkinsRankedWorstToBest(
  starterStage: StarterEvolutionStage = 1
): CharacterSkinDef[] {
  return [...CHARACTER_SKINS].sort(
    (a, b) =>
      getSkinTraits(a.id, starterStage).powerScore -
      getSkinTraits(b.id, starterStage).powerScore
  );
}
