import type { Session } from './types';

/** Eine gespeicherte Auswertung: die ganze Sitzung samt Notizen, woher die Gründe kommen. */
export interface SavedEntry {
  id: string;
  /** ISO-Zeitpunkt des letzten Speicherns */
  savedAt: string;
  session: Session;
}

function isEntry(value: unknown): value is SavedEntry {
  const e = value as SavedEntry;
  return (
    typeof e?.id === 'string' &&
    typeof e.savedAt === 'string' &&
    e.session?.version === 1 &&
    typeof e.session.problem === 'string' &&
    Array.isArray(e.session.bubbles)
  );
}

/** Liest gespeicherte Einträge; Kaputtes wird übersprungen statt alles zu verlieren. */
export function parseSaved(raw: string | null): SavedEntry[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(data) ? data.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Neu oder aktualisiert, der zuletzt gespeicherte Eintrag steht oben. */
export function upsertEntry(list: SavedEntry[], entry: SavedEntry): SavedEntry[] {
  return [entry, ...list.filter((e) => e.id !== entry.id)];
}

export function removeEntry(list: SavedEntry[], id: string): SavedEntry[] {
  return list.filter((e) => e.id !== id);
}

/** Was mitspielt, das Stärkste zuerst (für Vorschau und Auswertung). */
export function strongest(session: Session, kind: 'need' | 'reason') {
  return session.bubbles
    .filter((b) => b.kind === kind && b.status === 'fits' && (b.weight ?? 0) > 0)
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));
}
