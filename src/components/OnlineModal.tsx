import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  DoorOpen,
  Loader2,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { LanguageCode } from '../game/types';
import { InGameKeyboard } from './InGameKeyboard';
import {
  normalizeRoomCode,
  ROOM_CODE_LENGTH,
  RoomActionResult,
  RoomSnapshot,
  roomsService,
} from '../services/rooms';

interface OnlineModalProps {
  open: boolean;
  lang: LanguageCode;
  playerName?: string;
  playerSkin?: string;
  currentRoomId?: string;
  onEnterGame?: () => void;
  onClose: () => void;
}

interface RoomCopy {
  title: string;
  close: string;
  createRoom: string;
  createHint: string;
  joinTitle: string;
  joinRoom: string;
  codePlaceholder: string;
  roomCode: string;
  copyInvite: string;
  copied: string;
  waitingHost: string;
  connected: string;
  connecting: string;
  reconnecting: string;
  peerJoined: string;
  peerLeft: string;
  localModeBadge: string;
  onlineModeBadge: string;
  inRoom: string;
  youLabel: string;
  hostRole: string;
  guestRole: string;
  enterGame: string;
  leaveRoom: string;
  closeRoom: string;
  confirmLeaveTitle: string;
  confirmCloseTitle: string;
  confirmAction: string;
  cancelAction: string;
  retryConnect: string;
  refresh: string;
  actionsHeading: string;
  rosterHeading: string;
  localWarningNetwork: string;
  roomClosedNotice: string;
  reconnectedNotice: string;
  offlineStoppedNotice: string;
  errInvalidCode: string;
  errOffline: string;
  errNotFound: string;
  errRoomFull: string;
  errTimeout: string;
  errServer: string;
}

const EN_COPY: RoomCopy = {
  title: 'Online Co-op',
  close: 'Close',
  createRoom: 'Create Room',
  createHint: 'Open a shared co-op room with synced boss fights and instant invite codes.',
  joinTitle: 'Join with Room Code',
  joinRoom: 'Join Room',
  codePlaceholder: 'Enter 6-character code',
  roomCode: 'Room Code',
  copyInvite: 'Copy Code',
  copied: 'Copied!',
  waitingHost: 'Waiting for a player to join…',
  connected: 'Connected',
  connecting: 'Connecting…',
  reconnecting: 'Reconnecting…',
  peerJoined: 'Peer joined the room!',
  peerLeft: 'Peer left the room.',
  localModeBadge: 'Offline Room',
  onlineModeBadge: 'Live Co-op',
  inRoom: 'in room',
  youLabel: 'You',
  hostRole: 'Host',
  guestRole: 'Guest',
  enterGame: 'Enter Game',
  leaveRoom: 'Leave Room',
  closeRoom: 'Close Room',
  confirmLeaveTitle: 'Leave this room?',
  confirmCloseTitle: 'Close this room for all players?',
  confirmAction: 'Confirm',
  cancelAction: 'Cancel',
  retryConnect: 'Retry',
  refresh: 'Refresh',
  actionsHeading: 'Room Actions',
  rosterHeading: 'Players',
  localWarningNetwork: 'Server unreachable — code created locally.',
  roomClosedNotice: 'The room was closed by the host.',
  reconnectedNotice: 'Connection restored.',
  offlineStoppedNotice: 'Connection lost. Tap Retry to reconnect.',
  errInvalidCode: 'Enter a valid 6-character room code.',
  errOffline: 'No internet connection.',
  errNotFound: 'Room not found.',
  errRoomFull: 'Room is already full.',
  errTimeout: 'Connection timed out. Please try again.',
  errServer: 'Could not connect to the room server.',
};

