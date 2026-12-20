<script lang="ts">
  import { DEFAULT_WEIGHT, removeBubble, setNote, setWeight, toggleFits, toggleRejected } from '../core/session';
  import { TOPICS } from '../core/topics';
  import type { Bubble, Session } from '../core/types';
  import { provider } from '../providers';

  let { session, bubble, change, close }: {
    session: Session;
    bubble: Bubble;
    change: (s: Session) => void;
    close: () => void;
  } = $props();

  let topicId = $state<string | null>(null);
  let heading: HTMLElement;
  const topic = $derived(TOPICS.find((t) => t.id === topicId));

  $effect(() => heading.focus({ preventScroll: true }));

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
  <p>{bubble.question}</p>

  <div class="decide">
    <button class="btn" aria-pressed={bubble.status === 'rejected'} onclick={() => change(toggleRejected(session, bubble.id))}>
      <span aria-hidden="true">✕</span> Eher nicht
    </button>
    <button class="btn" aria-pressed={bubble.status === 'fits'} onclick={() => change(toggleFits(session, bubble.id))}>
      <span aria-hidden="true">✓</span> Passt
    </button>
  </div>

  <label class="slider">
    <span><span>Wie sehr trifft das zu?</span><output>{bubble.weight === null ? '–' : `${bubble.weight} %`}</output></span>
    <input type="range" min="0" max="100" step="5" value={bubble.weight ?? DEFAULT_WEIGHT} class={{ unset: bubble.weight === null }}
      style:accent-color="var(--{bubble.kind})"
      oninput={(e) => change(setWeight(session, bubble.id, e.currentTarget.valueAsNumber))} />
  </label>

  <div class="topics">
    {#each TOPICS as t}
      <button class="topic small" aria-pressed={topicId === t.id} onclick={() => (topicId = topicId === t.id ? null : t.id)}>
        {t.label}{bubble.notes[t.id]?.trim() ? ' ●' : ''}
      </button>
    {/each}
  </div>

  {#if topic}
    <label class="note small">
      {topic.prompt}
      <textarea class="field" rows="2" value={bubble.notes[topic.id] ?? ''} placeholder="Deine Gedanken"
        oninput={(e) => change(setNote(session, bubble.id, topic.id, e.currentTarget.value))}></textarea>
    </label>
  {/if}

  {#if !provider.chat}
    <button class="btn" disabled>💬 Darüber sprechen (kommt mit der KI)</button>
  {/if}
  {#if bubble.origin === 'own'}
    <button class="topic small" onclick={remove}>Eigene Bubble löschen</button>
  {/if}
</div>

<style>
  .content { display: grid; gap: 0.7rem; padding: 1rem; }
  .top { display: flex; justify-content: space-between; align-items: start; }
  h2 { font-size: 1.2rem; line-height: 1.2; outline: none; overflow-wrap: anywhere; }
  .close { border: 0; background: none; width: 44px; height: 44px; margin: -0.5rem -0.5rem 0 0; font-size: 1.4rem; }
  .decide { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  [aria-pressed='true'] { background: var(--center); color: var(--on-center); border-color: var(--center); }
  .slider > span { display: flex; justify-content: space-between; }
  output { font-weight: 600; font-variant-numeric: tabular-nums; }
  input[type='range'] { width: 100%; height: 32px; margin: 0; cursor: pointer; }
  .unset { opacity: 0.5; }
  .topics { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .topic { border: 1px solid var(--line); border-radius: 999px; background: none; padding: 0.35rem 0.7rem; }
  .topic[aria-pressed='true'] { background: var(--center); }
  .note { display: grid; gap: 0.3rem; }
  textarea { resize: vertical; }
</style>
