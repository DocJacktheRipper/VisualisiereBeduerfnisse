<script lang="ts">
  import { findFeeling } from '../core/feelings';
  import { addSuggestions, MAX_BUBBLES, setProblemChat, setProblemNote } from '../core/session';
  import { PROBLEM_OPENER, PROBLEM_TOPICS } from '../core/topics';
  import type { Session } from '../core/types';
  import type { Provider } from '../providers/types';
  import Conversation from './Conversation.svelte';

  let { session, provider, change, close, onCrisis }: {
    session: Session;
    provider: Provider;
    change: (s: Session) => void;
    close: () => void;
    onCrisis: () => void;
  } = $props();

  let heading: HTMLElement;
  $effect(() => heading.focus({ preventScroll: true }));
  const feeling = $derived(findFeeling(session.feelingId));
</script>

<div class="content" role="dialog" aria-labelledby="problem-title">
  <div class="top">
    <div>
      <small class="muted">Dein Problem{feeling ? ` · ${feeling.emoji} ${feeling.label}` : ''}</small>
      <h2 id="problem-title" tabindex="-1" bind:this={heading}>{session.problem}</h2>
    </div>
    <button class="close" aria-label="Pop-up schließen" onclick={close}>⌄</button>
  </div>
  <p class="muted small">
    {provider.chat
      ? 'Erzähl mehr darüber. Je mehr die KI weiß, desto besser passen die Vermutungen.'
      : 'Halte fest, was dir dazu einfällt.'}
  </p>

  <Conversation
    topics={PROBLEM_TOPICS}
    notes={session.problemNotes ?? {}}
    setNote={(topicId, text) => change(setProblemNote(session, topicId, text))}
    messages={session.problemChat ?? []}
    setMessages={(m) => change(setProblemChat(session, m))}
    chat={provider.chat && ((history, signal) => provider.chat!(session, null, history, signal))}
    related={provider.related && ((history, signal) => provider.related!(session, null, history, 2, signal))}
    addRelated={(s) => change(addSuggestions(session, [s]))}
    full={session.bubbles.length >= MAX_BUBBLES}
    {onCrisis}
    opener={PROBLEM_OPENER}
    startOpen
    label="dein Problem" />
</div>

<style>
  .content { display: grid; gap: 0.7rem; padding: 1rem; }
  .top { display: flex; justify-content: space-between; align-items: start; }
  h2 { font-size: 1.1rem; line-height: 1.3; outline: none; overflow-wrap: anywhere; }
  .close { border: 0; background: none; width: 44px; height: 44px; margin: -0.5rem -0.5rem 0 0; font-size: 1.4rem; flex: none; }
</style>
