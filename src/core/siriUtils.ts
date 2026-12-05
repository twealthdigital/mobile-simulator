export type SiriIntent =
  | { type: 'navigate'; target: string; reply: string }
  | { type: 'search'; query: string; reply: string }
  | { type: 'rotate'; reply: string }
  | { type: 'face-id'; reply: string }
  | { type: 'mute'; reply: string }
  | { type: 'volume-up'; reply: string }
  | { type: 'volume-down'; reply: string }
  | { type: 'toggle-touch'; reply: string }
  | { type: 'reload'; reply: string }
  | { type: 'time'; reply: string }
  | { type: 'answer'; reply: string };

export function parseSiriCommand(rawPrompt: string): SiriIntent {
  const prompt = rawPrompt.trim();
  const lower = prompt.toLowerCase();

  if (!lower) {
    return {
      type: 'answer',
      reply: 'Go ahead—ask me to search the web, open localhost:3000, rotate, or trigger Face ID.',
    };
  }

  if (lower.includes('localhost') || /\bhttps?:\/\//.test(lower) || /\b[a-z0-9-]+\.(com|org|dev|io|net)\b/.test(lower)) {
    const match = prompt.match(/(https?:\/\/\S+|localhost:\d+\S*|\b[a-z0-9-]+\.(?:com|org|dev|io|net)\S*)/i);
    const target = match ? match[1] : 'localhost:3000';
    return {
      type: 'navigate',
      target,
      reply: `Opening ${target} in Safari.`,
    };
  }

  if (lower.startsWith('search ') || lower.startsWith('find ') || lower.startsWith('look up ')) {
    const query = prompt.replace(/^(search|find|look up)\s+(for\s+)?/i, '').trim();
    return {
      type: 'search',
      query: query || prompt,
      reply: `Here is what I found for "${query || prompt}".`,
    };
  }

  if (lower.includes('rotate') || lower.includes('landscape') || lower.includes('portrait')) {
    return {
      type: 'rotate',
      reply: 'Rotating the iPhone 18 Pro Max display.',
    };
  }

  if (lower.includes('face id') || lower.includes('unlock') || lower.includes('authenticate')) {
    return {
      type: 'face-id',
      reply: 'Scanning Face ID now.',
    };
  }

  if (lower.includes('mute') || lower.includes('silent')) {
    return {
      type: 'mute',
      reply: 'Toggling Silent Mode.',
    };
  }

  if (lower.includes('volume up') || lower.includes('louder')) {
    return {
      type: 'volume-up',
      reply: 'Turning volume up.',
    };
  }

  if (lower.includes('volume down') || lower.includes('quieter')) {
    return {
      type: 'volume-down',
      reply: 'Turning volume down.',
    };
  }

  if (lower.includes('touch') || lower.includes('drag')) {
    return {
      type: 'toggle-touch',
      reply: 'Toggling Touch & Drag Mode.',
    };
  }

  if (lower.includes('reload') || lower.includes('refresh')) {
    return {
      type: 'reload',
      reply: 'Reloading the current page.',
    };
  }

  if (lower.includes('time') || lower.includes('clock')) {
    const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return {
      type: 'time',
      reply: `It is ${now}.`,
    };
  }

  // Any general question defaults to live web search
  return {
    type: 'search',
    query: prompt,
    reply: `Searching the web for "${prompt}".`,
  };
}
