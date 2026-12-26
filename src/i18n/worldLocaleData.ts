import { LanguageCode, ShrineId, StatusNoteKey } from '../game/types';

export const ROOM_NAMES_AR: Record<string, string> = {
  courtyard_shrine: 'مذبح الفناء',
  courtyard_gate: 'بوابة الحاج',
  courtyard_b1: 'الجناح الحديدي',
  courtyard_b2: 'رواق الجوقة',
  courtyard_cloister: 'رواق الأجراس',
  courtyard_b4: 'برج المراقبة',
  courtyard_b5: 'برج جرس الرماد',
  courtyard_b3: 'صحن المحرقة',
  crypt_shrine: 'مقدّس الشهد',
  crypt_ossuary: 'معرض الشمع',
  crypt_b1: 'جوقة العنبر',
  crypt_b2: 'شبكة الخلية',
  crypt_mire: 'حوض الرحيق',
  crypt_b3: 'الخلية الملكية',
  crypt_b4: 'مرقب الفانوس',
  crypt_b5: 'عرش ملكة الخلية',
  frost_shrine: 'مقدّس الصقيع',
  frost_nave: 'الصحن الملوّن',
  frost_b1: 'وكر الصقيع',
  frost_b2: 'قاعة المرايا',
  frost_gallery: 'رواق المرايا',
  frost_b3: 'القلعة الجليدية',
  frost_b4: 'علّية الشمال',
  frost_b5: 'عرش الانقلاب الشتوي',
  foundry_shrine: 'موقد البوتقة',
  foundry_furnace: 'ممشى الخبث',
  foundry_b1: 'مسبك الخبث',
  foundry_b2: 'قاعة التروس',
  foundry_bridge: 'جسر الحمم',
  foundry_b3: 'فرن العاصفة',
  foundry_b4: 'حفرة البوتقة',
  foundry_b5: 'المسبك المذهّب',
  abyss_shrine: 'مرقب الأشواك',
  abyss_cloister: 'ممر الأشواك',
  abyss_b1: 'مقدّس الأشواك',
  abyss_b2: 'الكسوف الدموي',
  abyss_vault: 'قبو الذخائر',
  abyss_b3: 'بئر الظلال',
  abyss_b4: 'الجوقة المختومة',
  abyss_b5: 'المقدّس القمري',
  crown_shrine: 'محرقة الذروة',
  crown_steps: 'درج حراس القسم',
  crown_b1: 'بلاط حراس القسم',
  crown_b2: 'معقل الفجر',
  crown_bridge: 'الصحن المحترق',
  crown_b3: 'مربض التنين',
  crown_b4: 'العرش الساقط',
  crown_b5: 'تاج الرماد',
};

export const SHRINE_NAMES_AR: Record<ShrineId, string> = {
  shrine_courtyard: 'مذبح الفناء',
  shrine_crypt: 'شعلة الضريح',
  shrine_frost: 'مقدّس الصقيع',
  shrine_foundry: 'موقد البوتقة',
  shrine_abyss: 'مرقب الأشواك',
  shrine_crown: 'محرقة الذروة',
};

export const LORE_TEXT_AR: Record<string, { title: string; text: string }> = {
  lore_oath: {
    title: 'نقش التوبة',
    text: 'ثلاثون حارساً يحملون ما تبقى من جمر الشعلة الأولى. أوقد مزارات الرماد، وحطّم الأختام الجوفاء، واستعد ما صُهر في النار.',
  },
  lore_bellkeeper: {
    title: 'ترنيمة الجرس الأجوف',
    text: 'فوق الرواق يقرع جرس مورفين. وتحت قلب الجمر ترقد أبواب الشمع المؤدية إلى سراديب الخلية — مفتوحة أمام كل حاج يجرؤ على عبورها.',
  },
  lore_crypt: {
    title: 'مرثية الشمع',
    text: 'تحت أقراص العسل الذهبية وفوانيس العنبر تمتد سراديب الخلية. كل الأبواب هنا تفتح بلمسة يدك — تتبع أنفاق الزحف والجدران المتصدعة للعثور على الآثار المدفونة.',
  },
  lore_frost: {
    title: 'نشيد الزجاج',
    text: 'جمّد ثيلور الصحن العالي في صقيع أبدي. البوابة المتجمدة بالأسفل فُتحت الآن، والبوابة الشرقية خلف عرشه تفضي إلى المسبك المذهّب.',
  },
  lore_foundry: {
    title: 'سجل المسبك',
    text: 'صهر الإمبراطور سولمار الآثار والعظام معاً لإطعام الشمس المحتضرة. اكسر ختمه في المسبك المذهّب لتفتح الطريق شرقاً نحو الذخيرة السحيقة.',
  },
  lore_abyss: {
    title: 'عهد القرمزي',
    text: 'وراء المسبك المذهّب تنتظر فيسبيرا، وصية الليل الأبدي. مفتاح تاجها يفتح لك طريق الصعود إلى أزاروث.',
  },
  lore_crown: {
    title: 'الوصية الأخيرة',
    text: 'خمسة ملوك يقفون أمام عرش أزاروث المكسوف. لتكن ضربتك صادقة، فالشعلة الأولى تنتظر حكمها الأخير.',
  },
};

