import { demoProvider } from '../providers/demo';
import { createMistralProvider, MISTRAL_DEFAULT_CHAT_MODEL, MISTRAL_DEFAULT_MODEL } from '../providers/mistral';
import type { Provider } from '../providers/types';

export type Region = 'eu' | 'global';

interface Stored {
  provider: 'demo' | 'mistral';
  apiKey: string;
  remember: boolean;
  region: Region;
  model: string;
  chatModel: string;
}

const STORAGE_KEY = 'visbed.settings';

function load(): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Stored | null;
  } catch {
    return null;
  }
}

const saved = load();

export const settings = $state<Stored>({
  provider: saved?.provider ?? 'demo',
  apiKey: saved?.remember ? saved.apiKey : '',
  remember: saved?.remember ?? false,
  region: saved?.region ?? 'eu',
  model: saved?.model || MISTRAL_DEFAULT_MODEL,
  chatModel: saved?.chatModel || MISTRAL_DEFAULT_CHAT_MODEL,
});

/** Nur im Entwicklungsserver: Schlüssel aus .env, bleibt auf dem Server. */
export const devKey = $state({ available: false });

export function saveSettings() {
  // Der Schlüssel wird nur gespeichert, wenn man das ausdrücklich will.
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, apiKey: settings.remember ? settings.apiKey : '' }));
}

export async function detectDevKey() {
  if (!import.meta.env.DEV) return;
  try {
    const response = await fetch('/api/mistral/status');
    devKey.available = response.ok && ((await response.json()) as { configured?: boolean }).configured === true;
  } catch {
    devKey.available = false;
  }
  // Erster Start im Entwicklungsserver mit Schlüssel: gleich mit KI.
  if (devKey.available && !saved) settings.provider = 'mistral';
}

export const mistralReady = () => Boolean(settings.apiKey.trim() || devKey.available);

export function currentProvider(): Provider {
  if (settings.provider !== 'mistral' || !mistralReady()) return demoProvider;
  const key = settings.apiKey.trim();
  return createMistralProvider({
    apiKey: key,
    baseUrl: key ? `https://api${settings.region === 'eu' ? '.eu' : ''}.mistral.ai` : `/api/mistral/${settings.region}`,
    model: settings.model.trim() || MISTRAL_DEFAULT_MODEL,
    chatModel: settings.chatModel.trim() || MISTRAL_DEFAULT_CHAT_MODEL,
  });
}
