import { KeyId, LanguageCode, SaveData } from './types';
import { WORLD_ROOMS } from './world';

export interface GateClueInfo {
  gateKey: KeyId | 'boss_seal';
  titleAr: string;
  titleEn: string;
  howToUnlockAr: string;
  howToUnlockEn: string;
  locationAr: string;
  locationEn: string;
  targetRoomId: string;
  targetLabelAr: string;
  targetLabelEn: string;
  objectiveKind: 'key' | 'boss' | 'door';
}

export interface TrackedObjective {
  kind: 'key' | 'boss' | 'door';
  targetRoomId: string;
  labelAr: string;
  labelEn: string;
  gateKey?: KeyId | 'boss_seal';
}

export type WaypointDirection = 'left' | 'right' | 'top' | 'bottom' | 'here';

export interface WaypointHint {
  direction: WaypointDirection;
  hops: number;
  nextRoomId: string;
  nextRoomName: string;
  label: string;
}

const KEY_CLUES: Record<KeyId, GateClueInfo> = {
  crypt_key: {
    gateKey: 'crypt_key',
    titleAr: 'مفتاح السرداب',
    titleEn: 'Crypt Key',
    howToUnlockAr: 'اهزم حارس السرداب لتفكيك الختم العظمي وفتح البوابة.',
    howToUnlockEn: 'Defeat the Crypt Warden to shatter the bone seal and open this gate.',
    locationAr: 'السراديب المنسية · عبر الممر الشرقي من ساحة المذبح',
    locationEn: 'Forgotten Crypts · East passage from the Courtyard Altar',
    targetRoomId: 'crypt_b5',
    targetLabelAr: 'مفتاح السرداب · السراديب',
    targetLabelEn: 'Crypt Key · Crypts',
    objectiveKind: 'key',
  },
  rime_sigil: {
    gateKey: 'rime_sigil',
    titleAr: 'شعار الصقيع',
    titleEn: 'Rime Sigil',
    howToUnlockAr: 'اقضِ على سيّد الجليد داخل معقل الصقيع لانتزاع الشعار.',
    howToUnlockEn: 'Vanquish the Frost Sovereign inside the Frost Sanctum to claim the sigil.',
    locationAr: 'أرض الصقيع · أقصى القاعة الجليدية الشمالية',
    locationEn: 'Rime Wastes · Deepest northern glacier chamber',
    targetRoomId: 'frost_b5',
    targetLabelAr: 'شعار الصقيع · أرض الصقيع',
    targetLabelEn: 'Rime Sigil · Frost',
    objectiveKind: 'key',
  },
  foundry_key: {
    gateKey: 'foundry_key',
    titleAr: 'مفتاح المسبك',
    titleEn: 'Foundry Key',
    howToUnlockAr: 'اهزم زعيم «عرش الانقلاب الشتوي» لفتح الطريق إلى أعماق المسبك.',
    howToUnlockEn: 'Defeat the boss at Solstice Throne to unlock the depths of the Foundry.',
    locationAr: 'عرش الانقلاب الشتوي · نهاية جناح الصقيع',
    locationEn: 'Solstice Throne · End of the Frost wing',
    targetRoomId: 'frost_b5',
    targetLabelAr: 'مفتاح المسبك · عرش الصقيع',
    targetLabelEn: 'Foundry Key · Solstice Throne',
    objectiveKind: 'key',
  },
  abyssal_seal: {
    gateKey: 'abyssal_seal',
    titleAr: 'ختم الهاوية',
    titleEn: 'Abyssal Seal',
    howToUnlockAr: 'اهزم إمبراطور السندان داخل «المسبك المذهّب» لكسر ختم الهاوية.',
    howToUnlockEn: 'Defeat the Anvil Emperor inside the Golden Furnace to break the Abyssal Seal.',
    locationAr: 'المسبك المذهّب · البوابة اليمنى في أعماق المسبك',
    locationEn: 'Golden Furnace · Deep Foundry boss chamber',
    targetRoomId: 'foundry_b5',
    targetLabelAr: 'ختم الهاوية · المسبك المذهّب',
    targetLabelEn: 'Abyssal Seal · Golden Furnace',
    objectiveKind: 'key',
  },
  crown_key: {
    gateKey: 'crown_key',
    titleAr: 'مفتاح التاج',
    titleEn: 'Crown Key',
    howToUnlockAr: 'اقضِ على سيد الهاوية داخل «المقدّس القمري» للحصول على مفتاح التاج.',
    howToUnlockEn: 'Defeat the Abyss Lord inside the Lunar Sanctum to claim the Crown Key.',
    locationAr: 'المقدّس القمري · أسفل بئر الظلال في الهاوية',
    locationEn: 'Lunar Sanctum · Beneath the Shadow Well in the Abyss',
    targetRoomId: 'abyss_b5',
    targetLabelAr: 'مفتاح التاج · المقدّس القمري',
    targetLabelEn: 'Crown Key · Lunar Sanctum',
    objectiveKind: 'key',
  },
};