export const LEVER_LABELS_AR: Record<string, string> = {
  'Courtyard Arch Lever': 'رافعة قوس الفناء',
  'Sanctum Arch Lever': 'رافعة قوس المقدّس',
  'Crucible Lever': 'رافعة البوتقة',
  'Vault Lever': 'رافعة القبو',
};

export const EXTRA_STATUS_NOTES: Record<
  LanguageCode,
  Partial<Record<StatusNoteKey, string>>
> = {
  en: {
    note_unblockable_dodged: 'PERFECT UNBLOCKABLE COUNTER',
    note_finisher_executed: 'CINEMATIC FINISHER',
    note_clean_kill: 'CLEAN KILL (+35% ASH)',
    note_curse_bound: 'BLOOD COVENANT BOUND',
    note_curse_cleansed: 'CURSE CLEANSED',
    note_puzzle_solved: 'PUZZLE SOLVED (+750 ASH)',
    note_new_record: 'NEW PERSONAL BEST TIME!',
  },
  ar: {
    note_unblockable_dodged: 'تفادٍ مثالي لضربة غير قابلة للصدّ!',
    note_finisher_executed: 'ضربة قاضية مهيبة!',
    note_clean_kill: 'انتصار نظيف (+35% رماد)',
    note_curse_bound: 'تم عقد عهد الدم',
    note_curse_cleansed: 'تم تطهير اللعنة',
    note_puzzle_solved: 'تم حل اللغز (+750 رماد)',
    note_new_record: 'رقم قياسي جديد!',
  },
  fr: {
    note_unblockable_dodged: 'CONTRE IMPARABLE PARFAIT',
    note_finisher_executed: 'EXÉCUTION CINÉMATIQUE',
    note_clean_kill: 'VICTOIRE PARFAITE (+35% CENDRES)',
    note_curse_bound: 'PACTE DE SANG SCELLÉ',
    note_curse_cleansed: 'MALÉDICTION PURIFIÉE',
    note_puzzle_solved: 'ÉNIGME RÉSOLUE (+750 CENDRES)',
    note_new_record: 'NOUVEAU RECORD PERSONNEL !',
  },
  es: {
    note_unblockable_dodged: 'CONTRAATAQUE IMPARABLE PERFECTO',
    note_finisher_executed: 'REMATE CINEMÁTICO',
    note_clean_kill: 'VICTORIA LIMPIA (+35% CENIZA)',
    note_curse_bound: 'PACTO DE SANGRE SELLADO',
    note_curse_cleansed: 'MALDICIÓN PURIFICADA',
    note_puzzle_solved: 'ACERTIJO RESUELTO (+750 CENIZA)',
    note_new_record: '¡NUEVO RÉCORD PERSONAL!',
  },
  pt: {
    note_unblockable_dodged: 'CONTRA-ATAQUE PERFEITO',
    note_finisher_executed: 'FINALIZAÇÃO CINEMATOGRÁFICA',
    note_clean_kill: 'VITÓRIA LIMPA (+35% CINZAS)',
    note_curse_bound: 'PACTO DE SANGUE SELADO',
    note_curse_cleansed: 'MALDIÇÃO PURIFICADA',
    note_puzzle_solved: 'ENIGMA RESOLVIDO (+750 CINZAS)',
    note_new_record: 'NOVO RECORDE PESSOAL!',
  },
  de: {
    note_unblockable_dodged: 'PERFEKTER KONTER',
    note_finisher_executed: 'CINEMATISCHER FINISHER',
    note_clean_kill: 'MAKBELLOSER SIEG (+35% ASCHE)',
    note_curse_bound: 'BLUTPAKT BESIEGELT',
    note_curse_cleansed: 'FLUCH GEREINIGT',
    note_puzzle_solved: 'RÄTSEL GELÖST (+750 ASCHE)',
    note_new_record: 'NEUE BESTZEIT!',
  },
  it: {
    note_unblockable_dodged: 'CONTROATTACCO PERFETTO',
    note_finisher_executed: 'ESECUZIONE CINEMATICA',
    note_clean_kill: 'VITTORIA PULITA (+35% CENERE)',
    note_curse_bound: 'PATTO DI SANGUE SIGILLATO',
    note_curse_cleansed: 'MALEDIZIONE PURIFICATA',
    note_puzzle_solved: 'ENIGMA RISOLTO (+750 CENERE)',
    note_new_record: 'NUOVO RECORD PERSONALE!',
  },
  ru: {
    note_unblockable_dodged: 'ИДЕАЛЬНОЕ КОНТРДЕЙСТВИЕ',
    note_finisher_executed: 'КИНЕМАТОГРАФИЧНОЕ ДОБИВАНИЕ',
    note_clean_kill: 'ЧИСТАЯ ПОБЕДА (+35% ПЕПЛА)',
    note_curse_bound: 'КРОВАВЫЙ ПАКТ ЗАКЛЮЧЁН',
    note_curse_cleansed: 'ПРОКЛЯТИЕ СНЯТО',
    note_puzzle_solved: 'ЗАГАДКА РЕШЕНА (+750 ПЕПЛА)',
    note_new_record: 'НОВЫЙ ЛИЧНЫЙ РЕКОРД!',
  },
  tr: {
    note_unblockable_dodged: 'KUSURSUZ KARŞI HAMLE',
    note_finisher_executed: 'SİNEMATİK BİTİRİCİ',
    note_clean_kill: 'TEMİZ ZAFER (+%35 KÜL)',
    note_curse_bound: 'KAN ANLAŞMASI MÜHÜRLENDİ',
    note_curse_cleansed: 'LANET ARINDIRILDI',
    note_puzzle_solved: 'BULMACA ÇÖZÜLDÜ (+750 KÜL)',
    note_new_record: 'YENİ KİŞİSEL REKOR!',
  },
  zh: {
    note_unblockable_dodged: '完美闪避反击',
    note_finisher_executed: '终结处决',
    note_clean_kill: '无伤击败 (+35% 灰烬)',
    note_curse_bound: '血之契约已缔结',
    note_curse_cleansed: '诅咒已净化',
    note_puzzle_solved: '谜题已解开 (+750 灰烬)',
    note_new_record: '刷新个人最佳纪录！',
  },
  ja: {
    note_unblockable_dodged: '完璧な回避反撃',
    note_finisher_executed: 'シネマティックフィニッシュ',
    note_clean_kill: 'ノーダメージ撃破 (+35% 灰)',
    note_curse_bound: '血の契約が結ばれた',
    note_curse_cleansed: '呪いが浄化された',
    note_puzzle_solved: '謎を解き明かした (+750 灰)',
    note_new_record: '自己ベスト更新！',
  },
  ko: {
    note_unblockable_dodged: '완벽한 회피 반격',
    note_finisher_executed: '시네마틱 피니셔',
    note_clean_kill: '완벽한 처치 (+35% 재)',
    note_curse_bound: '피의 서약이 맺어졌다',
    note_curse_cleansed: '저주가 정화되었다',
    note_puzzle_solved: '퍼즐 해결 (+750 재)',
    note_new_record: '개인 최고 기록 갱신!',
  },
};

