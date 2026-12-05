import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BellOff,
  Check,
  Globe,
  Keyboard,
  Lock,
  Phone,
  PhoneOff,
  RotateCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  FaceIdStatus,
  IncomingCallState,
  IslandMode,
  Orientation,
  SimulatorNotification,
} from '../core/simulatorTypes';

interface DynamicIslandProps {
  mode: IslandMode;
  orientation: Orientation;
  isLoadingPage: boolean;
  loadingHost: string;
  currentSiteUrl: string;
  currentSiteHost: string;
  faceIdStatus: FaceIdStatus;
  isMuted: boolean;
  notification: SimulatorNotification | null;
  callState: IncomingCallState;
  focusedInputLabel: string;
  onToggleSiteInfo: () => void;
  onReloadSite: () => void;
  onDismissNotification: () => void;
  onAcceptCall: () => void;
  onEndCall: () => void;
  onRetryFaceId: () => void;
  onCloseFaceId: () => void;
}

function FaceIdGlyph({
  status,
  onInteract,
}: {
  status: FaceIdStatus;
  onInteract?: () => void;
}) {
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [showSmilePhase, setShowSmilePhase] = useState(false);

  useEffect(() => {
    if (status === 'success') {
      setShowSmilePhase(true);
      const t = window.setTimeout(() => setShowSmilePhase(false), 620);
      return () => window.clearTimeout(t);
    }
    setShowSmilePhase(false);
  }, [status]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 3.5;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 3.5;
    setGaze({ x: nx, y: ny });
  };

  return (
    <button
      type="button"
      onClick={onInteract}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setGaze({ x: 0, y: 0 })}
      aria-label="Interactive Face ID"
      className="relative w-14 h-14 flex items-center justify-center rounded-2xl focus:outline-none cursor-pointer"
    >
      <motion.svg
        viewBox="0 0 48 48"
        className="w-13 h-13"
        animate={
          status === 'failed'
            ? { x: [0, -4, 4, -3, 3, 0] }
            : { x: gaze.x * 0.4, y: gaze.y * 0.4 }
        }
        transition={{ duration: status === 'failed' ? 0.36 : 0.15 }}
        aria-hidden="true"
      >
        {/* Outer Face ID Corner Brackets */}
        <path
          d="M14 6H9a3 3 0 0 0-3 3v5M34 6h5a3 3 0 0 1 3 3v5M14 42H9a3 3 0 0 1-3-3v-5M34 42h5a3 3 0 0 0 3-3v-5"
          fill="none"
          stroke={
            status === 'success'
              ? '#34d399'
              : status === 'failed'
              ? '#f87171'
              : '#f4f4f5'
          }
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {(status === 'scanning' || showSmilePhase || status === 'failed') && (
          <g
            transform={`translate(${gaze.x * 0.8}, ${gaze.y * 0.8})`}
            stroke={
              status === 'success'
                ? '#34d399'
                : status === 'failed'
                ? '#f87171'
                : '#f4f4f5'
            }
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          >
            {/* Left Blinking Eye */}
            <motion.line
              x1="18"
              y1="17.5"
              x2="18"
              y2="21.5"
              style={{ transformOrigin: '18px 19.5px' }}
              animate={
                status === 'scanning'
                  ? { scaleY: [1, 1, 0.12, 1, 1, 0.12, 1] }
                  : status === 'success'
                  ? { scaleY: [1, 0.15, 1] }
                  : { scaleY: 1 }
              }
              transition={
                status === 'scanning'
                  ? { duration: 1.5, repeat: Infinity, times: [0, 0.35, 0.42, 0.5, 0.78, 0.84, 0.92] }
                  : { duration: 0.35 }
              }
            />
            {/* Right Blinking Eye */}
            <motion.line
              x1="30"
              y1="17.5"
              x2="30"
              y2="21.5"
              style={{ transformOrigin: '30px 19.5px' }}
              animate={
                status === 'scanning'
                  ? { scaleY: [1, 1, 0.12, 1, 1, 0.12, 1] }
                  : status === 'success'
                  ? { scaleY: [1, 0.15, 1] }
                  : { scaleY: 1 }
              }
              transition={
                status === 'scanning'
                  ? { duration: 1.5, repeat: Infinity, times: [0, 0.35, 0.42, 0.5, 0.78, 0.84, 0.92] }
                  : { duration: 0.35 }
              }
            />
            {/* Nose */}
            <path d="M24 18v7c0 1.2-.8 2-2 2h-1" />
            {/* Expressive Smile / Frown */}
            {status === 'failed' ? (
              <path d="M18.5 33.5c1.6-1.8 3.6-2.5 5.5-2.5s3.9.7 5.5 2.5" />
            ) : status === 'success' ? (
              <motion.path
                d="M16.5 30.5c2 2.8 4.6 4.1 7.5 4.1s5.5-1.3 7.5-4.1"
                initial={{ pathLength: 0.4 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.28 }}
              />
            ) : (
              <motion.path
                d="M18 31c1.7 1.8 3.8 2.7 6 2.7s4.3-.9 6-2.7"
                animate={{ d: ['M18 31c1.7 1.8 3.8 2.7 6 2.7s4.3-.9 6-2.7', 'M17.5 30.8c1.9 2.2 4.1 3.2 6.5 3.2s4.6-1 6.5-3.2', 'M18 31c1.7 1.8 3.8 2.7 6 2.7s4.3-.9 6-2.7'] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
            )}
          </g>
        )}
      </motion.svg>

      {status === 'scanning' && (
        <div className="absolute inset-2 overflow-hidden rounded-lg pointer-events-none">
          <div className="w-full h-1/2 bg-gradient-to-b from-transparent via-sky-400/50 to-transparent animate-faceid-sweep" />
        </div>
      )}

      {status === 'success' && !showSmilePhase && (
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center text-emerald-400"
        >
          <Check className="w-6 h-6 stroke-[2.6]" />
        </motion.div>
      )}
    </button>
  );
}

export const DynamicIsland: React.FC<DynamicIslandProps> = ({
  mode,
  orientation,
  loadingHost,
  currentSiteUrl,
  currentSiteHost,
  faceIdStatus,
  isMuted,
  notification,
  callState,
  focusedInputLabel,
  onToggleSiteInfo,
  onReloadSite,
  onDismissNotification,
  onAcceptCall,
  onEndCall,
  onRetryFaceId,
  onCloseFaceId,
}) => {
  const [callSeconds, setCallSeconds] = useState(0);

  useEffect(() => {
    if (!callState.active || callState.status !== 'connected') {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState.active, callState.status]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const isExpandedCard =
    mode === 'faceId' || mode === 'notification' || mode === 'call' || mode === 'siteInfo';

  const maxCardWidth = orientation === 'landscape' ? 'w-[344px]' : 'w-[340px]';
  const isTapExpandable =
    mode === 'idle' || mode === 'loading' || mode === 'keyboard' || mode === 'siteInfo';

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-2.5 z-50 flex flex-col items-center px-3"
      data-testid="dynamic-island-container"
      data-island-mode={mode}
    >
      <motion.div
        layout
        role={isTapExpandable ? 'button' : undefined}
        tabIndex={isTapExpandable ? 0 : undefined}
        aria-label={isTapExpandable ? 'Dynamic Island' : undefined}
        onClick={() => {
          if (isTapExpandable) {
            onToggleSiteInfo();
          }
        }}
        onKeyDown={(e) => {
          if (isTapExpandable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onToggleSiteInfo();
          }
        }}
        transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.82 }}
        className={`pointer-events-auto relative overflow-hidden bg-black text-white shadow-[0_14px_38px_rgba(0,0,0,0.72),0_0_0_0.5px_rgba(255,255,255,0.14)] ${
          isTapExpandable ? 'cursor-pointer' : ''
        } ${
          mode === 'faceId'
            ? 'w-[178px] rounded-[34px] p-4'
            : isExpandedCard
            ? `${maxCardWidth} rounded-[28px] px-4 py-3`
            : mode === 'loading'
            ? 'w-[214px] h-[34px] rounded-full px-3.5'
            : mode === 'keyboard'
            ? 'w-[196px] h-[34px] rounded-full px-3.5'
            : mode === 'volume'
            ? 'w-[176px] h-[34px] rounded-full px-3.5'
            : 'w-[116px] h-[32px] rounded-full'
        }`}
      >
        <AnimatePresence mode="wait">
          {mode === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="w-full h-full flex items-center justify-between px-3"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-[#11131a] ring-1 ring-white/10 flex items-center justify-center">
                <div className="w-1 h-1 rounded-full bg-indigo-950/90" />
              </div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#0d111a] ring-1 ring-sky-400/20 flex items-center justify-center">
                <div className="w-1 h-1 rounded-full bg-sky-500/40" />
              </div>
            </motion.div>
          )}

          {mode === 'loading' && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.14 }}
              className="w-full h-full flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate text-zinc-200 font-medium">
                  {loadingHost || 'Loading'}
                </span>
              </div>
              <div className="w-4 h-4 rounded-full border-2 border-sky-400/25 border-t-sky-400 animate-spin shrink-0" />
            </motion.div>
          )}

          {mode === 'siteInfo' && (
            <motion.div
              key="siteInfo"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500/25 to-emerald-500/20 border border-white/15 flex items-center justify-center shrink-0">
                  {currentSiteUrl.startsWith('https://') || currentSiteUrl.startsWith('sim://') ? (
                    <Lock className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Globe className="w-4 h-4 text-sky-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-zinc-400">
                    {currentSiteUrl.startsWith('https://')
                      ? 'Encrypted Connection'
                      : currentSiteUrl.startsWith('sim://')
                      ? 'Mobile Browser Active'
                      : 'Local Development Server'}
                  </p>
                  <p className="text-[13px] font-semibold text-white truncate">
                    {currentSiteHost || 'Search on mobile'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onReloadSite();
                  onToggleSiteInfo();
                }}
                aria-label="Reload from Dynamic Island"
                className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/20 text-zinc-100 flex items-center justify-center transition-colors shrink-0"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}

          {mode === 'keyboard' && (
            <motion.div
              key="keyboard"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.16 }}
              className="w-full h-full flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Keyboard className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                <span className="truncate text-zinc-200 font-medium">
                  {focusedInputLabel || 'Input Active'}
                </span>
              </div>
              <span className="text-[10px] font-medium text-sky-400 shrink-0">iOS Keys</span>
            </motion.div>
          )}

          {mode === 'volume' && (
            <motion.div
              key="volume"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.16 }}
              className="w-full h-full flex items-center justify-between gap-2 text-xs"
            >
              {isMuted ? (
                <>
                  <BellOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="text-rose-300 font-medium">Silent Mode</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5 text-zinc-200 shrink-0" />
                  <span className="text-zinc-200 font-medium">Ring Active</span>
                </>
              )}
            </motion.div>
          )}

          {mode === 'faceId' && (
            <motion.div
              key={`faceid-${faceIdStatus}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col items-center text-center gap-1.5"
            >
              <FaceIdGlyph
                status={faceIdStatus}
                onInteract={faceIdStatus === 'failed' ? onRetryFaceId : undefined}
              />
              <div className="text-xs font-medium tracking-tight text-zinc-100">
                {faceIdStatus === 'scanning' && 'Face ID'}
                {faceIdStatus === 'success' && 'Unlocked'}
                {faceIdStatus === 'failed' && 'Tap Face to Retry'}
              </div>
              {faceIdStatus === 'failed' && (
                <button
                  type="button"
                  onClick={onCloseFaceId}
                  className="text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors pt-0.5"
                >
                  Dismiss
                </button>
              )}
            </motion.div>
          )}

          {mode === 'notification' && notification && (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              onClick={onDismissNotification}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onDismissNotification();
                }
              }}
              className="flex items-start gap-3 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500/30 to-indigo-500/20 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                {notification.category === 'security' ? (
                  <Lock className="w-4 h-4 text-emerald-400" />
                ) : notification.category === 'build' ? (
                  <Sparkles className="w-4 h-4 text-sky-300" />
                ) : notification.category === 'system' ? (
                  <ShieldAlert className="w-4 h-4 text-amber-300" />
                ) : (
                  <Bell className="w-4 h-4 text-sky-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-zinc-400 truncate">
                    {notification.app}
                  </span>
                  <span className="text-[10px] text-zinc-500 shrink-0">
                    {notification.timestamp}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-white leading-snug truncate">
                  {notification.title}
                </p>
                <p className="text-xs text-zinc-300 leading-snug line-clamp-2 mt-0.5">
                  {notification.body}
                </p>
              </div>
            </motion.div>
          )}

          {mode === 'call' && callState.active && (
            <motion.div
              key={`call-${callState.status}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 border border-white/20 flex items-center justify-center text-sm font-semibold text-white shrink-0">
                  {callState.callerName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-zinc-400 truncate">
                    {callState.status === 'ringing'
                      ? callState.callerLabel
                      : `Connected · ${formatTimer(callSeconds)}`}
                  </p>
                  <p className="text-sm font-semibold text-white truncate">
                    {callState.callerName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {callState.status === 'ringing' ? (
                  <>
                    <button
                      type="button"
                      onClick={onEndCall}
                      aria-label="Decline simulated call"
                      className="w-9 h-9 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition-colors"
                    >
                      <PhoneOff className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onAcceptCall}
                      aria-label="Accept simulated call"
                      className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white flex items-center justify-center transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onEndCall}
                    aria-label="End simulated call"
                    className="w-9 h-9 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition-colors"
                  >
                    <PhoneOff className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
