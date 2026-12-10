import { DEVICE_MODELS, MODEL_SPECS, type ModelId } from '../core/deviceSpecs';
import React from 'react';
import {
  ArrowLeftRight,
  Bell,
  Eye,
  Fingerprint,
  EyeOff,
  Hand,
  Layers,
  Mic,
  Minus,
  Navigation,
  PhoneCall,
  Plus,
  RotateCcw,
  RotateCw,
  ScanFace,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PIXEL_RATIO_MODES, type PixelRatioMode } from '../core/renderScale';
import type { SimulatorState } from '../core/simulatorTypes';

interface HardwareControlPanelProps {
  state: SimulatorState;
  onReload: () => void;
  onToggleOrientation: () => void;
  onSetPhoneScale: (scale: number) => void;
  onSetPixelRatio: (mode: PixelRatioMode) => void;
  onCaptureScreenshot: () => void;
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

const QUICK_URLS = [
  { label: 'Home', url: 'sim://home' },
  { label: 'Input Lab', url: 'sim://lab' },
  { label: 'Studio', url: 'sim://shop' },
  { label: 'localhost:3000', url: 'http://localhost:3000' },
  { label: 'localhost:5173', url: 'http://localhost:5173' },
];

export const HardwareControlPanel: React.FC<HardwareControlPanelProps> = ({
  state,
  onReload,
  onToggleOrientation,
  onSetPhoneScale,
  onSetPixelRatio,
  onCaptureScreenshot,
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
  const btnBase =
    'flex items-center justify-between gap-2.5 w-full px-3 py-2 rounded-xl border text-xs font-medium transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400';

  const btnNeutral = `${btnBase} bg-zinc-900 hover:bg-zinc-800 border-white/12 text-zinc-200`;
  const btnActive = `${btnBase} bg-sky-950 hover:bg-sky-900 border-sky-400/50 text-sky-200`;

  return (
    <aside
      aria-label="Floating Settings Panel"
      data-testid="settings-dropup-panel"
      data-floating-surface="true"
      className="w-[312px] max-h-[calc(100vh-36px)] overflow-y-auto ios-scroll-hide shrink-0 rounded-3xl bg-black border border-white/15 p-4 space-y-3.5 shadow-[0_24px_54px_rgba(0,0,0,0.65)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div>
          <h2 className="text-sm font-display font-semibold text-white">
            Hardware &amp; Studio Controls
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {MODEL_SPECS[state.models[state.device]].name} · {state.orientation === 'portrait' ? 'Portrait' : 'Landscape'}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Reset Simulator"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-medium text-zinc-200 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Device switcher */}
      <button
        type="button"
        onClick={onToggleDevice}
        data-testid="device-switch"
        aria-label={`Switch to ${state.device === 'iphone' ? 'Samsung Galaxy S26 Ultra' : 'iPhone 18 Pro Max'}`}
        className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <span className="flex items-center gap-2">
          <Smartphone className="w-4 h-4" />
          <span>Switch to {state.device === 'iphone' ? 'Samsung S26 Ultra' : 'iPhone'}</span>
        </span>
        <ArrowLeftRight className="w-3.5 h-3.5" />
      </button>

      {/* Model picker */}
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Device model">
        {DEVICE_MODELS[state.device].map((id) => {
          const active = state.models[state.device] === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSetModel(id)}
              aria-pressed={active}
              className={`px-1.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                active
                  ? 'bg-sky-950 border-sky-400/60 text-sky-200'
                  : 'bg-zinc-900 border-white/12 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {MODEL_SPECS[id].shortName}
            </button>
          );
        })}
      </div>

      {/* Primary Interaction Mode: Touch / Drag */}
      <section className="space-y-2">
        <p className="text-xs font-medium text-zinc-400">Touchscreen Interaction</p>
        <button
          type="button"
          onClick={onToggleTouchDrag}
          aria-pressed={state.touchDragMode}
          className={state.touchDragMode ? btnActive : btnNeutral}
        >
          <span className="flex items-center gap-2.5">
            <Hand className={`w-4 h-4 ${state.touchDragMode ? 'text-sky-400' : 'text-zinc-400'}`} />
            <span>Touch / Drag Mode</span>
          </span>
          <span
            className={`text-[11px] font-semibold ${
              state.touchDragMode ? 'text-sky-300' : 'text-zinc-500'
            }`}
          >
            {state.touchDragMode ? 'Active' : 'Off'}
          </span>
        </button>
      </section>

      {/* Display & Browser Chrome */}
      <section className="space-y-2">
        <p className="text-xs font-medium text-zinc-400">Display &amp; Chrome</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onReload} className={btnNeutral}>
            <span className="flex items-center gap-2">
              <RotateCw className="w-3.5 h-3.5 text-zinc-400" />
              <span>Reload</span>
            </span>
          </button>

          <button type="button" onClick={onToggleOrientation} className={btnNeutral}>
            <span className="flex items-center gap-2">
              <Smartphone
                className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-300 ${
                  state.orientation === 'landscape' ? 'rotate-90 text-sky-400' : ''
                }`}
              />
              <span>Rotate</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleAddressBar}
            aria-pressed={state.showAddressBar}
            className={state.showAddressBar ? btnActive : btnNeutral}
          >
            <span className="flex items-center gap-2 truncate">
              {state.showAddressBar ? (
                <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              )}
              <span className="truncate">Address Bar</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleNavControls}
            aria-pressed={state.showNavControls}
            className={state.showNavControls ? btnActive : btnNeutral}
          >
            <span className="flex items-center gap-2 truncate">
              <Navigation
                className={`w-3.5 h-3.5 shrink-0 ${
                  state.showNavControls ? 'text-sky-400' : 'text-zinc-400'
                }`}
              />
              <span className="truncate">Nav Bar</span>
            </span>
          </button>
        </div>

        {/* Phone Size / Enlarge without changing orientation */}
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-2.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300 font-medium">Phone Size</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSetPhoneScale(state.phoneScale - 0.12)}
                aria-label="Shrink phone size"
                className="w-6 h-6 rounded-lg bg-white/8 hover:bg-white/14 text-zinc-200 flex items-center justify-center transition-colors"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onSetPhoneScale(state.phoneScale + 0.12)}
                aria-label="Increase phone size"
                className="w-6 h-6 rounded-lg bg-white/8 hover:bg-white/14 text-zinc-200 flex items-center justify-center transition-colors"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: 'Compact', scale: 0.78 },
              { label: 'Normal', scale: 0.9 },
              { label: 'Large', scale: 1.05 },
              { label: 'XL', scale: 1.2 },
            ].map((preset) => {
              const active = Math.abs(state.phoneScale - preset.scale) < 0.05;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onSetPhoneScale(preset.scale)}
                  className={`py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-400'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-1.5 mt-2" role="group" aria-label="Screenshot resolution">
            {PIXEL_RATIO_MODES.map((mode) => {
              const active = state.pixelRatioMode === mode;
              return (
                <button
                  key={String(mode)}
                  type="button"
                  onClick={() => onSetPixelRatio(mode)}
                  aria-pressed={active}
                  title={
                    mode === 'auto'
                      ? 'Screenshot at native density (3x)'
                      : `Screenshot at ${mode}x`
                  }
                  className={`py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-400'
                  }`}
                >
                  {mode === 'auto' ? 'Auto' : `${mode}x`}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onCaptureScreenshot}
            className="w-full mt-2 py-1.5 rounded-lg text-[11px] font-medium border bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-300 transition-colors"
          >
            Capture screenshot (lossless PNG)
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTopSafeArea}
          aria-pressed={!state.showTopSafeArea}
          className={state.showTopSafeArea ? btnNeutral : btnActive}
        >
          <span className="flex items-center gap-2.5">
            <Layers
              className={`w-3.5 h-3.5 ${
                state.showTopSafeArea ? 'text-zinc-400' : 'text-sky-400'
              }`}
            />
            <span>Top Safe Area</span>
          </span>
          <span
            className={`text-[11px] font-semibold ${
              state.showTopSafeArea ? 'text-zinc-400' : 'text-sky-300'
            }`}
          >
            {state.showTopSafeArea ? 'Standard' : 'Edge-to-Edge'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTopBlur}
          aria-pressed={state.showTopBlur}
          className={state.showTopBlur ? btnActive : btnNeutral}
        >
          <span>Top Blur</span>
          <span className="text-[11px] font-semibold">
            {state.showTopBlur ? 'On' : 'Off'}
          </span>
        </button>

        <button
          type="button"
          onClick={onTogglePushDefaultPages}
          aria-pressed={state.pushDefaultPagesDown}
          title="Push built-in pages below the status bar in Edge-to-Edge mode (websites are unaffected)"
          className={state.pushDefaultPagesDown ? btnActive : btnNeutral}
        >
          <span>Push Default Pages Down</span>
          <span className="text-[11px] font-semibold">
            {state.pushDefaultPagesDown ? 'On' : 'Off'}
          </span>
        </button>
      </section>

      {/* Audio Hardware Controls */}
      <section className="space-y-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span className="font-medium">Hardware Audio</span>
          <div className="flex items-center gap-2">
            {state.isMuted ? (
              <span className="text-[11px] font-medium text-rose-300">Silent</span>
            ) : (
              <div
                aria-hidden="true"
                className="w-14 h-1.5 rounded-full bg-white/10 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-white/85 transition-all duration-150"
                  style={{ width: `${state.volume}%` }}
                />
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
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
            aria-label="Volume Down"
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] active:scale-[0.97] border border-white/10 text-xs font-medium text-zinc-200 transition-all select-none"
          >
            <Volume2 className="w-3.5 h-3.5 text-zinc-400" />
            <span>-</span>
          </button>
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
            aria-label="Volume Up"
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] active:scale-[0.97] border border-white/10 text-xs font-medium text-zinc-200 transition-all select-none"
          >
            <Volume2 className="w-3.5 h-3.5 text-zinc-200" />
            <span>+</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={state.isMuted}
            aria-label="Mute Toggle"
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
              state.isMuted
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                : 'bg-zinc-900 hover:bg-zinc-800 border-white/12 text-zinc-200'
            }`}
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>{state.isMuted ? 'Muted' : 'Mute'}</span>
          </button>
        </div>
      </section>

