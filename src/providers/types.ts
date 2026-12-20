import type { Bubble, ChatMessage, Session, Suggestion } from '../core/types';

export interface SuggestContext {
  problem: string;
  feelingId: string | null;
  problemChat?: ChatMessage[];
  problemNotes?: Record<string, string>;
  /** Was schon auf der Karte ist, inklusive Bewertung. Neue Vorschläge sollen es ergänzen. */
  bubbles: Bubble[];
}

export interface SuggestResult {
  suggestions: Suggestion[];
  /** true, wenn der Text auf eine akute Krise hindeutet. Die App zeigt dann Hilfsangebote. */
  crisis: boolean;
}

/**
 * Die Anschlussstelle für alles, was Vermutungen liefert: vorbereitete
 * Beispiele, Mistral, später weitere Anbieter oder lokale Modelle.
 */
export interface Provider {
  id: string;
  name: string;
  suggest(context: SuggestContext, count: number, signal?: AbortSignal): Promise<SuggestResult>;
  /** Vorschläge, die im Gespräch zu einer Bubble (null: zum Problem) anklingen (0 bis count). */
  related?(session: Session, bubble: Bubble | null, messages: ChatMessage[], count: number, signal?: AbortSignal): Promise<SuggestResult>;
  /** Fehlt, wenn der Anbieter nicht chatten kann. Liefert die Antwort Stück für Stück. */
  /** Kurze Notiz in Ich-Form, woher ein Grund laut Gespräch kommt; leer, wenn dazu nichts gesagt wurde. */
  summarizeOrigin?(session: Session, bubble: Bubble, signal?: AbortSignal): Promise<string>;
  chat?(session: Session, bubble: Bubble | null, messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<string>;
}

/** Fehler mit einer Meldung, die man so anzeigen kann. */
export class ProviderError extends Error {}
