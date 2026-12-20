<script lang="ts">
  import { addSuggestions, confirmFits, DEFAULT_WEIGHT, MAX_BUBBLES, reject, removeBubble, setChat, setNote, setPin, setWeight } from '../core/session';
  import { TOPICS } from '../core/topics';
  import type { Bubble, Session } from '../core/types';
  import type { Provider } from '../providers/types';
  import Conversation from './Conversation.svelte';

  let { session, bubble, provider, change, close, onCrisis }: {
    session: Session;
    bubble: Bubble;
    provider: Provider;
    change: (s: Session) => void;
    close: () => void;
    onCrisis: () => void;
  } = $props();

  let heading: HTMLElement;
  $effect(() => heading.focus({ preventScroll: true }));

  /** Die Entscheidung schließt das Pop-up: zuerst gewichten, dann bestätigen. */
  function decide(next: Session) {
    change(next);
    close();
  }

  function remove() {
    close();
    change(removeBubble(session, bubble.id));
  }
</script>

<div class="content" role="dialog" aria-labelledby="panel-title">
  <div class="top">
    <div>
      <small class="muted">{bubble.kind === 'need' ? 'Bedürfnis' : 'Grund'}</small>
      <h2 id="panel-title" tabindex="-1" bind:this={heading}>{bubble.label}</h2>
    </div>
    <button class="close" aria-label="Pop-up schließen" onclick={close}>⌄</button>
  </div>
  {#if bubble.why}<p class="why small muted">{bubble.why}</p>{/if}
  <p class="question">{bubble.question}</p>

  <label class="slider">
    <span><span>Wie stark spielt das mit?</span><output>{bubble.weight === null ? '–' : `${bubble.weight} %`}</output></span>
    <input type="range" min="0" max="100" step="5" value={bubble.weight ?? DEFAULT_WEIGHT} class={{ unset: bubble.weight === null }}
      style:accent-color="var(--{bubble.kind})"
      oninput={(e) => change(setWeight(session, bubble.id, e.currentTarget.valueAsNumber))} />
  </label>

  <div class="decide">
    <button class="btn" aria-pressed={bubble.status === 'rejected'} onclick={() => decide(reject(session, bubble.id))}>
      <span aria-hidden="true">✕</span> Passt nicht
    </button>
    <button class="btn primary" aria-pressed={bubble.status === 'fits'} onclick={() => decide(confirmFits(session, bubble.id))}>
      <span aria-hidden="true">✓</span> Spielt mit
    </button>
  </div>

  <Conversation
    topics={TOPICS}
    notes={bubble.notes}
    setNote={(topicId, text) => change(setNote(session, bubble.id, topicId, text))}
    messages={bubble.chat ?? []}
    setMessages={(m) => change(setChat(session, bubble.id, m))}
    chat={provider.chat && ((history, signal) => provider.chat!(session, bubble, history, signal))}
    related={provider.related && ((history, signal) => provider.related!(session, bubble, history, 2, signal))}
    addRelated={(s) => change(addSuggestions(session, [s], bubble.id))}
    full={session.bubbles.length >= MAX_BUBBLES}
    {onCrisis}
    label={bubble.label} />

  {#if bubble.pin}
    <button class="link small" onclick={() => change(setPin(session, bubble.id, null))}>Platz wieder automatisch wählen</button>
  {/if}
  {#if bubble.origin === 'own'}
    <button class="link small" onclick={remove}>Eigene Bubble löschen</button>
  {/if}
</div>

<style>
  .content { display: grid; gap: 0.7rem; padding: 1rem; }
  .top { display: flex; justify-content: space-between; align-items: start; }
  h2 { font-size: 1.2rem; line-height: 1.2; outline: none; overflow-wrap: anywhere; }
  .close { border: 0; background: none; width: 44px; height: 44px; margin: -0.5rem -0.5rem 0 0; font-size: 1.4rem; }
  .why { margin-bottom: -0.3rem; }
  .question { font-weight: 600; }
  .decide { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .decide [aria-pressed='true'] { background: var(--center); color: var(--on-center); border-color: var(--center); }
  .slider > span { display: flex; justify-content: space-between; }
  output { font-weight: 600; font-variant-numeric: tabular-nums; }
  input[type='range'] { width: 100%; height: 32px; margin: 0; cursor: pointer; }
  .unset { opacity: 0.5; }
  .link { justify-self: start; border: 1px solid var(--line); border-radius: 999px; background: none; padding: 0.35rem 0.7rem; }
</style>