const AR_COPY: RoomCopy = {
  title: 'اللعب الجماعي',
  close: 'إغلاق',
  createRoom: 'إنشاء غرفة',
  createHint: 'افتح غرفة تعاونية بمزامنة الزعماء ورمز دعوة فوري لصديقك.',
  joinTitle: 'الانضمام برمز الغرفة',
  joinRoom: 'انضمام لغرفة',
  codePlaceholder: 'أدخل الرمز (6 أحرف/أرقام)',
  roomCode: 'رمز الغرفة',
  copyInvite: 'نسخ الرمز',
  copied: 'تم النسخ',
  waitingHost: 'بانتظار انضمام لاعب آخر…',
  connected: 'متصل',
  connecting: 'جارٍ الاتصال…',
  reconnecting: 'جارٍ إعادة الاتصال…',
  peerJoined: 'انضم صديقك إلى الغرفة',
  peerLeft: 'غادر اللاعب الغرفة',
  localModeBadge: 'غرفة محلية',
  onlineModeBadge: 'تعاون مباشر',
  inRoom: 'في الغرفة',
  youLabel: 'أنت',
  hostRole: 'المضيف',
  guestRole: 'الضيف',
  enterGame: 'الدخول إلى اللعب',
  leaveRoom: 'مغادرة الغرفة',
  closeRoom: 'إغلاق الغرفة',
  confirmLeaveTitle: 'هل تريد مغادرة الغرفة؟',
  confirmCloseTitle: 'هل تريد إغلاق الغرفة وإخراج الضيف؟',
  confirmAction: 'تأكيد',
  cancelAction: 'إلغاء',
  retryConnect: 'إعادة المحاولة',
  refresh: 'تحديث',
  actionsHeading: 'إجراءات الغرفة',
  rosterHeading: 'اللاعبون',
  localWarningNetwork: 'تعذّر الوصول للخادم — أُنشئت الغرفة محلياً.',
  roomClosedNotice: 'أُغلقت الغرفة من قِبل المضيف.',
  reconnectedNotice: 'عاد الاتصال بالغرفة.',
  offlineStoppedNotice: 'انقطع الاتصال. اضغط «إعادة المحاولة» للاتصال مجدداً.',
  errInvalidCode: 'أدخل رمز غرفة صحيحاً مكوّناً من 6 أحرف أو أرقام.',
  errOffline: 'لا يوجد اتصال بالإنترنت.',
  errNotFound: 'لم يتم العثور على الغرفة بهذا الرمز.',
  errRoomFull: 'الغرفة ممتلئة بالفعل.',
  errTimeout: 'انتهت مهلة الاتصال، حاول مرة أخرى.',
  errServer: 'تعذّر الاتصال بخادم الغرف حالياً.',
};

function getErrorText(res: RoomActionResult, c: RoomCopy): string {
  switch (res.errorCode) {
    case 'invalid_code':
      return c.errInvalidCode;
    case 'offline':
      return c.errOffline;
    case 'not_found':
      return c.errNotFound;
    case 'room_full':
      return c.errRoomFull;
    case 'timeout':
      return c.errTimeout;
    default:
      return c.errServer;
  }
}

