import type { ModelId } from '../core/deviceSpecs';
import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Expand,
  GripHorizontal,
  Minus,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';
import type { PixelRatioMode } from '../core/renderScale';
import type { SimulatorState } from '../core/simulatorTypes';
import { HardwareControlPanel } from './HardwareControlPanel';

interface FloatingControlDockProps {
  state: SimulatorState;
  onToggleSettings: () => void;
  onCyclePhoneScale: () => void;
  onSetPhoneScale: (scale: number) => void;
  onSetPixelRatio: (mode: PixelRatioMode) => void;
  onCaptureScreenshot: () => void;
  onMinimizeWindow: () => void;
  onCloseWindow: () => void;
  onReload: () => void;
  onToggleOrientation: () => void;
  onVolumeHoldStart: (dir: 'up' | 'down') => void;
  onVolumeHoldEnd: () => void;
  onToggleMute: () => void;
  onToggleAddressBar: () => void;
  onToggleNavControls: () => void;
  onToggleTopSafeArea: () => void;
  onToggleTopBlur: () => void;
  onToggleDevice: () => void;
  onSetModel: (model: ModelId) => void;
  onTogglePushDefaultPages: () => void;
  onTriggerNotification: () => void;
  onTriggerIncomingCall: () => void;
  onTriggerFaceId: () => void;
  onToggleFaceIdFailMode: () => void;
  onToggleSiri: () => void;
  onToggleTouchDrag: () => void;
  onQuickNavigate: (url: string) => void;
  onReset: () => void;
}

export const FloatingControlDock: React.FC<FloatingControlDockProps> = ({
  state,
  onToggleSettings,
  onCyclePhoneScale,
  onSetPhoneScale,
  onSetPixelRatio,
  onCaptureScreenshot,
  onMinimizeWindow,
  onCloseWindow,
  onReload,
  onToggleOrientation,
  onVolumeHoldStart,
  onVolumeHoldEnd,
  onToggleMute,
  onToggleAddressBar,
  onToggleNavControls,
  onToggleTopSafeArea,
  onToggleTopBlur,
  onToggleDevice,
  onSetModel,
  onTogglePushDefaultPages,
  onTriggerNotification,
  onTriggerIncomingCall,
  onTriggerFaceId,
  onToggleFaceIdFailMode,
  onToggleSiri,
  onToggleTouchDrag,
  onQuickNavigate,
  onReset,
}) => {
  return (
    <div className="relative self-end flex items-end gap-3 pb-2 shrink-0">
      {/* Smooth Drop-Up Controls Panel beside the phone */}
      <AnimatePresence>
        {state.settingsOpen && (
          <motion.div
            key="settings-dropup"
            initial={{ opacity: 0, x: -36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36, mass: 0.7 }}
            className="absolute bottom-2 left-full ml-3"
            style={{ transformOrigin: 'left bottom' }}
          >
            <HardwareControlPanel
              state={state}
              onReload={onReload}
              onToggleOrientation={onToggleOrientation}
              onSetPhoneScale={onSetPhoneScale}
              onSetPixelRatio={onSetPixelRatio}
              onCaptureScreenshot={onCaptureScreenshot}
              onVolumeHoldStart={onVolumeHoldStart}
              onVolumeHoldEnd={onVolumeHoldEnd}
              onToggleMute={onToggleMute}
              onToggleAddressBar={onToggleAddressBar}
              onToggleNavControls={onToggleNavControls}
              onToggleTopSafeArea={onToggleTopSafeArea}
              onToggleTopBlur={onToggleTopBlur}
              onToggleDevice={onToggleDevice}
              onSetModel={onSetModel}
              onTogglePushDefaultPages={onTogglePushDefaultPages}
              onTriggerNotification={onTriggerNotification}
              onTriggerIncomingCall={onTriggerIncomingCall}
              onTriggerFaceId={onTriggerFaceId}
              onToggleFaceIdFailMode={onToggleFaceIdFailMode}
              onToggleSiri={onToggleSiri}
              onToggleTouchDrag={onToggleTouchDrag}
              onQuickNavigate={onQuickNavigate}
              onReset={onReset}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Side Rail: Custom Minimize & Close ABOVE Cool Settings Icon */}
      <div
        data-floating-surface="true"
        data-testid="floating-control-rail"
        className="w-[50px] rounded-[26px] bg-black border border-white/15 p-1.5 flex flex-col items-center gap-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.58)]"
      >
        {/* Drag Handle for moving floating phone on Windows */}
        <div
          title="Drag to move floating phone"
          aria-hidden="true"
          className="app-drag-region w-full h-6 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-200 cursor-grab active:cursor-grabbing"
        >
          <GripHorizontal className="w-4 h-4" />
        </div>

        {/* Custom Close & Minimize (NO Maximize) strictly above Settings */}
        <button
          type="button"
          onClick={onCloseWindow}
          title="Close Simulator"
          aria-label="Close window"
          className="app-no-drag w-9 h-9 rounded-2xl bg-white/[0.06] hover:bg-rose-500/80 text-zinc-200 hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onMinimizeWindow}
          title="Minimize Simulator"
          aria-label="Minimize window"
          className="app-no-drag w-9 h-9 rounded-2xl bg-white/[0.06] hover:bg-white/[0.16] text-zinc-200 flex items-center justify-center transition-colors"
        >
          <Minus className="w-4 h-4" />
        </button>

        <div className="w-6 h-[1px] bg-white/12 my-0.5" aria-hidden="true" />

        {/* Enlarge / Expand Phone Size without changing orientation */}
        <button
          type="button"
          onClick={onCyclePhoneScale}
          title="Enlarge / Resize Phone"
          aria-label="Enlarge phone"
          className="app-no-drag w-9 h-9 rounded-2xl bg-white/[0.06] hover:bg-sky-500/25 hover:text-sky-200 text-zinc-200 flex items-center justify-center transition-colors"
        >
          <Expand className="w-4 h-4" />
        </button>

        {/* Quick Rotate */}
        <button
          type="button"
          onClick={onToggleOrientation}
          title="Rotate Portrait / Landscape"
          aria-label="Rotate orientation"
          className="app-no-drag w-9 h-9 rounded-2xl bg-white/[0.06] hover:bg-white/[0.16] text-zinc-200 flex items-center justify-center transition-colors"
        >
          <Smartphone
            className={`w-4 h-4 transition-transform duration-300 ${
              state.orientation === 'landscape' ? 'rotate-90 text-sky-300' : ''
            }`}
          />
        </button>

        {/* Bottom Cool Liquid Glass Settings Icon (drops UP controls panel) */}
        <button
          type="button"
          onClick={onToggleSettings}
          aria-expanded={state.settingsOpen}
          aria-label="Toggle Settings Panel"
          data-testid="floating-settings-button"
          className={`app-no-drag relative w-10 h-10 mt-0.5 rounded-2xl flex items-center justify-center transition-all duration-300 border ${
            state.settingsOpen
              ? 'bg-gradient-to-br from-sky-400/35 via-sky-500/25 to-indigo-500/30 border-sky-300/60 text-white shadow-[0_0_18px_rgba(56,189,248,0.38)]'
              : 'bg-gradient-to-br from-white/18 via-white/8 to-zinc-900/60 border-white/25 text-zinc-100 hover:border-sky-300/50 hover:text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.38)]'
          }`}
        >
          <Settings
            className={`w-[19px] h-[19px] transition-transform duration-300 ease-out ${
              state.settingsOpen ? 'rotate-90 text-sky-200' : 'rotate-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
};
