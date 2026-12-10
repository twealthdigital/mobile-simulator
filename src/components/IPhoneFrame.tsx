import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type {
  DeviceId,
  FaceIdStatus,
  IncomingCallState,
  IslandMode,
  Orientation,
  SimulatorNotification,
} from '../core/simulatorTypes';
import type { SiriIntent } from '../core/siriUtils';
import { DynamicIsland } from './DynamicIsland';
import { SiriOverlay } from './SiriOverlay';
import { VolumeHud } from './VolumeHud';
import { SignalIcon, WifiIcon, BatteryIcon, SamsungBattery, SamsungWifi, SamsungSignal } from './StatusIcons';
import { PunchHoleIsland } from './PunchHoleIsland';
import { MODEL_SPECS, type ModelId } from '../core/deviceSpecs';

const SWITCH_MS = 520;

/** Cross-fades a device-specific layer in/out without unmounting its siblings. */
const DeviceLayer: React.FC<{
  active: boolean;
  interactive?: boolean;
  zIndex?: number;
  children: React.ReactNode;
}> = ({ active, interactive, zIndex, children }) => (
  <div
    aria-hidden={!active}
    className={`absolute inset-0 pointer-events-none ${interactive ? '[&>*]:pointer-events-auto' : ''}`}
    style={{
      zIndex,
      opacity: active ? 1 : 0,
      visibility: active ? 'visible' : 'hidden',
      transition: active
        ? `opacity ${SWITCH_MS}ms ease, visibility 0s`
        : `opacity ${SWITCH_MS}ms ease, visibility 0s linear ${SWITCH_MS}ms`,
    }}
  >
    {children}
  </div>
);

interface IPhoneFrameProps {
  orientation: Orientation;
  device: DeviceId;
  modelId: ModelId;
  topTone: 'light' | 'dark';
  bottomTone: 'light' | 'dark';
  onQuickNavigate: (url: string) => void;
  effectiveScale: number;
  showTopSafeArea: boolean;
  showTopBlur: boolean;
  volume: number;
  isMuted: boolean;
  volumeHudVisible: boolean;
  volumePressDirection: 'up' | 'down' | null;
  islandMode: IslandMode;
  isLoadingPage: boolean;
  loadingHost: string;
  currentSiteUrl: string;
  currentSiteHost: string;
  faceIdStatus: FaceIdStatus;
  notification: SimulatorNotification | null;
  callState: IncomingCallState;
  focusedInputLabel: string;
  siriOpen: boolean;
  keyboardOpen: boolean;
  onVolumeHoldStart: (dir: 'up' | 'down') => void;
  onVolumeHoldEnd: () => void;
  onToggleMute: () => void;
  onToggleSiteInfo: () => void;
  onReloadSite: () => void;
  onTriggerFaceId: () => void;
  onDismissNotification: () => void;
  onAcceptCall: () => void;
  onEndCall: () => void;
  onCloseFaceId: () => void;
  onCloseSiri: () => void;
  onExecuteSiriIntent: (intent: SiriIntent) => void;
  onFocusSiriInput: (el: HTMLInputElement) => void;
  screenOverlay?: React.ReactNode;
  children: React.ReactNode;
}

