import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  DoorOpen,
  Loader2,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { LanguageCode } from '../game/types';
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
  refresh: string;
  localWarningNetwork: string;
  roomClosedNotice: string;
  errInvalidCode: string;
  errOffline: string;
  errNotFound: string;
  errRoomFull: string;
  errTimeout: string;
  errServer: string;
}

const EN_COPY: RoomCopy = {
  title: 'Online',
  close: 'Close',
  createRoom: 'Create Room',
  joinRoom: 'Join Room',
  codePlaceholder: 'Enter 6-character code',
  roomCode: 'Room Code',
  copyInvite: 'Copy Invite / Room Code',
  copied: 'Copied!',
  waitingHost: 'Waiting for a player to join…',
  connected: 'Connected',
  connecting: 'Connecting…',
  reconnecting: 'Reconnecting…',
  peerJoined: 'Peer joined!',
  peerLeft: 'Peer left the room.',
  localModeBadge: 'Offline Room',
  onlineModeBadge: 'Live Co-op',
  inRoom: 'in room',
  youLabel: 'You',
  hostRole: 'Host',
  guestRole: 'Guest',
  enterGame: 'Enter Game',
  leaveRoom: 'Leave Room',
  refresh: 'Refresh',
  localWarningNetwork: 'Server unreachable — code created locally.',
  roomClosedNotice: 'The room was closed by the host.',
  errInvalidCode: 'Enter a valid 6-character room code.',
  errOffline: 'No internet connection.',
  errNotFound: 'Room not found.',
  errRoomFull: 'Room is already full.',
  errTimeout: 'Connection timed out. Please try again.',
  errServer: 'Could not connect to the room server.',
};

