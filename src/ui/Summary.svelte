<script lang="ts">
  import { summarize } from '../core/summary';
  import { PROBLEM_TOPICS, TOPICS } from '../core/topics';
  import type { Session } from '../core/types';

  let { session, back }: { session: Session; back: () => void } = $props();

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
      TOPICS.filter((t) => b.notes[t.id]?.trim()).map((t) => ({ label: b.label, topic: t.label, text: b.notes[t.id]! })),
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

  <div class="questions">
    <h2>Zum Weiterdenken</h2>
    <p>Was überrascht dich daran? Und was wäre ein kleiner nächster Schritt?</p>
  </div>
  <button class="btn primary" onclick={back}>Zurück zur Karte</button>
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
  button { justify-self: center; }
</style>
