import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Cloud,
  Compass,
  Crown,
  Flame,
  Globe,
  Info,
  Lock,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Palette,
  Play,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BossHud } from './components/BossHud';
import { BossRushModal, BossRushVictoryModal, NgPlusModal } from './components/BossRushModal';
import { LoadoutModal } from './components/BuildLoadoutPanels';
import { DefeatModal } from './components/DefeatModal';
import { DifficultyModal } from './components/DifficultyModal';
import { LanguageSwitcherModal } from './components/LanguageSwitcher';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { OnlineModal } from './components/OnlineModal';
import { OwnerAdminModal, OwnerPasscodeModal } from './components/OwnerAdminModals';
import { ShrineView } from './components/ShrineView';
import { ThemePickerModal } from './components/ThemePickerModal';
import { TitleCanvas } from './components/TitleCanvas';
import { TouchControls } from './components/TouchControls';
import { WardrobeModal } from './components/WardrobePanel';
import { WorldMapModal } from './components/WorldMapModal';
import { soundEngine } from './game/audio';
import { getDifficultyConfig, isDifficultyLower } from './game/difficulty';
import { SoulsEngine } from './game/engine';
import {
  computeStoryPathGuidance,
  computeWaypointHint,
  GateClueInfo,
  getTrackedObjectiveFromClue,
} from './game/gateGuidance';
import { applyUiTheme, DEFAULT_UI_THEME_ID, getUiThemeById, UiThemeId } from './game/themes';
import { normalizeStarterStage, STARTER_EVOLUTION_STAGES } from './game/skinTraits';
import { normalizeStarterSwordStage, STARTER_SWORD_EVOLUTION_STAGES } from './game/swordTraits';
import {
  DEFAULT_TITLE_ID,
  evaluateNewTitles,
  getTitleName,
  rollModestReward,
} from './game/titlesRewards';
import {
  ASH_SPELLS,
  canEquipCharm,
  canUnlockSkillNode,
  CHARMS,
  getNpcQuestStatus,
  MAX_CHARM_NOTCHES,
  MAX_NAIL_LEVEL,
  MERCHANT_WARES,
  NAIL_FORGE_STEPS,
  SKILL_NODES,
} from './game/expansions';
import {
  loadOwnerAdminState,
  OWNER_WATERMARK,
  OwnerAdminState,
  persistOwnerAdminState,
} from './game/ownerAdmin';
import {
  CHARACTER_SKINS,
  computeLevelGain,
  isCharacterSkinUnlockable,
  isHeadbuttOnlySkin,
  isNoSwordSkin,
  isQuestReadyToClaim,
  MAX_LEVEL,
  SWORD_QUESTS,
  SWORD_SKINS,
} from './game/progression';
import { cloneDefaultTouchHud, createFreshSave, hydrateTouchHudFromCapacitor, loadSaveData, persistSaveData } from './game/storage';
import { APP_VERSION } from './game/uiConstants';
import { startGamepadPolling } from './game/gamepad';
import { RoomSnapshot, roomsService } from './services/rooms';
import {
  getActualOrientation,
  isFullscreenActive,
  subscribeFullscreenChange,
  toggleFullscreen,
  tryLockLandscape,
} from './game/viewport';
import { CodexModal, CreditsModal, TitleSettingsModal } from './components/CodexCreditsModals';
import { HudEditorModal } from './components/HudEditorModal';
import {
  BossId,
  BossTierId,
  canAffordUpgrade,
  CharacterSkinId,
  CharmId,
  DifficultyId,
  GameScreen,
  getUpgradeRequirement,
  GraphicsQualityId,
  GuiltEffigy,
  HudSnapshot,
  LanguageCode,
  LoreNoteDef,
  NpcId,
  PerkId,
  PERKS,
  QuestId,
  RELICS,
  RelicId,
  ResourceKey,
  SaveData,
  ShrineId,
  SkillNodeId,
  StatKey,
  SwordSkinId,
} from './game/types';
import { getRoomById, getShrineById, getWorldCompletionPct, SHRINES, WORLD_ROOMS } from './game/world';
import {
  detectBrowserLanguage,
  formatStr,
  getBossLocalized,
  getCharacterSkinName,
  getDifficultyText,
  getExpansionStrings,
  getKeyLabel,
  getLanguageMeta,
  getLoreLocalized,
  getProgressionStrings,
  getRoomNameByEnglish,
  getTierName,
  getUiStrings,
  getViewportStrings,
  getWorldStrings,
} from './i18n';
import { getMenuStrings } from './i18n/menuTranslations';

