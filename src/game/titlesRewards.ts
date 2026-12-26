import { BossId, KeyId, LanguageCode, ResourceKey, SaveData } from './types';

export interface PlayerTitleDef {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  textColor: string;
  borderColor: string;
  bgColor: string;
}

export const PLAYER_TITLES: PlayerTitleDef[] = [
  {
    id: 'pilgrim_initiate',
    nameAr: 'الحاج التائب',
    nameEn: 'Penitent Pilgrim',
    descAr: 'لقب البداية لكل سائر على درب الرماد.',
    descEn: 'Starting title granted to every walker of the Ash path.',
    textColor: '#d9cbb4',
    borderColor: '#6b5e4c',
    bgColor: '#1a1612',
  },
  {
    id: 'seal_breaker',
    nameAr: 'كاسر الأختام',
    nameEn: 'Seal Breaker',
    descAr: 'يُمنح عند فتح أول بوابة مختومة في الرحلة.',
    descEn: 'Granted upon unsealing your first locked or story door.',
    textColor: '#f5d29c',
    borderColor: '#c69a52',
    bgColor: '#261b10',
  },
  {
    id: 'gate_keeper',
    nameAr: 'فاتح البوابات',
    nameEn: 'Gatekeeper',
    descAr: 'يُمنح عند فتح 5 بوابات وممرات في العالم.',
    descEn: 'Granted upon opening 5 sealed doors across the realm.',
    textColor: '#e8c47a',
    borderColor: '#b8893c',
    bgColor: '#241a0d',
  },
  {
    id: 'crypt_delver',
    nameAr: 'غواص السراديب',
    nameEn: 'Crypt Delver',
    descAr: 'يُمنح عند كسر ختم السراديب أو هزيمة أحد زعمائها.',
    descEn: 'Granted upon breaching the Forgotten Crypts.',
    textColor: '#c8d6e5',
    borderColor: '#6f8296',
    bgColor: '#141a21',
  },
  {
    id: 'rime_walker',
    nameAr: 'سائر الصقيع',
    nameEn: 'Rime Walker',
    descAr: 'يُمنح عند الحصول على مفتاح المسبك من عرش الانقلاب الشتوي.',
    descEn: 'Granted upon claiming the Foundry Key from Solstice Throne.',
    textColor: '#a8e6ff',
    borderColor: '#4fa3c7',
    bgColor: '#102029',
  },
  {
    id: 'copper_slayer',
    nameAr: 'قاتل حارس النحاس',
    nameEn: 'Copper Warden Slayer',
    descAr: 'يُمنح عند قهر أحد حرّاس النحاس أو الآلات الثقيلة في المسبك.',
    descEn: 'Granted for slaying the bronze & forge guardians.',
    textColor: '#f0b175',
    borderColor: '#c77c3c',
    bgColor: '#24160c',
  },
  {
    id: 'foundry_master',
    nameAr: 'سيد المسبك',
    nameEn: 'Master of the Foundry',
    descAr: 'يُمنح عند هزيمة إمبراطور السندان في المسبك المذهّب.',
    descEn: 'Granted for vanquishing the Anvil Emperor in the Golden Furnace.',
    textColor: '#ffbe66',
    borderColor: '#e08e2f',
    bgColor: '#29190a',
  },
  {
    id: 'abyss_crosser',
    nameAr: 'عابر الهاوية',
    nameEn: 'Abyss Crosser',
    descAr: 'يُمنح عند الحصول على ختم الهاوية.',
    descEn: 'Granted upon obtaining the Abyssal Seal.',
    textColor: '#d7a8ff',
    borderColor: '#8d5ec2',
    bgColor: '#1d1229',
  },
  {
    id: 'night_bane',
    nameAr: 'قاهر الليل',
    nameEn: 'Bane of Night',
    descAr: 'يُمنح عند قهر سيد الهاوية في المقدّس القمري.',
    descEn: 'Granted for defeating the Abyss Lord in the Lunar Sanctum.',
    textColor: '#b7c9ff',
    borderColor: '#667fd9',
    bgColor: '#131930',
  },
  {
    id: 'crown_seeker',
    nameAr: 'طالب التاج',
    nameEn: 'Crown Seeker',
    descAr: 'يُمنح عند امتلاك مفتاح التاج.',
    descEn: 'Granted upon acquiring the Crown Key.',
    textColor: '#ffe08a',
    borderColor: '#d4a33b',
    bgColor: '#29200c',
  },
  {
    id: 'warden_hunter',
    nameAr: 'صائد الحراس',
    nameEn: 'Warden Hunter',
    descAr: 'يُمنح عند هزيمة 8 زعماء أو أكثر.',
    descEn: 'Granted upon defeating 8 or more bosses.',
    textColor: '#f59f93',
    borderColor: '#bd5749',
    bgColor: '#261310',
  },
  {
    id: 'ash_sovereign',
    nameAr: 'سيّد الرماد',
    nameEn: 'Sovereign of Ash',
    descAr: 'يُمنح عند قهر الزعيم الأخير وتتوّجك على عرش الجمر.',
    descEn: 'Granted upon vanquishing the Final Lord of Cinder.',
    textColor: '#fff1b8',
    borderColor: '#f5c242',
    bgColor: '#2e2208',
  },
];

export const DEFAULT_TITLE_ID = 'pilgrim_initiate';

