import {
  AshSpellId,
  CharmId,
  LanguageCode,
  NpcId,
  SkillBranchId,
  SkillNodeId,
  TraversalAbilityId,
} from '../game/types';

export interface ExpansionStrings {
  // Shade / Bloodstain
  shadeLabel: string;
  shadeReclaimed: string;
  shadeLostPrev: string;
  shadeMapMarker: string;
  // Abilities & Spells
  abilitiesTitle: string;
  doubleJumpName: string;
  doubleJumpDesc: string;
  airDashName: string;
  airDashDesc: string;
  groundSlamName: string;
  groundSlamDesc: string;
  spellsTitle: string;
  focusLabel: string;
  btnSlam: string;
  btnSpell: string;
  // Charms & Loadout
  loadoutTab: string;
  charmsTitle: string;
  notchesLabel: string;
  notchesFull: string;
  notchCost: string;
  // Skill Tree
  skillsTab: string;
  skillPointsLabel: string;
  buySkillPoint: string;
  branchMobility: string;
  branchBlade: string;
  branchFocus: string;
  prereqRequired: string;
  // NPCs
  talkPrompt: string;
  forgeTab: string;
  shopTab: string;
  questTab: string;
  forgeBladeBtn: string;
  nailMastery: string;
  buyBtn: string;
  soldOut: string;
  claimNpcQuest: string;
  questInProgress: string;
  questCompleted: string;
  // Modes (Boss Rush & NG+)
  bossRushBtn: string;
  bossRushTitle: string;
  bossRushSubtitle: string;
  bossRushFull: string;
  bossRushTier: string;
  bossRushBest: string;
  bossRushVictoryTitle: string;
  bossRushVictorySub: string;
  ngPlusBtn: string;
  ngPlusTitle: string;
  ngPlusDesc: string;
  ngPlusConfirm: string;
  ngPlusCycleLabel: string;
  // HUD Notes & Secret Floor
  noteFloorBroken: string;
  noteSpellCast: string;
  noteAbilityUnlocked: string;
  noteCharmFound: string;
  slamFloorHint: string;
}

const EN_STRINGS: ExpansionStrings = {
  shadeLabel: 'Ash Shade',
  shadeReclaimed: 'Shade Reclaimed: +{ash} Ash · +{xp} XP',
  shadeLostPrev: 'Unclaimed Shade lost in the dark.',
  shadeMapMarker: 'Shade Remnant',
  abilitiesTitle: 'Traversal Arts',
  doubleJumpName: 'Monarch Wings',
  doubleJumpDesc: 'Double Jump mid-air to reach high ledges and evade sweeping strikes.',
  airDashName: 'Mothwing Gale',
  airDashDesc: 'Unlocks mid-air dashing with reduced dash cooldown.',
  groundSlamName: 'Desolate Dive',
  groundSlamDesc: 'Press Down + Heavy (or B / Slam) in mid-air to crush foes and crack floors.',
  spellsTitle: 'Focus Arts',
  focusLabel: 'Focus',
  btnSlam: 'SLAM',
  btnSpell: 'CAST',
  loadoutTab: 'Charms',
  charmsTitle: 'Charm Loadout',
  notchesLabel: 'Notches',
  notchesFull: 'Not enough Charm Notches',
  notchCost: '{n} Notches',
  skillsTab: 'Skill Tree',
  skillPointsLabel: 'Skill Pts',
  buySkillPoint: 'Channel XP (+1 Skill Pt · 180 XP)',
  branchMobility: 'Mobility Arts',
  branchBlade: 'Blade & Parry',
  branchFocus: 'Ash & Focus',
  prereqRequired: 'Requires previous node',
  talkPrompt: 'Speak',
  forgeTab: 'Reforge',
  shopTab: 'Wares',
  questTab: 'Oath',
  forgeBladeBtn: 'Temper Blade (+12% DMG)',
  nailMastery: 'Blade +{lvl}',
  buyBtn: 'Purchase',
  soldOut: 'Owned',
  claimNpcQuest: 'Claim Reward',
  questInProgress: 'In Progress',
  questCompleted: 'Oath Fulfilled',
  bossRushBtn: 'Boss Rush',
  bossRushTitle: 'Pantheon of Cinders',
  bossRushSubtitle: 'Challenge sequential guardians under the stopwatch. Flasks replenish slightly between bouts.',
  bossRushFull: '30-Boss Pantheon',
  bossRushTier: 'Tier {tier} Gauntlet',
  bossRushBest: 'Best Time',
  bossRushVictoryTitle: 'PANTHEON CONQUERED',
  bossRushVictorySub: 'All guardians fell before your blade in unbroken succession.',
  ngPlusBtn: 'Ascend NG+{n}',
  ngPlusTitle: 'Begin Cycle {n}',
  ngPlusDesc: 'Carry over Level, Skins, Charms, Skill Tree, Abilities, and Forge upgrades into a deadlier world (+45% Boss HP, +65% Ash & XP).',
  ngPlusConfirm: 'Enter New Game+ Cycle {n}',
  ngPlusCycleLabel: 'NG+{n}',
  noteFloorBroken: 'CRACKED SEAL SHATTERED',
  noteSpellCast: 'FOCUS UNLEASHED',
  noteAbilityUnlocked: 'ART AWAKENED',
  noteCharmFound: 'CHARM ACQUIRED',
  slamFloorHint: 'Cracked floor — shatter with Desolate Dive (Ground Slam)!',
};

