import type { Bubble } from '../../core/types';
import type { Provider } from '../types';
import { ProviderError } from '../types';
import { complete, stream, type MistralConfig } from './client';
import type { ApiMessage } from './prompts';
import { buildChatMessages, buildOriginSummaryMessages, buildRelatedMessages, buildSuggestMessages, parseSuggestResult, SUGGEST_SCHEMA } from './prompts';

export const MISTRAL_DEFAULT_MODEL = 'mistral-small-latest';
/** Large fragt im Gespräch deutlich genauer nach, braucht aber 5 bis 25 Sekunden pro Antwort. */
export const MISTRAL_DEFAULT_CHAT_MODEL = 'mistral-large-latest';

/**
 * Large denkt immer erst nach (mindestens „low“) und braucht dafür Platz im
 * Antwortlimit. Small antwortet ohne Nachdenken am schnellsten; im Vergleich
 * auf sechs Testproblemen brachte Nachdenken dort kaum bessere Vorschläge.
 */
function thinking(model: string) {
  return /large/.test(model) ? { reasoning_effort: 'low' as const, extraTokens: 3500 } : { extraTokens: 0 };
}

export function createMistralProvider(config: MistralConfig): Provider {
  const { extraTokens, ...reasoning } = thinking(config.model);
  const chatModel = config.chatModel || config.model;
  const { extraTokens: chatExtra, ...chatReasoning } = thinking(chatModel);

  async function structured(messages: ApiMessage[], existing: Bubble[], count: number, signal?: AbortSignal) {
    const text = await complete(
      config,
      {
        messages,
        // Niedriger als im Chat: klarere, geradlinigere Formulierungen.
        temperature: 0.35,
        max_tokens: 1400 + extraTokens,
        response_format: { type: 'json_schema', json_schema: SUGGEST_SCHEMA },
        ...reasoning,
      },
      signal,
    );
    try {
      return parseSuggestResult(text, existing, count);
    } catch {
      throw new ProviderError('Die Antwort von Mistral war unvollständig. Versuch es bitte noch einmal.');
    }
  }

  return {
    id: 'mistral',
    name: `Mistral (${config.model}${chatModel !== config.model ? `, Chat: ${chatModel}` : ''})`,
    suggest: (context, count, signal) => structured(buildSuggestMessages(context, count), context.bubbles, count, signal),
    related: (session, bubble, messages, count, signal) =>
      structured(buildRelatedMessages(session, bubble, messages, count), session.bubbles, count, signal),
    async summarizeOrigin(session, bubble, signal) {
      const text = await complete(
        config,
        { messages: buildOriginSummaryMessages(session, bubble), temperature: 0.2, max_tokens: 300 + extraTokens, ...reasoning },
        signal,
      );
      const clean = text.replace(/[*_#`]/g, '').trim();
      return clean === '-' ? '' : clean;
    },
    chat(session, bubble, messages, signal) {
      return stream(
        { ...config, model: chatModel },
        { messages: buildChatMessages(session, bubble, messages), temperature: 0.7, max_tokens: 600 + chatExtra, ...chatReasoning },
        signal,
      );
    },
  };
}
