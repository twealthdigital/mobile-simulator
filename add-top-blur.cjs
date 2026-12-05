const fs = require('fs');

const changes = {
  'src/core/simulatorTypes.ts': [
    ['  showTopSafeArea: boolean;', '  showTopSafeArea: boolean;\n  showTopBlur: boolean;']
  ],
  'src/core/simulatorReducer.ts': [
    ["  | { type: 'TOGGLE_TOP_SAFE_AREA' }", "  | { type: 'TOGGLE_TOP_SAFE_AREA' }\n  | { type: 'TOGGLE_TOP_BLUR' }"],
    ['  showTopSafeArea: true,', '  showTopSafeArea: true,\n  showTopBlur: true,'],
    ["    case 'TOGGLE_TOP_SAFE_AREA':\n      return {\n        ...state,\n        showTopSafeArea: !state.showTopSafeArea,\n      };", "    case 'TOGGLE_TOP_SAFE_AREA':\n      return {\n        ...state,\n        showTopSafeArea: !state.showTopSafeArea,\n      };\n\n    case 'TOGGLE_TOP_BLUR':\n      return { ...state, showTopBlur: !state.showTopBlur };"]
  ],
  'src/components/IPhoneFrame.tsx': [
    ['  showTopSafeArea: boolean;', '  showTopSafeArea: boolean;\n  showTopBlur: boolean;'],
    ['  showTopSafeArea,\n  volume,', '  showTopSafeArea,\n  showTopBlur,\n  volume,'],
    ['{!showTopSafeArea && (', '{!showTopSafeArea && showTopBlur && (']
  ],
  'src/components/HardwareControlPanel.tsx': [
    ['  onToggleTopSafeArea: () => void;', '  onToggleTopSafeArea: () => void;\n  onToggleTopBlur: () => void;'],
    ['  onToggleTopSafeArea,\n  onTriggerNotification,', '  onToggleTopSafeArea,\n  onToggleTopBlur,\n  onTriggerNotification,'],
    ['        </button>\n      </section>\n\n      {/* Audio Hardware Controls */}', `        </button>

        <button type="button" onClick={onToggleTopBlur} aria-pressed={state.showTopBlur} className={state.showTopBlur ? btnActive : btnNeutral}>
          <span className="flex items-center gap-2.5"><Eye className="w-3.5 h-3.5" /><span>Top Blur</span></span>
          <span className="text-[11px] font-semibold">{state.showTopBlur ? 'On' : 'Off'}</span>
        </button>
      </section>

      {/* Audio Hardware Controls */}`]
  ],
  'src/components/FloatingControlDock.tsx': [
    ['  onToggleTopSafeArea: () => void;', '  onToggleTopSafeArea: () => void;\n  onToggleTopBlur: () => void;'],
    ['  onToggleTopSafeArea,\n  onTriggerNotification,', '  onToggleTopSafeArea,\n  onToggleTopBlur,\n  onTriggerNotification,'],
    ['              onToggleTopSafeArea={onToggleTopSafeArea}', '              onToggleTopSafeArea={onToggleTopSafeArea}\n              onToggleTopBlur={onToggleTopBlur}']
  ],
  'src/App.tsx': [
    ['          showTopSafeArea={state.showTopSafeArea}', '          showTopSafeArea={state.showTopSafeArea}\n          showTopBlur={state.showTopBlur}'],
    ["          onToggleTopSafeArea={() => dispatch({ type: 'TOGGLE_TOP_SAFE_AREA' })}", "          onToggleTopSafeArea={() => dispatch({ type: 'TOGGLE_TOP_SAFE_AREA' })}\n          onToggleTopBlur={() => dispatch({ type: 'TOGGLE_TOP_BLUR' })}"]
  ]
};

for (const [file, pairs] of Object.entries(changes)) {
  let source = fs.readFileSync(file, 'utf8');
  for (const [before, after] of pairs) {
    if (!source.includes(before)) throw new Error(`STOPPED: Expected code not found in ${file}`);
    source = source.replace(before, after);
  }
  fs.writeFileSync(file, source);
  console.log('Updated:', file);
}
console.log('Top Blur toggle patch applied.');