export function getRoomNameLocalized(
  lang: LanguageCode,
  roomId: string,
  fallback: string
): string {
  if (lang === 'ar') return ROOM_NAMES_AR[roomId] ?? fallback;
  return fallback;
}

export function getShrineNameLocalized(
  lang: LanguageCode,
  shrineId: ShrineId,
  fallback: string
): string {
  if (lang === 'ar') return SHRINE_NAMES_AR[shrineId] ?? fallback;
  return fallback;
}

export function getLoreLocalized(
  lang: LanguageCode,
  loreId: string,
  fallbackTitle: string,
  fallbackText: string
): { title: string; text: string } {
  if (lang === 'ar' && LORE_TEXT_AR[loreId]) return LORE_TEXT_AR[loreId];
  return { title: fallbackTitle, text: fallbackText };
}

export function getLeverLabelLocalized(lang: LanguageCode, label?: string): string {
  if (!label) return lang === 'ar' ? 'فتح الاختصار' : 'Open Shortcut';
  if (lang === 'ar') return LEVER_LABELS_AR[label] ?? label;
  return label;
}

export function getExtraStatusNote(lang: LanguageCode, key: StatusNoteKey): string | undefined {
  return EXTRA_STATUS_NOTES[lang]?.[key] ?? EXTRA_STATUS_NOTES.en[key];
}