function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    if (!loaded.language) {
      loaded.language = detectBrowserLanguage();
      persistSaveData(loaded);
    }
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });

  const lang: LanguageCode = save.language ?? 'en';
  const langMeta = getLanguageMeta(lang);
  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const v = getViewportStrings(lang);
  const p = getProgressionStrings(lang);
  const e = getExpansionStrings(lang);
  const m = getMenuStrings(lang);


  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [activeShrineId, setActiveShrineId] = useState<ShrineId>(save.lastShrineId);
  const [activeLore, setActiveLore] = useState<LoreNoteDef | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<NpcId | null>(null);
  const [lastGuiltDrop, setLastGuiltDrop] = useState<GuiltEffigy | null>(null);
  const [shadeLostOnLastDeath, setShadeLostOnLastDeath] = useState<boolean>(false);
  const [defeatContext, setDefeatContext] = useState<{
    wasBossFight: boolean;
    roomId: string;
    bossId: BossId;
  } | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);
  const [langModalOpen, setLangModalOpen] = useState<boolean>(false);
  const [wardrobeOpen, setWardrobeOpen] = useState<boolean>(false);
  const [wardrobeInitialMode, setWardrobeInitialMode] = useState<'skins' | 'swords' | 'quests'>('skins');
  const [hudEditorOpen, setHudEditorOpen] = useState<boolean>(false);
  const [codexOpen, setCodexOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [themeModalOpen, setThemeModalOpen] = useState<boolean>(false);
  const [creditsOpen, setCreditsOpen] = useState<boolean>(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState<boolean>(false);
  const [loadoutOpen, setLoadoutOpen] = useState<boolean>(false);
  const [bossRushModalOpen, setBossRushModalOpen] = useState<boolean>(false);
  const [ngPlusModalOpen, setNgPlusModalOpen] = useState<boolean>(false);
  const [rushVictoryInfo, setRushVictoryInfo] = useState<{
    elapsedSec: number;
    mode: 'full' | 'tier';
    tier?: BossTierId;
    ashReward: number;
    xpReward: number;
  } | null>(null);
  const [diffModalMode, setDiffModalMode] = useState<'new_game' | 'change' | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState<boolean>(false);
  const [mapOpenFrom, setMapOpenFrom] = useState<'FIGHTING' | 'PAUSED' | 'SHRINE' | null>(null);
  const [actualOrientation, setActualOrientation] = useState<'landscape' | 'portrait'>(() =>
    getActualOrientation()
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());

  const [viewportToast, setViewportToast] = useState<string | null>(null);
  const [adminState, setAdminState] = useState<OwnerAdminState>(() => loadOwnerAdminState());
  const [passcodeModalOpen, setPasscodeModalOpen] = useState<boolean>(false);
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [onlineModalOpen, setOnlineModalOpen] = useState<boolean>(false);
  const [lockedGateClue, setLockedGateClue] = useState<GateClueInfo | null>(null);
  const [roomSnap, setRoomSnap] = useState<RoomSnapshot>(() => roomsService.getSnapshot());

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SoulsEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const watermarkTapsRef = useRef<number[]>([]);
  const keysRef = useRef<Set<string>>(new Set());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const langRef = useRef<LanguageCode>(lang);
  langRef.current = lang;
  const adminStateRef = useRef<OwnerAdminState>(adminState);
  adminStateRef.current = adminState;
  const passcodeModalOpenRef = useRef<boolean>(passcodeModalOpen);
  passcodeModalOpenRef.current = passcodeModalOpen;
  const adminModalOpenRef = useRef<boolean>(adminModalOpen);
  adminModalOpenRef.current = adminModalOpen;
  const hudRef = useRef<HudSnapshot | null>(hud);
  hudRef.current = hud;
  const defeatContextRef = useRef(defeatContext);
  defeatContextRef.current = defeatContext;
  const roomSnapRef = useRef<RoomSnapshot>(roomSnap);
  roomSnapRef.current = roomSnap;

  useEffect(() => {
    document.documentElement.lang = langMeta.code;
    document.documentElement.dir = langMeta.dir;
    document.title = `${t.gameTitle} — Action Platformer RPG`;
  }, [langMeta, t.gameTitle]);

  useEffect(() => {
    applyUiTheme(save.uiTheme);
  }, [save.uiTheme]);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      engineRef.current?.updateSave(next);
      return next;
    });
  }, []);

  const handleSelectTheme = useCallback(
    (themeId: UiThemeId) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      applyUiTheme(themeId);
      updateSave((prev) => ({ ...prev, uiTheme: themeId }));
    },
    [updateSave]
  );

  const handleToggleStoryTracker = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    updateSave((prev) => ({
      ...prev,
      storyTrackerEnabled: !(prev.storyTrackerEnabled !== false),
    }));
  }, [updateSave]);

  const activeCoopRole: 'solo' | 'host' | 'guest' =
    roomSnap.room && roomSnap.room.mode === 'online'
      ? roomSnap.room.role === 'host'
        ? 'host'
        : 'guest'
      : 'solo';
  const coopRoleRef = useRef<'solo' | 'host' | 'guest'>(activeCoopRole);
  coopRoleRef.current = activeCoopRole;

  useEffect(() => {
    const cleanup = roomsService.init();
    const unsub = roomsService.subscribe(setRoomSnap);
    const unsubPeers = roomsService.subscribePeers((peers) => {
      engineRef.current?.setRemotePeers(peers);
    });
    const unsubBossState = roomsService.subscribeBossState((boss) => {
      engineRef.current?.applyRemoteBossState(boss);
    });
    const unsubBossEvent = roomsService.subscribeBossEvent((ev) => {
      engineRef.current?.applyRemoteBossEvent(ev);
    });
    const unsubBossHit = roomsService.subscribeBossHit((hit) => {
      engineRef.current?.applyRemoteBossHit(hit);
    });
    const unsubWorld = roomsService.subscribeWorldState((world) => {
      updateSave((prev) => {
        const curDoors = prev.openedDoors ?? [];
        const curSc = prev.openedShortcuts ?? [];
        const curKeys = prev.unlockedKeys ?? [];
        const addMissing = <T extends string>(base: T[], incoming: string[]): T[] | null => {
          const seen = new Set<string>(base);
          let added = false;
          const out = [...base];
          for (const id of incoming) {
            if (!seen.has(id)) {
              seen.add(id);
              out.push(id as T);
              added = true;
            }
          }
          return added ? out : null;
        };
        const nextDoors = addMissing(curDoors, world.openedDoors);
        const nextSc = addMissing(curSc, world.openedShortcuts);
        const nextKeys = addMissing(curKeys, world.unlockedKeys);
        if (!nextDoors && !nextSc && !nextKeys) return prev;
        return {
          ...prev,
          openedDoors: nextDoors ?? curDoors,
          openedShortcuts: nextSc ?? curSc,
          unlockedKeys: nextKeys ?? curKeys,
        };
      });
    });
    return () => {
      unsubWorld();
      unsubBossHit();
      unsubBossEvent();
      unsubBossState();
      unsubPeers();
      unsub();
      cleanup();
    };
  }, [updateSave]);

  // Keep engine co-op role & callbacks synced with active room state
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCoopRole(activeCoopRole);
    engine.setCoopCallbacks({
      onBossEvent: (ev) => roomsService.sendBossEvent(ev),
      onBossHit: (hit) => roomsService.sendBossHit(hit),
      onBossStateImmediate: (boss) => roomsService.sendBossState(boss, true),
    });
    if (activeCoopRole !== 'solo') {
      const cur = saveRef.current;
      roomsService.sendWorldUnlock({
        openedDoors: cur.openedDoors ?? [],
        openedShortcuts: cur.openedShortcuts ?? [],
        unlockedKeys: cur.unlockedKeys ?? [],
      });
    }
    if (activeCoopRole === 'guest') {
      const latest = roomsService.getLatestBoss();
      if (latest) engine.applyRemoteBossState(latest);
    }
  }, [activeCoopRole, roomSnap.room?.code]);

  // Derive concise display name for the player's co-op knight tag
  const localCoopName = getCharacterSkinName(lang, save.equippedSkin);
  const localCoopNameRef = useRef<string>(localCoopName);
  localCoopNameRef.current = localCoopName;

  // 16-18 Hz real-time co-op state & host-authoritative boss sync (only runs inside an active online room)
  useEffect(() => {
    if (!roomSnap.room || roomSnap.room.mode !== 'online') return;
    if (screen !== 'FIGHTING' && screen !== 'PAUSED' && screen !== 'SHRINE') return;
    const isHost = roomSnap.room.role === 'host';

    const timer = window.setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;
      const local = engine.getLocalSyncState();
      if (local) {
        roomsService.sendLocalState({
          name: localCoopNameRef.current,
          ...local,
        });
      }
      if (isHost) {
        roomsService.sendBossState(engine.getBossSyncState());
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [roomSnap.room?.code, roomSnap.room?.mode, roomSnap.room?.role, screen]);

  // Brief non-blocking HUD toast on live room events (Peer Joined / Peer Left / Reconnecting)
  const lastRoomEventSeqRef = useRef<number>(0);
  useEffect(() => {
    const ev = roomSnap.lastEvent;
    if (!ev || ev.seq === lastRoomEventSeqRef.current) return;
    lastRoomEventSeqRef.current = ev.seq;
    if (screen !== 'FIGHTING') return;
    const isAr = langRef.current === 'ar';
    const msg =
      ev.kind === 'peer_joined'
        ? isAr ? 'انضم صديقك إلى الغرفة!' : 'Peer joined your room!'
        : ev.kind === 'peer_left'
          ? isAr ? 'غادر اللاعب الغرفة.' : 'Peer left the room.'
          : ev.kind === 'reconnecting'
            ? isAr ? 'جارٍ إعادة الاتصال بالغرفة…' : 'Reconnecting to room…'
            : ev.kind === 'closed'
              ? isAr ? 'تم إغلاق الغرفة من قِبل المضيف.' : 'Host closed the room.'
              : '';
    if (!msg) return;
    setViewportToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 3500);
  }, [roomSnap.lastEvent, screen]);

  useEffect(() => {
    const syncViewport = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches;
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(Boolean(coarse || hasTouch || window.innerWidth < 1024));
      setActualOrientation(getActualOrientation());
      engineRef.current?.resize();
    };
    syncViewport();
    const unsubFs = subscribeFullscreenChange((active) => {
      setIsFullscreen(active);
      syncViewport();
      requestAnimationFrame(() => engineRef.current?.resize());
      window.setTimeout(() => engineRef.current?.resize(), 120);
    });
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    return () => {
      unsubFs();
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Apply landscape lock and hydrate touch HUD preferences on mount
  useEffect(() => {
    void tryLockLandscape();
    hydrateTouchHudFromCapacitor().then((th) => {
      if (th) {
        updateSave((prev) => ({ ...prev, touchHud: th }));
      }
    });
    const raf = requestAnimationFrame(() => engineRef.current?.resize());
    const timer = window.setTimeout(() => engineRef.current?.resize(), 180);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [updateSave]);

  const touchActive =
    save.showTouchControls === 'always' ||
    (save.showTouchControls === 'auto' && (isTouchDevice || isFullscreen));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || engineRef.current) return;

    const engine = new SoulsEngine(canvas, saveRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onFightEnd: (result, stats) => {
        keysRef.current.clear();
        if (result === 'victory') {
          setDefeatContext(null);
          setScreen('VICTORY');
        } else {
          setDefeatContext({
            wasBossFight: Boolean(stats.wasBossFight),
            roomId: stats.roomId ?? saveRef.current.currentRoomId,
            bossId: stats.bossId,
          });
          setScreen('DEFEAT');
        }
      },
      onRoomEnter: (roomId, newlyDiscovered) => {
        setLockedGateClue(null);
        updateSave((prev) => ({
          ...prev,
          startedWorld: true,
          currentRoomId: roomId,
          discoveredRooms:
            newlyDiscovered && !prev.discoveredRooms.includes(roomId)
              ? [...prev.discoveredRooms, roomId]
              : prev.discoveredRooms,
        }));
      },
      onWallBroken: (wallId) => {
        updateSave((prev) =>
          prev.brokenWalls.includes(wallId)
            ? prev
            : { ...prev, brokenWalls: [...prev.brokenWalls, wallId] }
        );
      },
      onShortcutOpened: (shortcutId) => {
        roomsService.sendWorldUnlock({ openedShortcuts: [shortcutId] });
        updateSave((prev) =>
          prev.openedShortcuts.includes(shortcutId)
            ? prev
            : { ...prev, openedShortcuts: [...prev.openedShortcuts, shortcutId] }
        );
      },
      onDoorOpened: (doorId) => {
        let newlyOpened = false;
        let gainedTitles: string[] = [];
        let reward: ReturnType<typeof rollModestReward> | null = null;
        updateSave((prev) => {
          const cur = prev.openedDoors ?? [];
          if (cur.includes(doorId)) return prev;
          newlyOpened = true;
          const nextDoors = [...cur, doorId];
          gainedTitles = evaluateNewTitles(prev, { type: 'door', doorCount: nextDoors.length });
          const nextTitles = Array.from(
            new Set<string>([DEFAULT_TITLE_ID, ...(prev.unlockedTitles ?? []), ...gainedTitles])
          );
          reward = rollModestReward('gate', 1);
          const nextEmbers = reward.kind === 'ash' ? prev.embers + reward.amount : prev.embers;
          const nextResources =
            reward.kind === 'resource'
              ? {
                  ...prev.resources,
                  [reward.resource]: prev.resources[reward.resource] + reward.amount,
                }
              : prev.resources;
          return {
            ...prev,
            openedDoors: nextDoors,
            unlockedTitles: nextTitles,
            equippedTitle: prev.equippedTitle ?? DEFAULT_TITLE_ID,
            embers: nextEmbers,
            resources: nextResources,
          };
        });
        if (newlyOpened) {
          roomsService.sendWorldUnlock({ openedDoors: [doorId] });
        }
        if (newlyOpened && reward) {
          const r = reward as ReturnType<typeof rollModestReward>;
          if (r.kind === 'flask') engineRef.current?.refillOneFlask();
          const curLang = langRef.current;
          const rewardLabel = curLang === 'ar' ? r.labelAr : r.labelEn;
          const titleMsg =
            gainedTitles.length > 0
              ? ` · ${curLang === 'ar' ? 'لقب جديد' : 'New Title'}: ${getTitleName(curLang, gainedTitles[0])}`
              : '';
          setViewportToast(`${curLang === 'ar' ? 'فُتحت البوابة' : 'Gate Unsealed'} (${rewardLabel})${titleMsg}`);
          if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 4600);
        }
      },
      onLockedGateInteract: (clue) => {
        setLockedGateClue(clue);
      },
      onCollectResource: (kind, amount, nodeId) => {
        updateSave((prev) => {
          const collectedNodes =
            nodeId && !prev.collectedNodes.includes(nodeId)
              ? [...prev.collectedNodes, nodeId]
              : prev.collectedNodes;
          if (kind === 'ash_cache') {
            return { ...prev, embers: prev.embers + amount, collectedNodes };
          }
          return {
            ...prev,
            collectedNodes,
            resources: {
              ...prev.resources,
              [kind]: prev.resources[kind] + amount,
            },
          };
        });
      },
      onOpenShrine: (shrineId, newlyLit) => {
        setActiveShrineId(shrineId);
        updateSave((prev) => ({
          ...prev,
          lastShrineId: shrineId,
          discoveredShrines:
            newlyLit && !prev.discoveredShrines.includes(shrineId)
              ? [...prev.discoveredShrines, shrineId]
              : prev.discoveredShrines,
        }));
        engineRef.current?.setPaused(true);
        setScreen('SHRINE');
      },
      onOpenLore: (note) => {
        setActiveLore(note);
        updateSave((prev) =>
          prev.readLore.includes(note.id)
            ? prev
            : { ...prev, readLore: [...prev.readLore, note.id] }
        );
      },
      onGuiltReclaimed: (embers, xp) => {
        updateSave((prev) => {
          const gained = computeLevelGain(prev.level, prev.xp, xp);
          return {
            ...prev,
            embers: prev.embers + embers,
            level: gained.level,
            xp: gained.xp,
            skillPoints: prev.skillPoints + gained.levelsGained,
            guilt: null,
          };
        });
      },
      onNpcInteract: (npcId) => {
        soundEngine.playNpcSpeak();
        setActiveNpcId(npcId);
        engineRef.current?.setPaused(true);
        setScreen('NPC');
      },
      onCollectCharm: (charmId, pickupId) => {
        updateSave((prev) => ({
          ...prev,
          collectedNodes: prev.collectedNodes.includes(pickupId)
            ? prev.collectedNodes
            : [...prev.collectedNodes, pickupId],
          unlockedCharms: prev.unlockedCharms.includes(charmId)
            ? prev.unlockedCharms
            : [...prev.unlockedCharms, charmId],
        }));
      },
      onCollectNotch: (amount, pickupId) => {
        updateSave((prev) => {
          if (prev.collectedNodes.includes(pickupId)) return prev;
          return {
            ...prev,
            collectedNodes: [...prev.collectedNodes, pickupId],
            charmNotches: Math.min(MAX_CHARM_NOTCHES, prev.charmNotches + amount),
          };
        });
      },
      onBossRushComplete: (elapsedSec, mode, tier) => {
        const ashReward = mode === 'full' ? 2400 : 480;
        const xpReward = mode === 'full' ? 1600 : 320;
        updateSave((prev) => {
          const gained = computeLevelGain(prev.level, prev.xp, xpReward);
          const nextBest =
            mode === 'full'
              ? prev.bossRushBestSec === undefined || elapsedSec < prev.bossRushBestSec
                ? elapsedSec
                : prev.bossRushBestSec
              : prev.bossRushBestSec;
          return {
            ...prev,
            embers: prev.embers + ashReward,
            skinTokens: prev.skinTokens + (mode === 'full' ? 2 : 0),
            level: gained.level,
            xp: gained.xp,
            skillPoints: prev.skillPoints + gained.levelsGained,
            bossRushBestSec: nextBest,
            bossRushCompletedCount: prev.bossRushCompletedCount + 1,
          };
        });
        setRushVictoryInfo({ elapsedSec, mode, tier, ashReward, xpReward });
        setScreen('BOSS_RUSH_VICTORY');
      },
      onBossDefeated: (bossId, stats) => {
        let gainedTitles: string[] = [];
        let modestBonus: ReturnType<typeof rollModestReward> | null = null;
        updateSave((prev) => {
          const firstClear = !prev.defeatedBosses.includes(bossId);
          const nextDefeated = firstClear ? [...prev.defeatedBosses, bossId] : prev.defeatedBosses;
          const prevBest = prev.bestTimes[bossId];
          const nextBestTimes =
            prevBest === undefined || stats.elapsedSec < prevBest
              ? { ...prev.bestTimes, [bossId]: stats.elapsedSec }
              : prev.bestTimes;
          const nextKeys =
            stats.grantedKey && !prev.unlockedKeys.includes(stats.grantedKey)
              ? [...prev.unlockedKeys, stats.grantedKey]
              : prev.unlockedKeys;
          const nextResourcesBase = stats.bonusResource
            ? {
                ...prev.resources,
                [stats.bonusResource.kind]:
                  prev.resources[stats.bonusResource.kind] + stats.bonusResource.amount,
              }
            : prev.resources;
          const nextTitlesArr = evaluateNewTitles(
            { ...prev, defeatedBosses: nextDefeated },
            { type: 'boss', bossId, keyId: stats.grantedKey ?? undefined }
          );
          gainedTitles = nextTitlesArr;
          const unlockedTitles = Array.from(
            new Set<string>([DEFAULT_TITLE_ID, ...(prev.unlockedTitles ?? []), ...nextTitlesArr])
          );
          let nextEmbers = prev.embers + stats.rewardEmbers;
          let nextResources = nextResourcesBase;
          if (firstClear) {
            modestBonus = rollModestReward('boss', Math.max(1, Math.min(6, nextDefeated.length)));
            if (modestBonus.kind === 'ash') {
              nextEmbers += modestBonus.amount;
            } else if (modestBonus.kind === 'resource') {
              nextResources = {
                ...nextResources,
                [modestBonus.resource]: nextResources[modestBonus.resource] + modestBonus.amount,
              };
            }
          }
          const clearedTracked =
            prev.trackedObjective &&
            (prev.trackedObjective.targetRoomId === prev.currentRoomId ||
              (stats.grantedKey && prev.trackedObjective.gateKey === stats.grantedKey))
              ? null
              : prev.trackedObjective;
          const autoRelic =
            prev.equippedRelic === 'none' && stats.relicId ? stats.relicId : prev.equippedRelic;
          return {
            ...prev,
            embers: nextEmbers,
            defeatedBosses: nextDefeated,
            bestTimes: nextBestTimes,
            equippedRelic: autoRelic,
            unlockedKeys: nextKeys,
            unlockedTitles,
            equippedTitle: prev.equippedTitle ?? DEFAULT_TITLE_ID,
            trackedObjective: clearedTracked,
            resources: nextResources,
            questProgress: {
              ...prev.questProgress,
              bossNoHeal: prev.questProgress.bossNoHeal || Boolean(stats.noHeal),
              bossNoHit: prev.questProgress.bossNoHit || Boolean(stats.noHit),
              bossSpeed: prev.questProgress.bossSpeed || Boolean(stats.speedClear),
            },
          };
        });
        if (stats.grantedKey) {
          roomsService.sendWorldUnlock({ unlockedKeys: [stats.grantedKey] });
          engineRef.current?.pushExternalToast('key', 1, getKeyLabel(langRef.current, stats.grantedKey));
        }
        if (modestBonus) {
          const mb = modestBonus as ReturnType<typeof rollModestReward>;
          if (mb.kind === 'flask') engineRef.current?.refillOneFlask();
          const curLang = langRef.current;
          const rewardLabel = curLang === 'ar' ? mb.labelAr : mb.labelEn;
          const titleMsg =
            gainedTitles.length > 0
              ? ` · ${curLang === 'ar' ? 'لقب جديد' : 'New Title'}: ${getTitleName(curLang, gainedTitles[0])}`
              : '';
          setViewportToast(`${curLang === 'ar' ? 'مكافأة النصر' : 'Victory Bonus'} (${rewardLabel})${titleMsg}`);
          if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 5000);
        } else if (gainedTitles.length > 0) {
          const curLang = langRef.current;
          setViewportToast(
            `${curLang === 'ar' ? 'لقب جديد' : 'New Title'}: ${getTitleName(curLang, gainedTitles[0])}`
          );
          if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 4600);
        }
      },
      onOpenChest: (chest) => {
        // Note: XP is granted by engine.grantXp(chest.loot.xp) right before this callback.
        updateSave((prev) => {
          if (prev.openedChests.includes(chest.id)) return prev;
          const nextResources = chest.loot.resource
            ? {
                ...prev.resources,
                [chest.loot.resource.kind]:
                  prev.resources[chest.loot.resource.kind] + chest.loot.resource.amount,
              }
            : prev.resources;
          return {
            ...prev,
            embers: prev.embers + (chest.loot.ash ?? 0),
            skinTokens: prev.skinTokens + (chest.loot.skinToken ?? 0),
            resources: nextResources,
            openedChests: [...prev.openedChests, chest.id],
          };
        });
      },
      onXpGain: (amount) => {
        updateSave((prev) => {
          const gained = computeLevelGain(prev.level, prev.xp, amount);
          return {
            ...prev,
            level: gained.level,
            xp: gained.xp,
            skillPoints: prev.skillPoints + gained.levelsGained,
          };
        });
      },
      onEnemySlain: () => {
        updateSave((prev) => ({
          ...prev,
          questProgress: {
            ...prev.questProgress,
            enemiesSlain: prev.questProgress.enemiesSlain + 1,
          },
        }));
      },
      onParrySuccess: () => {
        updateSave((prev) => ({
          ...prev,
          questProgress: {
            ...prev.questProgress,
            parries: prev.questProgress.parries + 1,
          },
        }));
      },
      onRiposteSuccess: () => {
        updateSave((prev) => ({
          ...prev,
          questProgress: {
            ...prev.questProgress,
            ripostes: prev.questProgress.ripostes + 1,
          },
        }));
      },
      onPlayerDefeat: (droppedGuilt) => {
        setLastGuiltDrop(droppedGuilt);
        setShadeLostOnLastDeath(Boolean(saveRef.current.guilt));
        updateSave((prev) => ({
          ...prev,
          totalDeaths: prev.totalDeaths + 1,
          embers: droppedGuilt ? Math.max(0, prev.embers - droppedGuilt.embers) : prev.embers,
          xp: droppedGuilt ? Math.max(0, prev.xp - (droppedGuilt.xp ?? 0)) : prev.xp,
          guilt: droppedGuilt ?? (prev.guilt ? null : null),
        }));
        if (roomSnapRef.current.room?.mode === 'online' && engineRef.current) {
          const local = engineRef.current.getLocalSyncState();
          if (local) {
            roomsService.sendLocalState(
              {
                name: localCoopNameRef.current,
                ...local,
                action: 'dead',
                hp: 0,
              },
              true
            );
          }
        }
      },
      onPlayTimeTick: (deltaSec) => {
        updateSave((prev) => ({ ...prev, playTimeSec: prev.playTimeSec + deltaSec }));
      },
      onCheckpointReached: (roomId, x) => {
        updateSave((prev) => ({
          ...prev,
          checkpointRoomId: roomId,
          checkpointX: x,
        }));
      },
    });
    engineRef.current = engine;
    engine.setAdminCheats({
      godMode: adminStateRef.current.godMode,
      oneHitKill: adminStateRef.current.oneHitKill,
    });
    engine.setCoopRole(coopRoleRef.current);
    engine.setCoopCallbacks({
      onBossEvent: (ev) => roomsService.sendBossEvent(ev),
      onBossHit: (hit) => roomsService.sendBossHit(hit),
      onBossStateImmediate: (boss) => roomsService.sendBossState(boss, true),
    });
    if (coopRoleRef.current === 'guest') {
      const latestBoss = roomsService.getLatestBoss();
      if (latestBoss) engine.applyRemoteBossState(latestBoss);
    }

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      engine.stop();
      engineRef.current = null;
    };
  }, [updateSave]);

  const openMap = useCallback((from: 'FIGHTING' | 'PAUSED' | 'SHRINE') => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    if (from === 'FIGHTING') {
      engineRef.current?.setPaused(true);
    }
    setMapOpenFrom(from);
  }, []);

  const closeMap = useCallback(() => {
    soundEngine.playUiTick();
    const from = mapOpenFrom;
    setMapOpenFrom(null);
    if (from === 'FIGHTING') {
      engineRef.current?.setPaused(false);
    }
  }, [mapOpenFrom]);

  // Sync combat cheats whenever Owner Admin flags change
  useEffect(() => {
    engineRef.current?.setAdminCheats({
      godMode: adminState.godMode,
      oneHitKill: adminState.oneHitKill,
    });
  }, [adminState.godMode, adminState.oneHitKill]);

  // Guarantee no held keyboard/touch inputs leak across screen transitions or Defeat modal
  useEffect(() => {
    if (
      screen !== 'FIGHTING' ||
      mapOpenFrom ||
      diffModalMode ||
      langModalOpen ||
      wardrobeOpen ||
      loadoutOpen ||
      bossRushModalOpen ||
      ngPlusModalOpen ||
      passcodeModalOpen ||
      adminModalOpen ||
      moreMenuOpen ||
      hudEditorOpen ||
      codexOpen ||
      settingsOpen ||
      creditsOpen
    ) {
      keysRef.current.clear();
      engineRef.current?.clearAllInputs();
    }
  }, [
    screen,
    mapOpenFrom,
    diffModalMode,
    langModalOpen,
    wardrobeOpen,
    loadoutOpen,
    bossRushModalOpen,
    ngPlusModalOpen,
    passcodeModalOpen,
    adminModalOpen,
    moreMenuOpen,
    hudEditorOpen,
    codexOpen,
    settingsOpen,
    creditsOpen,
  ]);

  // Defensive React-side safety net: if HUD ever reports HP === 0 for >2.6s while still on FIGHTING, force DEFEAT modal
  useEffect(() => {
    if (screen !== 'FIGHTING' || !hud || hud.hp > 0) return;
    const backupTimer = window.setTimeout(() => {
      keysRef.current.clear();
      engineRef.current?.clearAllInputs();
      setDefeatContext((prev) =>
        prev ?? {
          wasBossFight: Boolean(hud.bossActive),
          roomId: hud.roomId,
          bossId: hud.bossId,
        }
      );
      setScreen('DEFEAT');
    }, 2600);
    return () => window.clearTimeout(backupTimer);
  }, [screen, hud?.hp, hud?.bossActive, hud?.roomId, hud?.bossId]);

  useEffect(() => {
    if (
      screen !== 'FIGHTING' ||
      mapOpenFrom ||
      diffModalMode ||
      langModalOpen ||
      wardrobeOpen ||
      loadoutOpen ||
      bossRushModalOpen ||
      ngPlusModalOpen ||
      passcodeModalOpen ||
      adminModalOpen ||
      moreMenuOpen ||
      hudEditorOpen ||
      codexOpen ||
      settingsOpen ||
      creditsOpen ||
      onlineModalOpen
    )
      return;

    const pushMove = () => {
      const k = keysRef.current;
      let mx = 0;
      let my = 0;
      if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
      if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
      engineRef.current?.setInput({
        moveX: mx,
        moveY: my,
        guardHeld: k.has('KeyG') || k.has('ShiftRight'),
        jumpHeld: k.has('KeyW') || k.has('Space') || k.has('ArrowUp'),
        crawlHeld: k.has('KeyC') || k.has('ControlLeft') || k.has('ControlRight'),
        sprintHeld: k.has('ShiftLeft'),
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      soundEngine.unlock();
      keysRef.current.add(e.code);

      if (e.code === 'Escape' || e.code === 'KeyP') {
        setScreen('PAUSED');
        engineRef.current?.setPaused(true);
        return;
      }
      if (e.code === 'KeyM' || e.code === 'Tab') {
        e.preventDefault();
        openMap('FIGHTING');
        return;
      }

      pushMove();

      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        engineRef.current?.triggerAction('jump');
      } else if (e.code === 'KeyK') {
        engineRef.current?.triggerAction('roll');
      } else if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        engineRef.current?.triggerAction('slide');
      } else if (e.code === 'KeyB') {
        engineRef.current?.triggerAction('slam');
      } else if (e.code === 'Digit1' || e.code === 'KeyZ') {
        engineRef.current?.triggerAction('spell_wave');
      } else if (e.code === 'Digit2' || e.code === 'KeyX') {
        engineRef.current?.triggerAction('spell_burst');
      } else if (e.code === 'Digit3' || e.code === 'KeyV') {
        engineRef.current?.triggerAction('spell_mend');
      } else if (e.code === 'KeyJ') {
        engineRef.current?.triggerAction('attack');
      } else if (e.code === 'KeyH') {
        engineRef.current?.triggerAction('heavy');
      } else if (e.code === 'KeyF' || e.code === 'KeyL') {
        engineRef.current?.triggerAction('parry');
      } else if (e.code === 'KeyQ' || e.code === 'KeyR') {
        engineRef.current?.triggerAction('heal');
      } else if (e.code === 'KeyE') {
        engineRef.current?.triggerAction('interact');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      pushMove();
    };

    const onBlur = () => {
      keysRef.current.clear();
      engineRef.current?.setInput({
        moveX: 0,
        moveY: 0,
        guardHeld: false,
        jumpHeld: false,
        crawlHeld: false,
        sprintHeld: false,
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      keysRef.current.clear();
    };
  }, [
    screen,
    mapOpenFrom,
    diffModalMode,
    langModalOpen,
    wardrobeOpen,
    loadoutOpen,
    bossRushModalOpen,
    ngPlusModalOpen,
    passcodeModalOpen,
    adminModalOpen,
    moreMenuOpen,
    hudEditorOpen,
    codexOpen,
    settingsOpen,
    creditsOpen,
    onlineModalOpen,
    openMap,
  ]);

  // Standard W3C Gamepad / Bluetooth Controller polling (Android & Desktop)
  useEffect(() => {
    const anyModalBlocking =
      Boolean(mapOpenFrom) ||
      Boolean(diffModalMode) ||
      langModalOpen ||
      wardrobeOpen ||
      loadoutOpen ||
      bossRushModalOpen ||
      ngPlusModalOpen ||
      passcodeModalOpen ||
      adminModalOpen ||
      moreMenuOpen ||
      hudEditorOpen ||
      codexOpen ||
      settingsOpen ||
      creditsOpen ||
      onlineModalOpen;

    return startGamepadPolling({
      isGameplayActive: () =>
        screen === 'FIGHTING' && !anyModalBlocking,
      onMove: (x, y) => {
        engineRef.current?.setInput({ moveX: x, moveY: y });
      },
      onAction: (action) => {
        if (action === 'jump') {
          engineRef.current?.setInput({ jumpHeld: true });
        }
        engineRef.current?.triggerAction(action);
      },
      onJumpRelease: () => {
        engineRef.current?.setInput({ jumpHeld: false });
      },
      onGuardChange: (held) => {
        engineRef.current?.setInput({ guardHeld: held });
      },
      onCrawlChange: (held) => {
        engineRef.current?.setInput({ crawlHeld: held });
      },
      onSprintChange: (held) => {
        engineRef.current?.setInput({ sprintHeld: held });
      },
      onPause: () => {
        if (screen === 'FIGHTING' && !anyModalBlocking) {
          engineRef.current?.setPaused(true);
          setScreen('PAUSED');
        } else if (screen === 'PAUSED' && !anyModalBlocking) {
          engineRef.current?.setPaused(false);
          setScreen('FIGHTING');
        }
      },
      onMap: () => {
        if (screen === 'FIGHTING' && !anyModalBlocking) {
          openMap('FIGHTING');
        }
      },
    });
  }, [
    screen,
    mapOpenFrom,
    diffModalMode,
    langModalOpen,
    wardrobeOpen,
    loadoutOpen,
    bossRushModalOpen,
    ngPlusModalOpen,
    passcodeModalOpen,
    adminModalOpen,
    moreMenuOpen,
    hudEditorOpen,
    codexOpen,
    settingsOpen,
    creditsOpen,
    onlineModalOpen,
    openMap,
  ]);

  const enterWorld = useCallback(
    (targetSave: SaveData, roomId?: string, restoreVitals = false) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      keysRef.current.clear();
      setDefeatContext(null);
      setScreen('FIGHTING');
      requestAnimationFrame(() => {
        engineRef.current?.resize();
        engineRef.current?.startWorld(targetSave, roomId, restoreVitals);
      });
    },
    []
  );

  const handleContinueWorld = useCallback(() => {
    enterWorld(saveRef.current, saveRef.current.currentRoomId, false);
  }, [enterWorld]);

  const handleNewGameClick = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    if (saveRef.current.startedWorld || saveRef.current.defeatedBosses.length > 0) {
      setConfirmOverwrite(true);
    } else {
      setDiffModalMode('new_game');
    }
  }, []);

  const handleConfirmDifficulty = useCallback(
    (chosen: DifficultyId) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      if (diffModalMode === 'new_game') {
        const fresh = createFreshSave(
          chosen,
          saveRef.current.language,
          saveRef.current.muted,
          saveRef.current.orientationMode ?? 'auto',
          saveRef.current.graphicsQuality ?? 'medium',
          saveRef.current.touchHud,
          getUiThemeById(saveRef.current.uiTheme).id,
          saveRef.current.storyTrackerEnabled ?? true
        );
        persistSaveData(fresh);
        setSave(fresh);
        saveRef.current = fresh;
        setActiveShrineId(fresh.lastShrineId);
        setLastGuiltDrop(null);
        setDiffModalMode(null);
        enterWorld(fresh, fresh.currentRoomId, true);
      } else if (diffModalMode === 'change') {
        updateSave((prev) => ({
          ...prev,
          difficulty: chosen,
          difficultyLockedDown:
            prev.difficultyLockedDown || isDifficultyLower(chosen, prev.startingDifficulty),
        }));
        setDiffModalMode(null);
      }
    },
    [diffModalMode, enterWorld, updateSave]
  );

  const handleRespawnAtShrine = useCallback(
    (shrineId?: ShrineId) => {
      const target = shrineId ?? saveRef.current.lastShrineId;
      soundEngine.unlock();
      soundEngine.playShrineRest();
      keysRef.current.clear();
      const shrineInfo = getShrineById(target);
      const nextSave: SaveData = {
        ...saveRef.current,
        currentRoomId: shrineInfo.roomId,
        lastShrineId: target,
      };
      persistSaveData(nextSave);
      setSave(nextSave);
      saveRef.current = nextSave;
      setActiveShrineId(target);
      setLastGuiltDrop(null);
      setDefeatContext(null);
      setMapOpenFrom(null);
      setScreen('FIGHTING');
      engineRef.current?.restoreAtShrine(nextSave, target);
    },
    []
  );

  const handleRespawnAtCheckpoint = useCallback(() => {
    const cpRoom = saveRef.current.checkpointRoomId;
    const cpX = saveRef.current.checkpointX;
    if (!cpRoom || cpX === undefined) return;
    soundEngine.unlock();
    soundEngine.playShrineRest();
    keysRef.current.clear();
    const nextSave: SaveData = {
      ...saveRef.current,
      currentRoomId: cpRoom,
    };
    persistSaveData(nextSave);
    setSave(nextSave);
    saveRef.current = nextSave;
    setLastGuiltDrop(null);
    setDefeatContext(null);
    setMapOpenFrom(null);
    setScreen('FIGHTING');
    engineRef.current?.restoreAtCheckpoint(nextSave, cpRoom, cpX);
  }, []);

  const handleRetryBossArena = useCallback(() => {
    const targetRoomId =
      defeatContextRef.current?.roomId ?? hudRef.current?.roomId ?? saveRef.current.currentRoomId;
    soundEngine.unlock();
    soundEngine.playUiTick();
    keysRef.current.clear();
    setDefeatContext(null);
    setMapOpenFrom(null);
    setScreen('FIGHTING');
    engineRef.current?.retryBossArena(saveRef.current, targetRoomId);
  }, []);

  const handleResumeFromShrine = useCallback(() => {
    soundEngine.playUiTick();
    setScreen('FIGHTING');
    engineRef.current?.setPaused(false);
    engineRef.current?.restoreAtShrine(saveRef.current, activeShrineId);
  }, [activeShrineId]);

  const handleCloseLore = useCallback(() => {
    soundEngine.playUiTick();
    setActiveLore(null);
    if (screen === 'LORE') {
      setScreen('FIGHTING');
      engineRef.current?.setPaused(false);
    }
  }, [screen]);

  // Auto-dismiss non-blocking lore toast banner so it never lingers on screen
  useEffect(() => {
    if (!activeLore) return;
    const id = window.setTimeout(() => setActiveLore(null), 7500);
    return () => window.clearTimeout(id);
  }, [activeLore]);

  const resumeFight = useCallback(() => {
    soundEngine.playUiTick();
    engineRef.current?.setPaused(false);
    setScreen('FIGHTING');
  }, []);

  const handleEnterGameFromRoom = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    setOnlineModalOpen(false);
    const activeRoom = roomsService.getSnapshot().room;
    const targetRoomId =
      activeRoom?.role === 'guest' && activeRoom.hostRoomId
        ? activeRoom.hostRoomId
        : undefined;

    const syncGuestBossAfterEnter = () => {
      if (activeRoom?.role === 'guest') {
        window.setTimeout(() => {
          const latest = roomsService.getLatestBoss();
          if (latest) engineRef.current?.applyRemoteBossState(latest);
        }, 80);
      }
    };

    if (screen === 'TITLE') {
      if (saveRef.current.startedWorld || saveRef.current.defeatedBosses.length > 0) {
        enterWorld(
          saveRef.current,
          targetRoomId ?? saveRef.current.currentRoomId,
          false
        );
      } else {
        const fresh = createFreshSave(
          saveRef.current.difficulty ?? 'penitent',
          saveRef.current.language,
          saveRef.current.muted,
          saveRef.current.orientationMode ?? 'auto',
          saveRef.current.graphicsQuality ?? 'medium',
          saveRef.current.touchHud,
          getUiThemeById(saveRef.current.uiTheme).id,
          saveRef.current.storyTrackerEnabled ?? true
        );
        if (targetRoomId) {
          fresh.currentRoomId = targetRoomId;
          if (!fresh.discoveredRooms.includes(targetRoomId)) {
            fresh.discoveredRooms.push(targetRoomId);
          }
        }
        persistSaveData(fresh);
        setSave(fresh);
        saveRef.current = fresh;
        setActiveShrineId(fresh.lastShrineId);
        setLastGuiltDrop(null);
        enterWorld(fresh, targetRoomId ?? fresh.currentRoomId, true);
      }
      syncGuestBossAfterEnter();
      return;
    }
    if (screen === 'PAUSED') {
      if (targetRoomId && hud?.roomId && targetRoomId !== hud.roomId) {
        enterWorld(saveRef.current, targetRoomId, false);
        syncGuestBossAfterEnter();
        return;
      }
      resumeFight();
      syncGuestBossAfterEnter();
      return;
    }
    if (screen === 'FIGHTING') {
      engineRef.current?.setPaused(false);
      syncGuestBossAfterEnter();
    }
  }, [enterWorld, hud?.roomId, resumeFight, screen]);

  const handleOpenRoomFromHud = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    engineRef.current?.setPaused(true);
    setOnlineModalOpen(true);
  }, []);

  const handleCloseOnlineModal = useCallback(() => {
    setOnlineModalOpen(false);
    if (
      screen === 'FIGHTING' &&
      !mapOpenFrom &&
      !diffModalMode &&
      !langModalOpen &&
      !wardrobeOpen &&
      !loadoutOpen &&
      !bossRushModalOpen &&
      !ngPlusModalOpen &&
      !passcodeModalOpen &&
      !adminModalOpen
    ) {
      engineRef.current?.setPaused(false);
    }
  }, [
    adminModalOpen,
    bossRushModalOpen,
    diffModalMode,
    langModalOpen,
    loadoutOpen,
    mapOpenFrom,
    ngPlusModalOpen,
    passcodeModalOpen,
    screen,
    wardrobeOpen,
  ]);

  const handleQuitToTitle = useCallback(() => {
    soundEngine.playUiTick();
    keysRef.current.clear();
    engineRef.current?.stop();
    setDefeatContext(null);
    setMapOpenFrom(null);
    setScreen('TITLE');
  }, []);

  const toggleMute = useCallback(() => {
    soundEngine.unlock();
    updateSave((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, [updateSave]);

  const toggleTouchControls = useCallback(() => {
    updateSave((prev) => {
      const currentlyOn =
        prev.showTouchControls === 'always' || (prev.showTouchControls === 'auto' && isTouchDevice);
      return { ...prev, showTouchControls: currentlyOn ? 'hidden' : 'always' };
    });
  }, [isTouchDevice, updateSave]);

  const showViewportToast = useCallback((msg: string) => {
    setViewportToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 4200);
  }, []);



  const handleSetGraphicsQuality = useCallback(
    (quality: GraphicsQualityId) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      updateSave((prev) => ({ ...prev, graphicsQuality: quality }));
      requestAnimationFrame(() => engineRef.current?.resize());
    },
    [updateSave]
  );

  const handleToggleFullscreen = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    const res = await toggleFullscreen(document.documentElement);
    if (res === 'blocked') {
      showViewportToast(getViewportStrings(langRef.current).fullscreenBlocked);
    } else {
      setIsFullscreen(res === 'entered');
      requestAnimationFrame(() => engineRef.current?.resize());
      window.setTimeout(() => engineRef.current?.resize(), 180);
    }
  }, [showViewportToast]);

  const handleSelectLanguage = useCallback(
    (code: LanguageCode) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      updateSave((prev) => ({ ...prev, language: code }));
    },
    [updateSave]
  );

  const handleUpgradeStat = useCallback(
    (stat: StatKey) => {
      soundEngine.unlock();
      updateSave((prev) => {
        if (!canAffordUpgrade(stat, prev.stats[stat], prev.embers, prev.resources)) return prev;
        const req = getUpgradeRequirement(stat, prev.stats[stat]);
        soundEngine.playHeal();
        const nextResources = req.resource && req.resourceAmount
          ? {
              ...prev.resources,
              [req.resource]: prev.resources[req.resource] - req.resourceAmount,
            }
          : prev.resources;
        return {
          ...prev,
          embers: prev.embers - req.embers,
          resources: nextResources,
          stats: { ...prev.stats, [stat]: prev.stats[stat] + 1 },
        };
      });
    },
    [updateSave]
  );

  const handleEquipRelic = useCallback(
    (relicId: RelicId) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      updateSave((prev) => ({ ...prev, equippedRelic: relicId }));
    },
    [updateSave]
  );

  const handleUnlockPerk = useCallback(
    (perkId: PerkId) => {
      soundEngine.unlock();
      updateSave((prev) => {
        if (prev.unlockedPerks.includes(perkId)) return prev;
        const def = PERKS.find((p) => p.id === perkId);
        if (!def) return prev;
        if (
          prev.embers < def.costAsh ||
          prev.resources.cinderRelics < def.costRelics ||
          prev.resources.shrineOfferings < def.costOfferings
        ) {
          return prev;
        }
        soundEngine.playShrineRest();
        return {
          ...prev,
          embers: prev.embers - def.costAsh,
          resources: {
            ...prev.resources,
            cinderRelics: prev.resources.cinderRelics - def.costRelics,
            shrineOfferings: prev.resources.shrineOfferings - def.costOfferings,
          },
          unlockedPerks: [...prev.unlockedPerks, perkId],
          activePerks: [...prev.activePerks, perkId],
        };
      });
    },
    [updateSave]
  );

  const handleTogglePerk = useCallback(
    (perkId: PerkId) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      updateSave((prev) => {
        if (!prev.unlockedPerks.includes(perkId)) return prev;
        const active = prev.activePerks.includes(perkId);
        return {
          ...prev,
          activePerks: active
            ? prev.activePerks.filter((id) => id !== perkId)
            : [...prev.activePerks, perkId],
        };
      });
    },
    [updateSave]
  );

  const handleUnlockSkin = useCallback(
    (skinId: CharacterSkinId) => {
      soundEngine.unlock();
      updateSave((prev) => {
        if (prev.unlockedSkins.includes(skinId)) return prev;
        const skin = CHARACTER_SKINS.find((s) => s.id === skinId);
        if (!skin || !isCharacterSkinUnlockable(prev, skin)) return prev;
        soundEngine.playLevelUp();
        const nextTokens =
          skin.unlockKind === 'token'
            ? Math.max(0, prev.skinTokens - (skin.unlockValue ?? 1))
            : prev.skinTokens;
        const nextEmbers =
          skin.unlockKind === 'ash_shards'
            ? Math.max(0, prev.embers - (skin.unlockAsh ?? 0))
            : prev.embers;
        const nextResources =
          skin.unlockKind === 'ash_shards' && skin.unlockResource && skin.unlockResourceAmount
            ? {
                ...prev.resources,
                [skin.unlockResource]: Math.max(
                  0,
                  prev.resources[skin.unlockResource] - skin.unlockResourceAmount
                ),
              }
            : prev.resources;
        return {
          ...prev,
          embers: nextEmbers,
          skinTokens: nextTokens,
          resources: nextResources,
          purchasedPaidSkins: skin.isPaid
            ? Array.from(new Set([...(prev.purchasedPaidSkins ?? []), skinId]))
            : prev.purchasedPaidSkins,
          unlockedSkins: [...prev.unlockedSkins, skinId],
          equippedSkin: skinId,
        };
      });
    },
    [updateSave]
  );

  const handleEquipSkin = useCallback(
    (skinId: CharacterSkinId) => {
      soundEngine.unlock();
      soundEngine.playUiTick();
      updateSave((prev) =>
        prev.unlockedSkins.includes(skinId) ? { ...prev, equippedSkin: skinId } : prev
      );
    },
    [updateSave]
  );

  const handleEquipSwordSkin = useCallback(
    (swordId: SwordSkinId) => {
      soundEngine.unlock();
      if (isNoSwordSkin(saveRef.current.equippedSkin) || isHeadbuttOnlySkin(saveRef.current.equippedSkin)) {
        soundEngine.playBlock();
        return;
      }
      soundEngine.playUiTick();
      updateSave((prev) =>
        prev.unlockedSwordSkins.includes(swordId) ? { ...prev, equippedSwordSkin: swordId } : prev
      );
    },
    [updateSave]
  );

  const handleEvolveStarter = useCallback(() => {
    soundEngine.unlock();
    const curStage = normalizeStarterStage(saveRef.current.starterStage);
    if (curStage >= 3) return;
    const nextStage = (curStage + 1) as 2 | 3;
    const stageInfo = STARTER_EVOLUTION_STAGES[nextStage];
    const reqEntries: [ResourceKey, number][] = stageInfo.upgradeMaterials
      ? (Object.entries(stageInfo.upgradeMaterials) as [ResourceKey, number | undefined][]).filter(
          (entry): entry is [ResourceKey, number] => (entry[1] ?? 0) > 0
        )
      : stageInfo.upgradeResource && stageInfo.upgradeResourceAmount
        ? [[stageInfo.upgradeResource, stageInfo.upgradeResourceAmount]]
        : [];
    const hasResources =
      saveRef.current.embers >= stageInfo.upgradeAsh &&
      reqEntries.every(([k, amt]) => saveRef.current.resources[k] >= amt);
    if (!hasResources) {
      soundEngine.playBlock();
      return;
    }
    soundEngine.playLevelUp();
    updateSave((prev) => {
      const stage = normalizeStarterStage(prev.starterStage);
      if (stage >= 3) return prev;
      const target = (stage + 1) as 2 | 3;
      const info = STARTER_EVOLUTION_STAGES[target];
      const mats: [ResourceKey, number][] = info.upgradeMaterials
        ? (Object.entries(info.upgradeMaterials) as [ResourceKey, number | undefined][]).filter(
            (entry): entry is [ResourceKey, number] => (entry[1] ?? 0) > 0
          )
        : info.upgradeResource && info.upgradeResourceAmount
          ? [[info.upgradeResource, info.upgradeResourceAmount]]
          : [];
      if (prev.embers < info.upgradeAsh) return prev;
      if (!mats.every(([k, amt]) => prev.resources[k] >= amt)) {
        return prev;
      }
      const nextResources = { ...prev.resources };
      for (const [k, amt] of mats) {
        nextResources[k] = Math.max(0, nextResources[k] - amt);
      }
      const unlockedSkins = prev.unlockedSkins.includes('eclipse_knight')
        ? prev.unlockedSkins
        : (['eclipse_knight', ...prev.unlockedSkins] as CharacterSkinId[]);
      return {
        ...prev,
        embers: prev.embers - info.upgradeAsh,
        resources: nextResources,
        starterStage: target,
        unlockedSkins,
        equippedSkin: 'eclipse_knight',
      };
    });
    const isArabic = langRef.current === 'ar';
    const evolvedTitle = isArabic ? stageInfo.titleAr : stageInfo.titleEn;
    setViewportToast(
      isArabic ? `تم تطوير البطل: ${evolvedTitle}` : `Starter Evolved: ${evolvedTitle}`
    );
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 4200);
  }, [updateSave]);

  const handleEvolveStarterSword = useCallback(() => {
    soundEngine.unlock();
    const curStage = normalizeStarterSwordStage(saveRef.current.starterSwordStage);
    if (curStage >= 3) return;
    const nextStage = (curStage + 1) as 2 | 3;
    const stageInfo = STARTER_SWORD_EVOLUTION_STAGES[nextStage];
    const reqEntries = (
      Object.entries(stageInfo.upgradeMaterials) as [ResourceKey, number | undefined][]
    ).filter((entry): entry is [ResourceKey, number] => (entry[1] ?? 0) > 0);
    const hasResources =
      saveRef.current.embers >= stageInfo.upgradeAsh &&
      reqEntries.every(([k, amt]) => saveRef.current.resources[k] >= amt);
    if (!hasResources) {
      soundEngine.playBlock();
      return;
    }
    soundEngine.playLevelUp();
    updateSave((prev) => {
      const stage = normalizeStarterSwordStage(prev.starterSwordStage);
      if (stage >= 3) return prev;
      const target = (stage + 1) as 2 | 3;
      const info = STARTER_SWORD_EVOLUTION_STAGES[target];
      const mats = (
        Object.entries(info.upgradeMaterials) as [ResourceKey, number | undefined][]
      ).filter((entry): entry is [ResourceKey, number] => (entry[1] ?? 0) > 0);
      if (prev.embers < info.upgradeAsh) return prev;
      if (!mats.every(([k, amt]) => prev.resources[k] >= amt)) return prev;
      const nextResources = { ...prev.resources };
      for (const [k, amt] of mats) {
        nextResources[k] = Math.max(0, nextResources[k] - amt);
      }
      const unlockedSwordSkins = prev.unlockedSwordSkins.includes('eclipse_greatsword')
        ? prev.unlockedSwordSkins
        : (['eclipse_greatsword', ...prev.unlockedSwordSkins] as SwordSkinId[]);
      return {
        ...prev,
        embers: prev.embers - info.upgradeAsh,
        resources: nextResources,
        starterSwordStage: target,
        unlockedSwordSkins,
        equippedSwordSkin: 'eclipse_greatsword',
      };
    });
    const isArabic = langRef.current === 'ar';
    const evolvedTitle = isArabic ? stageInfo.titleAr : stageInfo.titleEn;
    setViewportToast(
      isArabic ? `تم تطوير السيف: ${evolvedTitle}` : `Greatsword Evolved: ${evolvedTitle}`
    );
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setViewportToast(null), 4200);
  }, [updateSave]);

  const handleClaimQuest = useCallback(
    (questId: QuestId) => {
      soundEngine.unlock();
      updateSave((prev) => {
        const quest = SWORD_QUESTS.find((q) => q.id === questId);
        if (!quest || !isQuestReadyToClaim(prev, quest)) return prev;
        soundEngine.playLevelUp();
        const gained = computeLevelGain(prev.level, prev.xp, quest.xpReward);
        const nextSwords =
          quest.swordReward && !prev.unlockedSwordSkins.includes(quest.swordReward)
            ? [...prev.unlockedSwordSkins, quest.swordReward]
            : prev.unlockedSwordSkins;
        const nextEquippedSword = quest.swordReward ?? prev.equippedSwordSkin;
        return {
          ...prev,
          level: gained.level,
          xp: gained.xp,
          skillPoints: prev.skillPoints + gained.levelsGained,
          embers: prev.embers + quest.ashReward,
          skinTokens: prev.skinTokens + (quest.tokenReward ?? 0),
          unlockedSwordSkins: nextSwords,
          equippedSwordSkin: nextEquippedSword,
          claimedQuests: [...prev.claimedQuests, questId],
        };
      });
      engineRef.current?.pushExternalToast('quest', 1);
    },
    [updateSave]
  );

  const handleToggleCharm = useCallback(
    (charmId: CharmId) => {
      soundEngine.unlock();
      updateSave((prev) => {
        if (!canEquipCharm(prev, charmId)) return prev;
        soundEngine.playUiTick();
        const equipped = prev.equippedCharms.includes(charmId);
        return {
          ...prev,
          equippedCharms: equipped
            ? prev.equippedCharms.filter((id) => id !== charmId)
            : [...prev.equippedCharms, charmId],
        };
      });
    },
    [updateSave]
  );

  const handleUnlockSkillNode = useCallback(
    (nodeId: SkillNodeId) => {
      soundEngine.unlock();
      const node = SKILL_NODES.find((n) => n.id === nodeId);
      if (!node) return;
      let grantedAbility: string | null = null;
      let grantedSpell: string | null = null;
      updateSave((prev) => {
        if (!canUnlockSkillNode(prev, node)) return prev;
        soundEngine.playLevelUp();
        const nextResources = node.resource
          ? {
              ...prev.resources,
              [node.resource.kind]: Math.max(0, prev.resources[node.resource.kind] - node.resource.amount),
            }
          : prev.resources;
        const nextAbilities =
          node.grantsAbility && !prev.unlockedAbilities.includes(node.grantsAbility)
            ? [...prev.unlockedAbilities, node.grantsAbility]
            : prev.unlockedAbilities;
        const nextSpells =
          node.grantsSpell && !prev.unlockedSpells.includes(node.grantsSpell)
            ? [...prev.unlockedSpells, node.grantsSpell]
            : prev.unlockedSpells;
        if (node.grantsAbility) grantedAbility = node.grantsAbility;
        if (node.grantsSpell) grantedSpell = node.grantsSpell;
        return {
          ...prev,
          skillPoints: prev.skillPoints - node.spCost,
          embers: prev.embers - node.ashCost,
          resources: nextResources,
          skillNodes: [...prev.skillNodes, node.id],
          unlockedAbilities: nextAbilities,
          unlockedSpells: nextSpells,
        };
      });
      if (grantedAbility) {
        engineRef.current?.pushExternalToast('ability', 1, grantedAbility);
      } else if (grantedSpell) {
        engineRef.current?.pushExternalToast('spell', 1, grantedSpell);
      }
    },
    [updateSave]
  );

  const handleBuySkillPoint = useCallback(() => {
    soundEngine.unlock();
    updateSave((prev) => {
      if (prev.xp < 180) return prev;
      soundEngine.playLevelUp();
      return {
        ...prev,
        xp: prev.xp - 180,
        skillPoints: prev.skillPoints + 1,
      };
    });
  }, [updateSave]);

  const handleForgeNail = useCallback(() => {
    soundEngine.unlock();
    updateSave((prev) => {
      const nextStep = NAIL_FORGE_STEPS.find((s) => s.level === prev.nailLevel + 1);
      if (!nextStep) return prev;
      if (
        prev.embers < nextStep.ashCost ||
        prev.resources.ironShards < nextStep.ironCost ||
        prev.resources.cinderRelics < nextStep.relicCost ||
        prev.resources.shrineOfferings < nextStep.offeringCost
      ) {
        return prev;
      }
      soundEngine.playLevelUp();
      return {
        ...prev,
        nailLevel: Math.min(MAX_NAIL_LEVEL, prev.nailLevel + 1),
        embers: prev.embers - nextStep.ashCost,
        resources: {
          ...prev.resources,
          ironShards: prev.resources.ironShards - nextStep.ironCost,
          cinderRelics: prev.resources.cinderRelics - nextStep.relicCost,
          shrineOfferings: prev.resources.shrineOfferings - nextStep.offeringCost,
        },
      };
    });
  }, [updateSave]);

  const handleBuyWare = useCallback(
    (wareId: string) => {
      soundEngine.unlock();
      const ware = MERCHANT_WARES.find((m) => m.id === wareId);
      if (!ware) return;
      updateSave((prev) => {
        if (ware.oneTime && prev.purchasedItems.includes(ware.id)) return prev;
        if (prev.embers < ware.ashCost) return prev;
        if (ware.resource && prev.resources[ware.resource.kind] < ware.resource.amount) return prev;
        soundEngine.playPickup();
        const nextResources = ware.resource
          ? {
              ...prev.resources,
              [ware.resource.kind]: prev.resources[ware.resource.kind] - ware.resource.amount,
            }
          : prev.resources;
        return {
          ...prev,
          embers: prev.embers - ware.ashCost,
          resources: nextResources,
          purchasedItems: ware.oneTime ? [...prev.purchasedItems, ware.id] : prev.purchasedItems,
          charmNotches:
            ware.kind === 'notch'
              ? Math.min(MAX_CHARM_NOTCHES, prev.charmNotches + 1)
              : prev.charmNotches,
          unlockedCharms:
            ware.kind === 'charm' && ware.charmId && !prev.unlockedCharms.includes(ware.charmId)
              ? [...prev.unlockedCharms, ware.charmId]
              : prev.unlockedCharms,
          unlockedSpells:
            ware.kind === 'spell' && ware.spellId && !prev.unlockedSpells.includes(ware.spellId)
              ? [...prev.unlockedSpells, ware.spellId]
              : prev.unlockedSpells,
          skillPoints: ware.kind === 'skill_point' ? prev.skillPoints + 1 : prev.skillPoints,
          skinTokens: ware.kind === 'token' ? prev.skinTokens + 1 : prev.skinTokens,
        };
      });
    },
    [updateSave]
  );

  const handleClaimNpcQuest = useCallback(
    (npcId: NpcId) => {
      soundEngine.unlock();
      updateSave((prev) => {
        const status = getNpcQuestStatus(prev, npcId);
        if (!status.readyToClaim) return prev;
        soundEngine.playLevelUp();
        const nextStage = (prev.npcProgress[npcId] ?? 0) + 1;
        const nextNpcProgress = { ...prev.npcProgress, [npcId]: nextStage };
        if (npcId === 'vorr') {
          return {
            ...prev,
            npcProgress: nextNpcProgress,
            charmNotches: Math.min(MAX_CHARM_NOTCHES, prev.charmNotches + 1),
            embers: prev.embers + 350,
          };
        }
        if (npcId === 'mirel') {
          return {
            ...prev,
            npcProgress: nextNpcProgress,
            charmNotches: Math.min(MAX_CHARM_NOTCHES, prev.charmNotches + 1),
            embers: prev.embers + 400,
          };
        }
        if (npcId === 'aldric') {
          if (nextStage === 1) {
            return {
              ...prev,
              npcProgress: nextNpcProgress,
              unlockedCharms: prev.unlockedCharms.includes('thorns_of_agony')
                ? prev.unlockedCharms
                : [...prev.unlockedCharms, 'thorns_of_agony'],
              embers: prev.embers + 300,
            };
          }
          if (nextStage === 2) {
            return {
              ...prev,
              npcProgress: nextNpcProgress,
              charmNotches: Math.min(MAX_CHARM_NOTCHES, prev.charmNotches + 1),
              embers: prev.embers + 650,
            };
          }
          return {
            ...prev,
            npcProgress: nextNpcProgress,
            skillPoints: prev.skillPoints + 2,
            skinTokens: prev.skinTokens + 1,
            embers: prev.embers + 1400,
          };
        }
        // elara
        if (nextStage === 1) {
          const gained = computeLevelGain(prev.level, prev.xp, 250);
          return {
            ...prev,
            npcProgress: nextNpcProgress,
            level: gained.level,
            xp: gained.xp,
            skillPoints: prev.skillPoints + 1 + gained.levelsGained,
          };
        }
        return {
          ...prev,
          npcProgress: nextNpcProgress,
          charmNotches: Math.min(MAX_CHARM_NOTCHES, prev.charmNotches + 1),
          embers: prev.embers + 1000,
        };
      });
    },
    [updateSave]
  );

  const handleCloseNpcModal = useCallback(() => {
    soundEngine.playUiTick();
    setActiveNpcId(null);
    setScreen('FIGHTING');
    engineRef.current?.setPaused(false);
  }, []);

  const handleStartBossRush = useCallback((mode: 'full' | 'tier', tier?: BossTierId) => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    keysRef.current.clear();
    setBossRushModalOpen(false);
    setRushVictoryInfo(null);
    setDefeatContext(null);
    setScreen('FIGHTING');
    requestAnimationFrame(() => {
      engineRef.current?.resize();
      engineRef.current?.startBossRush(saveRef.current, mode, tier);
    });
  }, []);

  const handleConfirmNgPlus = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    const fresh = createFreshSave(
      saveRef.current.difficulty,
      saveRef.current.language,
      saveRef.current.muted,
      saveRef.current.orientationMode ?? 'auto',
      saveRef.current.graphicsQuality ?? 'medium',
      saveRef.current.touchHud,
      getUiThemeById(saveRef.current.uiTheme).id,
      saveRef.current.storyTrackerEnabled ?? true
    );
    const nextSave: SaveData = {
      ...fresh,
      startedWorld: true,
      embers: saveRef.current.embers,
      stats: { ...saveRef.current.stats },
      equippedRelic: saveRef.current.equippedRelic,
      unlockedRelics: saveRef.current.unlockedRelics,
      unlockedPerks: saveRef.current.unlockedPerks,
      activePerks: saveRef.current.activePerks,
      resources: { ...saveRef.current.resources },
      level: saveRef.current.level,
      xp: saveRef.current.xp,
      skinTokens: saveRef.current.skinTokens,
      starterStage: normalizeStarterStage(saveRef.current.starterStage),
      starterSwordStage: normalizeStarterSwordStage(saveRef.current.starterSwordStage),
      unlockedSkins: saveRef.current.unlockedSkins,
      equippedSkin: saveRef.current.equippedSkin,
      unlockedSwordSkins: saveRef.current.unlockedSwordSkins,
      equippedSwordSkin: saveRef.current.equippedSwordSkin,
      questProgress: { ...saveRef.current.questProgress },
      claimedQuests: saveRef.current.claimedQuests,
      nailLevel: saveRef.current.nailLevel,
      charmNotches: saveRef.current.charmNotches,
      unlockedCharms: saveRef.current.unlockedCharms,
      equippedCharms: saveRef.current.equippedCharms,
      skillNodes: saveRef.current.skillNodes,
      skillPoints: saveRef.current.skillPoints,
      unlockedAbilities: saveRef.current.unlockedAbilities,
      unlockedSpells: saveRef.current.unlockedSpells,
      purchasedItems: saveRef.current.purchasedItems,
      ngPlusCycle: saveRef.current.ngPlusCycle + 1,
      bossRushBestSec: saveRef.current.bossRushBestSec,
      bossRushCompletedCount: saveRef.current.bossRushCompletedCount,
      checkpointRoomId: undefined,
      checkpointX: undefined,
    };
    persistSaveData(nextSave);
    setSave(nextSave);
    saveRef.current = nextSave;
    setActiveShrineId(fresh.lastShrineId);
    setNgPlusModalOpen(false);
    enterWorld(nextSave, fresh.currentRoomId, true);
  }, [enterWorld]);

  const handleWatermarkTap = useCallback(() => {
    if (adminStateRef.current.unlocked) {
      if (screen === 'FIGHTING') {
        engineRef.current?.setPaused(true);
      }
      adminModalOpenRef.current = true;
      setAdminModalOpen(true);
      return;
    }
    const now = Date.now();
    const recent = watermarkTapsRef.current.filter((ts) => now - ts <= 3000);
    recent.push(now);
    watermarkTapsRef.current = recent;
    if (recent.length >= 7) {
      watermarkTapsRef.current = [];
      if (screen === 'FIGHTING') {
        engineRef.current?.setPaused(true);
      }
      passcodeModalOpenRef.current = true;
      setPasscodeModalOpen(true);
    }
  }, [screen]);

  const handlePasscodeSuccess = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    const nextAdmin: OwnerAdminState = { ...adminStateRef.current, unlocked: true };
    adminStateRef.current = nextAdmin;
    persistOwnerAdminState(nextAdmin);
    setAdminState(nextAdmin);
    passcodeModalOpenRef.current = false;
    adminModalOpenRef.current = true;
    setPasscodeModalOpen(false);
    setAdminModalOpen(true);
  }, []);

  const handleClosePasscodeModal = useCallback(() => {
    passcodeModalOpenRef.current = false;
    setPasscodeModalOpen(false);
    if (
      screen === 'FIGHTING' &&
      !mapOpenFrom &&
      !diffModalMode &&
      !langModalOpen &&
      !wardrobeOpen &&
      !loadoutOpen &&
      !bossRushModalOpen &&
      !ngPlusModalOpen &&
      !adminModalOpenRef.current
    ) {
      engineRef.current?.setPaused(false);
    }
  }, [
    screen,
    mapOpenFrom,
    diffModalMode,
    langModalOpen,
    wardrobeOpen,
    loadoutOpen,
    bossRushModalOpen,
    ngPlusModalOpen,
  ]);

  const handleCloseAdminModal = useCallback(() => {
    adminModalOpenRef.current = false;
    setAdminModalOpen(false);
    if (
      screen === 'FIGHTING' &&
      !mapOpenFrom &&
      !diffModalMode &&
      !langModalOpen &&
      !wardrobeOpen &&
      !loadoutOpen &&
      !bossRushModalOpen &&
      !ngPlusModalOpen &&
      !passcodeModalOpenRef.current
    ) {
      engineRef.current?.setPaused(false);
    }
  }, [
    screen,
    mapOpenFrom,
    diffModalMode,
    langModalOpen,
    wardrobeOpen,
    loadoutOpen,
    bossRushModalOpen,
    ngPlusModalOpen,
  ]);

  const handleAdminUnlockAllSkins = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    updateSave((prev) => ({
      ...prev,
      purchasedPaidSkins: CHARACTER_SKINS.filter((s) => s.isPaid).map((s) => s.id),
      unlockedSkins: CHARACTER_SKINS.map((s) => s.id),
      unlockedSwordSkins: SWORD_SKINS.map((s) => s.id),
    }));
  }, [updateSave]);

  const handleAdminOpenWardrobe = useCallback(() => {
    soundEngine.playUiTick();
    setAdminModalOpen(false);
    setWardrobeOpen(true);
  }, []);

  const handleAdminGrantMaxResources = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playShrineRest();
    const allRelics = RELICS.map((r) => r.id).filter((id): id is Exclude<RelicId, 'none'> => id !== 'none');
    updateSave((prev) => ({
      ...prev,
      embers: prev.embers + 10000,
      skinTokens: Math.max(prev.skinTokens, 99),
      unlockedRelics: allRelics,
      equippedRelic: prev.equippedRelic === 'none' ? 'wardens_iron' : prev.equippedRelic,
      resources: {
        boneShards: Math.max(prev.resources.boneShards, 999),
        ironShards: Math.max(prev.resources.ironShards, 999),
        cinderRelics: Math.max(prev.resources.cinderRelics, 999),
        shrineOfferings: Math.max(prev.resources.shrineOfferings, 999),
      },
    }));
    requestAnimationFrame(() => {
      engineRef.current?.healAndRestoreVitals(saveRef.current);
    });
  }, [updateSave]);

  const handleAdminAddLevel = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    updateSave((prev) => {
      if (prev.level >= MAX_LEVEL) return prev;
      const nextLevel = Math.min(MAX_LEVEL, prev.level + 1);
      return {
        ...prev,
        level: nextLevel,
        xp: nextLevel >= MAX_LEVEL ? 0 : prev.xp,
        skillPoints: prev.skillPoints + 1,
      };
    });
  }, [updateSave]);

  const handleAdminAddXp = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    updateSave((prev) => {
      const gained = computeLevelGain(prev.level, prev.xp, 1000);
      return {
        ...prev,
        level: gained.level,
        xp: gained.xp,
        skillPoints: prev.skillPoints + gained.levelsGained,
      };
    });
  }, [updateSave]);

  const handleAdminSetMaxLevel = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    updateSave((prev) => ({
      ...prev,
      level: MAX_LEVEL,
      xp: 0,
    }));
    requestAnimationFrame(() => {
      engineRef.current?.healAndRestoreVitals(saveRef.current);
    });
  }, [updateSave]);

  const handleAdminCompleteAllQuests = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    updateSave((prev) => {
      const questSwordRewards = SWORD_QUESTS.map((q) => q.swordReward).filter(
        (id): id is SwordSkinId => Boolean(id)
      );
      const nextSwordSkins = Array.from(new Set([...prev.unlockedSwordSkins, ...questSwordRewards]));
      return {
        ...prev,
        questProgress: {
          enemiesSlain: Math.max(prev.questProgress.enemiesSlain, 500),
          parries: Math.max(prev.questProgress.parries, 50),
          ripostes: Math.max(prev.questProgress.ripostes, 50),
          bossNoHeal: true,
          bossSpeed: true,
          bossNoHit: true,
        },
        claimedQuests: SWORD_QUESTS.map((q) => q.id),
        unlockedSwordSkins: nextSwordSkins,
      };
    });
  }, [updateSave]);

  const handleAdminDiscoverAllShrines = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playShrineRest();
    updateSave((prev) => ({
      ...prev,
      discoveredShrines: Array.from(new Set([...prev.discoveredShrines, ...SHRINES.map((s) => s.id)])),
      discoveredRooms: Array.from(new Set([...prev.discoveredRooms, ...SHRINES.map((s) => s.roomId)])),
    }));
  }, [updateSave]);

  const handleAdminUnlockMaxBuild = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playLevelUp();
    updateSave((prev) => ({
      ...prev,
      nailLevel: MAX_NAIL_LEVEL,
      charmNotches: MAX_CHARM_NOTCHES,
      unlockedCharms: CHARMS.map((c) => c.id),
      skillNodes: SKILL_NODES.map((n) => n.id),
      skillPoints: Math.max(prev.skillPoints, 10),
      unlockedAbilities: ['double_jump', 'air_dash', 'ground_slam'],
      unlockedSpells: ASH_SPELLS.map((sp) => sp.id),
    }));
  }, [updateSave]);

  const handleAdminToggleGodMode = useCallback(() => {
    soundEngine.playUiTick();
    setAdminState((prev) => {
      const next: OwnerAdminState = { ...prev, godMode: !prev.godMode };
      persistOwnerAdminState(next);
      return next;
    });
  }, []);

  const handleAdminToggleOneHitKill = useCallback(() => {
    soundEngine.playUiTick();
    setAdminState((prev) => {
      const next: OwnerAdminState = { ...prev, oneHitKill: !prev.oneHitKill };
      persistOwnerAdminState(next);
      return next;
    });
  }, []);

  const handleAdminResetHealPlayer = useCallback(() => {
    soundEngine.unlock();
    engineRef.current?.healAndRestoreVitals(saveRef.current);
    if (screen === 'DEFEAT') {
      setDefeatContext(null);
      setScreen('FIGHTING');
    }
  }, [screen]);

  const handleAdminToggleUnlockGatesOnTeleport = useCallback(() => {
    soundEngine.playUiTick();
    setAdminState((prev) => {
      const next: OwnerAdminState = {
        ...prev,
        unlockGatesOnTeleport: !prev.unlockGatesOnTeleport,
      };
      persistOwnerAdminState(next);
      return next;
    });
  }, []);

  const handleAdminTeleportToZone = useCallback(
    (roomId: string) => {
      soundEngine.unlock();
      const target = getRoomById(roomId);
      const shouldUnlockAdjacent = adminState.unlockGatesOnTeleport;

      const prev = saveRef.current;
      const nextDiscoveredRooms = new Set<string>(prev.discoveredRooms);
      nextDiscoveredRooms.add(target.id);
      const nextDiscoveredShrines = new Set(prev.discoveredShrines);
      if (target.shrineId) {
        nextDiscoveredShrines.add(target.shrineId);
      }

      const nextOpenedDoors = new Set<string>(prev.openedDoors ?? []);
      const nextUnlockedKeys = new Set(prev.unlockedKeys);
      const nextOpenedShortcuts = new Set(prev.openedShortcuts);

      if (shouldUnlockAdjacent) {
        for (const ex of target.exits) {
          if (ex.doorId) nextOpenedDoors.add(ex.doorId);
          if (ex.requiresKey) nextUnlockedKeys.add(ex.requiresKey);
          if (ex.shortcutId) nextOpenedShortcuts.add(ex.shortcutId);
          const adj = getRoomById(ex.toRoomId);
          for (const adjEx of adj.exits) {
            if (adjEx.toRoomId === target.id) {
              if (adjEx.doorId) nextOpenedDoors.add(adjEx.doorId);
              if (adjEx.requiresKey) nextUnlockedKeys.add(adjEx.requiresKey);
              if (adjEx.shortcutId) nextOpenedShortcuts.add(adjEx.shortcutId);
            }
          }
        }
        for (const r of WORLD_ROOMS) {
          for (const ex of r.exits) {
            if (ex.toRoomId === target.id) {
              if (ex.doorId) nextOpenedDoors.add(ex.doorId);
              if (ex.requiresKey) nextUnlockedKeys.add(ex.requiresKey);
              if (ex.shortcutId) nextOpenedShortcuts.add(ex.shortcutId);
            }
          }
        }
      }

      const nextSave: SaveData = {
        ...prev,
        startedWorld: true,
        currentRoomId: target.id,
        lastShrineId: target.shrineId ?? prev.lastShrineId,
        discoveredRooms: Array.from(nextDiscoveredRooms),
        discoveredShrines: Array.from(nextDiscoveredShrines),
        openedDoors: Array.from(nextOpenedDoors),
        unlockedKeys: Array.from(nextUnlockedKeys),
        openedShortcuts: Array.from(nextOpenedShortcuts),
      };

      saveRef.current = nextSave;
      setSave(nextSave);
      persistSaveData(nextSave);

      // Clear all active overlays/combat inputs so teleport lands cleanly
      keysRef.current.clear();
      setAdminModalOpen(false);
      setWardrobeOpen(false);
      setLoadoutOpen(false);
      setBossRushModalOpen(false);
      setNgPlusModalOpen(false);
      setLangModalOpen(false);
      setDiffModalMode(null);
      setMapOpenFrom(null);
      setActiveLore(null);
      setActiveNpcId(null);
      setDefeatContext(null);
      setScreen('FIGHTING');

      requestAnimationFrame(() => {
        engineRef.current?.resize();
        engineRef.current?.teleportToZone(nextSave, target.id);
      });
    },
    [adminState.unlockGatesOnTeleport]
  );

  const handleAdminLockMenu = useCallback(() => {
    soundEngine.playUiTick();
    const locked: OwnerAdminState = {
      unlocked: false,
      godMode: false,
      oneHitKill: false,
      unlockGatesOnTeleport: true,
    };
    adminStateRef.current = locked;
    persistOwnerAdminState(locked);
    setAdminState(locked);
    adminModalOpenRef.current = false;
    setAdminModalOpen(false);
    if (
      screen === 'FIGHTING' &&
      !mapOpenFrom &&
      !diffModalMode &&
      !langModalOpen &&
      !wardrobeOpen &&
      !loadoutOpen &&
      !bossRushModalOpen &&
      !ngPlusModalOpen &&
      !passcodeModalOpenRef.current
    ) {
      engineRef.current?.setPaused(false);
    }
  }, [
    screen,
    mapOpenFrom,
    diffModalMode,
    langModalOpen,
    wardrobeOpen,
    loadoutOpen,
    bossRushModalOpen,
    ngPlusModalOpen,
  ]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'FIGHTING' || touchActive) return;
    soundEngine.unlock();
    if (e.button === 2) {
      engineRef.current?.triggerAction('heavy');
    } else if (e.button === 0) {
      engineRef.current?.triggerAction('attack');
    }
  };

  const completionPct = getWorldCompletionPct(save);
  const readyQuestCount = SWORD_QUESTS.filter((q) => isQuestReadyToClaim(save, q)).length;
  const diffCfg = getDifficultyConfig(save.difficulty);
  const diffLoc = getDifficultyText(lang, save.difficulty);
  const hasExistingProgress = save.startedWorld || save.defeatedBosses.length > 0;
  const layoutMode: 'auto' | 'landscape-framed' =
    actualOrientation === 'portrait' ? 'landscape-framed' : 'auto';

  return (
    <div ref={viewportRef} className="viewport-shell" data-layout={layoutMode}>
      <div className="game-stage">
        {/* Persistent Game Canvas (wrapped so forced landscape frames cleanly inside portrait viewport) */}
        <div className="game-canvas-wrap absolute inset-0">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onContextMenu={(e) => e.preventDefault()}
            className={`block h-full w-full ${
              screen === 'TITLE' ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          />
        </div>

        {/* Subtle Owner Watermark (secret 7-tap trigger; zero visual affordances) */}
        <div className="pointer-events-none absolute top-[max(2px,env(safe-area-inset-top))] inset-x-0 z-[45] flex justify-center">
          <button
            type="button"
            dir="ltr"
            onClick={handleWatermarkTap}
            aria-label={OWNER_WATERMARK}
            tabIndex={-1}
            className="pointer-events-auto bg-transparent border-0 px-2.5 py-0.5 text-[10px] leading-none tracking-[0.16em] text-[#cbb68e]/45 hover:text-[#cbb68e]/65 transition-colors cursor-default select-none focus:outline-none"
          >
            {OWNER_WATERMARK}
          </button>
        </div>

      {/* TITLE SCREEN */}
      {screen === 'TITLE' && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto overflow-x-hidden"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <TitleCanvas
            graphicsQuality={save.graphicsQuality ?? 'medium'}
            uiTheme={save.uiTheme}
          />
          <div className="pointer-events-none fixed inset-0 bg-gradient-to-t from-[#080706]/88 via-transparent to-[#080706]/62" />

          <div className="relative pt-[max(14px,calc(env(safe-area-inset-top)+8px))] px-5 sm:px-8 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono-num tracking-wide text-[#ded5c6]/90 min-w-0 truncate drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              {hasExistingProgress ? (
                <>
                  <span style={{ color: diffCfg.badgeColor }}>{diffLoc.name}</span>
                  {save.ngPlusCycle > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#8d8170]">·</span>
                      <span className="text-[#e89552] font-semibold">
                        {formatStr(e.ngPlusCycleLabel, { n: save.ngPlusCycle })}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-[#8d8170]">·</span>
                  <span className="text-[#f5d29c]">{p.levelShort}{save.level}</span>
                  <span aria-hidden="true" className="text-[#8d8170]">·</span>
                  <span>{completionPct}%</span>
                  <span className="hidden sm:inline">· {formatTime(save.playTimeSec)}</span>
                </>
              ) : (
                <span>{formatStr(t.bossesSlain, { done: 0, total: 30 })}</span>
              )}
              <span aria-hidden="true" className="text-[#8d8170]">·</span>
              <span className="text-[#94a3b8]">v{APP_VERSION}</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {(() => {
                const activeTheme = getUiThemeById(save.uiTheme);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiTick();
                      setThemeModalOpen(true);
                    }}
                    aria-label={lang === 'ar' ? 'الثيم' : 'Theme'}
                    className="flex h-9 sm:h-10 px-2.5 sm:px-3 items-center gap-1.5 obsidian-btn-ghost text-xs whitespace-nowrap"
                  >
                    <Palette className="h-3.5 w-3.5 text-[var(--theme-accent-bright)] shrink-0" />
                    <span className="hidden sm:inline">
                      {lang === 'ar' ? `الثيم: ${activeTheme.nameAr}` : activeTheme.nameEn}
                    </span>
                    <span className="inline sm:hidden">{lang === 'ar' ? 'الثيم' : 'Theme'}</span>
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: activeTheme.swatch[1] }}
                    />
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? v.exitFullscreen : v.fullscreen}
                title={isFullscreen ? v.exitFullscreen : v.fullscreen}
                className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center transition-colors ${
                  isFullscreen
                    ? 'border border-[var(--theme-border-strong)] bg-[#231b12]/80 text-[var(--theme-accent-bright)] backdrop-blur-md'
                    : 'obsidian-btn-ghost'
                }`}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setLangModalOpen(true)}
                aria-label={t.language}
                className="flex h-9 sm:h-10 px-2.5 sm:px-3 items-center gap-1.5 obsidian-btn-ghost text-xs whitespace-nowrap"
              >
                <Globe className="h-4 w-4" />
                <span className="hidden sm:inline">{langMeta.nativeName}</span>
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={t.toggleMute}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center obsidian-btn-ghost"
              >
                {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="relative px-4 sm:px-6 pt-2 pb-[max(18px,calc(env(safe-area-inset-bottom)+12px))] flex flex-col items-center text-center animate-panel-enter shrink-0">
            <div className="shehab-title-flame-wrap relative flex flex-col items-center px-4 py-1">
              <div aria-hidden="true" className="shehab-flame-aura" />
              <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-3">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 32"
                  className="h-6 w-5 sm:h-8 sm:w-6 shrink-0 drop-shadow-[0_0_10px_rgba(56,189,248,0.8)]"
                >
                  <path
                    d="M12 2 C15 9 20 14 19 22 C18 27 15 30 12 30 C9 30 6 27 5 22 C4 14 9 9 12 2 Z"
                    fill="#38bdf8"
                    opacity="0.9"
                  />
                  <path
                    d="M12 10 C14 15 16 19 15 24 C14.5 27 13 29 12 29 C11 29 9.5 27 9 24 C8 19 10 15 12 10 Z"
                    fill="#e0f2fe"
                  />
                </svg>
                <div className="flex flex-col items-center leading-none">
                  <h1
                    dir="ltr"
                    className="font-display text-2xl sm:text-5xl font-bold tracking-[0.2em] bg-gradient-to-b from-[#f8fafc] via-[#bae6fd] to-[#64748b] bg-clip-text text-transparent drop-shadow-[0_4px_22px_rgba(56,189,248,0.5)]"
                  >
                    SHEHAB SOULS
                  </h1>
                  <span
                    dir="rtl"
                    className="mt-1 font-display text-base sm:text-2xl font-bold tracking-wide text-[#e0f2fe] drop-shadow-[0_2px_14px_rgba(56,189,248,0.65)]"
                  >
                    شهاب سولز
                  </span>
                </div>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 32"
                  className="h-6 w-5 sm:h-8 sm:w-6 shrink-0 drop-shadow-[0_0_10px_rgba(56,189,248,0.8)]"
                >
                  <path
                    d="M12 2 C15 9 20 14 19 22 C18 27 15 30 12 30 C9 30 6 27 5 22 C4 14 9 9 12 2 Z"
                    fill="#38bdf8"
                    opacity="0.9"
                  />
                  <path
                    d="M12 10 C14 15 16 19 15 24 C14.5 27 13 29 12 29 C11 29 9.5 27 9 24 C8 19 10 15 12 10 Z"
                    fill="#e0f2fe"
                  />
                </svg>
              </div>
              <div
                aria-hidden="true"
                className="shehab-heat-shimmer relative z-10 mt-2 h-[2px] w-44 sm:w-64 rounded-full bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent"
              />
            </div>
            <p className="mt-1.5 max-w-md text-[11px] sm:text-sm text-[#cbd5e1]/90 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {t.tagline}
            </p>

            {/* Streamlined Core Actions (5 actions max on primary title screen) */}
            <div className="mt-5 flex flex-col items-center gap-2.5 w-full max-w-lg">
              <div className="flex items-center gap-2.5 w-full">
                {hasExistingProgress ? (
                  <>
                    <button
                      type="button"
                      onClick={handleContinueWorld}
                      className="flex-1 min-h-[48px] px-6 obsidian-btn-primary font-display text-sm sm:text-base font-semibold tracking-[0.14em] flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Swords className="h-4 w-4 shrink-0" />
                      {w.continueWorld}
                    </button>
                    <button
                      type="button"
                      onClick={handleNewGameClick}
                      className="min-h-[48px] px-5 obsidian-btn-ghost text-sm font-medium whitespace-nowrap shrink-0"
                    >
                      {w.newGame}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleNewGameClick}
                    className="w-full min-h-[48px] px-6 obsidian-btn-primary font-display text-sm sm:text-base font-semibold tracking-[0.14em] flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Swords className="h-4 w-4 shrink-0" />
                    {w.newGame}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 w-full">
                <button
                  type="button"
                  onClick={() => setOnlineModalOpen(true)}
                  className="min-h-[42px] px-3 obsidian-btn-secondary text-xs sm:text-sm font-medium whitespace-nowrap flex items-center justify-center gap-1.5"
                >
                  <Cloud className="h-3.5 w-3.5 text-[#d99b4c] shrink-0" />
                  <span className="truncate">
                    {m.onlineLabel}
                    {roomSnap.room ? ` · ${roomSnap.room.code}` : ''}
                  </span>
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      roomSnap.room?.status === 'connected' || roomSnap.connection === 'online'
                        ? 'bg-emerald-400'
                        : roomSnap.room || roomSnap.connection === 'connecting'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-zinc-500'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setBossRushModalOpen(true)}
                  className="min-h-[42px] px-3 obsidian-btn-secondary text-xs sm:text-sm font-medium whitespace-nowrap flex items-center justify-center gap-1.5"
                >
                  <Swords className="h-3.5 w-3.5 text-[#f5c784] shrink-0" />
                  <span className="truncate">{e.bossRushBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiTick();
                    setMoreMenuOpen(true);
                  }}
                  className="min-h-[42px] px-3 obsidian-btn-secondary text-xs sm:text-sm font-medium whitespace-nowrap flex items-center justify-center gap-1.5 border-[#d99b4c]/55 text-[#f5e1bd]"
                >
                  <MoreHorizontal className="h-4 w-4 text-[#f5c784] shrink-0" />
                  <span className="truncate">{m.moreBtn}</span>
                  {(readyQuestCount > 0 || save.skillPoints > 0) && (
                    <span className="h-2 w-2 rounded-full bg-[#f5b971] shrink-0" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MORE MENU DRAWER / MODAL (scrollable, landscape safe-area padded) */}
      {moreMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 backdrop-blur-sm px-4 py-[max(14px,env(safe-area-inset-top))]"
          onClick={() => setMoreMenuOpen(false)}
        >
          <div
            className="w-full max-w-lg obsidian-panel animate-panel-enter p-5 sm:p-6 flex flex-col gap-4 max-h-[92dvh] overflow-y-auto touch-auto"
            style={{ WebkitOverflowScrolling: 'touch' }}
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <MoreHorizontal className="h-5 w-5 text-[var(--theme-accent-bright)]" />
                <h2 className="font-display text-lg sm:text-xl font-semibold tracking-[0.14em] text-[#f5efe4]">
                  {m.moreTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMoreMenuOpen(false)}
                aria-label={t.close}
                className="flex h-9 w-9 items-center justify-center obsidian-btn-ghost"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="editorial-divider" />

            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#a89a85] text-start">
                {m.customizeGroupLabel}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setWardrobeInitialMode('skins'); setWardrobeOpen(true); }}
                  className="min-h-[44px] px-3.5 obsidian-btn-secondary text-xs sm:text-sm font-medium flex items-center justify-start gap-2.5"
                >
                  <Sparkles className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                  <span className="truncate">{m.customizeSkins}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setWardrobeInitialMode('swords'); setWardrobeOpen(true); }}
                  className="min-h-[44px] px-3.5 obsidian-btn-secondary text-xs sm:text-sm font-medium flex items-center justify-start gap-2.5"
                >
                  <Swords className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                  <span className="truncate">{m.customizeSwords}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setLoadoutOpen(true); }}
                  className="min-h-[44px] px-3.5 obsidian-btn-secondary text-xs sm:text-sm font-medium flex items-center justify-start gap-2.5"
                >
                  <Shield className="h-4 w-4 text-[#7ce2ff] shrink-0" />
                  <span className="truncate">{m.relicsAndSkills}</span>
                  {save.skillPoints > 0 && (
                    <span className="ms-auto px-1.5 py-0.5 text-[10px] font-mono-num bg-[#d99b4c] text-[#140e08] font-bold leading-none">
                      {save.skillPoints}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setHudEditorOpen(true); }}
                  className="min-h-[44px] px-3.5 obsidian-btn-secondary text-xs sm:text-sm font-medium flex items-center justify-start gap-2.5"
                >
                  <Sliders className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                  <span className="truncate">{m.customizeHud}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#a89a85] text-start">
                {m.controlsGroupLabel}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setCodexOpen(true); }}
                  className="min-h-[42px] px-3 obsidian-btn-ghost text-xs sm:text-sm flex items-center justify-start gap-2"
                >
                  <BookOpen className="h-4 w-4 text-[#e8c682] shrink-0" />
                  <span className="truncate">{m.codexBestiary}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setSettingsOpen(true); }}
                  className="min-h-[42px] px-3 obsidian-btn-ghost text-xs sm:text-sm flex items-center justify-start gap-2"
                >
                  <Settings className="h-4 w-4 text-[#c6b9a5] shrink-0" />
                  <span className="truncate">{t.settings}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setThemeModalOpen(true); }}
                  className="min-h-[42px] px-3 obsidian-btn-ghost text-xs sm:text-sm flex items-center justify-start gap-2"
                >
                  <Palette className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                  <span className="truncate">{lang === 'ar' ? 'الثيم' : 'Theme'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleStoryTracker}
                  className="min-h-[42px] px-3 obsidian-btn-ghost text-xs sm:text-sm flex items-center justify-between gap-1.5 col-span-2 sm:col-span-2"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Compass className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                    <span className="truncate">
                      {lang === 'ar' ? 'تتبع مسار القصة' : 'Story Path Tracker'}
                    </span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold border shrink-0 ${
                      save.storyTrackerEnabled !== false
                        ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                        : 'border-[#4a4035] bg-[#120e0a] text-[#9a8c7b]'
                    }`}
                  >
                    {save.storyTrackerEnabled !== false
                      ? lang === 'ar'
                        ? 'مفعّل'
                        : 'ON'
                      : lang === 'ar'
                        ? 'معطّل'
                        : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreMenuOpen(false); setCreditsOpen(true); }}
                  className="min-h-[42px] px-3 obsidian-btn-ghost text-xs sm:text-sm flex items-center justify-start gap-2"
                >
                  <Info className="h-4 w-4 text-[#c6b9a5] shrink-0" />
                  <span className="truncate">{m.creditsTitle}</span>
                </button>
              </div>
            </div>

            {hasExistingProgress && save.defeatedBosses.includes('cinderlord') && (
              <button
                type="button"
                onClick={() => { setMoreMenuOpen(false); setNgPlusModalOpen(true); }}
                className="min-h-[44px] w-full obsidian-btn-secondary text-sm font-medium flex items-center justify-center gap-2 border-[#e89552]/65 text-[#f5d29c]"
              >
                <Flame className="h-4 w-4 text-[#f5b971] shrink-0" />
                <span>{formatStr(e.ngPlusBtn, { n: save.ngPlusCycle + 1 })}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ASHEN SHRINE SANCTUARY */}
      {screen === 'SHRINE' && (
        <div className="fixed inset-0 z-[70]">
          <ShrineView
            save={save}
            lang={lang}
            activeShrineId={activeShrineId}
            isFullscreen={isFullscreen}
            onSetGraphicsQuality={handleSetGraphicsQuality}
            onToggleFullscreen={handleToggleFullscreen}
            onUpgradeStat={handleUpgradeStat}
            onEquipRelic={handleEquipRelic}
            onUnlockPerk={handleUnlockPerk}
            onTogglePerk={handleTogglePerk}
            onToggleCharm={handleToggleCharm}
            onUnlockSkillNode={handleUnlockSkillNode}
            onBuySkillPoint={handleBuySkillPoint}
            onOpenBossRush={() => setBossRushModalOpen(true)}
            onUnlockSkin={handleUnlockSkin}
            onEquipSkin={handleEquipSkin}
            onEquipSwordSkin={handleEquipSwordSkin}
            onEquipTitle={(titleId) => {
              soundEngine.playUiTick();
              updateSave((prev) => ({ ...prev, equippedTitle: titleId }));
              showViewportToast(
                `${lang === 'ar' ? 'تم تجهيز اللقب' : 'Title Equipped'}: ${getTitleName(lang, titleId)}`
              );
            }}
            onEvolveStarter={handleEvolveStarter}
            onEvolveStarterSword={handleEvolveStarterSword}
            onClaimQuest={handleClaimQuest}
            onFastTravel={handleRespawnAtShrine}
            onOpenMap={() => openMap('SHRINE')}
            onOpenDifficulty={() => setDiffModalMode('change')}
            onOpenLanguage={() => setLangModalOpen(true)}
            onToggleTouch={toggleTouchControls}
            onOpenHudEditor={() => setHudEditorOpen(true)}
            onResumeWorld={handleResumeFromShrine}
            onBackTitle={handleQuitToTitle}
          />
        </div>
      )}

      {/* ACTIVE WORLD / COMBAT HUD & TOUCH CONTROLS */}
      {screen === 'FIGHTING' && hud && (
        <>
          <BossHud
            hud={hud}
            lang={lang}
            embers={save.embers}
            muted={save.muted}
            touchActive={touchActive}
            isFullscreen={isFullscreen}
            onToggleMute={toggleMute}
            onToggleTouch={toggleTouchControls}
            onToggleFullscreen={handleToggleFullscreen}
            onOpenMap={() => openMap('FIGHTING')}
            onPause={() => {
              engineRef.current?.setPaused(true);
              setScreen('PAUSED');
            }}
            onInteract={() => engineRef.current?.triggerAction('interact')}
            activeRoomCode={roomSnap.room?.code ?? null}
            activeRoomRole={roomSnap.room?.role ?? null}
            activeRoomConnected={
              roomSnap.room?.status === 'connected' && roomSnap.connection === 'online'
            }
            activeRoomPeerCount={roomSnap.room?.peerCount}
            activeRoomMaxPeers={roomSnap.room?.maxPeers}
            onOpenRoom={handleOpenRoomFromHud}
            onLeaveRoom={() => {
              void roomsService.leaveRoom();
            }}
            onSkipBossIntro={() => engineRef.current?.skipBossIntro()}
            equippedTitleId={save.equippedTitle ?? DEFAULT_TITLE_ID}
            waypointHint={computeWaypointHint(
              hud.roomId,
              save.trackedObjective,
              lang
            )}
            storyGuidance={
              save.storyTrackerEnabled !== false
                ? computeStoryPathGuidance(save, hud.roomId, lang)
                : null
            }
            onClearWaypoint={() =>
              updateSave((prev) => ({ ...prev, trackedObjective: null }))
            }
          />
          {/* Non-Blocking Sealed Gate Clue Card (top-edge, never blocks center of screen) */}
          {lockedGateClue && (
            <div
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              className="pointer-events-auto fixed top-[64px] inset-x-0 z-30 flex justify-center px-3"
            >
              <div className="w-full max-w-md border border-[#d99b4c]/75 bg-[#140f0a]/94 shadow-2xl px-3.5 py-2.5 flex flex-col gap-1.5 backdrop-blur-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Lock className="h-3.5 w-3.5 text-[#f5c784] shrink-0" />
                    <span className="font-display text-xs sm:text-sm font-semibold text-[#f5d29c] truncate">
                      {lang === 'ar' ? lockedGateClue.titleAr : lockedGateClue.titleEn}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLockedGateClue(null)}
                    aria-label={lang === 'ar' ? 'إغلاق' : 'Dismiss'}
                    className="text-[#b8ae9f] hover:text-white shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-[#e6dcd0] leading-snug">
                  {lang === 'ar' ? lockedGateClue.howToUnlockAr : lockedGateClue.howToUnlockEn}
                </p>
                <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                  <span className="text-[10px] text-[#c7baa6] truncate">
                    {lang === 'ar' ? 'الموقع: ' : 'Location: '}
                    {lang === 'ar' ? lockedGateClue.locationAr : lockedGateClue.locationEn}
                  </span>
                  {(() => {
                    const isTrackingThis =
                      save.trackedObjective?.gateKey === lockedGateClue.gateKey;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          updateSave((prev) => ({
                            ...prev,
                            trackedObjective: isTrackingThis
                              ? null
                              : getTrackedObjectiveFromClue(lockedGateClue),
                          }));
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 border text-[10px] font-semibold shrink-0 transition-colors ${
                          isTrackingThis
                            ? 'border-emerald-500/70 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60'
                            : 'border-[#d99b4c]/80 bg-[#2a1d10] text-[#f5d29c] hover:bg-[#3a2815]'
                        }`}
                      >
                        <Target className="h-3 w-3 shrink-0" />
                        <span>
                          {isTrackingThis
                            ? lang === 'ar'
                              ? 'إلغاء التتبع'
                              : 'Stop Tracking'
                            : lang === 'ar'
                              ? 'تتبع الهدف'
                              : 'Track Objective'}
                        </span>
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
          <TouchControls
            visible={
              touchActive &&
              (!hud.deathLifecycle || hud.deathLifecycle === 'alive') &&
              hud.hp > 0 &&
              !mapOpenFrom &&
              !diffModalMode &&
              !langModalOpen &&
              !wardrobeOpen &&
              !loadoutOpen &&
              !bossRushModalOpen &&
              !ngPlusModalOpen &&
              !passcodeModalOpen &&
              !adminModalOpen &&
              !onlineModalOpen &&
              !moreMenuOpen &&
              !hudEditorOpen &&
              !codexOpen &&
              !settingsOpen &&
              !creditsOpen
            }
            lang={lang}
            flasks={hud.flasks}
            maxFlasks={hud.maxFlasks}
            parryAlert={hud.bossParryWindow}
            riposteReady={hud.bossCanRiposte}
            lowStamina={hud.lowStamina}
            dashReady={hud.dashReady}
            focus={hud.focus}
            unlockedAbilities={hud.unlockedAbilities}
            unlockedSpells={hud.unlockedSpells}
            spellCooldowns={hud.spellCooldowns}
            interactPrompt={hud.interactPrompt}
            touchHud={save.touchHud}
            hudOpacity={save.hudOpacity ?? 0.92}
            hudCompact={save.hudCompact ?? false}
            hasTopTracker={Boolean(
              computeWaypointHint(hud.roomId, save.trackedObjective, lang) ||
                (!hud.bossActive &&
                  save.storyTrackerEnabled !== false &&
                  computeStoryPathGuidance(save, hud.roomId, lang))
            )}
            isSprinting={hud.isSprinting}
            isCrawling={hud.isCrawling}
            onMove={(x, y) => engineRef.current?.setInput({ moveX: x, moveY: y })}
            onAction={(a) => {
              if (a === 'jump') {
                engineRef.current?.setInput({ jumpHeld: true });
              }
              engineRef.current?.triggerAction(a);
            }}
            onGuardChange={(held) => engineRef.current?.setInput({ guardHeld: held })}
            onCrawlChange={(held) => engineRef.current?.setInput({ crawlHeld: held })}
            onSprintChange={(held) => engineRef.current?.setInput({ sprintHeld: held })}
            onJumpRelease={() => engineRef.current?.setInput({ jumpHeld: false })}
            isHeadbuttOnly={hud.isHeadbuttOnly}
            isKickGas={hud.isKickGas}
            isBoxing={hud.isBoxing}
            knuckleCounterReady={hud.knuckleCounterReady}
            gasCooldownPct={hud.gasCooldownPct}
          />
        </>
      )}

      {/* Non-Blocking Lore Stele Toast Card (top-edge, never blocks player/boss center) */}
      {activeLore && (screen === 'FIGHTING' || screen === 'LORE') && (() => {
        const loreLoc = getLoreLocalized(lang, activeLore.id, activeLore.title, activeLore.text);
        return (
          <button
            type="button"
            onClick={handleCloseLore}
            className="fixed top-[68px] sm:top-[76px] left-1/2 -translate-x-1/2 z-30 w-[min(92vw,420px)] text-start px-3.5 py-2 rounded border border-[#c99b56]/70 bg-[#14100c]/92 shadow-[0_8px_24px_rgba(0,0,0,0.72)] backdrop-blur-sm transition-opacity hover:border-[#f5c784]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <BookOpen className="h-3.5 w-3.5 text-[#e8c682] shrink-0" />
                <span className="font-display text-xs font-semibold tracking-[0.08em] text-[#f5e3c1] truncate">
                  {loreLoc.title}
                </span>
              </div>
              <span className="text-[9px] font-mono-num text-[#a89c8a] shrink-0">
                {getMenuStrings(lang).loreDismissHint}
              </span>
            </div>
            <p className="text-[11px] text-[#d9d0c1]/95 leading-snug italic mt-1 line-clamp-2">
              {loreLoc.text}
            </p>
          </button>
        );
      })()}

      {/* PAUSE OVERLAY */}
      {screen === 'PAUSED' && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/72 backdrop-blur-sm px-4 py-2"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) resumeFight();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.paused}
            className="w-full max-w-sm obsidian-panel animate-panel-enter p-5 sm:p-6 flex flex-col gap-3.5 text-center max-h-[92dvh] overflow-y-auto overscroll-contain touch-pan-y pause-menu-scroll no-scrollbar"
          >
            <div className="shrink-0">
              <h2 className="font-display text-2xl font-semibold tracking-[0.18em] text-[#f3ece0]">
                {t.paused}
              </h2>
              {hud && (
                <p className="text-xs text-[#a89f91] mt-1 font-mono-num">
                  {getRoomNameByEnglish(lang, hud.roomName)} · {getTierName(lang, hud.regionTier)} · {completionPct}% · v{APP_VERSION}
                </p>
              )}
              <div className="editorial-divider mt-3" />
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={resumeFight}
                className="min-h-[46px] w-full obsidian-btn-primary text-sm font-medium flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Play className="h-4 w-4 shrink-0" />
                <span>{t.resume}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  openMap('PAUSED');
                }}
                className="min-h-[44px] w-full obsidian-btn-secondary text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Compass className="h-4 w-4 shrink-0" />
                <span>{w.worldMap}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setLoadoutOpen(true);
                }}
                className="min-h-[44px] w-full obsidian-btn-secondary text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Sparkles className="h-4 w-4 text-[#7ce2ff] shrink-0" />
                <span>{e.loadoutTab} &amp; {e.skillsTab}</span>
                {save.skillPoints > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num bg-[#d99b4c] text-[#140e08] font-bold leading-none">
                    {save.skillPoints}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setWardrobeOpen(true);
                }}
                className="min-h-[44px] w-full obsidian-btn-secondary text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{p.wardrobe} &amp; {p.quests}</span>
                {readyQuestCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num bg-[#d99b4c] text-[#140e08] font-bold leading-none">
                    {readyQuestCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setBossRushModalOpen(true);
                }}
                className="min-h-[44px] w-full obsidian-btn-secondary text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Swords className="h-4 w-4 text-[#f5c784] shrink-0" />
                <span>{e.bossRushBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setOnlineModalOpen(true);
                }}
                className="min-h-[44px] w-full obsidian-btn-secondary text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Cloud className="h-4 w-4 text-[#d99b4c] shrink-0" />
                <span>
                  {lang === 'ar' ? 'الأونلاين' : 'Online'}
                  {roomSnap.room ? ` · ${roomSnap.room.code}` : ''}
                </span>
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    roomSnap.room?.status === 'connected' || roomSnap.connection === 'online'
                      ? 'bg-emerald-400'
                      : roomSnap.room || roomSnap.connection === 'connecting'
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-zinc-500'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setDiffModalMode('change');
                }}
                className="min-h-[44px] w-full obsidian-btn-ghost text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Shield className="h-4 w-4 shrink-0" style={{ color: diffCfg.badgeColor }} />
                <span>{w.difficulty}: {diffLoc.name}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setHudEditorOpen(true);
                }}
                className="min-h-[42px] w-full obsidian-btn-ghost text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <span>{lang === 'ar' ? 'تخصيص الأزرار وواجهة اللمس' : 'Controls & HUD Layout'}</span>
              </button>
              <div className="flex flex-col gap-1.5 border border-[#c69a52]/18 bg-[#0e0c0a]/70 p-2.5 text-start">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span className="text-[11px] text-[#a89f91]">{t.graphicsQuality}</span>
                  <span className="text-[11px] text-[#d99b4c]">
                    {save.graphicsQuality === 'low'
                      ? t.graphicsLow
                      : save.graphicsQuality === 'high'
                        ? t.graphicsHigh
                        : t.graphicsMedium}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['low', 'medium', 'high'] as GraphicsQualityId[]).map((qual) => {
                    const active = (save.graphicsQuality ?? 'medium') === qual;
                    const label =
                      qual === 'low' ? t.graphicsLow : qual === 'high' ? t.graphicsHigh : t.graphicsMedium;
                    return (
                      <button
                        key={qual}
                        type="button"
                        onClick={() => {
                          soundEngine.unlock();
                          soundEngine.playUiTick();
                          handleSetGraphicsQuality(qual);
                        }}
                        className={`min-h-[34px] px-1.5 text-[11px] border transition-colors flex items-center justify-center cursor-pointer active:scale-[0.96] ${
                          active
                            ? 'border-[#d99b4c]/85 bg-[#2a1f14] text-[#f5d29c]'
                            : 'border-[#3f372e]/70 bg-[#110f0d] text-[#b8ae9f] hover:border-[#6e604f]'
                        }`}
                      >
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  handleToggleFullscreen();
                }}
                className="min-h-[42px] w-full obsidian-btn-ghost text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4 text-[#f5c784] shrink-0" />
                ) : (
                  <Maximize2 className="h-4 w-4 shrink-0" />
                )}
                <span>{isFullscreen ? v.exitFullscreen : v.fullscreen}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  setLangModalOpen(true);
                }}
                className="min-h-[42px] w-full obsidian-btn-ghost text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Globe className="h-4 w-4 shrink-0" />
                <span>{t.language}: {langMeta.nativeName}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  handleRespawnAtShrine(save.lastShrineId);
                }}
                className="min-h-[42px] w-full obsidian-btn-ghost text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96]"
              >
                <Flame className="h-4 w-4 text-[#f5b971] shrink-0" />
                <span>{w.returnLastShrine}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiTick();
                  handleQuitToTitle();
                }}
                className="min-h-[40px] w-full bg-transparent hover:bg-[#1e1a16]/60 text-[#a89f91] hover:text-[#e6dfd4] text-sm border border-transparent hover:border-[#6e604f]/40 transition-colors cursor-pointer active:scale-[0.96]"
              >
                {w.quitToTitle}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT / RESPAWN MODAL */}
      <DefeatModal
        open={screen === 'DEFEAT'}
        lang={lang}
        wasBossFight={Boolean(defeatContext?.wasBossFight)}
        bossId={defeatContext?.bossId ?? hud?.bossId ?? null}
        guiltEmbers={lastGuiltDrop ? lastGuiltDrop.embers : null}
        guiltXp={lastGuiltDrop?.xp ?? null}
        shadeLostOnLastDeath={shadeLostOnLastDeath}
        bossRushActive={Boolean(hud?.bossRushActive)}
        lastShrineId={save.lastShrineId}
        checkpointRoomId={save.checkpointRoomId}
        onRespawnAtShrine={handleRespawnAtShrine}
        onRespawnAtCheckpoint={handleRespawnAtCheckpoint}
        onRetryBossArena={handleRetryBossArena}
        onQuitToTitle={handleQuitToTitle}
      />

      {/* FINAL VICTORY MODAL (2-Column Native Landscape Redesign) */}
      {screen === 'VICTORY' && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/84 backdrop-blur-sm p-3 sm:p-5">
          <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col obsidian-panel animate-panel-enter overflow-hidden">
            <div className="overflow-y-auto touch-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-center">
                {/* Left Column: Ending Summary, Equipped Title, and Stats */}
                <div className="flex flex-col items-center md:items-start text-center md:text-start gap-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--theme-border-strong)] bg-black/50 text-[var(--theme-accent-bright)] shrink-0">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[0.12em] text-[#f5d896] leading-tight">
                        {w.finalVictoryTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#c5b9a6] mt-0.5 leading-snug">
                        {w.finalVictorySub}
                      </p>
                    </div>
                  </div>

                  <div className="editorial-divider w-full" />

                  <div className="grid grid-cols-3 gap-2.5 w-full font-mono-num">
                    <div className="obsidian-card p-2.5 text-center">
                      <p className="text-[10px] text-[#918779]">{w.progress}</p>
                      <p className="text-sm sm:text-base font-semibold text-[#efe8dc] mt-0.5">
                        {completionPct}%
                      </p>
                    </div>
                    <div className="obsidian-card p-2.5 text-center">
                      <p className="text-[10px] text-[#918779]">{w.playTime}</p>
                      <p className="text-sm sm:text-base font-semibold text-[#efe8dc] mt-0.5">
                        {formatTime(save.playTimeSec)}
                      </p>
                    </div>
                    <div className="obsidian-card p-2.5 text-center">
                      <p className="text-[10px] text-[#918779]">{w.difficulty}</p>
                      <p
                        className="text-xs sm:text-sm mt-1 font-semibold truncate"
                        style={{ color: diffCfg.badgeColor }}
                      >
                        {diffLoc.name}
                        {save.difficultyLockedDown ? ' *' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#cbbda7]">
                    <Award className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                    <span>
                      {getTitleName(lang, save.equippedTitle ?? DEFAULT_TITLE_ID)}
                    </span>
                  </div>
                </div>

                {/* Right Column: Primary Action Stack */}
                <div className="flex flex-col gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={handleContinueWorld}
                    className="min-h-[46px] w-full obsidian-btn-primary font-display text-sm font-semibold tracking-[0.12em] flex items-center justify-center gap-2"
                  >
                    <Compass className="h-4 w-4 shrink-0" />
                    {w.continueExploring}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNgPlusModalOpen(true)}
                    className="min-h-[44px] w-full obsidian-btn-secondary font-display text-sm font-semibold tracking-[0.1em] flex items-center justify-center gap-2"
                  >
                    <Flame className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                    {formatStr(e.ngPlusBtn, { n: save.ngPlusCycle + 1 })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBossRushModalOpen(true)}
                    className="min-h-[42px] w-full obsidian-btn-secondary text-sm flex items-center justify-center gap-2"
                  >
                    <Swords className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
                    {e.bossRushBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleQuitToTitle}
                    className="min-h-[42px] w-full obsidian-btn-ghost text-sm"
                  >
                    {w.quitToTitle}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overwrite Confirmation Modal */}
      {confirmOverwrite && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-5">
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto touch-auto obsidian-panel-crimson animate-panel-enter p-5 sm:p-6 flex flex-col gap-4 text-center">
            <h3 className="font-display text-lg font-semibold tracking-wide text-[#f3ece0]">
              {w.confirmNewGame}
            </h3>
            <p className="text-xs text-[#bfb3a0] leading-relaxed">{w.confirmNewGameDesc}</p>
            <div className="flex gap-2.5 justify-end">
              <button
                type="button"
                onClick={() => setConfirmOverwrite(false)}
                className="flex-1 min-h-[42px] text-sm obsidian-btn-ghost"
              >
                {w.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOverwrite(false);
                  setDiffModalMode('new_game');
                }}
                className="flex-1 min-h-[42px] text-sm font-semibold text-[#fbf5ec] bg-[#9e2c22] hover:bg-[#b8362a] border border-[#e07065]/50 transition-colors"
              >
                {w.newGame}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Difficulty Selection Modal */}
      <DifficultyModal
        open={diffModalMode !== null}
        mode={diffModalMode ?? 'new_game'}
        currentDifficulty={save.difficulty}
        startingDifficulty={save.startingDifficulty}
        difficultyLockedDown={save.difficultyLockedDown}
        lang={lang}
        onConfirm={handleConfirmDifficulty}
        onClose={() => setDiffModalMode(null)}
      />

      {/* World Map Modal */}
      <WorldMapModal
        open={mapOpenFrom !== null}
        save={save}
        lang={lang}
        canFastTravel={mapOpenFrom === 'SHRINE'}
        onFastTravel={(shrineId) => handleRespawnAtShrine(shrineId)}
        onClose={closeMap}
      />

      {/* NPC Dialogue, Reforge & Wares Modal */}
      <NpcDialogueModal
        open={screen === 'NPC' && activeNpcId !== null}
        npcId={activeNpcId}
        save={save}
        lang={lang}
        onForgeNail={handleForgeNail}
        onBuyWare={handleBuyWare}
        onClaimNpcQuest={handleClaimNpcQuest}
        onClose={handleCloseNpcModal}
      />

      {/* Charms & Skill Tree Modal */}
      <LoadoutModal
        open={loadoutOpen}
        save={save}
        lang={lang}
        onToggleCharm={handleToggleCharm}
        onUnlockNode={handleUnlockSkillNode}
        onBuySkillPoint={handleBuySkillPoint}
        onClose={() => {
          setLoadoutOpen(false);
          if (
            screen === 'FIGHTING' &&
            !mapOpenFrom &&
            !diffModalMode &&
            !langModalOpen &&
            !wardrobeOpen &&
            !bossRushModalOpen &&
            !ngPlusModalOpen &&
            !passcodeModalOpen &&
            !adminModalOpen
          ) {
            engineRef.current?.setPaused(false);
          }
        }}
      />

      {/* Boss Rush / Pantheon Launcher Modal */}
      <BossRushModal
        open={bossRushModalOpen}
        save={save}
        lang={lang}
        onStartRush={handleStartBossRush}
        onClose={() => setBossRushModalOpen(false)}
      />

      {/* Boss Rush Victory Modal */}
      <BossRushVictoryModal
        open={screen === 'BOSS_RUSH_VICTORY' && rushVictoryInfo !== null}
        elapsedSec={rushVictoryInfo?.elapsedSec ?? 0}
        mode={rushVictoryInfo?.mode ?? 'full'}
        tier={rushVictoryInfo?.tier}
        ashReward={rushVictoryInfo?.ashReward ?? 0}
        xpReward={rushVictoryInfo?.xpReward ?? 0}
        bestSec={save.bossRushBestSec}
        lang={lang}
        onRematch={() =>
          handleStartBossRush(rushVictoryInfo?.mode ?? 'full', rushVictoryInfo?.tier)
        }
        onReturnWorld={() => {
          setRushVictoryInfo(null);
          enterWorld(saveRef.current, saveRef.current.currentRoomId, true);
        }}
      />

      {/* New Game+ Cycle Modal */}
      <NgPlusModal
        open={ngPlusModalOpen}
        nextCycle={save.ngPlusCycle + 1}
        lang={lang}
        onConfirm={handleConfirmNgPlus}
        onClose={() => setNgPlusModalOpen(false)}
      />

      {/* Anytime Wardrobe & Quests Modal */}
      <WardrobeModal
        open={wardrobeOpen}
        initialMode={wardrobeInitialMode}
        save={save}
        lang={lang}
        onUnlockSkin={handleUnlockSkin}
        onEquipSkin={handleEquipSkin}
        onEquipSwordSkin={handleEquipSwordSkin}
        onEquipTitle={(titleId) => {
          soundEngine.playUiTick();
          updateSave((prev) => ({ ...prev, equippedTitle: titleId }));
          showViewportToast(
            `${lang === 'ar' ? 'تم تجهيز اللقب' : 'Title Equipped'}: ${getTitleName(lang, titleId)}`
          );
        }}
        onEvolveStarter={handleEvolveStarter}
        onEvolveStarterSword={handleEvolveStarterSword}
        onClaimQuest={handleClaimQuest}
        onClose={() => {
          setWardrobeOpen(false);
          if (
            screen === 'FIGHTING' &&
            !mapOpenFrom &&
            !diffModalMode &&
            !langModalOpen &&
            !loadoutOpen &&
            !hudEditorOpen &&
            !codexOpen &&
            !settingsOpen &&
            !creditsOpen &&
            !bossRushModalOpen &&
            !ngPlusModalOpen &&
            !passcodeModalOpen &&
            !adminModalOpen
          ) {
            engineRef.current?.setPaused(false);
          }
        }}
      />

      <HudEditorModal
        isOpen={hudEditorOpen}
        lang={lang}
        initialHud={save.touchHud ?? cloneDefaultTouchHud()}
        initialOpacity={save.hudOpacity ?? 0.92}
        initialCompact={save.hudCompact ?? false}
        onSave={(newHud, hudOpacity, hudCompact) =>
          updateSave((prev) => ({ ...prev, touchHud: newHud, hudOpacity, hudCompact }))
        }
        onClose={() => setHudEditorOpen(false)}
      />

      <CodexModal
        isOpen={codexOpen}
        save={save}
        lang={lang}
        onClose={() => setCodexOpen(false)}
      />

      <TitleSettingsModal
        isOpen={settingsOpen}
        lang={lang}
        graphicsQuality={save.graphicsQuality ?? 'medium'}
        muted={save.muted}
        isFullscreen={isFullscreen}
        storyTrackerEnabled={save.storyTrackerEnabled !== false}
        uiTheme={save.uiTheme}
        onSetGraphicsQuality={handleSetGraphicsQuality}
        onToggleMute={toggleMute}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleStoryTracker={handleToggleStoryTracker}
        onOpenThemes={() => setThemeModalOpen(true)}
        onOpenLanguage={() => setLangModalOpen(true)}
        onOpenHudEditor={() => setHudEditorOpen(true)}
        onClose={() => setSettingsOpen(false)}
      />

      <ThemePickerModal
        open={themeModalOpen}
        currentTheme={save.uiTheme}
        lang={lang}
        onSelectTheme={handleSelectTheme}
        onClose={() => setThemeModalOpen(false)}
      />

      <CreditsModal
        isOpen={creditsOpen}
        lang={lang}
        onClose={() => setCreditsOpen(false)}
      />

      {/* Hidden Owner Passcode Modal */}
      <OwnerPasscodeModal
        open={passcodeModalOpen}
        lang={lang}
        onSuccess={handlePasscodeSuccess}
        onClose={handleClosePasscodeModal}
      />

      {/* Unlocked Owner Admin Menu */}
      <OwnerAdminModal
        open={adminModalOpen}
        lang={lang}
        save={save}
        adminState={adminState}
        onUnlockAllSkins={handleAdminUnlockAllSkins}
        onOpenWardrobe={handleAdminOpenWardrobe}
        onGrantMaxResources={handleAdminGrantMaxResources}
        onAddLevel={handleAdminAddLevel}
        onAddXp={handleAdminAddXp}
        onSetMaxLevel={handleAdminSetMaxLevel}
        onCompleteAllQuests={handleAdminCompleteAllQuests}
        onDiscoverAllShrines={handleAdminDiscoverAllShrines}
        onUnlockMaxBuild={handleAdminUnlockMaxBuild}
        onToggleUnlockGatesOnTeleport={handleAdminToggleUnlockGatesOnTeleport}
        onTeleportToZone={handleAdminTeleportToZone}
        onToggleGodMode={handleAdminToggleGodMode}
        onToggleOneHitKill={handleAdminToggleOneHitKill}
        onResetHealPlayer={handleAdminResetHealPlayer}
        onLockAdmin={handleAdminLockMenu}
        onClose={handleCloseAdminModal}
      />



      {/* Fullscreen blocked / viewport toast */}
      {viewportToast && (
        <div className="pointer-events-none fixed bottom-20 inset-x-4 z-[60] flex justify-center">
          <div className="pointer-events-auto flex items-center gap-2 px-4 py-2.5 border border-[#c98b3f]/80 bg-[#17120d]/95 text-xs text-[#f7e2bd] shadow-2xl max-w-md text-center">
            <span>{viewportToast}</span>
            <button
              type="button"
              onClick={() => setViewportToast(null)}
              aria-label={v.dismissHint}
              className="p-0.5 text-[#bfb3a0] hover:text-white shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Global Language Switcher Modal */}
      <LanguageSwitcherModal
        open={langModalOpen}
        currentLang={lang}
        onSelect={handleSelectLanguage}
        onClose={() => setLangModalOpen(false)}
      />

      {/* Room Modal (Create / Join) */}
      <OnlineModal
        open={onlineModalOpen}
        lang={lang}
        playerName={localCoopName}
        playerSkin={save.equippedSkin}
        currentRoomId={hud?.roomId ?? save.currentRoomId}
        onEnterGame={handleEnterGameFromRoom}
        onClose={handleCloseOnlineModal}
      />
      </div>
    </div>
  );
}
