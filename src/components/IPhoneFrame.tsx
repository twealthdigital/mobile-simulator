import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Wifi } from 'lucide-react';
import type {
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

interface IPhoneFrameProps {
  orientation: Orientation;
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
  children: React.ReactNode;
}

export const IPhoneFrame: React.FC<IPhoneFrameProps> = ({
  orientation,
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
  const baseW = isPortrait ? 428 : 886;
  const baseH = isPortrait ? 892 : 428;

  return (
    <div
      data-floating-surface="true"
      className="relative flex items-center justify-center shrink-0"
      style={{
        width: Math.round(baseW * effectiveScale) + 12,
        height: Math.round(baseH * effectiveScale) + 12,
      }}
    >
      <div
        className="relative shrink-0"
        style={{
          width: baseW,
          height: baseH,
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
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        data-testid="iphone-chassis"
        data-orientation={orientation}
        data-scale={effectiveScale}
        className="relative select-none app-no-drag"
      >
        {/* Physical Side Buttons (Portrait positions vs Landscape top/bottom positions) */}
        {isPortrait ? (
          <>
            {/* Action Button (Left top) */}
            <button
              type="button"
              onClick={onToggleMute}
              title="Action Button · Toggle Silent Mode"
              aria-label="Action Button Mute Toggle"
              className="titanium-button absolute -left-[3.5px] top-[128px] w-[4px] h-[28px] rounded-l-sm hover:brightness-125 active:translate-x-[1px] transition-all z-10 cursor-pointer"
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
              className={`titanium-button absolute -left-[3.5px] top-[176px] w-[4px] h-[48px] rounded-l-sm hover:brightness-125 transition-all z-10 cursor-pointer ${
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
              className={`titanium-button absolute -left-[3.5px] top-[236px] w-[4px] h-[48px] rounded-l-sm hover:brightness-125 transition-all z-10 cursor-pointer ${
                volumePressDirection === 'down' ? 'translate-x-[1.5px] brightness-110' : ''
              }`}
            />
            {/* Side Power / Face ID Button */}
            <button
              type="button"
              onClick={onTriggerFaceId}
              title="Side Button · Trigger Face ID"
              aria-label="Hardware Side Button Face ID"
              className="titanium-button absolute -right-[3.5px] top-[204px] w-[4px] h-[74px] rounded-r-sm hover:brightness-125 active:-translate-x-[1px] transition-all z-10 cursor-pointer"
            />
            {/* Camera Control Recess */}
            <div
              aria-hidden="true"
              className="absolute -right-[2px] bottom-[210px] w-[2.5px] h-[52px] rounded-r-sm bg-zinc-800 border border-white/15 z-10"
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
              className="titanium-button absolute top-[-3.5px] left-[128px] h-[4px] w-[28px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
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
              className="titanium-button absolute top-[-3.5px] left-[176px] h-[4px] w-[48px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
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
              className="titanium-button absolute top-[-3.5px] left-[236px] h-[4px] w-[48px] rounded-t-sm hover:brightness-125 z-10 cursor-pointer"
            />
            <button
              type="button"
              onClick={onTriggerFaceId}
              title="Side Button · Trigger Face ID"
              aria-label="Hardware Side Button Face ID"
              className="titanium-button absolute bottom-[-3.5px] left-[204px] h-[4px] w-[74px] rounded-b-sm hover:brightness-125 z-10 cursor-pointer"
            />
          </>
        )}

        {/* Outer Brushed Titanium Chassis (edge acts as drag grip on Windows) */}
        <div
          className={`titanium-frame app-drag-region w-full h-full p-[4.5px] transition-all duration-300 ${
            isPortrait ? 'rounded-[56px]' : 'rounded-[52px]'
          }`}
        >
          {/* Antenna bands */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[62px] left-0 w-[4.5px] h-[2px] bg-zinc-900/70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[62px] right-0 w-[4.5px] h-[2px] bg-zinc-900/70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[62px] left-0 w-[4.5px] h-[2px] bg-zinc-900/70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[62px] right-0 w-[4.5px] h-[2px] bg-zinc-900/70"
          />

          {/* Inner OLED Bezel */}
          <div
            className={`titanium-inner-bezel w-full h-full p-[4.5px] ${
              isPortrait ? 'rounded-[51.5px]' : 'rounded-[47.5px]'
            }`}
          >
            {/* Active Display Glass */}
            <div
              className={`app-no-drag relative w-full h-full overflow-hidden bg-[#08090c] flex flex-col ${
                isPortrait ? 'rounded-[47px]' : 'rounded-[43px]'
              }`}
            >
              {/* Deep faded blur veil when Top Safe Area is hidden (edge-to-edge full-bleed mode) */}
              {!showTopSafeArea && showTopBlur && (
                <div
                  aria-hidden="true"
                  data-testid="top-safe-area-blur"
                  className="pointer-events-none absolute top-0 inset-x-0 z-30"
                  style={{
                    height: isPortrait ? 70 : 58,
                    backdropFilter: 'blur(20px) saturate(165%)',
                    WebkitBackdropFilter: 'blur(20px) saturate(165%)',
                    background:
                      'linear-gradient(to bottom, rgba(8, 9, 12, 0.62) 0%, rgba(8, 9, 12, 0.36) 52%, rgba(8, 9, 12, 0) 100%)',
                    maskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0) 100%)',
                  }}
                />
              )}

              {/* iOS Status Bar (Solid Safe Area vs Floating Overlay in Edge Blur Mode) */}
              <div
                data-testid="ios-status-bar"
                className={`${
                  showTopSafeArea
                    ? 'relative z-40 shrink-0 h-[46px] bg-gradient-to-b from-black/55 to-transparent'
                    : 'absolute top-0 inset-x-0 z-40 h-[48px] drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]'
                } px-7 pt-2 flex items-center justify-between text-[12px] font-semibold tracking-tight text-white pointer-events-none transition-all duration-200`}
              >
                <span className="font-mono-tabular w-12 text-left">{clockText}</span>

                {/* Dynamic Island sits centered in this band */}
                <div className="w-[120px]" aria-hidden="true" />

                <div className="flex items-center gap-1.5 w-14 justify-end">
                  {/* 5G signal bars */}
                  <div className="flex items-end gap-[1.5px] h-2.5" aria-hidden="true">
                    <span className="w-[2px] h-1 bg-white rounded-full" />
                    <span className="w-[2px] h-1.5 bg-white rounded-full" />
                    <span className="w-[2px] h-2 bg-white rounded-full" />
                    <span className="w-[2px] h-2.5 bg-white rounded-full" />
                  </div>
                  <Wifi className="w-3.5 h-3.5 text-white stroke-[2.2]" />
                  {/* Battery */}
                  <div className="flex items-center gap-[1px]">
                    <div className="w-[19px] h-[10px] rounded-[3px] border border-white/65 p-[1.5px] flex items-center">
                      <div className="w-[13px] h-full bg-white rounded-[1.5px]" />
                    </div>
                    <div className="w-[1.5px] h-1 bg-white/65 rounded-r-sm" />
                  </div>
                </div>
              </div>

              {/* Reactive Dynamic Island */}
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

              {/* Hardware Volume HUD */}
              <VolumeHud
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
                keyboardOpen={keyboardOpen}
                onClose={onCloseSiri}
                onExecuteIntent={onExecuteSiriIntent}
                onFocusInput={onFocusSiriInput}
              />

              {/* Bottom Home Indicator Bar */}
              <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-50 flex justify-center">
                <div className="w-[124px] h-[4.5px] rounded-full bg-zinc-400/55 ring-1 ring-black/10 backdrop-blur-md" />
              </div>

              {/* Subtle OLED Surface Glass Reflection */}
              <div
                aria-hidden="true"
                className="oled-glass-reflection pointer-events-none absolute inset-0 z-50"
              />
            </div>
          </div>
        </div>
      </motion.div>
      </div>
    </div>
  );
};
