<script lang="ts">
  import { untrack } from 'svelte';
  import { addSuggestions, DEFAULT_WEIGHT, MAX_BUBBLES, removeBubble, setChat, setNote, setPin, setWeight, toggleFits, toggleRejected } from '../core/session';
  import { TOPICS } from '../core/topics';
  import type { Bubble, ChatMessage, Session, Suggestion } from '../core/types';
  import { ProviderError, type Provider } from '../providers/types';

  let { session, bubble, provider, change, close, onCrisis }: {
    session: Session;
    bubble: Bubble;
    provider: Provider;
    change: (s: Session) => void;
    close: () => void;
    onCrisis: () => void;
  } = $props();

  /** Vorschläge aus dem Gespräch; erscheinen erst nach Tippen auf der Karte. */
  let related = $state<Suggestion[]>([]);
  let relatedLoading = $state(false);
  let relatedController: AbortController | null = null;
  const full = $derived(session.bubbles.length >= MAX_BUBBLES);

  async function findRelated(history: ChatMessage[]) {
    if (!provider.related || full) return;
    relatedController?.abort();
    relatedController = new AbortController();
    relatedLoading = true;
    try {
      const result = await provider.related(session, bubble, history, 2, relatedController.signal);
      if (result.crisis) onCrisis();
      const known = new Set([...session.bubbles.map((b) => b.label.toLowerCase())]);
      related = [...related.filter((r) => !result.suggestions.some((s) => s.label === r.label)), ...result.suggestions]
        .filter((s) => !known.has(s.label.toLowerCase()))
        .slice(-4);
    } catch {
      // Zusatzvorschläge sind optional; ein Fehler hier stört das Gespräch nicht.
    } finally {
      relatedLoading = false;
    }
  }

  function addRelated(suggestion: Suggestion) {
    change(addSuggestions(session, [suggestion], bubble.id));
    related = related.filter((r) => r !== suggestion);
  }

  let topicId = $state<string | null>(null);
  // Das Pop-up wird je Bubble neu erzeugt, der Startwert genügt.
  let chatOpen = $state(untrack(() => Boolean(bubble.chat?.length)));
  let draft = $state('');
  let streaming = $state<string | null>(null);
  let chatError = $state('');
  let heading: HTMLElement;
  let log = $state<HTMLElement>();
  let controller: AbortController | null = null;

  const topic = $derived(TOPICS.find((t) => t.id === topicId));
  const canChat = $derived(Boolean(provider.chat));
  const messages = $derived(bubble.chat ?? []);

  $effect(() => heading.focus({ preventScroll: true }));
  // Laufende Anfragen abbrechen, wenn das Pop-up schließt.
  $effect(() => () => {
    controller?.abort();
    relatedController?.abort();
  });
  let form = $state<HTMLElement>();
  $effect(() => {
    void messages.length;
    void streaming;
    log?.scrollTo({ top: log.scrollHeight });
    // Eingabefeld im (scrollbaren) Pop-up sichtbar halten.
    form?.scrollIntoView({ block: 'nearest' });
  });

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || !provider.chat || streaming !== null) return;
    chatOpen = true;
    chatError = '';
    draft = '';
    const history: ChatMessage[] = [...messages, { role: 'user', text: clean }];
    change(setChat(session, bubble.id, history));
    controller = new AbortController();
    streaming = '';
    try {
      for await (const piece of provider.chat(session, bubble, history, controller.signal)) streaming += piece;
      const answer = streaming.trim();
      if (answer) {
        const full = [...history, { role: 'assistant' as const, text: answer }];
        change(setChat(session, bubble.id, full));
        findRelated(full);
      } else chatError = 'Keine Antwort erhalten. Versuch es bitte noch einmal.';
    } catch (e) {
      if (!controller.signal.aborted) chatError = e instanceof ProviderError ? e.message : 'Die Antwort ist abgebrochen.';
    } finally {
      streaming = null;
      controller = null;
    }
  }

  // Mit KI startet ein Beleuchtungspunkt den Chat, ohne KI öffnet er ein Notizfeld.
  function pickTopic(id: string, label: string) {
    if (canChat) send(label);
    else topicId = topicId === id ? null : id;
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send(draft);
    }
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

  <div class="decide">
    <button class="btn" aria-pressed={bubble.status === 'rejected'} onclick={() => change(toggleRejected(session, bubble.id))}>
      <span aria-hidden="true">✕</span> Eher nicht
    </button>
    <button class="btn" aria-pressed={bubble.status === 'fits'} onclick={() => change(toggleFits(session, bubble.id))}>
      <span aria-hidden="true">✓</span> Spielt mit
    </button>
  </div>

  <label class="slider">
    <span><span>Wie stark spielt das mit?</span><output>{bubble.weight === null ? '–' : `${bubble.weight} %`}</output></span>
    <input type="range" min="0" max="100" step="5" value={bubble.weight ?? DEFAULT_WEIGHT} class={{ unset: bubble.weight === null }}
      style:accent-color="var(--{bubble.kind})"
      oninput={(e) => change(setWeight(session, bubble.id, e.currentTarget.valueAsNumber))} />
  </label>

  <div class="topics">
    {#each TOPICS as t}
      <button class="topic small" aria-pressed={!canChat && topicId === t.id} disabled={streaming !== null}
        onclick={() => pickTopic(t.id, t.label)}>
        {t.label}{!canChat && bubble.notes[t.id]?.trim() ? ' ●' : ''}
      </button>
    {/each}
  </div>

  {#if topic && !canChat}
    <label class="note small">
      {topic.prompt}
      <textarea class="field" rows="2" value={bubble.notes[topic.id] ?? ''} placeholder="Deine Gedanken"
        oninput={(e) => change(setNote(session, bubble.id, topic.id, e.currentTarget.value))}></textarea>
    </label>
  {/if}

  {#if !canChat}
    <button class="btn" disabled>💬 Darüber sprechen (nur mit KI)</button>
  {:else if !chatOpen}
    <button class="btn" onclick={() => (chatOpen = true)}>💬 Darüber sprechen</button>
  {:else}
    <div class="chat">
      <div class="log" bind:this={log} role="log" aria-live="polite" aria-label="Gespräch zu {bubble.label}">
        {#if !messages.length}<p class="muted small">Schreib, was dir dazu einfällt, oder wähle oben einen Punkt.</p>{/if}
        {#each messages as m}
          <p class={m.role}>{m.text}</p>
        {/each}
        {#if streaming !== null}<p class="assistant">{streaming || '…'}</p>{/if}
      </div>
      {#if chatError}<p class="error small" role="alert">{chatError}</p>{/if}
      {#if related.length || relatedLoading}
        <div class="related" aria-live="polite">
          <p class="small muted">{relatedLoading && !related.length ? 'Schaue, ob noch etwas mitschwingt …' : 'Könnte auch mitspielen:'}</p>
          {#each related as s (s.label)}
            <div class="suggestion">
              <div>
                <strong class={s.kind}>{s.label}</strong>
                <span class="small muted">{s.kind === 'need' ? 'Bedürfnis' : 'Grund'} · {s.question}</span>
              </div>
              <button class="btn add" disabled={full} onclick={() => addRelated(s)} aria-label="{s.label} auf die Karte">+ Karte</button>
            </div>
          {/each}
          {#if full}<p class="small muted">Die Karte ist voll.</p>{/if}
        </div>
      {/if}
      <form bind:this={form} onsubmit={(e) => { e.preventDefault(); send(draft); }}>
        <textarea class="field" rows="2" maxlength="1000" aria-label="Nachricht" placeholder="Deine Nachricht"
          bind:value={draft} {onkeydown}></textarea>
        <button class="btn primary" disabled={!draft.trim() || streaming !== null}>Senden</button>
      </form>
    </div>
  {/if}

  {#if bubble.pin}
    <button class="topic small" onclick={() => change(setPin(session, bubble.id, null))}>Platz wieder automatisch wählen</button>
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
  .why { margin-bottom: -0.3rem; }
  .question { font-weight: 600; }
  .decide { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  [aria-pressed='true'] { background: var(--center); color: var(--on-center); border-color: var(--center); }
  .slider > span { display: flex; justify-content: space-between; }
  output { font-weight: 600; font-variant-numeric: tabular-nums; }
  input[type='range'] { width: 100%; height: 32px; margin: 0; cursor: pointer; }
  .unset { opacity: 0.5; }
  .topics { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .topic { border: 1px solid var(--line); border-radius: 999px; background: none; padding: 0.35rem 0.7rem; }
  .topic:disabled { opacity: 0.5; }
  .note { display: grid; gap: 0.3rem; }
  textarea { resize: vertical; }
  .chat { display: grid; gap: 0.5rem; }
  .log { display: grid; gap: 0.5rem; max-height: 240px; overflow-y: auto; padding: 0.2rem; }
  .log p { padding: 0.5rem 0.75rem; border-radius: 14px; max-width: 92%; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.95rem; }
  .log .user { justify-self: end; background: var(--center); color: var(--on-center); border-bottom-right-radius: 4px; }
  .log .assistant { justify-self: start; background: var(--surface); border: 1px solid var(--line); border-bottom-left-radius: 4px; }
  .chat form { display: grid; gap: 0.4rem; justify-items: end; }
  .error { color: var(--reason); font-weight: 600; }
  .related { display: grid; gap: 0.4rem; padding: 0.6rem; border: 1px dashed var(--open-line); border-radius: 14px; }
  .suggestion { display: flex; gap: 0.5rem; align-items: center; justify-content: space-between; }
  .suggestion > div { display: grid; }
  .suggestion strong.need { color: var(--need); }
  .suggestion strong.reason { color: var(--reason); }
  .add { flex: none; min-height: 36px; padding: 0.3rem 0.7rem; }
</style>
