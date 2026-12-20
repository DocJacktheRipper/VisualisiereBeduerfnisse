<script lang="ts">
  import { FEELINGS, findFeeling } from '../core/feelings';
  import { EXAMPLES } from '../providers/demo';

  let { begin, busy, ai }: { begin: (problem: string, feelingId: string | null) => void; busy: boolean; ai: boolean } = $props();

  let path = $state<'problem' | 'feeling' | null>(null);
  let step = $state<'problem' | 'feeling'>('problem');
  let problem = $state('');
  let feelingId = $state<string | null>(null);

  const feeling = $derived(findFeeling(feelingId));

  function choose(next: 'problem' | 'feeling') {
    path = step = next;
  }

  function submitProblem(event?: Event) {
    event?.preventDefault();
    if (!problem.trim()) return;
    if (path === 'problem') step = 'feeling';
    else begin(problem, feelingId);
  }

  function pickFeeling(id: string | null) {
    feelingId = id;
    if (path === 'feeling') step = 'problem';
    else begin(problem, id);
  }

  function back() {
    if (step === path) path = null;
    else step = path!;
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) submitProblem(event);
  }
</script>

<section>
  {#if !path}
    <p class="kicker muted">VisBed · Visualisierung von Bedürfnissen</p>
    <h1>Was steckt dahinter?</h1>
    <p class="lead">
      Hinter einem Problem oder einem schwierigen Gefühl stecken oft Gründe und Bedürfnisse, die man nicht sofort sieht.
      VisBed macht sie sichtbar, damit du dich und deine Situation besser verstehen und einordnen kannst.
    </p>
    <ol class="steps">
      <li><span>1</span>Erzähl von einem Problem oder wähle ein Gefühl.</li>
      <li><span>2</span>Prüfe die Vermutungen: passt, passt nicht oder wie sehr.</li>
      <li><span>3</span>Sieh, welche Bedürfnisse für dich gerade am meisten zählen.</li>
    </ol>
    <div class="paths">
      <button class="path" onclick={() => choose('problem')}>
        <span aria-hidden="true">💬</span><strong>Ich habe ein Problem</strong>
        <small class="muted">Erzähl kurz, worum es geht</small>
      </button>
      <button class="path" onclick={() => choose('feeling')}>
        <span aria-hidden="true">💛</span><strong>Ich fühle mich gerade …</strong>
        <small class="muted">Starte mit einem Gefühl</small>
      </button>
    </div>
    <p class="note muted small">
      {ai ? 'Die Vorschläge kommen von einer KI und können danebenliegen.' : 'Demo: Die Vorschläge sind vorbereitet, ohne KI.'}
      Du entscheidest, was zutrifft. Kein Ersatz für Beratung oder Therapie.
    </p>
  {:else}
    <div class="chat">
      {#if path === 'feeling' && step === 'problem' && feeling}
        <p class="me">{feeling.emoji} Ich fühle mich {feeling.label}</p>
      {/if}
      {#if path === 'problem' && step === 'feeling'}<p class="me">{problem}</p>{/if}

      {#if step === 'problem'}
        <label class="bot" for="problem">
          {path === 'feeling' ? 'Danke. Worum geht es dabei?' : 'Was beschäftigt dich gerade?'}
        </label>
        <form onsubmit={submitProblem} aria-busy={busy}>
          <!-- svelte-ignore a11y_autofocus -->
          <textarea id="problem" class="field" rows="3" maxlength="300" autofocus bind:value={problem} {onkeydown}
            placeholder="Ein oder zwei Sätze reichen"></textarea>
          <button class="btn primary" disabled={!problem.trim() || busy}>{busy ? 'Einen Moment …' : 'Weiter'}</button>
        </form>
        {#if path === 'problem'}
          <p class="muted small">Oder probiere ein Beispiel:</p>
          <div class="examples">
            {#each EXAMPLES as example}
              <button class="btn example" disabled={busy} onclick={() => begin(example.problem, null)}>{example.problem}</button>
            {/each}
          </div>
        {/if}
      {:else}
        <p class="bot">{path === 'feeling' ? 'Wie fühlst du dich gerade?' : 'Und wie fühlt sich das an?'}</p>
        <div class="feelings">
          {#each FEELINGS as f}
            <button class="feeling" style:--hue={f.hue} disabled={busy} onclick={() => pickFeeling(f.id)}>
              <span aria-hidden="true">{f.emoji}</span>{f.label}
            </button>
          {/each}
        </div>
        {#if path === 'problem'}
          <button class="btn" disabled={busy} onclick={() => pickFeeling(null)}>Überspringen</button>
        {/if}
        {#if busy}<p class="muted" role="status">Einen Moment, die Vermutungen entstehen …</p>{/if}
      {/if}
      <button class="back muted" onclick={back}>← Zurück</button>
    </div>
  {/if}
</section>

<style>
  section { width: 100%; max-width: 46rem; margin: auto; padding: 1rem; }
  h1 { text-align: center; font-size: clamp(1.8rem, 6vw, 2.8rem); line-height: 1.15; }
  .kicker { text-align: center; font-size: 0.9rem; letter-spacing: 0.02em; margin-bottom: 0.4rem; }
  .lead { text-align: center; margin: 0.9rem auto 1.5rem; max-width: 36rem; }
  .steps { list-style: none; padding: 0; margin: 0 auto 2rem; display: grid; gap: 0.5rem; max-width: 30rem; }
  .steps li { display: flex; gap: 0.7rem; align-items: center; }
  .steps span { flex: none; width: 1.8rem; height: 1.8rem; border-radius: 50%; display: grid; place-items: center; background: var(--need); color: var(--on-color); font-weight: 700; font-size: 0.9rem; }
  .note { text-align: center; margin-top: 1.5rem; }
  .paths { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: 1rem; }
  .path { display: grid; gap: 0.25rem; justify-items: center; padding: 2rem 1rem; border: 1px solid var(--line); border-radius: 24px; background: var(--card); transition: transform 0.15s; }
  .path:hover { transform: translateY(-3px); border-color: var(--muted); }
  .path span { font-size: 2.4rem; line-height: 1.2; }
  .chat { display: grid; gap: 1rem; justify-items: start; }
  .bot, .me { padding: 0.7rem 1rem; border-radius: 18px; max-width: 90%; overflow-wrap: anywhere; }
  .bot { background: var(--card); border: 1px solid var(--line); border-bottom-left-radius: 4px; font-size: 1.1rem; }
  .me { justify-self: end; background: var(--center); color: var(--on-center); border-bottom-right-radius: 4px; }
  form { width: 100%; display: grid; gap: 0.75rem; justify-items: end; }
  textarea { resize: vertical; }
  .examples { display: grid; gap: 0.5rem; }
  .example { text-align: left; border-radius: 14px; }
  .feelings { width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(7.2rem, 1fr)); gap: 0.6rem; }
  .feeling { display: grid; justify-items: center; gap: 0.2rem; padding: 0.9rem 0.3rem; border: 2px solid transparent; border-radius: 20px; background: hsl(var(--hue) var(--tile-s) var(--tile-l)); transition: transform 0.15s; }
  .feeling:hover { transform: scale(1.04); border-color: hsl(var(--hue) 45% 55%); }
  .feeling span { font-size: 2rem; line-height: 1.2; }
  .back { border: 0; background: none; padding: 0.6rem 0; }
</style>