export function getGateClue(
  gateKey: KeyId | 'boss_seal',
  currentRoomId: string
): GateClueInfo {
  if (gateKey === 'boss_seal') {
    return {
      gateKey: 'boss_seal',
      titleAr: 'البوابة مختومة بالزعيم',
      titleEn: 'Sealed by Room Boss',
      howToUnlockAr: 'اقضِ على زعيم هذه القاعة أولاً لفتح جميع المخارج المختومة.',
      howToUnlockEn: 'Defeat the boss guarding this chamber first to unseal all exits.',
      locationAr: 'داخل هذه القاعة الحالية',
      locationEn: 'Inside this current chamber',
      targetRoomId: currentRoomId,
      targetLabelAr: 'زعيم القاعة الحالية',
      targetLabelEn: 'Current Chamber Boss',
      objectiveKind: 'boss',
    };
  }
  return KEY_CLUES[gateKey];
}

export function getTrackedObjectiveFromClue(clue: GateClueInfo): TrackedObjective {
  return {
    kind: clue.objectiveKind,
    targetRoomId: clue.targetRoomId,
    labelAr: clue.targetLabelAr,
    labelEn: clue.targetLabelEn,
    gateKey: clue.gateKey,
  };
}

function getRoomMap(id: string) {
  return WORLD_ROOMS.find((r) => r.id === id);
}

/**
 * BFS over WORLD_ROOMS exits to compute the next immediate exit direction
 * from `fromRoomId` toward `toRoomId`.
 */
export function computeWaypointHint(
  fromRoomId: string,
  objective: TrackedObjective | null | undefined,
  lang: LanguageCode
): WaypointHint | null {
  if (!objective) return null;
  const label = lang === 'ar' ? objective.labelAr : objective.labelEn;
  if (fromRoomId === objective.targetRoomId) {
    const cur = getRoomMap(fromRoomId);
    return {
      direction: 'here',
      hops: 0,
      nextRoomId: fromRoomId,
      nextRoomName: cur?.name ?? fromRoomId,
      label,
    };
  }

  const visited = new Set<string>([fromRoomId]);
  interface Node {
    roomId: string;
    firstSide: 'left' | 'right' | 'top' | 'bottom';
    firstNextId: string;
    hops: number;
  }
  const queue: Node[] = [];
  const startRoom = getRoomMap(fromRoomId);
  if (!startRoom) return null;

  for (const ex of startRoom.exits) {
    if (!ex.toRoomId || visited.has(ex.toRoomId)) continue;
    visited.add(ex.toRoomId);
    queue.push({
      roomId: ex.toRoomId,
      firstSide: ex.side,
      firstNextId: ex.toRoomId,
      hops: 1,
    });
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.roomId === objective.targetRoomId) {
      const nextRoom = getRoomMap(cur.firstNextId);
      return {
        direction: cur.firstSide,
        hops: cur.hops,
        nextRoomId: cur.firstNextId,
        nextRoomName: nextRoom?.name ?? cur.firstNextId,
        label,
      };
    }
    const rm = getRoomMap(cur.roomId);
    if (!rm) continue;
    for (const ex of rm.exits) {
      if (!ex.toRoomId || visited.has(ex.toRoomId)) continue;
      visited.add(ex.toRoomId);
      queue.push({
        roomId: ex.toRoomId,
        firstSide: cur.firstSide,
        firstNextId: cur.firstNextId,
        hops: cur.hops + 1,
      });
    }
  }

  return null;
}

