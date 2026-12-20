<script lang="ts">
  import { strongest } from '../core/saved';
  import { setChat, setNote } from '../core/session';
  import { summarize } from '../core/summary';
  import { ORIGIN_TOPIC, PROBLEM_TOPICS, TOPICS } from '../core/topics';
  import type { Bubble, Session } from '../core/types';
  import type { Provider } from '../providers/types';
  import Conversation from './Conversation.svelte';

  let { session, provider, change, onCrisis, back, save, savedAt, dirty }: {
    session: Session;
    provider: Provider;
    change: (s: Session) => void;
    onCrisis: () => void;
    back: () => void;
    /** false, wenn das Passwort-Festlegen oder Entsperren abgebrochen wurde */
    save: (s: Session) => Promise<boolean>;
    /** Wann diese Auswertung zuletzt gespeichert wurde, sonst null. */
    savedAt: string | null;
    /** Gibt es Änderungen seit dem letzten Speichern? */
    dirty: boolean;
  } = $props();

  /** Gründe, die mitspielen, die stärksten zuerst: Hier lohnt die Frage nach der Herkunft. */
  const origins = $derived(strongest(session, 'reason'));
  const told = (b: Bubble) => Boolean(b.chat?.some((m) => m.role === 'user'));

  let summarizing = $state<Record<string, boolean>>({});
  let saving = $state(false);
  let saveError = $state('');

  async function noteFromChat(b: Bubble): Promise<string> {
    if (!provider.summarizeOrigin) return '';
    summarizing[b.id] = true;
    try {
      return await provider.summarizeOrigin(session, b);
    } finally {
      summarizing[b.id] = false;
    }
  }

  async function summarizeOne(b: Bubble) {
    saveError = '';
    try {
      const text = await noteFromChat(b);
      if (text) change(setNote(session, b.id, ORIGIN_TOPIC.id, text));
      else saveError = 'Im Gespräch kam noch nichts zur Herkunft vor.';
    } catch {
      saveError = 'Die Zusammenfassung hat nicht geklappt. Versuch es bitte noch einmal.';
    }
  }

  /** Fehlt bei einem Grund mit Gespräch die Notiz, fasst die KI sie vor dem Speichern zusammen. */
  async function saveAll() {
    saving = true;
    saveError = '';
    const missing = origins.filter((b) => told(b) && !b.notes[ORIGIN_TOPIC.id]?.trim());
    const results = await Promise.allSettled(missing.map((b) => noteFromChat(b)));
    let next = session;
    results.forEach((result, i) => {
      if (result.status === 'fulfilled' && result.value) next = setNote(next, missing[i]!.id, ORIGIN_TOPIC.id, result.value);
    });
    if (results.some((r) => r.status === 'rejected')) saveError = 'Nicht jede Notiz ließ sich zusammenfassen; gespeichert ist trotzdem alles.';
    change(next);
    try {
      if (!(await save(next))) saveError = 'Nicht gespeichert: Dafür braucht es dein Passwort.';
    } catch {
      saveError = 'Speichern hat nicht geklappt.';
    }
    saving = false;
  }

  const time = (iso: string) =>
    new Date(iso).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  const groups = $derived(
    [
      { kind: 'need' as const, title: 'Bedürfnisse', rows: summarize(session, 'need') },
      { kind: 'reason' as const, title: 'Gründe', rows: summarize(session, 'reason') },
    ].filter((g) => g.rows.length),
  );
  const open = $derived(session.bubbles.filter((b) => b.status === 'open').length);
  const notes = $derived([
    ...PROBLEM_TOPICS.filter((t) => session.problemNotes?.[t.id]?.trim()).map((t) => ({
      label: 'Problem',
      topic: t.label,
      text: session.problemNotes![t.id]!,
    })),
    ...session.bubbles.flatMap((b) =>
      TOPICS.filter((t) => t.id !== ORIGIN_TOPIC.id && b.notes[t.id]?.trim()).map((t) => ({ label: b.label, topic: t.label, text: b.notes[t.id]! })),
    ),
  ]);
</script>