      {/* Dynamic Island, Siri & Face ID */}
      <section className="space-y-2">
        <p className="text-xs font-medium text-zinc-400">{state.device === 'iphone' ? 'Dynamic Island, Siri & Face ID' : 'Camera Island, Bixby & Biometrics'}</p>
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={onTriggerNotification} className={btnNeutral}>
              <span className="flex items-center gap-1.5 truncate">
                <Bell className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">Notify</span>
              </span>
            </button>
            <button type="button" onClick={onTriggerIncomingCall} className={btnNeutral}>
              <span className="flex items-center gap-1.5 truncate">
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">Call</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleSiri}
              aria-pressed={state.siriOpen}
              className={state.siriOpen ? btnActive : btnNeutral}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Mic className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="truncate">{state.device === 'iphone' ? 'Siri' : 'Bixby'}</span>
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTriggerFaceId}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 text-xs font-semibold text-white transition-colors"
            >
              {state.device === 'iphone' ? (
                <ScanFace className="w-4 h-4 text-sky-400" />
              ) : (
                <Fingerprint className="w-4 h-4 text-sky-400" />
              )}
              <span>{state.device === 'iphone' ? 'Trigger Face ID' : 'Trigger Biometrics'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleFaceIdFailMode}
              title="Toggle whether biometric unlock simulates success or failure"
              className={`px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                state.faceIdShouldFail
                  ? 'bg-rose-500/18 border-rose-400/45 text-rose-200'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-300'
              }`}
            >
              {state.faceIdShouldFail ? 'Mode: Fail' : 'Mode: Pass'}
            </button>
          </div>
        </div>
      </section>

      {/* Quick URL Presets */}
      <section className="space-y-2 pt-2 border-t border-white/10">
        <p className="text-xs font-medium text-zinc-400">Quick Destinations</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_URLS.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => onQuickNavigate(item.url)}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[11px] font-medium text-zinc-300 transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
};