export interface StoryPathGuidance {
  chapter: string;
  objective: string;
  direction: WaypointDirection;
  hops: number;
  completed?: boolean;
}

export function computeStoryPathGuidance(
  save: SaveData,
  fromRoomId: string,
  lang: LanguageCode
): StoryPathGuidance {
  const defeated = new Set(save.defeatedBosses);
  const keys = new Set(save.unlockedKeys);

  let targetRoomId = 'crown_b5';
  let labelAr = 'قاعة عرش الجمر · اهزم سيّد الجمر';
  let labelEn = 'Cinder Throne · Defeat the Cinderlord';
  let chapterAr = 'الفصل السادس · القمة الملكية';
  let chapterEn = 'Act VI · The Crown';

  if (!defeated.has('bellkeeper')) {
    targetRoomId = 'courtyard_b5';
    chapterAr = 'الفصل الأول · معقل الفجر';
    chapterEn = 'Act I · Dawn Citadel';
    labelAr = 'اتجه شرقاً لبرج قارع الأجراس';
    labelEn = 'Head east to Bellkeeper Spire';
  } else if (!keys.has('crypt_key')) {
    targetRoomId = 'courtyard_b5';
    chapterAr = 'الفصل الأول · بوابة السراديب';
    chapterEn = 'Act I · Crypt Gate';
    labelAr = 'التقط مفتاح السرداب من البرج';
    labelEn = 'Claim Crypt Key at Spire';
  } else if (!defeated.has('catacomb') && !keys.has('rime_sigil')) {
    targetRoomId = 'crypt_b5';
    chapterAr = 'الفصل الثاني · السراديب المنسية';
    chapterEn = 'Act II · Forgotten Crypts';
    labelAr = 'اهزم ملك السراديب لفتح طريق الصقيع';
    labelEn = 'Defeat Hive Monarch to unseal Frost';
  } else if (!defeated.has('wintersire') || !keys.has('foundry_key')) {
    targetRoomId = 'frost_b5';
    chapterAr = 'الفصل الثالث · أرض الصقيع';
    chapterEn = 'Act III · Rime Wastes';
    labelAr = 'اهزم سيد الشتاء في عرش الصقيع';
    labelEn = 'Defeat Wintersire at Solstice Throne';
  } else if (!defeated.has('anvilemp') || !keys.has('abyssal_seal')) {
    targetRoomId = 'foundry_b5';
    chapterAr = 'الفصل الرابع · المسبك المذهّب';
    chapterEn = 'Act IV · Golden Furnace';
    labelAr = 'تجاوز جسر الحمم واهزم إمبراطور السندان';
    labelEn = 'Cross Molten Span to Anvil Emperor';
  } else if (!defeated.has('abysslord') || !keys.has('crown_key')) {
    targetRoomId = 'abyss_b5';
    chapterAr = 'الفصل الخامس · الهاوية القمرية';
    chapterEn = 'Act V · Lunar Abyss';
    labelAr = 'اهبط للمقدّس القمري واهزم سيد الهاوية';
    labelEn = 'Descend to Lunar Sanctum';
  } else if (!defeated.has('cinderlord')) {
    targetRoomId = 'crown_b5';
    chapterAr = 'الفصل السادس · القمة الملكية';
    chapterEn = 'Act VI · Cinder Crown';
    labelAr = 'اصعد إلى القمة وواجه سيّد الجمر';
    labelEn = 'Ascend to confront the Cinderlord';
  } else {
    return {
      chapter: lang === 'ar' ? 'مسار القصة مكتمل' : 'Story Complete',
      objective:
        lang === 'ar'
          ? 'انطفأ الجمر الأبدي · استكشف الزعماء المتبقين أو ابدأ جولة جديدة'
          : 'Cinder extinguished · Explore bosses or start NG+',
      direction: 'here',
      hops: 0,
      completed: true,
    };
  }

  const hint = computeWaypointHint(
    fromRoomId,
    {
      kind: 'boss',
      targetRoomId,
      labelAr,
      labelEn,
    },
    lang
  );

  return {
    chapter: lang === 'ar' ? chapterAr : chapterEn,
    objective: lang === 'ar' ? labelAr : labelEn,
    direction: hint?.direction ?? 'right',
    hops: hint?.hops ?? 0,
  };
}