export function getTitleById(id: string | undefined): PlayerTitleDef {
  return PLAYER_TITLES.find((t) => t.id === id) ?? PLAYER_TITLES[0];
}

export function getTitleName(lang: LanguageCode, id: string | undefined): string {
  const t = getTitleById(id);
  return lang === 'ar' ? t.nameAr : t.nameEn;
}

export function getTitleDesc(lang: LanguageCode, id: string | undefined): string {
  const t = getTitleById(id);
  return lang === 'ar' ? t.descAr : t.descEn;
}

export function evaluateNewTitles(
  save: SaveData,
  event: {
    type: 'door' | 'boss' | 'key';
    bossId?: BossId;
    keyId?: KeyId;
    doorCount?: number;
  }
): string[] {
  const owned = new Set<string>(save.unlockedTitles ?? [DEFAULT_TITLE_ID]);
  owned.add(DEFAULT_TITLE_ID);
  const gained: string[] = [];

  const grant = (id: string) => {
    if (!owned.has(id)) {
      owned.add(id);
      gained.push(id);
    }
  };

  if (event.type === 'door') {
    grant('seal_breaker');
    const count = event.doorCount ?? (save.openedDoors?.length ?? 0);
    if (count >= 5) grant('gate_keeper');
  }

  if (event.type === 'key' || event.keyId) {
    if (event.keyId === 'crypt_key') grant('crypt_delver');
    if (event.keyId === 'foundry_key' || event.keyId === 'rime_sigil') grant('rime_walker');
    if (event.keyId === 'abyssal_seal') grant('abyss_crosser');
    if (event.keyId === 'crown_key') grant('crown_seeker');
  }

  if (event.type === 'boss') {
    const defeatedCount = save.defeatedBosses.length;
    if (defeatedCount >= 8) grant('warden_hunter');
    if (event.bossId === 'smelter' || event.bossId === 'automaton' || event.bossId === 'bellkeeper') {
      grant('copper_slayer');
    }
    if (event.bossId === 'anvilemp') {
      grant('foundry_master');
      grant('abyss_crosser');
    }
    if (event.bossId === 'abysslord') {
      grant('night_bane');
      grant('crown_seeker');
    }
    if (event.bossId === 'cinderlord') {
      grant('ash_sovereign');
    }
    if (
      event.bossId === 'osseous' ||
      event.bossId === 'rotweaver' ||
      event.bossId === 'catacomb'
    ) {
      grant('crypt_delver');
    }
  }

  return gained;
}

export type ModestReward =
  | { kind: 'ash'; amount: number; labelAr: string; labelEn: string }
  | { kind: 'resource'; resource: ResourceKey; amount: number; labelAr: string; labelEn: string }
  | { kind: 'flask'; amount: number; labelAr: string; labelEn: string };

/**
 * Balanced, modest random reward granted upon unlocking sealed gates or defeating bosses.
 * Never awards overpowered amounts or premium paid currencies.
 */
export function rollModestReward(source: 'gate' | 'boss', tier = 1): ModestReward {
  const safeTier = Math.max(1, Math.min(6, Math.round(tier)));
  const r = Math.random();

  if (source === 'gate') {
    if (r < 0.45) {
      const amount = 75 + safeTier * 20 + Math.floor(Math.random() * 45);
      return {
        kind: 'ash',
        amount,
        labelAr: `+${amount} رماد`,
        labelEn: `+${amount} Ash`,
      };
    }
    if (r < 0.72) {
      const resource: ResourceKey = Math.random() < 0.55 ? 'boneShards' : 'ironShards';
      const labelAr = resource === 'boneShards' ? '+1 شظية عظم' : '+1 شظية حديد';
      const labelEn = resource === 'boneShards' ? '+1 Bone Shard' : '+1 Iron Shard';
      return { kind: 'resource', resource, amount: 1, labelAr, labelEn };
    }
    return {
      kind: 'flask',
      amount: 1,
      labelAr: '+1 تعبئة قارورة',
      labelEn: '+1 Flask Refill',
    };
  }

  // Boss modest bonus
  if (r < 0.4) {
    const amount = 135 + safeTier * 35 + Math.floor(Math.random() * 75);
    return {
      kind: 'ash',
      amount,
      labelAr: `+${amount} رماد إضافي`,
      labelEn: `+${amount} Bonus Ash`,
    };
  }
  if (r < 0.72) {
    const resource: ResourceKey = Math.random() < 0.5 ? 'boneShards' : 'ironShards';
    const amount = safeTier >= 3 ? 2 : 1;
    const labelAr =
      resource === 'boneShards' ? `+${amount} شظية عظم` : `+${amount} شظية حديد`;
    const labelEn =
      resource === 'boneShards' ? `+${amount} Bone Shard` : `+${amount} Iron Shard`;
    return { kind: 'resource', resource, amount, labelAr, labelEn };
  }
  if (r < 0.86 && safeTier >= 3) {
    return {
      kind: 'resource',
      resource: 'cinderRelics',
      amount: 1,
      labelAr: '+1 أثر جمر',
      labelEn: '+1 Cinder Relic',
    };
  }
  return {
    kind: 'flask',
    amount: 1,
    labelAr: '+1 تعبئة قارورة',
    labelEn: '+1 Flask Refill',
  };
}