const AR_STRINGS: ExpansionStrings = {
  shadeLabel: 'طيف الرماد',
  shadeReclaimed: 'تم استرداد الطيف: +{ash} رماد · +{xp} خبرة',
  shadeLostPrev: 'تبدد الطيف السابق في الظلام.',
  shadeMapMarker: 'بقايا الطيف',
  abilitiesTitle: 'فنون التنقل',
  doubleJumpName: 'أجنحة العرش',
  doubleJumpDesc: 'قفزة مزدوجة في الهواء لبلوغ الحواف المرتفعة وتفادي الضربات.',
  airDashName: 'اندفاع العثة',
  airDashDesc: 'يفتح الاندفاع الهوائي مع تقليص زمن الانتظار.',
  groundSlamName: 'الغوص الساحق',
  groundSlamDesc: 'اضغط أسفل + ثقيل (أو B / سحق) في الهواء لسحق الأعداء وتحطيم الأرضيات.',
  spellsTitle: 'فنون التركيز',
  focusLabel: 'التركيز',
  btnSlam: 'سحق',
  btnSpell: 'تعويذة',
  loadoutTab: 'التمائم',
  charmsTitle: 'عتاد التمائم',
  notchesLabel: 'الفتحات',
  notchesFull: 'لا توجد فتحات تمائم كافية',
  notchCost: '{n} فتحات',
  skillsTab: 'شجرة المهارات',
  skillPointsLabel: 'نقاط المهارة',
  buySkillPoint: 'تحويل الخبرة (+١ نقطة مهارة · ١٨٠ خبرة)',
  branchMobility: 'فنون الحركة',
  branchBlade: 'النصل والصد',
  branchFocus: 'الرماد والتركيز',
  prereqRequired: 'يتطلب المهارة السابقة',
  talkPrompt: 'تحدث',
  forgeTab: 'صقل النصل',
  shopTab: 'البضائع',
  questTab: 'العهد',
  forgeBladeBtn: 'صقل النصل (+١٢٪ ضرر)',
  nailMastery: 'نصل +{lvl}',
  buyBtn: 'شراء',
  soldOut: 'مملوك',
  claimNpcQuest: 'استلام المكافأة',
  questInProgress: 'قيد التنفيذ',
  questCompleted: 'اكتمل العهد',
  bossRushBtn: 'تحدي الزعماء',
  bossRushTitle: 'بانثيون الجمر',
  bossRushSubtitle: 'واجه الزعماء تباعاً تحت ساعة التوقيت مع استعادة جزئية للقوارير بين المعارك.',
  bossRushFull: 'تحدي ٣٠ زعيماً',
  bossRushTier: 'تحدي الفئة {tier}',
  bossRushBest: 'أفضل زمن',
  bossRushVictoryTitle: 'تم قهر البانثيون',
  bossRushVictorySub: 'سقط جميع الحراس أمام نصلك في مواجهة متواصلة.',
  ngPlusBtn: 'بدء جولة جديدة +{n}',
  ngPlusTitle: 'بدء الدورة {n}',
  ngPlusDesc: 'احتفظ بالمستوى والمظاهر والتمائم وشجرة المهارات والقدرات في عالم أشد خطورة (+٤٥٪ صحة الزعماء، +٦٥٪ رماد وخبرة).',
  ngPlusConfirm: 'دخول الجولة الجديدة +{n}',
  ngPlusCycleLabel: 'دورة +{n}',
  noteFloorBroken: 'تحطم الختم الأرضي',
  noteSpellCast: 'انطلاق التركيز',
  noteAbilityUnlocked: 'تم إيقاظ قدرة',
  noteCharmFound: 'تم العثور على تميمة',
  slamFloorHint: 'أرضية متصدعة — حطمها بقدرة الغوص الساحق!',
};