const AR_COPY: RoomCopy = {
  title: 'الأونلاين',
  close: 'إغلاق',
  createRoom: 'فتح غرفة',
  joinRoom: 'انضمام إلى غرفة',
  codePlaceholder: 'أدخل رمز الغرفة (6 أحرف)',
  roomCode: 'رمز الغرفة',
  copyInvite: 'نسخ رمز الدعوة / الغرفة',
  copied: 'تم النسخ!',
  waitingHost: 'بانتظار انضمام لاعب آخر…',
  connected: 'متصل',
  connecting: 'جارٍ الاتصال…',
  reconnecting: 'جارٍ إعادة الاتصال…',
  peerJoined: 'انضم صديقك إلى الغرفة!',
  peerLeft: 'غادر اللاعب الغرفة.',
  localModeBadge: 'غرفة محلية',
  onlineModeBadge: 'تعاوني مباشر',
  inRoom: 'في الغرفة',
  youLabel: 'أنت',
  hostRole: 'مضيف',
  guestRole: 'ضيف',
  enterGame: 'الدخول إلى اللعب',
  leaveRoom: 'مغادرة الغرفة',
  refresh: 'تحديث',
  localWarningNetwork: 'تعذّر الوصول للخادم — تم إنشاء الرمز محلياً.',
  roomClosedNotice: 'تم إغلاق الغرفة من قِبل المضيف.',
  errInvalidCode: 'أدخل رمز غرفة صحيحاً مكوّناً من 6 أحرف أو أرقام.',
  errOffline: 'لا يوجد اتصال بالإنترنت.',
  errNotFound: 'لم يتم العثور على الغرفة.',
  errRoomFull: 'الغرفة ممتلئة بالفعل.',
  errTimeout: 'انتهت مهلة الاتصال. حاول مرة أخرى.',
  errServer: 'تعذّر الاتصال بخادم الغرف.',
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
  const [busyAction, setBusyAction] = useState<'create' | 'join' | 'refresh' | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  useEffect(() => {
    return roomsService.subscribe(setSnap);
  }, []);

  useEffect(() => {
    if (open) {
      setNotice(null);
      setCopied(false);
      roomsService.clearClosedNotice();
    }
  }, [open]);

  // Safety-net polling alongside SSE so roster & connection stay accurate
  useEffect(() => {
    if (!open || !snap.room || snap.room.mode !== 'online') {
      return;
    }
    const timer = window.setInterval(() => {
      void roomsService.refreshRoom();
    }, 5500);
    return () => window.clearInterval(timer);
  }, [open, snap.room?.code, snap.room?.mode]);

  useEffect(() => {
    if (!open) return;
    if (snap.closedNotice && !snap.room) {
      setNotice({ kind: 'warn', text: c.roomClosedNotice });
      roomsService.clearClosedNotice();
      return;
    }
    if (snap.lastEvent?.kind === 'peer_joined') {
      setNotice({ kind: 'ok', text: c.peerJoined });
    } else if (snap.lastEvent?.kind === 'peer_left') {
      setNotice({ kind: 'warn', text: c.peerLeft });
    } else if (snap.lastEvent?.kind === 'reconnecting') {
      setNotice({ kind: 'warn', text: c.reconnecting });
    }
  }, [open, snap.closedNotice, snap.lastEvent?.seq, snap.lastEvent?.kind, snap.room, c]);

  if (!open) return null;

  const activeRoom = snap.room;
  const connText =
    snap.connection === 'connecting'
      ? c.connecting
      : snap.connection === 'reconnecting'
        ? c.reconnecting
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

  const handleLeave = async () => {
    setNotice(null);
    await roomsService.leaveRoom();
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-md obsidian-panel animate-panel-enter flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#120f0c]/95 border-b border-[#c69a52]/25">
          <div className="flex items-center gap-2.5 min-w-0">
            {snap.connection === 'online' ? (
              <Wifi className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : snap.connection === 'reconnecting' || snap.connection === 'connecting' ? (
              <Loader2 className="h-4 w-4 text-amber-400 animate-spin shrink-0" />
            ) : (
              <WifiOff className="h-4 w-4 text-[#d99b4c] shrink-0" />
            )}
            <h2 className="font-display text-xl font-semibold tracking-[0.14em] text-[#f3ece0] truncate">
              {c.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="flex h-8 w-8 items-center justify-center obsidian-btn-ghost shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {activeRoom ? (
            <div className="flex flex-col gap-3.5">
              <div className="border border-[#c69a52]/35 bg-[#120e0a]/90 p-5 flex flex-col items-center text-center gap-3">
                <div className="flex items-center justify-center flex-wrap gap-2 text-xs text-[#cbbda7]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        snap.connection === 'reconnecting'
                          ? 'bg-amber-400 animate-pulse'
                          : activeRoom.peerCount >= 2 || activeRoom.status === 'connected'
                            ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                            : activeRoom.mode === 'online'
                              ? 'bg-amber-400 animate-pulse'
                              : 'bg-[#d99b4c]'
                      }`}
                    />
                    <span>{connText}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#c69a52]/30 bg-[#1a140f] font-mono-num text-[11px] text-[#f5d29c]">
                    <Users className="h-3 w-3 text-[#d99b4c]" />
                    <span>
                      {activeRoom.peerCount}/{activeRoom.maxPeers} {c.inRoom}
                    </span>
                  </span>
                </div>

                <span className="text-[11px] uppercase tracking-[0.16em] text-[#a89f91]">
                  {c.roomCode}
                </span>

                <div className="font-mono-num text-3xl sm:text-4xl font-semibold tracking-[0.28em] text-[#f5d29c] select-all ps-[0.28em]">
                  {activeRoom.code}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="min-h-[40px] px-5 obsidian-btn-secondary text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#d99b4c]" />
                  )}
                  <span>{copied ? c.copied : c.copyInvite}</span>
                </button>

                {/* Live Roster */}
                <div className="w-full pt-2 border-t border-[#c69a52]/16 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between px-2.5 py-1.5 border border-[#c69a52]/20 bg-[#18130e]/85 text-[#f3ece0]">
                    <span className="truncate font-medium">
                      {playerName || (activeRoom.role === 'host' ? c.hostRole : c.guestRole)} ({c.youLabel})
                    </span>
                    <span className="text-[10px] text-[#d99b4c] shrink-0">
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
                      <span className="text-[10px] text-sky-300 shrink-0">
                        {peer.role === 'host' ? c.hostRole : c.guestRole}
                      </span>
                    </div>
                  ))}
                  {snap.peers.length === 0 && (
                    <p className="text-[11px] text-[#bfb3a0] flex items-center justify-center gap-1.5 py-1">
                      <Loader2 className="h-3 w-3 text-[#d99b4c] animate-spin shrink-0" />
                      <span>{c.waitingHost}</span>
                    </p>
                  )}
                </div>
              </div>

              {notice && (
                <div
                  className={`px-3 py-2 border text-xs text-center ${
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

              {onEnterGame && (
                <button
                  type="button"
                  onClick={onEnterGame}
                  className="w-full min-h-[52px] px-6 obsidian-btn-primary font-display text-base font-semibold tracking-[0.12em] inline-flex items-center justify-center gap-2.5"
                >
                  <Play className="h-4 w-4 fill-current shrink-0" />
                  <span>{c.enterGame}</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                {activeRoom.mode === 'online' && (
                  <button
                    type="button"
                    onClick={() => void handleRefresh()}
                    disabled={busyAction !== null}
                    className="flex-1 min-h-[44px] obsidian-btn-secondary text-xs sm:text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${busyAction === 'refresh' ? 'animate-spin' : ''}`}
                    />
                    <span>{c.refresh}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleLeave()}
                  className="flex-1 min-h-[44px] obsidian-btn-ghost text-xs sm:text-sm inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{c.leaveRoom}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <button
                type="button"
                onClick={() => void handleCreateRoom()}
                disabled={busyAction !== null}
                className="w-full min-h-[54px] px-6 obsidian-btn-primary font-display text-base font-semibold tracking-[0.1em] flex items-center justify-center gap-2.5 disabled:opacity-55"
              >
                {busyAction === 'create' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-5 w-5" />
                )}
                <span>{c.createRoom}</span>
              </button>

              <div className="editorial-divider" />

              <div className="flex flex-col gap-2.5">
                <input
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={ROOM_CODE_LENGTH}
                  value={joinCode}
                  onChange={(ev) => {
                    setJoinCode(normalizeRoomCode(ev.target.value));
                    if (notice) setNotice(null);
                  }}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' && joinCode.length === ROOM_CODE_LENGTH) {
                      void handleJoinRoom();
                    }
                  }}
                  placeholder={c.codePlaceholder}
                  className="w-full h-12 px-4 bg-[#0b0907] border border-[#5a4a36] text-center font-mono-num text-lg tracking-[0.22em] text-[#f5d29c] placeholder:text-[#7f7363] placeholder:text-xs placeholder:tracking-normal focus:outline-none focus:border-[#d99b4c]"
                />
                <button
                  type="button"
                  onClick={() => void handleJoinRoom()}
                  disabled={busyAction !== null || joinCode.length !== ROOM_CODE_LENGTH}
                  className="w-full min-h-[48px] px-6 obsidian-btn-secondary font-display text-sm sm:text-base font-semibold tracking-[0.08em] flex items-center justify-center gap-2 disabled:opacity-45"
                >
                  {busyAction === 'join' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <DoorOpen className="h-4 w-4 text-[#d99b4c]" />
                  )}
                  <span>{c.joinRoom}</span>
                </button>
              </div>

              {notice && (
                <div
                  className={`px-3 py-2 border text-xs text-center ${
                    notice.kind === 'err'
                      ? 'border-[#a84a3c]/55 bg-[#24110f]/90 text-[#f2bfb6]'
                      : 'border-[#c69a52]/40 bg-[#1e160e]/90 text-[#e8cf9f]'
                  }`}
                >
                  {notice.text}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
