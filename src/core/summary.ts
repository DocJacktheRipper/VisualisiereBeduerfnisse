import type { Bubble, BubbleKind, Session } from './types';

export interface SummaryRow {
  bubble: Bubble;
  weight: number;
  /** Anteil in Prozent innerhalb der Gruppe; alle Anteile ergeben zusammen 100. */
  share: number;
}

export function summarize(session: Session, kind: BubbleKind): SummaryRow[] {
  const rows = session.bubbles
    .filter((b) => b.kind === kind && b.status === 'fits' && (b.weight ?? 0) > 0)
    .map((bubble) => ({ bubble, weight: bubble.weight ?? 0 }))
    .sort((a, b) => b.weight - a.weight);

  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  if (total === 0) return [];

  // Größte Reste aufrunden, damit die Summe genau 100 ist.
  const exact = rows.map((r) => (r.weight / total) * 100);
  const shares = exact.map(Math.floor);
  const missing = 100 - shares.reduce((a, b) => a + b, 0);
  exact
    .map((value, i) => ({ i, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, missing)
    .forEach(({ i }) => shares[i]!++);

  return rows.map((r, i) => ({ ...r, share: shares[i]! }));
}