export function getExpansionStrings(lang: LanguageCode): ExpansionStrings {
  if (lang === 'ar') return AR_STRINGS;
  return EN_STRINGS;
}

export function getCharmText(lang: LanguageCode, id: CharmId): { name: string; desc: string } {
  if (lang === 'ar') {
    const ar: Record<CharmId, { name: string; desc: string }> = {
      longnail: { name: 'المسمار الطويل', desc: 'يزيد مدى ضربات النصل بنسبة +٢٥٪.' },
      quick_focus: { name: 'التركيز السريع', desc: 'يسرّع الشفاء بالقارورة بنسبة +٣٥٪.' },
      mark_of_pride: { name: 'وسام الفخر', desc: 'مدى +٤٠٪ وارتداد هوائي أعلى.' },
      soul_catcher: { name: 'صائد الأرواح', desc: '+٤٥٪ تركيز إضافي عند كل ضربة نصل.' },
      thorns_of_agony: { name: 'أشواك الألم', desc: 'عند تلقّي الضرر تنفجر أشواك تصيب القريبين.' },
      steady_body: { name: 'الجسد الثابت', desc: 'يلغي الارتداد للخلف عند إصابة الأعداء.' },
      fragile_strength: { name: 'القوة الهشة', desc: '+٣٥٪ ضرر النصل مقابل +١٥٪ ضرر متلقّى.' },
      stalwart_shell: { name: 'الدرع الصلب', desc: 'زمن حصانة أطول بعد الإصابة وارتداد أقل.' },
      shaman_stone: { name: 'حجر الشامان', desc: '+٣٥٪ ضرر تعاويذ الرماد ونطاق أوسع.' },
      grim_harvester: { name: 'الحاصد القاتم', desc: '+٣٥٪ رماد وخبرة من الأعداء والزعماء.' },
    };
    return ar[id];
  }
  const en: Record<CharmId, { name: string; desc: string }> = {
    longnail: { name: 'Longnail', desc: 'Increases blade attack reach by +25%.' },
    quick_focus: { name: 'Quick Focus', desc: 'Drink flasks and mend 35% faster.' },
    mark_of_pride: { name: 'Mark of Pride', desc: '+40% slash reach and stronger pogo lift.' },
    soul_catcher: { name: 'Soul Catcher', desc: 'Gain +45% more Focus on every blade hit.' },
    thorns_of_agony: { name: 'Thorns of Agony', desc: 'Sprouts damaging thorns around you when hit.' },
    steady_body: { name: 'Steady Body', desc: 'Removes backward recoil when striking foes.' },
    fragile_strength: { name: 'Fragile Strength', desc: '+35% Blade damage, but +15% damage taken.' },
    stalwart_shell: { name: 'Stalwart Shell', desc: 'Longer post-hit invulnerability & less knockback.' },
    shaman_stone: { name: 'Shaman Stone', desc: '+35% Focus Spell power and wider wave blasts.' },
    grim_harvester: { name: 'Grim Harvester', desc: 'Slain enemies yield +35% more Ash and XP.' },
  };
  return en[id];
}

