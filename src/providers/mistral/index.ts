import type { Provider } from '../types';
import { ProviderError } from '../types';
import { complete, stream, type MistralConfig } from './client';
import { buildChatMessages, buildSuggestMessages, parseSuggestResult, SUGGEST_SCHEMA } from './prompts';

export const MISTRAL_DEFAULT_MODEL = 'mistral-small-latest';

export function createMistralProvider(config: MistralConfig): Provider {
  return {
    id: 'mistral',
    name: `Mistral (${config.model})`,
    async suggest(context, count, signal) {
      const text = await complete(
        config,
        {
          messages: buildSuggestMessages(context, count),
          temperature: 0.6,
          max_tokens: 900,
          response_format: { type: 'json_schema', json_schema: SUGGEST_SCHEMA },
        },
        signal,
      );
      try {
        return parseSuggestResult(text, context.bubbles, count);
      } catch {
        throw new ProviderError('Die Antwort von Mistral war unvollständig. Versuch es bitte noch einmal.');
      }
    },
    chat(session, bubble, messages, signal) {
      return stream(config, { messages: buildChatMessages(session, bubble, messages), temperature: 0.7, max_tokens: 500 }, signal);
    },
  };
}
