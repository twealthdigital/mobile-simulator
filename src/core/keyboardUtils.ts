export type VirtualKeyAction =
  | { type: 'char'; value: string }
  | { type: 'backspace' }
  | { type: 'space' }
  | { type: 'enter' }
  | { type: 'replace-word'; value: string };

export interface VirtualEditResult {
  nextValue: string;
  nextCaret: number;
  shouldSubmit: boolean;
}

export function applyVirtualKeyToValue(
  currentValue: string,
  selectionStart: number,
  selectionEnd: number,
  action: VirtualKeyAction
): VirtualEditResult {
  const safeStart = Math.max(0, Math.min(selectionStart, currentValue.length));
  const safeEnd = Math.max(safeStart, Math.min(selectionEnd, currentValue.length));

  if (action.type === 'enter') {
    return {
      nextValue: currentValue,
      nextCaret: safeEnd,
      shouldSubmit: true,
    };
  }

  if (action.type === 'space') {
    const nextValue =
      currentValue.slice(0, safeStart) + ' ' + currentValue.slice(safeEnd);
    return {
      nextValue,
      nextCaret: safeStart + 1,
      shouldSubmit: false,
    };
  }

  if (action.type === 'char') {
    const nextValue =
      currentValue.slice(0, safeStart) + action.value + currentValue.slice(safeEnd);
    return {
      nextValue,
      nextCaret: safeStart + action.value.length,
      shouldSubmit: false,
    };
  }

  if (action.type === 'backspace') {
    if (safeStart !== safeEnd) {
      const nextValue = currentValue.slice(0, safeStart) + currentValue.slice(safeEnd);
      return {
        nextValue,
        nextCaret: safeStart,
        shouldSubmit: false,
      };
    }
    if (safeStart === 0) {
      return {
        nextValue: currentValue,
        nextCaret: 0,
        shouldSubmit: false,
      };
    }
    // Handle surrogate-pair emojis cleanly
    const before = Array.from(currentValue.slice(0, safeStart));
    const removed = before.pop() ?? '';
    const nextValue = before.join('') + currentValue.slice(safeEnd);
    return {
      nextValue,
      nextCaret: safeStart - removed.length,
      shouldSubmit: false,
    };
  }

  if (action.type === 'replace-word') {
    const before = currentValue.slice(0, safeStart);
    const match = before.match(/([A-Za-z0-9']+)$/);
    if (match) {
      const wordStart = safeStart - match[1].length;
      const inserted = action.value + ' ';
      const nextValue =
        currentValue.slice(0, wordStart) + inserted + currentValue.slice(safeEnd);
      return {
        nextValue,
        nextCaret: wordStart + inserted.length,
        shouldSubmit: false,
      };
    }
    const inserted = action.value + ' ';
    const nextValue =
      currentValue.slice(0, safeStart) + inserted + currentValue.slice(safeEnd);
    return {
      nextValue,
      nextCaret: safeStart + inserted.length,
      shouldSubmit: false,
    };
  }

  return {
    nextValue: currentValue,
    nextCaret: safeEnd,
    shouldSubmit: false,
  };
}

const COMMON_VOCABULARY = [
  'localhost:3000',
  'localhost:5173',
  'iPhone',
  'Safari',
  'Titanium',
  'Liquid',
  'Glass',
  'Design',
  'Simulator',
  'Hello',
  'Search',
  'Testing',
  'Authentication',
  'Preview',
  'React',
  'TypeScript',
  'Electron',
  'Windows',
  'Keyboard',
  'Gesture',
];

export function getPredictiveSuggestions(textBeforeCaret: string): [string, string, string] {
  const trimmed = textBeforeCaret.trimEnd();
  const match = textBeforeCaret.match(/([A-Za-z0-9:]+)$/);

  if (!match || textBeforeCaret.endsWith(' ')) {
    if (!trimmed) {
      return ['localhost:3000', 'Search', 'iPhone'];
    }
    return ['the', 'with', 'preview'];
  }

  const prefix = match[1].toLowerCase();
  const matches = COMMON_VOCABULARY.filter((w) =>
    w.toLowerCase().startsWith(prefix) && w.toLowerCase() !== prefix
  );

  const fallback = ['the', 'and', 'for'];
  const result = [
    matches[0] ?? match[1],
    matches[1] ?? fallback[0],
    matches[2] ?? fallback[1],
  ];
  return [result[0], result[1], result[2]];
}