export function OnlineModal({
  open,
  lang,
  playerName,
  playerSkin,
  currentRoomId,
  onEnterGame,
  onClose,
}: OnlineModalProps) {
  const c = lang === 'ar' ? AR_COPY : EN_COPY;
  const isRtl = lang === 'ar';

  const [snap, setSnap] = useState<RoomSnapshot>(() => roomsService.getSnapshot());
  const [joinCode, setJoinCode] = useState<string>('');
  const [busyAction, setBusyAction] = useState<'create' | 'join' | 'refresh' | 'retry' | null>(null);
  const [confirmExit, setConfirmExit] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  useEffect(() => {
    return roomsService.subscribe(setSnap);
  }, []);

  useEffect(() => {
    if (open) {
      setNotice(null);
      setCopied(false);
      setConfirmExit(false);
      roomsService.clearClosedNotice();
    }
  }, [open]);

  // Safety-net polling alongside SSE so roster & connection stay accurate
  useEffect(() => {
    if (!open || !snap.room || snap.room.mode !== 'online' || snap.connection === 'offline') {
      return;
    }
    const timer = window.setInterval(() => {
      void roomsService.refreshRoom();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [open, snap.room?.code, snap.room?.mode, snap.connection]);

  useEffect(() => {
    if (!open) return;
    if (snap.closedNotice && !snap.room) {
      setNotice({ kind: 'warn', text: c.roomClosedNotice });
      setConfirmExit(false);
      roomsService.clearClosedNotice();
      return;
    }
    if (snap.lastEvent?.kind === 'peer_joined') {
      setNotice({ kind: 'ok', text: c.peerJoined });
    } else if (snap.lastEvent?.kind === 'peer_left') {
      setNotice({ kind: 'warn', text: c.peerLeft });
    } else if (snap.lastEvent?.kind === 'reconnecting') {
      setNotice({ kind: 'warn', text: c.reconnecting });
    } else if (snap.lastEvent?.kind === 'connected') {
      setNotice({ kind: 'ok', text: c.reconnectedNotice });
    }
  }, [open, snap.closedNotice, snap.lastEvent?.seq, snap.lastEvent?.kind, snap.room, c]);

  useEffect(() => {
    if (!open || !snap.room || snap.room.mode !== 'online') return;
    if (snap.connection === 'offline') {
      setNotice({ kind: 'err', text: c.offlineStoppedNotice });
    }
  }, [open, snap.connection, snap.room, c]);

  useEffect(() => {
    if (!open || snap.room) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === 'Backspace') {
        ev.preventDefault();
        setJoinCode((prev) => prev.slice(0, -1));
        if (notice) setNotice(null);
      } else if (ev.key === 'Enter' && joinCode.length === ROOM_CODE_LENGTH && busyAction === null) {
        ev.preventDefault();
        void handleJoinRoom();
      } else if (/^[a-zA-Z0-9]$/.test(ev.key)) {
        ev.preventDefault();
        setJoinCode((prev) => normalizeRoomCode(prev + ev.key));
        if (notice) setNotice(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open || typeof document === 'undefined') return null;

  const activeRoom = snap.room;
  const connText =
    snap.connection === 'connecting'
      ? c.connecting
      : snap.connection === 'reconnecting'
        ? c.reconnecting
        : snap.connection === 'offline'
          ? c.errOffline
          : activeRoom?.mode === 'local'
            ? c.localModeBadge
            : c.onlineModeBadge;

  const handleCreateRoom = async () => {
    setBusyAction('create');
    setNotice(null);
    const res = await roomsService.createRoom({
      name: playerName,
      skin: playerSkin,
      roomId: currentRoomId,
    });
    setBusyAction(null);
    if (res.warningCode === 'network_fallback') {
      setNotice({ kind: 'warn', text: c.localWarningNetwork });
    }
  };

  const handleJoinRoom = async () => {
    setBusyAction('join');
    setNotice(null);
    const res = await roomsService.joinRoom(joinCode, {
      name: playerName,
      skin: playerSkin,
    });
    setBusyAction(null);
    if (!res.ok) {
      setNotice({ kind: 'err', text: getErrorText(res, c) });
      return;
    }
    setJoinCode('');
    if (res.warningCode === 'network_fallback') {
      setNotice({ kind: 'warn', text: c.localWarningNetwork });
    }
  };

  const handleCopyCode = async () => {
    if (!activeRoom) return;
    const ok = await roomsService.copyRoomCode(activeRoom.code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleRefresh = async () => {
    setBusyAction('refresh');
    await roomsService.refreshRoom();
    setBusyAction(null);
  };

  const handleRetry = async () => {
    setBusyAction('retry');
    setNotice(null);
    await roomsService.retryConnection();
    setBusyAction(null);
  };

  const handleConfirmLeave = async () => {
    setConfirmExit(false);
    setNotice(null);
    await roomsService.leaveRoom();
  };

  const statusDotClass =
    snap.connection === 'reconnecting' || snap.connection === 'connecting'
      ? 'bg-amber-400 animate-pulse'
      : activeRoom && (activeRoom.peerCount >= 2 || activeRoom.status === 'connected')
        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
        : snap.connection === 'offline'
          ? 'bg-rose-400'
          : activeRoom?.mode === 'online'
            ? 'bg-amber-400 animate-pulse'
            : 'bg-[#d99b4c]';

  return createPortal(
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md p-1.5 sm:p-3 overflow-hidden"
    >
      <div className="relative w-full max-w-3xl max-h-[97dvh] obsidian-panel animate-panel-enter flex flex-col overflow-hidden">
        {/* Compact Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-[#0c1018]/92 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            {snap.connection === 'online' ? (
              <Wifi className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400 shrink-0" />
            ) : snap.connection === 'reconnecting' || snap.connection === 'connecting' ? (
              <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 animate-spin shrink-0" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" style={{ color: 'var(--theme-accent)' }} />
            )}
            <h2 className="font-display text-sm sm:text-base font-semibold tracking-[0.07em] text-[#f3ece0] truncate">
              {c.title}
            </h2>
            {activeRoom && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[#c69a52]/30 bg-[#1a140f] text-[10px] sm:text-[11px] text-[#e8cf9f] shrink-0">
                <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} />
                <span className="truncate">{connText}</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center obsidian-btn-ghost shrink-0 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: zero-scroll compact layout for lobby+keyboard; scrollable only inside active room */}
        <div
          className={`flex-1 min-h-0 ${
            activeRoom ? 'overflow-y-auto touch-auto p-3 sm:p-4' : 'overflow-hidden p-1.5 sm:p-2.5 flex flex-col justify-between gap-1.5 sm:gap-2'
          }`}
        >
          {activeRoom ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-stretch">
              {/* LEFT COLUMN: Room Code, Copy, Live Status, Roster */}
              <div className="border border-[#c69a52]/30 bg-[#120e0a]/90 p-3 sm:p-4 flex flex-col justify-between gap-2.5">
                <div className="flex flex-col items-center text-center gap-2">
                  <div className="w-full flex items-center justify-between gap-2 text-[11px] text-[#cbbda7]">
                    <span className="uppercase tracking-[0.12em] text-[#a89f91]">
                      {c.roomCode}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#c69a52]/30 bg-[#1a140f] font-mono-num text-[11px] text-[#f5d29c]">
                      <Users className="h-3 w-3 text-[#d99b4c]" />
                      <span dir="ltr">
                        {activeRoom.peerCount}/{activeRoom.maxPeers}
                      </span>
                      <span>{c.inRoom}</span>
                    </span>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2.5 py-1.5 px-2.5 bg-[#0b0907]/85 border border-[#4a3b2a]">
                    <span
                      dir="ltr"
                      className="font-mono-num text-2xl sm:text-3xl font-semibold tracking-[0.22em] text-[#f5d29c] select-all ps-[0.22em]"
                    >
                      {activeRoom.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      aria-label={c.copyInvite}
                      className="min-h-[34px] px-2.5 obsidian-btn-secondary text-[11px] font-medium inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-[#d99b4c]" />
                      )}
                      <span>{copied ? c.copied : c.copyInvite}</span>
                    </button>
                  </div>
                </div>

                {/* Host / Guest Roster */}
                <div className="w-full pt-2 border-t border-[#c69a52]/16 flex flex-col gap-1.5 text-xs">
                  <div className="text-[10px] uppercase tracking-[0.12em] text-[#a89f91] px-0.5">
                    {c.rosterHeading}
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 border border-[#c69a52]/25 bg-[#18130e]/90 text-[#f3ece0]">
                    <span className="flex items-center gap-1.5 truncate font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#f5c784] shrink-0" />
                      <span className="truncate">
                        {playerName || (activeRoom.role === 'host' ? c.hostRole : c.guestRole)} ({c.youLabel})
                      </span>
                    </span>
                    <span className="text-[10px] text-[#d99b4c] shrink-0 ms-2">
                      {activeRoom.role === 'host' ? c.hostRole : c.guestRole}
                    </span>
                  </div>
                  {snap.peers.map((peer) => (
                    <div
                      key={peer.playerId}
                      className="flex items-center justify-between px-2.5 py-1.5 border border-sky-400/30 bg-sky-950/25 text-sky-100"
                    >
                      <span className="flex items-center gap-1.5 truncate font-medium">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span className="truncate">{peer.name}</span>
                      </span>
                      <span className="text-[10px] text-sky-300 shrink-0 ms-2">
                        {peer.role === 'host' ? c.hostRole : c.guestRole}
                      </span>
                    </div>
                  ))}
                  {snap.peers.length === 0 && (
                    <p className="text-[11px] text-[#bfb3a0] flex items-center justify-center gap-1.5 py-1 border border-dashed border-[#4a3e31] bg-[#0f0c09]/70">
                      <Loader2 className="h-3 w-3 text-[#d99b4c] animate-spin shrink-0" />
                      <span>{c.waitingHost}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: Primary CTA, Refresh/Retry, Close/Leave Room */}
              <div className="border border-[#c69a52]/25 bg-[#120e0a]/75 p-3 sm:p-4 flex flex-col justify-between gap-2.5">
                <div className="flex flex-col gap-2.5">
                  <div className="text-[10px] uppercase tracking-[0.12em] text-[#a89f91]">
                    {c.actionsHeading}
                  </div>

                  {onEnterGame && (
                    <button
                      type="button"
                      onClick={onEnterGame}
                      className="w-full min-h-[46px] px-5 obsidian-btn-primary font-display text-sm sm:text-base font-semibold tracking-[0.08em] inline-flex items-center justify-center gap-2"
                    >
                      <Play className="h-4 w-4 fill-current shrink-0" />
                      <span>{c.enterGame}</span>
                    </button>
                  )}

                  {notice && (
                    <div
                      className={`px-3 py-1.5 border text-[11px] text-center leading-snug ${
                        notice.kind === 'err'
                          ? 'border-[#a84a3c]/55 bg-[#24110f]/90 text-[#f2bfb6]'
                          : notice.kind === 'ok'
                            ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                            : 'border-[#c69a52]/40 bg-[#1e160e]/90 text-[#e8cf9f]'
                      }`}
                    >
                      {notice.text}
                    </div>
                  )}
                </div>

                {confirmExit ? (
                  <div className="p-2.5 border border-[#b84237]/65 bg-[#24110f]/92 flex flex-col gap-2">
                    <p className="text-xs font-medium text-[#f5d2cc] text-center">
                      {activeRoom.role === 'host' ? c.confirmCloseTitle : c.confirmLeaveTitle}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleConfirmLeave()}
                        className="flex-1 min-h-[36px] border border-[#d95f52] bg-[#7a231b] hover:bg-[#962c22] text-[#fff1ee] text-xs font-semibold transition-colors"
                      >
                        {c.confirmAction}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmExit(false)}
                        className="flex-1 min-h-[36px] obsidian-btn-secondary text-xs font-medium"
                      >
                        {c.cancelAction}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {activeRoom.mode === 'online' &&
                      (snap.connection === 'reconnecting' || snap.connection === 'offline') && (
                        <button
                          type="button"
                          onClick={() => void handleRetry()}
                          disabled={busyAction !== null}
                          className="w-full min-h-[38px] border border-[#d99b4c]/70 bg-[#2b1e11] hover:bg-[#3a2816] text-[#f5d29c] text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${busyAction === 'retry' ? 'animate-spin' : ''}`}
                          />
                          <span>{c.retryConnect}</span>
                        </button>
                      )}
                    <div className="flex items-center gap-2">
                      {activeRoom.mode === 'online' && snap.connection === 'online' && (
                        <button
                          type="button"
                          onClick={() => void handleRefresh()}
                          disabled={busyAction !== null}
                          className="flex-1 min-h-[38px] obsidian-btn-secondary text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${busyAction === 'refresh' ? 'animate-spin' : ''}`}
                          />
                          <span>{c.refresh}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmExit(true)}
                        className="flex-1 min-h-[38px] border border-[#8a3c34]/70 bg-[#21100e] hover:bg-[#331815] text-[#f2bfb6] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{activeRoom.role === 'host' ? c.closeRoom : c.leaveRoom}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 sm:gap-2 min-h-0 flex-1 justify-between">
              {/* Compact Landscape Top Split: Create Room + 6-Slot Room Code & Join */}
              <div className="grid grid-cols-1 sm:grid-cols-[0.82fr_1.18fr] gap-1.5 sm:gap-2 items-stretch shrink-0">
                {/* LEFT: Create Room */}
                <div className="rounded-lg border border-white/12 bg-[#0a0f18]/75 backdrop-blur-md px-2.5 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5 text-[#f5efe4] font-display text-xs sm:text-sm font-semibold truncate">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--theme-accent)' }} />
                      <span className="truncate">{c.createRoom}</span>
                    </div>
                    <p className="text-[10px] text-[#94a3b8] leading-tight line-clamp-2 hidden sm:block">
                      {c.createHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCreateRoom()}
                    disabled={busyAction !== null}
                    className="shrink-0 h-9 px-3 rounded-md obsidian-btn-primary font-display text-xs font-semibold tracking-[0.04em] inline-flex items-center justify-center gap-1.5 disabled:opacity-55 whitespace-nowrap"
                  >
                    {busyAction === 'create' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>{c.createRoom}</span>
                  </button>
                </div>

                {/* RIGHT: 6-Slot Room Code Display + Join Status */}
                <div className="rounded-lg border border-white/12 bg-[#0a0f18]/75 backdrop-blur-md px-2.5 py-1.5 flex flex-col justify-center gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[#f3ece0] font-display text-[11px] sm:text-xs font-semibold min-w-0">
                      <DoorOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--theme-accent)' }} />
                      <span className="truncate">{c.joinTitle}</span>
                    </div>
                    <span className="font-mono-num text-[10px] text-[#94a3b8] shrink-0">
                      {joinCode.length}/{ROOM_CODE_LENGTH}
                    </span>
                  </div>

                  {/* Hidden-IME visual 6-slot code display */}
                  <div dir="ltr" aria-label={c.codePlaceholder} className="grid grid-cols-6 gap-1 sm:gap-1.5">
                    {Array.from({ length: ROOM_CODE_LENGTH }).map((_, idx) => {
                      const ch = joinCode[idx] ?? '';
                      const active = idx === joinCode.length;
                      return (
                        <div
                          key={idx}
                          style={{
                            borderColor: active
                              ? 'var(--theme-accent)'
                              : ch
                                ? 'var(--theme-border-strong)'
                                : 'var(--theme-border)',
                            background:
                              'linear-gradient(180deg, rgba(8,14,24,0.88), rgba(14,22,38,0.82))',
                            color: 'var(--theme-accent-bright)',
                            boxShadow: active ? '0 0 10px var(--theme-btn-pri-glow)' : 'inset 0 1px 0 rgba(255,255,255,0.08)',
                          }}
                          className="h-8 sm:h-9 rounded-md border flex items-center justify-center font-mono-num text-sm sm:text-base font-bold leading-none select-none"
                        >
                          {ch || (active ? '_' : '')}
                        </div>
                      );
                    })}
                  </div>

                  {notice && (
                    <div
                      className={`px-2 py-0.5 rounded border text-[10px] text-center truncate ${
                        notice.kind === 'err'
                          ? 'border-[#a84a3c]/55 bg-[#24110f]/90 text-[#f2bfb6]'
                          : 'border-[#c69a52]/40 bg-[#1e160e]/90 text-[#e8cf9f]'
                      }`}
                    >
                      {notice.text}
                    </div>
                  )}
                </div>
              </div>

              {/* Liquid Glass In-Game Keyboard (zero scroll, zero clipping, suppresses Android IME) */}
              <InGameKeyboard
                lang={lang}
                value={joinCode}
                maxLength={ROOM_CODE_LENGTH}
                forceUppercase
                sanitize={normalizeRoomCode}
                compact
                onChange={(next) => {
                  setJoinCode(next);
                  if (notice) setNotice(null);
                }}
                onSubmit={() => {
                  if (joinCode.length === ROOM_CODE_LENGTH && busyAction === null) {
                    void handleJoinRoom();
                  }
                }}
                submitLabel={busyAction === 'join' ? '...' : c.joinRoom}
                submitDisabled={busyAction !== null || joinCode.length !== ROOM_CODE_LENGTH}
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
