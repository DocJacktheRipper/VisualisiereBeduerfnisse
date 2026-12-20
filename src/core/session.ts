import type { Bubble, BubbleKind, Session, Suggestion } from './types';

// Alle Änderungen sind reine Funktionen: alte Session rein, neue Session raus.

export const DEFAULT_WEIGHT = 50;
export const MAX_BUBBLES = 12;

export function createSession(
  problem: string,
  feelingId: string | null,
  suggestions: Suggestion[],
): Session {
  return {
    version: 1,
    problem: problem.trim(),
    feelingId,
    bubbles: suggestions
      .slice(0, MAX_BUBBLES)
      .map((s, i) => ({ ...s, id: `b${i}`, status: 'open', weight: null, notes: {}, origin: 'suggested' })),
  };
}

function update(session: Session, id: string, change: (b: Bubble) => Partial<Bubble>): Session {
  return {
    ...session,
    bubbles: session.bubbles.map((b) => (b.id === id ? { ...b, ...change(b) } : b)),
  };
}

/** Nochmal antippen nimmt die Entscheidung zurück. */
export function toggleFits(session: Session, id: string): Session {
  return update(session, id, (b) =>
    b.status === 'fits'
      ? { status: 'open', weight: null }
      : { status: 'fits', weight: b.weight ?? DEFAULT_WEIGHT },
  );
}

export function toggleRejected(session: Session, id: string): Session {
  return update(session, id, (b) =>
    b.status === 'rejected' ? { status: 'open', weight: null } : { status: 'rejected', weight: null },
  );
}

/** Wer den Slider bewegt, sagt damit auch: Das trifft (so sehr) zu. */
export function setWeight(session: Session, id: string, weight: number): Session {
  const clamped = Math.round(Math.min(100, Math.max(0, weight)));
  return update(session, id, () => ({ status: 'fits', weight: clamped }));
}

export function setNote(session: Session, id: string, topicId: string, text: string): Session {
  return update(session, id, (b) => ({ notes: { ...b.notes, [topicId]: text } }));
}

export function addOwnBubble(session: Session, label: string, kind: BubbleKind): Session {
  const clean = label.trim();
  if (!clean || session.bubbles.length >= MAX_BUBBLES) return session;
  const next = Math.max(-1, ...session.bubbles.map((b) => Number(b.id.slice(1)))) + 1;
  return {
    ...session,
    bubbles: [
      ...session.bubbles,
      {
        id: `b${next}`,
        kind,
        label: clean,
        question: 'Wie sehr spielt das für dich eine Rolle?',
        status: 'fits',
        weight: DEFAULT_WEIGHT,
        notes: {},
        origin: 'own',
      },
    ],
  };
}

export function removeBubble(session: Session, id: string): Session {
  return { ...session, bubbles: session.bubbles.filter((b) => b.id !== id) };
}
