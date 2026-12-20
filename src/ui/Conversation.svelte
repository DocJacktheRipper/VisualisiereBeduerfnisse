<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { ChatMessage, Suggestion } from '../core/types';
  import { ProviderError, type SuggestResult } from '../providers/types';

  interface Topic {
    id: string;
    label: string;
    prompt: string;
  }

  let {
    topics,
    notes,
    setNote,
    messages,
    setMessages,
    chat,
    related: findRelatedFn,
    addRelated,
    full,
    onCrisis,
    opener,
    startOpen = false,
    label,
  }: {
    topics: readonly Topic[];
    notes: Record<string, string>;
    setNote: (topicId: string, text: string) => void;
    messages: ChatMessage[];
    setMessages: (messages: ChatMessage[]) => void;
    /** Fehlt ohne KI: Dann öffnen Beleuchtungspunkte ein Notizfeld. */
    chat?: (history: ChatMessage[], signal: AbortSignal) => AsyncIterable<string>;
    related?: (history: ChatMessage[], signal: AbortSignal) => Promise<SuggestResult>;
    addRelated: (suggestion: Suggestion) => void;
    full: boolean;
    onCrisis: () => void;
    /** Unsichtbare Bitte an die KI, das Gespräch mit einer Frage zu eröffnen. */
    opener?: string;
    startOpen?: boolean;
    label: string;
  } = $props();

  let topicId = $state<string | null>(null);
  // Die Komponente wird je Gegenstand neu erzeugt, der Startwert genügt.
  let chatOpen = $state(untrack(() => startOpen || messages.length > 0));
  let draft = $state('');
  let streaming = $state<string | null>(null);
  let chatError = $state('');
  let related = $state<Suggestion[]>([]);
  let relatedLoading = $state(false);
  let log = $state<HTMLElement>();
  let form = $state<HTMLElement>();
  let controller: AbortController | null = null;
  let relatedController: AbortController | null = null;

  const topic = $derived(topics.find((t) => t.id === topicId));

  $effect(() => () => {
    controller?.abort();
    relatedController?.abort();
  });
  $effect(() => {
    void messages.length;
    void streaming;
    log?.scrollTo({ top: log.scrollHeight });
    form?.scrollIntoView({ block: 'nearest' });
  });

  onMount(() => {
    if (chat && opener && !messages.length) respond([], [{ role: 'user', text: opener }]);
  });

  /** Holt eine Antwort. `hidden` geht an die KI, wird aber nicht gespeichert. */
  async function respond(history: ChatMessage[], hidden: ChatMessage[] = []) {
    if (!chat) return;
    chatError = '';
    controller = new AbortController();
    streaming = '';
    try {
      for await (const piece of chat([...hidden, ...history], controller.signal)) streaming += piece;
      const answer = streaming.trim();
      if (!answer) {
        chatError = 'Keine Antwort erhalten. Versuch es bitte noch einmal.';
        return;
      }
      const updated = [...history, { role: 'assistant' as const, text: answer }];
      setMessages(updated);
      if (history.some((m) => m.role === 'user')) suggestRelated(updated);
    } catch (e) {
      if (!controller.signal.aborted) chatError = e instanceof ProviderError ? e.message : 'Die Antwort ist abgebrochen.';
    } finally {
      streaming = null;
      controller = null;
    }
  }

  function send(text: string) {
    const clean = text.trim();
    if (!clean || !chat || streaming !== null) return;
    chatOpen = true;
    draft = '';
    const history: ChatMessage[] = [...messages, { role: 'user', text: clean }];
    setMessages(history);
    respond(history);
  }

  async function suggestRelated(history: ChatMessage[]) {
    if (!findRelatedFn || full) return;
    relatedController?.abort();
    relatedController = new AbortController();
    relatedLoading = true;
    try {
      const result = await findRelatedFn(history, relatedController.signal);
      if (result.crisis) onCrisis();
      related = [...related.filter((r) => !result.suggestions.some((s) => s.label === r.label)), ...result.suggestions].slice(-4);
    } catch {
      // Zusatzvorschläge sind optional; ein Fehler hier stört das Gespräch nicht.
    } finally {
      relatedLoading = false;
    }
  }

  function take(suggestion: Suggestion) {
    addRelated(suggestion);
    related = related.filter((r) => r !== suggestion);
  }

  // Mit KI startet ein Beleuchtungspunkt den Chat, ohne KI öffnet er ein Notizfeld.
  function pickTopic(t: Topic) {
    if (chat) send(t.label);
    else topicId = topicId === t.id ? null : t.id;
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send(draft);
    }
  }
</script>

<div class="topics">
  {#each topics as t}
    <button class="topic small" aria-pressed={!chat && topicId === t.id} disabled={streaming !== null} onclick={() => pickTopic(t)}>
      {t.label}{!chat && notes[t.id]?.trim() ? ' ●' : ''}
    </button>
  {/each}
</div>

{#if topic && !chat}
  <label class="note small">
    {topic.prompt}
    <textarea class="field" rows="2" value={notes[topic.id] ?? ''} placeholder="Deine Gedanken"
      oninput={(e) => setNote(topic.id, e.currentTarget.value)}></textarea>
  </label>
{/if}

{#if !chat}
  <button class="btn" disabled>💬 Darüber sprechen (nur mit KI)</button>
{:else if !chatOpen}
  <button class="btn" onclick={() => (chatOpen = true)}>💬 Darüber sprechen</button>
{:else}
  <div class="chat">
    <div class="log" bind:this={log} role="log" aria-live="polite" aria-label="Gespräch zu {label}">
      {#if !messages.length && streaming === null}<p class="muted small">Schreib, was dir dazu einfällt, oder wähle oben einen Punkt.</p>{/if}
      {#each messages as m}
        <p class={m.role}>{m.text}</p>
      {/each}
      {#if streaming !== null}<p class={['assistant', { thinking: !streaming }]}>{streaming || 'denkt nach …'}</p>{/if}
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
            <button class="btn add" disabled={full} onclick={() => take(s)} aria-label="{s.label} auf die Karte">+ Karte</button>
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

<style>
  .topics { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .topic { border: 1px solid var(--line); border-radius: 999px; background: none; padding: 0.35rem 0.7rem; }
  .topic:disabled { opacity: 0.5; }
  .topic[aria-pressed='true'] { background: var(--center); color: var(--on-center); border-color: var(--center); }
  .note { display: grid; gap: 0.3rem; }
  textarea { resize: vertical; }
  .chat { display: grid; gap: 0.5rem; }
  .log { display: grid; gap: 0.5rem; max-height: 260px; overflow-y: auto; padding: 0.2rem; }
  .log p { padding: 0.5rem 0.75rem; border-radius: 14px; max-width: 92%; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.95rem; }
  .log .user { justify-self: end; background: var(--center); color: var(--on-center); border-bottom-right-radius: 4px; }
  .log .assistant { justify-self: start; background: var(--surface); border: 1px solid var(--line); border-bottom-left-radius: 4px; }
  .log .thinking { color: var(--muted); font-style: italic; }
  .chat form { display: grid; gap: 0.4rem; justify-items: end; }
  .error { color: var(--reason); font-weight: 600; }
  .related { display: grid; gap: 0.4rem; padding: 0.6rem; border: 1px dashed var(--open-line); border-radius: 14px; }
  .suggestion { display: flex; gap: 0.5rem; align-items: center; justify-content: space-between; }
  .suggestion > div { display: grid; }
  .suggestion strong.need { color: var(--need); }
  .suggestion strong.reason { color: var(--reason); }
  .add { flex: none; min-height: 36px; padding: 0.3rem 0.7rem; }
</style>
