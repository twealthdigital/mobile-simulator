import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Check, Lock, Phone, PhoneOff, RotateCw, ScanFace, X } from 'lucide-react';
import type {
  FaceIdStatus,
  IncomingCallState,
  IslandMode,
  SimulatorNotification,
} from '../core/simulatorTypes';

interface PunchHoleIslandProps {
  punchHoleSize: number;
  mode: IslandMode;
  currentSiteHost: string;
  faceIdStatus: FaceIdStatus;
  notification: SimulatorNotification | null;
  callState: IncomingCallState;
  onToggleSiteInfo: () => void;
  onReloadSite: () => void;
  onDismissNotification: () => void;
  onAcceptCall: () => void;
  onEndCall: () => void;
  onRetryFaceId: () => void;
}

/**
 * Samsung's take on the island: the centred punch-hole camera that grows into a
 * compact bubble (never a long horizontal bar) for live activities.
 */
export const PunchHoleIsland: React.FC<PunchHoleIslandProps> = ({
  punchHoleSize,
  mode,
  currentSiteHost,
  faceIdStatus,
  notification,
  callState,
  onToggleSiteInfo,
  onReloadSite,
  onDismissNotification,
  onAcceptCall,
  onEndCall,
  onRetryFaceId,
}) => {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!callState.active || callState.status !== 'connected') {
      setSecs(0);
      return;
    }
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [callState.active, callState.status]);
  const timer = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  const size =
    mode === 'faceId'
      ? 'w-[52px] h-[52px]'
      : mode === 'loading'
      ? 'w-[56px] h-[26px]'
      : mode === 'notification'
      ? 'w-[176px] h-[34px]'
      : mode === 'call'
      ? callState.status === 'ringing'
        ? 'w-[168px] h-[38px]'
        : 'w-[116px] h-[34px]'
      : mode === 'siteInfo'
      ? 'w-[176px] h-[34px]'
      : '';

  const tappable = mode === 'idle' || mode === 'siteInfo' || mode === 'loading';

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[9px] z-50 flex justify-center"
      data-testid="punch-hole-island"
      data-island-mode={mode}
    >
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }}
        style={
          mode === 'idle' || mode === 'keyboard' || mode === 'volume'
            ? { width: punchHoleSize, height: punchHoleSize }
            : undefined
        }
        onClick={() => {
          if (tappable) onToggleSiteInfo();
          else if (mode === 'notification') onDismissNotification();
          else if (mode === 'faceId' && faceIdStatus === 'failed') onRetryFaceId();
        }}
        className={`pointer-events-auto relative overflow-hidden rounded-full bg-black text-white shadow-[0_6px_18px_rgba(0,0,0,0.6),0_0_0_0.5px_rgba(255,255,255,0.12)] ${size}`}
      >
        <AnimatePresence mode="wait">
          {mode === 'idle' || mode === 'keyboard' || mode === 'volume' ? (
            <motion.div
              key="hole"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <div
                className="rounded-full bg-[#10131c] ring-1 ring-sky-300/20 flex items-center justify-center"
                style={{ width: punchHoleSize * 0.54, height: punchHoleSize * 0.54 }}
              >
                <div
                  className="rounded-full bg-indigo-400/40"
                  style={{ width: punchHoleSize * 0.19, height: punchHoleSize * 0.19 }}
                />
              </div>
            </motion.div>
          ) : mode === 'loading' ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5 text-sky-300 animate-spin" />
              <div className="w-[7px] h-[7px] rounded-full bg-[#10131c] ring-1 ring-sky-300/20" />
            </motion.div>
          ) : mode === 'siteInfo' ? (
            <motion.div
              key="site"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center gap-1.5 pl-3 pr-1.5 text-[11px] font-medium"
            >
              <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{currentSiteHost || 'Home'}</span>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onReloadSite();
                  onToggleSiteInfo();
                }}
                aria-label="Reload from Punch Hole"
                className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ) : mode === 'notification' ? (
            <motion.div
              key="notif"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center gap-2 px-2.5 text-[11px]"
            >
              <span className="w-[22px] h-[22px] rounded-full bg-sky-500/90 flex items-center justify-center shrink-0">
                <Bell className="w-3 h-3 text-white" />
              </span>
              <span className="truncate font-medium">{notification?.title ?? 'Notification'}</span>
            </motion.div>
          ) : mode === 'call' ? (
            <motion.div
              key="call"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-between px-1.5 text-[11px]"
            >
              {callState.status === 'ringing' ? (
                <>
                  <button
                    type="button"
                    aria-label="Decline call"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEndCall();
                    }}
                    className="w-[28px] h-[28px] rounded-full bg-rose-500 flex items-center justify-center"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                  </button>
                  <span className="truncate px-1.5 font-medium">{callState.callerName}</span>
                  <button
                    type="button"
                    aria-label="Accept call"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAcceptCall();
                    }}
                    className="w-[28px] h-[28px] rounded-full bg-emerald-500 flex items-center justify-center"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <span className="w-[24px] h-[24px] rounded-full bg-emerald-500 flex items-center justify-center">
                    <Phone className="w-3 h-3" />
                  </span>
                  <span className="font-mono-tabular font-medium">{timer}</span>
                  <button
                    type="button"
                    aria-label="End call"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEndCall();
                    }}
                    className="w-[24px] h-[24px] rounded-full bg-rose-500 flex items-center justify-center"
                  >
                    <PhoneOff className="w-3 h-3" />
                  </button>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="bio"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center"
            >
              {faceIdStatus === 'success' ? (
                <Check className="w-6 h-6 text-emerald-400" />
              ) : faceIdStatus === 'failed' ? (
                <X className="w-6 h-6 text-rose-400" />
              ) : (
                <motion.div
                  animate={{ opacity: [0.45, 1, 0.45], scale: [0.94, 1.04, 0.94] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                >
                  <ScanFace className="w-6 h-6 text-white" />
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