export function getSkillNodeText(lang: LanguageCode, id: SkillNodeId): { name: string; desc: string } {
  if (lang === 'ar') {
    const ar: Record<SkillNodeId, { name: string; desc: string }> = {
      double_jump: { name: 'أجنحة العرش', desc: 'يفتح القفزة المزدوجة في الهواء.' },
      air_dash: { name: 'اندفاع العثة', desc: 'يفتح الاندفاع في الهواء ويقلّص التبريد.' },
      ground_slam: { name: 'الغوص الساحق', desc: 'سقوط ساحق يكسر الأرضيات المتصدعة ويصدم الأعداء.' },
      shadow_step: { name: 'خطوة الظل', desc: 'يزيد مدة الحصانة أثناء الاندفاع ويقلل تكلفة التحمل.' },
      quick_slash: { name: 'الضرب الخاطف', desc: 'يسرّع الضربات المتتالية بنسبة ٢٠٪.' },
      nail_arts: { name: 'فنون النصل', desc: '+٢٥٪ ضرر الضربة الثقيلة والطعنة القاضية.' },
      counter_deflect: { name: 'الصد المرمم', desc: 'الصد الناجح يعيد ٨٪ صحة ويزيد كسر التوازن.' },
      crimson_edge: { name: 'النصل القرمزي', desc: '+١٨٪ فرصة ضربة حرجة مضاعفة.' },
      spell_weaver: { name: 'ناسج الجمر', desc: 'يفتح تعويذة انفجار الجمر ويزيد ضرر التعاويذ +٢٠٪.' },
      focus_mastery: { name: 'إتقان التركيز', desc: 'يقلل استهلاك التركيز بنسبة ٢٠٪ ويسرّع التبريد.' },
      soul_vessel: { name: 'إناء الروح', desc: 'يفتح تعويذة الترميم ويرفع أقصى تركيز إلى ١٣٠.' },
      phoenix_ember: { name: 'جمرة العنقاء', desc: 'ينقذك من ضربة قاتلة مرة واحدة لكل استراحة ضريح.' },
    };
    return ar[id];
  }
  const en: Record<SkillNodeId, { name: string; desc: string }> = {
    double_jump: { name: 'Monarch Wings', desc: 'Unlocks Double Jump in mid-air.' },
    air_dash: { name: 'Mothwing Gale', desc: 'Unlocks mid-air Dash and trims cooldown.' },
    ground_slam: { name: 'Desolate Dive', desc: 'Plunging slam that shatters cracked floors & staggers foes.' },
    shadow_step: { name: 'Shade Cloak', desc: 'Extends dash invulnerability and halves dash stamina cost.' },
    quick_slash: { name: 'Quick Slash', desc: '20% faster combo recovery speed.' },
    nail_arts: { name: 'Nail Arts', desc: '+25% Heavy & Riposte damage.' },
    counter_deflect: { name: 'Parry Rejuvenation', desc: 'Successful parries restore 8% HP & +25% posture dmg.' },
    crimson_edge: { name: 'Crimson Edge', desc: '18% chance for blade strikes to critically strike.' },
    spell_weaver: { name: 'Ember Weaver', desc: 'Unlocks Ember Burst spell & +20% Spell Power.' },
    focus_mastery: { name: 'Focus Mastery', desc: 'Reduces spell Focus cost & cooldown by 20%.' },
    soul_vessel: { name: 'Soul Vessel', desc: 'Unlocks Mending Focus spell & raises max Focus to 130.' },
    phoenix_ember: { name: 'Phoenix Ember', desc: 'Survive one lethal hit per Shrine rest with 20% HP.' },
  };
  return en[id];
}

export function getSpellText(lang: LanguageCode, id: AshSpellId): { name: string; desc: string } {
  if (lang === 'ar') {
    const ar: Record<AshSpellId, { name: string; desc: string }> = {
      vengeful_wave: { name: 'موجة الانتقام', desc: 'تطلق موجة رماد قاطعة تخترق الأعداء والزعماء.' },
      ember_burst: { name: 'انفجار الجمر', desc: 'انفجار ناري دائري يدمر المحيطين ويمنح حصانة لحظية.' },
      mending_focus: { name: 'تركيز الشفاء', desc: 'يستبدل التركيز بشفاء ٣٢٪ من الصحة فوراً دون قارورة.' },
    };
    return ar[id];
  }
  const en: Record<AshSpellId, { name: string; desc: string }> = {
    vengeful_wave: { name: 'Vengeful Wave', desc: 'Hurls a piercing crescent of obsidian ash forward.' },
    ember_burst: { name: 'Ember Burst', desc: 'Detonates a blazing shockwave with brief i-frames.' },
    mending_focus: { name: 'Mending Focus', desc: 'Converts Focus into an instant 32% HP heal without flasks.' },
  };
  return en[id];
}

