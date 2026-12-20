<script lang="ts">
  import { findFeeling } from '../core/feelings';
  import { createSession } from '../core/session';
  import type { Session } from '../core/types';
  import { provider } from '../providers';
  import { isExample } from '../providers/demo';
  import About from './About.svelte';
  import MapView from './MapView.svelte';
  import Start from './Start.svelte';
  import Summary from './Summary.svelte';

  let session = $state.raw<Session | null>(null);
  let view = $state<'map' | 'summary'>('map');
  let busy = $state(false);
  let error = $state('');
  let about = $state<About>();

  const feeling = $derived(findFeeling(session?.feelingId ?? null));

  async function begin(problem: string, feelingId: string | null) {
    busy = true;
    error = '';
    try {
      session = createSession(problem, feelingId, await provider.suggest({ problem, feelingId }));
      view = 'map';
    } catch {
      error = 'Es konnten keine Vermutungen geladen werden. Versuch es bitte noch einmal.';
    } finally {
      busy = false;
    }
  }

  function restart() {
    const touched = session?.bubbles.some((b) => b.status !== 'open' || Object.values(b.notes).some(Boolean));
    if (touched && !confirm('Neu anfangen? Diese Karte wird nicht gespeichert.')) return;
    session = null;
  }
</script>

<div class="app">
  <header>
    <strong>VisBed</strong>
    <nav>
      {#if session}<button class="btn" onclick={restart}>Neu anfangen</button>{/if}
      <button class="btn" onclick={() => about?.open()}>Über</button>
    </nav>
  </header>

  <main>
    {#if !session}
      <Start {begin} {busy} />
      {#if error}<p class="error" role="alert">{error}</p>{/if}
    {:else}
      <div class="problem">
        <h1>{session.problem}</h1>
        {#if feeling}<p class="muted">{feeling.emoji} Ich fühle mich {feeling.label}</p>{/if}
        {#if provider.id === 'demo' && !isExample(session.problem)}
          <p class="muted small">
            Die Demo arbeitet ohne KI und wertet deinen Text nicht aus. Die Vermutungen sind
            {feeling ? 'nach deinem Gefühl ausgewählt' : 'allgemein gehalten'}.
          </p>
        {/if}
      </div>
      {#if view === 'map'}
        <MapView {session} change={(s) => (session = s)} finish={() => (view = 'summary')} />
      {:else}
        <Summary {session} back={() => (view = 'map')} />
      {/if}
    {/if}
  </main>

  <footer class="muted small">
    Werkzeug zur Selbstreflexion. Keine Diagnose, kein Ersatz für Beratung oder Therapie.
  </footer>
</div>

<About bind:this={about} />

<style>
  .app { min-height: 100dvh; display: flex; flex-direction: column; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 0.6rem 1rem; }
  nav { display: flex; gap: 0.5rem; }
  main { flex: 1; display: flex; flex-direction: column; min-height: 0; }
  .problem { padding: 0 1rem 0.5rem; text-align: center; max-width: 60rem; margin: 0 auto; }
  .problem h1 { font-size: clamp(1.05rem, 2.5vw, 1.4rem); line-height: 1.3; overflow-wrap: anywhere; }
  footer { padding: 0.6rem 1rem; text-align: center; }
  .error { text-align: center; padding: 1rem; }
</style>
