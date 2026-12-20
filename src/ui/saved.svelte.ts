import { parseSaved, removeEntry, upsertEntry, type SavedEntry } from '../core/saved';
import type { Session } from '../core/types';

/** Gespeichert wird nur in diesem Browser (localStorage), nirgendwo sonst. */
const STORAGE_KEY = 'visbed.saved';

function read(): SavedEntry[] {
  try {
    return parseSaved(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export const saved = $state({ entries: read() });

function write(entries: SavedEntry[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  saved.entries = entries;
}

/** Speichert die Sitzung; mit `id` wird ein vorhandener Eintrag überschrieben. */
export function saveSession(session: Session, id?: string): SavedEntry {
  const entry: SavedEntry = { id: id ?? crypto.randomUUID(), savedAt: new Date().toISOString(), session };
  write(upsertEntry(saved.entries, entry));
  return entry;
}

export function deleteSaved(id: string) {
  write(removeEntry(saved.entries, id));
}