export function getNpcText(
  lang: LanguageCode,
  id: NpcId
): { name: string; role: string; lines: string[]; questTitle: string; questDesc: string } {
  if (lang === 'ar') {
    const ar: Record<NpcId, { name: string; role: string; lines: string[]; questTitle: string; questDesc: string }> = {
      vorr: {
        name: 'فورّ، حدّاد المسامير',
        role: 'حدّاد',
        lines: [
          'أحضر لي شظايا الحديد وسأشحذ نصلك ليشق دروع الحراس.',
          'السنديان يتصدع أمام الضربة الثقيلة؛ أما الأرضيات المختومة فتستسلم للغوص الساحق.',
        ],
        questTitle: 'عهد السندان',
        questDesc: 'اكسر ٣ جدران أو أرضيات سرية واهزم حارس الحديد مالاكور.',
      },
      mirel: {
        name: 'ميريل، تاجرة الرماد',
        role: 'تاجرة',
        lines: [
          'بقايا الملوك القدامى تجد طريقها إلى حقيبتي. أنفق رمادك قبل أن يسرقه الموت.',
          'كل فتحة تميمة إضافية تفتح باباً لتركيبات قتالية أعتى.',
        ],
        questTitle: 'تقدير الأثريات',
        questDesc: 'افتح ٥ صناديق في أرجاء العالم للحصول على فتحة تميمة مجانية.',
      },
      aldric: {
        name: 'ألدريك، الفارس الحاج',
        role: 'فارس متجوّل',
        lines: [
          'ثلاثون حارساً يسدون الطريق نحو العرش. أرني سقوطهم لأمنحك عتاد النخبة.',
          'إن سقطت، سيبقى طيفك ينتظرك في نفس المكان ما لم تمت قبله مجدداً.',
        ],
        questTitle: 'مسيرة الحاج (٣ مراحل)',
        questDesc: 'المرحلة ١: قارع الأجراس · المرحلة ٢: ملك السراديب · المرحلة ٣: سيد الهاوية.',
      },
      elara: {
        name: 'إيلارا، حارسة الأضرحة',
        role: 'حارسة الضريح',
        lines: [
          'الأضرحة تحفظ شعلة الفانين. كلما زادت الأضرحة المضاءة، اشتد تركيزك.',
          'التركيز يُبنى بحدّ السيف ليُصرف في موجات الجمر أو الترميم.',
        ],
        questTitle: 'توهّج الأضرحة',
        questDesc: 'أشعل ٣ أضرحة ثم ٦ أضرحة لرفع فتحات التمائم ونقاط المهارة.',
      },
    };
    return ar[id];
  }
  const en: Record<NpcId, { name: string; role: string; lines: string[]; questTitle: string; questDesc: string }> = {
    vorr: {
      name: 'Vorr, the Nailsmith',
      role: 'Blacksmith',
      lines: [
        'Bring me iron shards and cold ash—I will hone your blade until stone and armor weep.',
        'Cracked walls yield to heavy strikes, while sunken floor seals demand the Desolate Dive.',
      ],
      questTitle: "Smith's Trial",
      questDesc: 'Slay Malakor (Iron Warden) & shatter 2 secret walls to earn a Charm Notch + 350 Ash.',
    },
    mirel: {
      name: 'Mirel, Ashen Peddler',
      role: 'Merchant',
      lines: [
        'Notches, charms, and forgotten arts—spend your Ash while your Shade still slumbers.',
        'Beware: fall twice before touching your Shade and its unbanked wealth scatters forever.',
      ],
      questTitle: "Peddler's Ledger",
      questDesc: 'Open 5 treasure chests across the realm for a free Charm Notch & 400 Ash.',
    },
    aldric: {
      name: 'Aldric, Oathbound Pilgrim',
      role: 'Lore Pilgrim',
      lines: [
        'Each wing holds a keystone guardian. Bring me proof of their fall and claim knightly relics.',
        'Even death leaves a glowing Shade holding your Ash and XP—reclaim it before your next fall.',
      ],
      questTitle: "Pilgrim's Pilgrimage (3 Steps)",
      questDesc: 'Step 1: Bellkeeper (#5) · Step 2: Catacomb Monarch (#10) · Step 3: Abyssal Lord (#25).',
    },
    elara: {
      name: 'Elara, Pyre Keeper',
      role: 'Shrine Keeper',
      lines: [
        'Strike foes with steel to gather Focus, then release Ash Spells with [1/2/3] or touch slots.',
        'Every Ashen Shrine you kindle deepens your vessel.',
      ],
      questTitle: 'Kindled Sanctuaries',
      questDesc: 'Stage 1: Light 3 Shrines (+250 XP, 1 Skill Pt) · Stage 2: Light all 6 Shrines (Notch + 1,000 Ash).',
    },
  };
  return en[id];
}

export function getAbilityText(
  lang: LanguageCode,
  id: TraversalAbilityId
): { name: string; desc: string } {
  const s = getExpansionStrings(lang);
  switch (id) {
    case 'double_jump':
      return { name: s.doubleJumpName, desc: s.doubleJumpDesc };
    case 'air_dash':
      return { name: s.airDashName, desc: s.airDashDesc };
    case 'ground_slam':
      return { name: s.groundSlamName, desc: s.groundSlamDesc };
  }
}

export function getBranchLabel(lang: LanguageCode, branch: SkillBranchId): string {
  const s = getExpansionStrings(lang);
  if (branch === 'mobility') return s.branchMobility;
  if (branch === 'blade') return s.branchBlade;
  return s.branchFocus;
}
