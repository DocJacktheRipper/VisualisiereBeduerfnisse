import type { Bubble, BubbleKind, ChatMessage, Session, Suggestion } from './types';

// Alle Änderungen sind reine Funktionen: alte Session rein, neue Session raus.

export const DEFAULT_WEIGHT = 50;
export const MAX_BUBBLES = 12;
/** Anfangs nur wenige Vermutungen, damit es nicht erschlägt. */
export const INITIAL_COUNT = 5;
/** So viele kommen pro Klick auf „Irgendwas fehlt.“ dazu. */
export const MORE_COUNT = 3;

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

const nextId = (session: Session) =>
  Math.max(-1, ...session.bubbles.map((b) => Number(b.id.slice(1)))) + 1;

/** Ergänzt Vorschläge als neue graue Vermutungen, auf Wunsch an einer anderen Bubble hängend. */
export function addSuggestions(session: Session, suggestions: Suggestion[], parentId?: string): Session {
  const start = nextId(session);
  const parent = parentId && session.bubbles.some((b) => b.id === parentId) ? { parentId } : {};
  const added = suggestions.slice(0, MAX_BUBBLES - session.bubbles.length).map(
    (s, i): Bubble => ({ ...s, ...parent, id: `b${start + i}`, status: 'open', weight: null, notes: {}, origin: 'suggested' }),
  );
  return { ...session, bubbles: [...session.bubbles, ...added] };
}

/** Merkt sich, wo die Bubble hingezogen wurde; null gibt den Platz wieder frei. */
export function setPin(session: Session, id: string, pin: { x: number; y: number } | null): Session {
  return {
    ...session,
    bubbles: session.bubbles.map((b) => {
      if (b.id !== id) return b;
      const { pin: _, ...rest } = b;
      return pin ? { ...rest, pin: { x: Math.min(1, Math.max(0, pin.x)), y: Math.min(1, Math.max(0, pin.y)) } } : rest;
    }),
  };
}

export function setProblemChat(session: Session, chat: ChatMessage[]): Session {
  return { ...session, problemChat: chat };
}

export function setProblemNote(session: Session, topicId: string, text: string): Session {
  return { ...session, problemNotes: { ...session.problemNotes, [topicId]: text } };
}

export function setChat(session: Session, id: string, chat: ChatMessage[]): Session {
  return update(session, id, () => ({ chat }));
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
  const next = nextId(session);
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

/** Was an der gelöschten Bubble hing, hängt danach wieder am Problem. */
export function removeBubble(session: Session, id: string): Session {
  return {
    ...session,
    bubbles: session.bubbles
      .filter((b) => b.id !== id)
      .map((b) => {
        if (b.parentId !== id) return b;
        const { parentId: _, ...rest } = b;
        return rest;
      }),
  };
}