<section>
  {#each groups as group}
    <div>
      <h2>{group.title}</h2>
      <table>
        <thead><tr><th>Name</th><th class="num">Spielt mit</th><th class="num">Anteil</th></tr></thead>
        <tbody>
          {#each group.rows as row (row.bubble.id)}
            <tr>
              <td>
                {row.bubble.label}
                <div class="bar" style:width="{row.weight}%" style:background="var(--{group.kind})"></div>
              </td>
              <td class="num">{row.weight} %</td>
              <td class="num"><strong>{row.share} %</strong></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p>Noch nichts mit mehr als 0 % gewichtet.</p>
  {/each}

  {#if groups.length}
    <p class="muted small">
      „Spielt mit“ ist deine Einschätzung, wie stark etwas zu deinem Problem beiträgt. Der Anteil setzt sie ins Verhältnis zu den anderen in derselben Gruppe. Das ist
      eine Momentaufnahme, kein Messwert.
      {#if open}{open === 1 ? 'Eine Vermutung ist' : `${open} Vermutungen sind`} noch offen.{/if}
    </p>
  {/if}

  {#if notes.length}
    <div>
      <h2>Deine Gedanken</h2>
      {#each notes as note}
        <p class="thought"><small class="muted">{note.label} · {note.topic}</small><br />{note.text}</p>
      {/each}
    </div>
  {/if}

  {#if origins.length}
    <div class="origins">
      <h2>Woher kommt das?</h2>
      <p class="muted small">
        Gründe haben oft eine Geschichte: frühere Erlebnisse oder Sätze, die man früh gelernt hat. Schau dir an, was dir
        stimmig erscheint. Du bestimmst, wie tief du gehst.
      </p>
      {#each origins as b, i (b.id)}
        <details open={i === 0}>
          <summary><strong class="reason">{b.label}</strong> <span class="muted small">{b.weight} %</span></summary>
          <div class="origin-body">
            {#if provider.chat}
            <Conversation
              topics={[ORIGIN_TOPIC]}
              notes={b.notes}
              setNote={(topicId, text) => change(setNote(session, b.id, topicId, text))}
              messages={b.chat ?? []}
              setMessages={(m) => change(setChat(session, b.id, m))}
              chat={provider.chat && ((history, signal) => provider.chat!(session, b, history, signal))}
              addRelated={() => {}}
              full
              {onCrisis}
              label={b.label} />
            {/if}
            <label class="note">
              <span class="small muted">Notiz: Woher kommt das bei mir?</span>
              <textarea class="field" rows="3" value={b.notes[ORIGIN_TOPIC.id] ?? ''}
                placeholder={provider.chat ? 'Selbst schreiben oder aus dem Gespräch zusammenfassen lassen' : ORIGIN_TOPIC.prompt}
                oninput={(e) => change(setNote(session, b.id, ORIGIN_TOPIC.id, e.currentTarget.value))}></textarea>
            </label>
            {#if provider.summarizeOrigin && told(b)}
              <button class="btn small summarize" disabled={summarizing[b.id] || saving} onclick={() => summarizeOne(b)}>
                {summarizing[b.id] ? 'Fasse zusammen …' : '✎ Aus dem Gespräch zusammenfassen'}
              </button>
            {/if}
          </div>
        </details>
      {/each}
    </div>
  {/if}

  <div class="questions">
    <h2>Zum Weiterdenken</h2>
    <p>Was überrascht dich daran? Und was wäre ein kleiner nächster Schritt?</p>
  </div>
  <div class="save">
    <button class="btn primary" disabled={saving || (savedAt !== null && !dirty)} onclick={saveAll}>
      {saving ? 'Speichere …' : savedAt && !dirty ? '✓ Gespeichert' : savedAt ? 'Änderungen speichern' : 'Auswertung speichern'}
    </button>
    <button class="btn" onclick={back}>Zurück zur Karte</button>
    <p class="small muted" role="status">
      {#if savedAt}Gespeichert am {time(savedAt)}. Du findest es auf der Startseite und kannst es dort löschen.
      {:else}Speichert Karte, Gespräche und Notizen verschlüsselt, nur auf diesem Gerät.{/if}
    </p>
    {#if saveError}<p class="small error" role="alert">{saveError}</p>{/if}
  </div>
</section>

<style>
  section { width: 100%; max-width: 40rem; margin: 0 auto; padding: 1rem; display: grid; gap: 1.5rem; }
  h2 { font-size: 1.15rem; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 0.8rem; font-weight: 500; color: var(--muted); }
  td { padding: 0.4rem 0; overflow-wrap: anywhere; }
  .num { width: 5rem; text-align: right; font-variant-numeric: tabular-nums; vertical-align: top; }
  .bar { height: 8px; margin-top: 0.25rem; border-radius: 0 4px 4px 0; }
  .thought { margin-top: 0.6rem; white-space: pre-wrap; overflow-wrap: anywhere; }
  .save { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; text-align: center; }
  .save p { flex-basis: 100%; }
  .error { color: var(--reason); font-weight: 600; }
  .note { display: grid; gap: 0.3rem; }
  textarea { resize: vertical; }
  .summarize { justify-self: start; min-height: 36px; padding: 0.3rem 0.8rem; }
  .origins { display: grid; gap: 0.6rem; }
  details { border: 1px solid var(--line); border-radius: 14px; padding: 0.6rem 0.8rem; }
  summary { cursor: pointer; display: flex; gap: 0.5rem; align-items: baseline; }
  strong.reason { color: var(--reason); }
  .origin-body { display: grid; gap: 0.6rem; margin-top: 0.6rem; }
</style>
