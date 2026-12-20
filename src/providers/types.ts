import type { Bubble, Session, Suggestion } from '../core/types';

export interface SuggestInput {
  problem: string;
  feelingId: string | null;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

/**
 * Die Anschlussstelle für alles, was Vermutungen liefert. Die Demo nutzt
 * vorbereitete Beispiele; eine KI (eigene API, Ollama …) wird später als
 * weitere Datei in diesem Ordner ergänzt, ohne die Oberfläche umzubauen.
 */
export interface Provider {
  id: string;
  name: string;
  suggest(input: SuggestInput): Promise<Suggestion[]>;
  /** Fehlt, wenn der Anbieter nicht chatten kann. Das Pop-up zeigt das dann an. */
  chat?(session: Session, bubble: Bubble, messages: ChatMessage[]): AsyncIterable<string>;
}
