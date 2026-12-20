import type { Bubble } from '../../core/types';
import type { Provider } from '../types';
import { ProviderError } from '../types';
import { complete, stream, type MistralConfig } from './client';
import type { ApiMessage } from './prompts';
import { buildChatMessages, buildRelatedMessages, buildSuggestMessages, parseSuggestResult, SUGGEST_SCHEMA } from './prompts';

export const MISTRAL_DEFAULT_MODEL = 'mistral-small-latest';

export function createMistralProvider(config: MistralConfig): Provider {
  async function structured(messages: ApiMessage[], existing: Bubble[], count: number, signal?: AbortSignal) {
    const text = await complete(
      config,
      { messages, temperature: 0.6, max_tokens: 900, response_format: { type: 'json_schema', json_schema: SUGGEST_SCHEMA } },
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
    name: `Mistral (${config.model})`,
    suggest: (context, count, signal) => structured(buildSuggestMessages(context, count), context.bubbles, count, signal),
    related: (session, bubble, messages, count, signal) =>
      structured(buildRelatedMessages(session, bubble, messages, count), session.bubbles, count, signal),
    chat(session, bubble, messages, signal) {
      return stream(config, { messages: buildChatMessages(session, bubble, messages), temperature: 0.7, max_tokens: 500 }, signal);
    },
  };
}
