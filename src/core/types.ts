// Das Datenmodell. Bewusst reines JSON ohne UI-Bezug: So lässt es sich später
// unverändert speichern, exportieren oder von einer KI erzeugen.

export type BubbleKind = 'reason' | 'need';

/** open = Vermutung (grau), fits = spielt beim Problem mit, rejected = eher nicht */
export type BubbleStatus = 'open' | 'fits' | 'rejected';

/** Was ein Anbieter (Beispiele oder später eine KI) vorschlägt. */
export interface Suggestion {
  kind: BubbleKind;
  label: string;
  /** Als Frage formuliert, nie als Feststellung. */
  question: string;
  /** Ein Satz, wie das allgemein mit so einem Problem zusammenhängen kann. */
  why?: string;
  /** Bezug zur Bedürfnisliste in needs.ts, falls vorhanden. */
  needId?: string;
}

export interface Bubble extends Suggestion {
  id: string;
  status: BubbleStatus;
  /** 0–100, "Wie stark spielt das mit?". null, solange nichts eingeschätzt wurde. */
  weight: number | null;
  /** Eigene Gedanken je Beleuchtungspunkt. */
  notes: Record<string, string>;
  origin: 'suggested' | 'own';
  /** Bubble, aus deren Gespräch dieser Vorschlag entstand. Fehlt: hängt am Problem. */
  parentId?: string;
  /** Von Hand verschoben: Platz relativ zur Kartengröße (0–1). Fehlt: automatisch. */
  pin?: { x: number; y: number };
  /** Gespräch zu dieser Bubble (nur mit KI). */
  chat?: ChatMessage[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface Session {
  version: 1;
  problem: string;
  feelingId: string | null;
  bubbles: Bubble[];
  /** Was die Person über das Problem selbst erzählt hat (Mitte der Karte). */
  problemChat?: ChatMessage[];
  problemNotes?: Record<string, string>;
}