export function getRoomNameByEnglish(lang: LanguageCode, englishName: string): string {
  if (lang !== 'ar') return englishName;
  const map: Record<string, string> = {
    'Courtyard Altar': 'مذبح الفناء',
    'Pilgrim Gate': 'بوابة الحاج',
    'Iron Ward': 'الجناح الحديدي',
    'Choir Cloister': 'رواق الجوقة',
    'Bell Cloister': 'رواق الأجراس',
    'Hound Watchtower': 'برج المراقبة',
    'Belfry of Ash': 'برج جرس الرماد',
    'Pyre Nave': 'صحن المحرقة',
    'Honeycomb Sanctum': 'مقدّس الشهد',
    'Waxen Gallery': 'معرض الشمع',
    'Amber Choir': 'جوقة العنبر',
    'Honeycomb Web': 'شبكة الخلية',
    'Nectar Cistern': 'حوض الرحيق',
    'Royal Cell': 'الخلية الملكية',
    'Lantern Vigil': 'مرقب الفانوس',
    'Hive Monarch Throne': 'عرش ملكة الخلية',
    'Rime Sanctuary': 'مقدّس الصقيع',
    'Stained Nave': 'الصحن الملوّن',
    'Rime Kennel': 'وكر الصقيع',
    'Hall of Mirrors': 'قاعة المرايا',
    'Mirrored Gallery': 'رواق المرايا',
    'Glacial Keep': 'القلعة الجليدية',
    'Boreal Loft': 'علّية الشمال',
    'Solstice Throne': 'عرش الانقلاب الشتوي',
    'Crucible Hearth': 'موقد البوتقة',
    'Slag Catwalk': 'ممشى الخبث',
    'Slag Forge': 'مسبك الخبث',
    'Clockwork Hall': 'قاعة التروس',
    'Molten Span': 'جسر الحمم',
    'Tempest Kiln': 'فرن العاصفة',
    'Crucible Pit': 'حفرة البوتقة',
    'Golden Furnace': 'المسبك المذهّب',
    'Vigil of Thorns': 'مرقب الأشواك',
    'Thorned Corridor': 'ممر الأشواك',
    'Sanctum of Thorns': 'مقدّس الأشواك',
    'Blood Eclipse': 'الكسوف الدموي',
    'Reliquary Vault': 'قبو الذخائر',
    'Shadow Well': 'بئر الظلال',
    'Sealed Choir': 'الجوقة المختومة',
    'Lunar Sanctum': 'المقدّس القمري',
    'Zenith Pyre': 'محرقة الذروة',
    'Oathkeeper Steps': 'درج حراس القسم',
    'Oathkeeper Court': 'بلاط حراس القسم',
    'Dawn Bastion': 'معقل الفجر',
    'Scorched Nave': 'الصحن المحترق',
    'Wyrm Perch': 'مربض التنين',
    'Fallen Throne': 'العرش الساقط',
    'Crown of Ash': 'تاج الرماد',
  };
  return map[englishName] ?? englishName;
}