export const IPhoneFrame: React.FC<IPhoneFrameProps> = ({
  orientation,
  device,
  modelId,
  topTone,
  bottomTone,
  onQuickNavigate,
  effectiveScale,
  showTopSafeArea,
  showTopBlur,
  volume,
  isMuted,
  volumeHudVisible,
  volumePressDirection,
  islandMode,
  isLoadingPage,
  loadingHost,
  currentSiteUrl,
  currentSiteHost,
  faceIdStatus,
  notification,
  callState,
  focusedInputLabel,
  siriOpen,
  keyboardOpen,
  onVolumeHoldStart,
  onVolumeHoldEnd,
  onToggleMute,
  onToggleSiteInfo,
  onReloadSite,
  onTriggerFaceId,
  onDismissNotification,
  onAcceptCall,
  onEndCall,
  onCloseFaceId,
  onCloseSiri,
  onExecuteSiriIntent,
  onFocusSiriInput,
  screenOverlay,
  children,
}) => {
  const [clockText, setClockText] = useState('9:41');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = now.getHours() % 12 || 12;
      const mins = String(now.getMinutes()).padStart(2, '0');
      setClockText(`${hours}:${mins}`);
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  const isPortrait = orientation === 'portrait';
  const isSamsung = device === 'samsung';
  const spec = MODEL_SPECS[modelId];

  // Spring only when the device / model / orientation changes; a pure size change
  // (enlarge button) applies instantly so it never feels laggy.
  const morphKey = `${modelId}-${orientation}`;
  const prevMorphKey = useRef(morphKey);
  const morphing = prevMorphKey.current !== morphKey;
  useEffect(() => {
    prevMorphKey.current = morphKey;
  }, [morphKey]);
  const sizeTransition = morphing
    ? { type: 'spring' as const, stiffness: 220, damping: 30 }
    : { duration: 0 };
  const dims = isPortrait ? spec.portrait : spec.landscape;
  const baseW = dims.width;
  const baseH = dims.height;
  const ri = isPortrait ? 0 : 1;
  const [edgePanelOpen, setEdgePanelOpen] = useState(false);
  // Edge-to-edge: status bar text/icons flip dark on light pages, white on dark pages
  const statusInk = topTone === 'light' ? '#0b0b0f' : '#ffffff';
  const lightTop = topTone === 'light';
  const statusBackground = showTopSafeArea
    ? topTone === 'light'
      ? '#ffffff'
      : '#000000'
    : 'transparent';
  const morph = `border-radius ${SWITCH_MS}ms ease, padding ${SWITCH_MS}ms ease`;
  const iphoneOnly: React.CSSProperties = {
    opacity: isSamsung ? 0 : 1,
    transition: `opacity ${SWITCH_MS}ms ease`,
  };

  return (
    <motion.div
      data-floating-surface="true"
      data-device={device}
      className="relative flex items-center justify-center shrink-0"
      initial={false}
      animate={{
        width: Math.round(baseW * effectiveScale) + 12,
        height: Math.round(baseH * effectiveScale) + 12,
      }}
      transition={sizeTransition}
    >
      <motion.div
        className="relative shrink-0"
        initial={false}
        animate={{ width: baseW, height: baseH }}
        transition={sizeTransition}
        style={{
          // CSS zoom (not transform: scale) so Chromium lays out and rasterises the
          // chassis AND the embedded <webview> at the real on-screen size. A transform
          // makes the webview render at 1x and then bitmap-resamples it, which is the
          // cause of soft text. Zoom keeps the guest's CSS viewport unchanged.
          zoom: effectiveScale !== 1 ? effectiveScale : undefined,
        }}
      >
      <motion.div
        layout
        initial={false}
        animate={{
          width: baseW,
          height: baseH,
        }}
        transition={sizeTransition}
        data-testid="iphone-chassis"
        data-orientation={orientation}
        data-scale={effectiveScale}
        className="relative select-none app-no-drag"
      >
        {/* iPhone side buttons (Action Button, volume, side button) */}
        <DeviceLayer active={!isSamsung} interactive>
        {isPortrait ? (
          <>
            {/* Action Button (Left top) */}
            <button
              type="button"
              onClick={onToggleMute}
              title="Action Button · Toggle Silent Mode"
              aria-label="Action Button Mute Toggle"
              className="side-key absolute -left-[3.5px] top-[128px] w-[4px] h-[28px] rounded-l-sm hover:brightness-125 active:translate-x-[1px] transition-all z-10 cursor-pointer"
            />
            {/* Volume Up */}
            <button
              type="button"
              onPointerDown={() => onVolumeHoldStart('up')}
              onPointerUp={onVolumeHoldEnd}
              onPointerLeave={onVolumeHoldEnd}
              onPointerCancel={onVolumeHoldEnd}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                  e.preventDefault();
                  onVolumeHoldStart('up');
                }
              }}
              onKeyUp={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onVolumeHoldEnd();
                }
              }}
              title="Volume Up (Hold for smooth ramp)"
              aria-label="Hardware Volume Up"
              className={`side-key absolute -left-[3.5px] top-[176px] w-[4px] h-[48px] rounded-l-sm hover:brightness-125 transition-all z-10 cursor-pointer ${
                volumePressDirection === 'up' ? 'translate-x-[1.5px] brightness-110' : ''
              }`}
            />
            {/* Volume Down */}
            <button
              type="button"
              onPointerDown={() => onVolumeHoldStart('down')}
              onPointerUp={onVolumeHoldEnd}
              onPointerLeave={onVolumeHoldEnd}
              onPointerCancel={onVolumeHoldEnd}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                  e.preventDefault();
                  onVolumeHoldStart('down');
                }
              }}
              onKeyUp={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onVolumeHoldEnd();
                }
              }}
              title="Volume Down (Hold for smooth ramp)"
              aria-label="Hardware Volume Down"
              className={`side-key absolute -left-[3.5px] top-[236px] w-[4px] h-[48px] rounded-l-sm hover:brightness-125 transition-all z-10 cursor-pointer ${
                volumePressDirection === 'down' ? 'translate-x-[1.5px] brightness-110' : ''
              }`}
            />
            {/* Side Power / Face ID Button */}
            <button
              type="button"
              onClick={onTriggerFaceId}
              title="Side Button · Trigger Face ID"
              aria-label="Hardware Side Button Face ID"
              className="side-key absolute -right-[3.5px] top-[204px] w-[4px] h-[74px] rounded-r-sm hover:brightness-125 active:-translate-x-[1px] transition-all z-10 cursor-pointer"
            />
          </>
        ) : (
          <>
            {/* Landscape hardware buttons along top/bottom edges */}
            <button
              type="button"
              onClick={onToggleMute}
              title="Action Button · Toggle Silent Mode"
              aria-label="Action Button Mute Toggle"
              className="side-key absolute top-[-3.5px] left-[128px] h-[4px] w-[28px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
            />
            <button
              type="button"
              onPointerDown={() => onVolumeHoldStart('up')}
              onPointerUp={onVolumeHoldEnd}
              onPointerLeave={onVolumeHoldEnd}
              onPointerCancel={onVolumeHoldEnd}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                  e.preventDefault();
                  onVolumeHoldStart('up');
                }
              }}
              onKeyUp={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onVolumeHoldEnd();
                }
              }}
              title="Volume Up"
              aria-label="Hardware Volume Up"
              className="side-key absolute top-[-3.5px] left-[176px] h-[4px] w-[48px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
            />
            <button
              type="button"
              onPointerDown={() => onVolumeHoldStart('down')}
              onPointerUp={onVolumeHoldEnd}
              onPointerLeave={onVolumeHoldEnd}
              onPointerCancel={onVolumeHoldEnd}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                  e.preventDefault();
                  onVolumeHoldStart('down');
                }
              }}
              onKeyUp={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onVolumeHoldEnd();
                }
              }}
              title="Volume Down"
              aria-label="Hardware Volume Down"
              className="side-key absolute top-[-3.5px] left-[236px] h-[4px] w-[48px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
            />
            <button
              type="button"
              onClick={onTriggerFaceId}
              title="Side Button · Trigger Face ID"
              aria-label="Hardware Side Button Face ID"
              className="side-key absolute bottom-[-3.5px] left-[204px] h-[4px] w-[74px] rounded-b-sm hover:brightness-125 z-10 cursor-pointer"
            />
          </>
        )}

        </DeviceLayer>

        {/* Galaxy Ultra side keys: volume rocker + power on the right edge, S Pen slot at the bottom */}
        <DeviceLayer active={isSamsung} interactive>
          {isPortrait ? (
            <>
              <button
                type="button"
                onPointerDown={() => onVolumeHoldStart('up')}
                onPointerUp={onVolumeHoldEnd}
                onPointerLeave={onVolumeHoldEnd}
                onPointerCancel={onVolumeHoldEnd}
                title="Volume Up (Hold for smooth ramp)"
                aria-label="Hardware Volume Up"
                className={`side-key absolute -right-[3.5px] top-[168px] w-[4px] h-[44px] rounded-r-sm hover:brightness-125 transition-all z-10 cursor-pointer ${
                  volumePressDirection === 'up' ? '-translate-x-[1.5px] brightness-110' : ''
                }`}
              />
              <button
                type="button"
                onPointerDown={() => onVolumeHoldStart('down')}
                onPointerUp={onVolumeHoldEnd}
                onPointerLeave={onVolumeHoldEnd}
                onPointerCancel={onVolumeHoldEnd}
                title="Volume Down (Hold for smooth ramp)"
                aria-label="Hardware Volume Down"
                className={`side-key absolute -right-[3.5px] top-[216px] w-[4px] h-[44px] rounded-r-sm hover:brightness-125 transition-all z-10 cursor-pointer ${
                  volumePressDirection === 'down' ? '-translate-x-[1.5px] brightness-110' : ''
                }`}
              />
              <button
                type="button"
                onClick={onTriggerFaceId}
                title="Power Key · Trigger biometric unlock"
                aria-label="Hardware Power Key Biometrics"
                className="side-key absolute -right-[3.5px] top-[292px] w-[4px] h-[64px] rounded-r-sm hover:brightness-125 active:-translate-x-[1px] transition-all z-10 cursor-pointer"
              />
              {/* S Pen slot */}
              {spec.hasSPen && <div
                aria-hidden="true"
                className="absolute left-[92px] -bottom-[1.5px] w-[10px] h-[3px] rounded-b-sm bg-zinc-900 border border-white/15 z-10"
              />}
            </>
          ) : (
            <>
              <button
                type="button"
                onPointerDown={() => onVolumeHoldStart('up')}
                onPointerUp={onVolumeHoldEnd}
                onPointerLeave={onVolumeHoldEnd}
                onPointerCancel={onVolumeHoldEnd}
                title="Volume Up"
                aria-label="Hardware Volume Up"
                className="side-key absolute top-[-3.5px] left-[168px] h-[4px] w-[44px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
              />
              <button
                type="button"
                onPointerDown={() => onVolumeHoldStart('down')}
                onPointerUp={onVolumeHoldEnd}
                onPointerLeave={onVolumeHoldEnd}
                onPointerCancel={onVolumeHoldEnd}
                title="Volume Down"
                aria-label="Hardware Volume Down"
                className="side-key absolute top-[-3.5px] left-[216px] h-[4px] w-[44px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
              />
              <button
                type="button"
                onClick={onTriggerFaceId}
                title="Power Key · Trigger biometric unlock"
                aria-label="Hardware Power Key Biometrics"
                className="side-key absolute top-[-3.5px] left-[292px] h-[4px] w-[64px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
              />
            </>
          )}
        </DeviceLayer>

        {/* Outer Brushed Titanium Chassis (edge acts as drag grip on Windows) */}
        <div
          className={`titanium-frame app-drag-region relative w-full h-full ${
            isSamsung ? 'samsung-device-chassis' : ''
          }`}
          style={{
            padding: spec.framePad,
            borderRadius: spec.frameRadius[ri],
            transition: morph,
          }}
        >
          {/* Samsung flat titanium finish fades over the iPhone frame */}
          <div
            aria-hidden="true"
            className={`samsung-frame pointer-events-none absolute inset-0 ${
              spec.samsungFrameStyle === 'boxed' ? 'samsung-frame-boxed' : ''
            }`}
            style={{
              borderRadius: spec.frameRadius[ri],
              opacity: isSamsung ? 1 : 0,
              transition: `${morph}, opacity ${SWITCH_MS}ms ease`,
            }}
          />

          {/* Inner OLED Bezel */}
          <div
            className="titanium-inner-bezel relative w-full h-full"
            style={{
              padding: spec.bezelPad,
              borderRadius: spec.bezelRadius[ri],
              transition: morph,
            }}
          >
            {/* Active Display Glass */}
            <div
              data-testid="phone-screen"
              className="app-no-drag relative w-full h-full overflow-hidden bg-[#08090c] flex flex-col"
              style={{ borderRadius: spec.screenRadius[ri], transition: morph }}
            >
              {/* Deep faded blur veil when Top Safe Area is hidden (edge-to-edge full-bleed mode) */}
              {!showTopSafeArea && showTopBlur && (
                <div
                  aria-hidden="true"
                  data-testid="top-safe-area-blur"
                  className="pointer-events-none absolute top-0 inset-x-0 z-30"
                  style={{
                    height: isSamsung ? 60 : isPortrait ? 70 : 58,
                    backdropFilter: 'blur(20px) saturate(165%)',
                    WebkitBackdropFilter: 'blur(20px) saturate(165%)',
                    background: lightTop
                      ? 'linear-gradient(to bottom, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0.34) 52%, rgba(255, 255, 255, 0) 100%)'
                      : 'linear-gradient(to bottom, rgba(8, 9, 12, 0.62) 0%, rgba(8, 9, 12, 0.36) 52%, rgba(8, 9, 12, 0) 100%)',
                    maskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0) 100%)',
                  }}
                />
              )}

              {/* Status Bar (iOS vs One UI) - solid safe area vs floating overlay */}
              <div
                data-testid="ios-status-bar"
                className={`${
                  showTopSafeArea
                    ? 'relative z-40 shrink-0'
                    : 'absolute top-0 inset-x-0 z-40'
                } pointer-events-none`}
                style={{
                  height: spec.statusBarHeight - (showTopSafeArea ? 2 : 0),
                  color: statusInk,
                  backgroundColor: statusBackground,
                  transition: `height ${SWITCH_MS}ms ease, color 220ms ease, background-color 220ms ease`,
                }}
              >
                {/* iOS layer */}
                <div
                  className="absolute inset-0 px-7 pt-2 flex items-center justify-between"
                  style={iphoneOnly}
                >
                  <span className="w-[74px] text-left text-[15px] font-semibold tracking-tight">{clockText}</span>
                  <div className="w-[120px]" aria-hidden="true" />
                  <div className="flex items-center gap-[5px] w-[74px] justify-end">
                    <SignalIcon />
                    <WifiIcon />
                    <BatteryIcon level={100} />
                  </div>
                </div>
                {/* One UI layer */}
                <div
                  className="absolute inset-0 px-6 pt-1 flex items-center justify-between"
                  style={{ opacity: isSamsung ? 1 : 0, transition: `opacity ${SWITCH_MS}ms ease` }}
                >
                  <span className="text-[14px] font-semibold tracking-tight">{clockText}</span>
                  <div className="w-[60px]" aria-hidden="true" />
                  <div className="flex items-center gap-[6px] justify-end">
                    <SamsungWifi />
                    <SamsungSignal />
                    <SamsungBattery level={100} />
                  </div>
                </div>
              </div>

              <DeviceLayer active={!isSamsung} zIndex={50}>
              <DynamicIsland
                mode={islandMode}
                orientation={orientation}
                isLoadingPage={isLoadingPage}
                loadingHost={loadingHost}
                currentSiteUrl={currentSiteUrl}
                currentSiteHost={currentSiteHost}
                faceIdStatus={faceIdStatus}
                isMuted={isMuted}
                notification={notification}
                callState={callState}
                focusedInputLabel={focusedInputLabel}
                onToggleSiteInfo={onToggleSiteInfo}
                onReloadSite={onReloadSite}
                onDismissNotification={onDismissNotification}
                onAcceptCall={onAcceptCall}
                onEndCall={onEndCall}
                onRetryFaceId={onTriggerFaceId}
                onCloseFaceId={onCloseFaceId}
              />

              </DeviceLayer>

              {/* Samsung punch-hole camera island */}
              <DeviceLayer active={isSamsung} zIndex={50}>
                <PunchHoleIsland
                  punchHoleSize={spec.punchHoleSize ?? 13}
                  mode={islandMode}
                  currentSiteHost={currentSiteHost}
                  faceIdStatus={faceIdStatus}
                  notification={notification}
                  callState={callState}
                  onToggleSiteInfo={onToggleSiteInfo}
                  onReloadSite={onReloadSite}
                  onDismissNotification={onDismissNotification}
                  onAcceptCall={onAcceptCall}
                  onEndCall={onEndCall}
                  onRetryFaceId={onTriggerFaceId}
                />
              </DeviceLayer>

              {/* Hardware Volume HUD */}
              <VolumeHud
                device={device}
                visible={volumeHudVisible}
                volume={volume}
                isMuted={isMuted}
                pressingDirection={volumePressDirection}
                orientation={orientation}
              />

              {/* Main Display Viewport (Embedded Browser + Keyboard) */}
              <div
                data-testid="phone-display-viewport"
                className={
                  showTopSafeArea
                    ? 'relative flex-1 min-h-0 flex flex-col overflow-hidden'
                    : 'absolute inset-0 flex flex-col overflow-hidden'
                }
              >
                {children}
              </div>

              {/* Liquid Water-Drop Siri Emerging Directly From Dynamic Island */}
              <SiriOverlay
                open={siriOpen}
                variant={isSamsung ? 'bixby' : 'siri'}
                keyboardOpen={keyboardOpen}
                onClose={onCloseSiri}
                onExecuteIntent={onExecuteSiriIntent}
                onFocusInput={onFocusSiriInput}
              />

              {/* Bottom Home Indicator Bar */}
              {showTopSafeArea && (
                <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-50 flex justify-center">
                  <div
                    className="rounded-full"
                    style={{
                      width: isSamsung ? 96 : 124,
                      height: isSamsung ? 3.5 : 4.5,
                      backgroundColor: bottomTone === 'light' ? 'rgba(10,10,14,0.72)' : 'rgba(255,255,255,0.72)',
                      transition: `width ${SWITCH_MS}ms ease, height ${SWITCH_MS}ms ease, background-color 220ms ease`,
                    }}
                  />
                </div>
              )}

              {/* One UI Edge Panel handle + quick shortcuts (Samsung only) */}
              <DeviceLayer active={isSamsung && !siriOpen} zIndex={45} interactive>
                <button
                  type="button"
                  aria-label="Edge panel"
                  onClick={() => setEdgePanelOpen((v) => !v)}
                  className="absolute right-0 top-[34%] w-[5px] h-[64px] rounded-l-full bg-white/35 hover:bg-white/60 transition-colors cursor-pointer"
                />
                <motion.div
                  initial={false}
                  animate={{ x: edgePanelOpen && isSamsung ? 0 : 120, opacity: edgePanelOpen && isSamsung ? 1 : 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute right-0 top-[26%] w-[104px] rounded-l-2xl bg-zinc-900/95 border border-white/10 p-2 space-y-1.5"
                  style={{ pointerEvents: edgePanelOpen ? 'auto' : 'none' }}
                >
                  {[
                    { label: 'Home', url: 'sim://home' },
                    { label: 'Lab', url: 'sim://lab' },
                    { label: 'Studio', url: 'sim://shop' },
                    { label: ':5173', url: 'http://localhost:5173' },
                  ].map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => {
                        onQuickNavigate(item.url);
                        setEdgePanelOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white"
                    >
                      {item.label}
                    </button>
                  ))}
                </motion.div>
              </DeviceLayer>

              {/* Subtle OLED Surface Glass Reflection */}
              <div
                aria-hidden="true"
                className="oled-glass-reflection pointer-events-none absolute inset-0 z-50"
              />
              {screenOverlay}
            </div>
          </div>
        </div>
      </motion.div>
      </motion.div>
    </motion.div>
  );
};
