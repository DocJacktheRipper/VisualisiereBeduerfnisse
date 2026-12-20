<script lang="ts">
  import { onMount } from 'svelte';
  import { findFeeling } from '../core/feelings';
  import { addSuggestions, createSession, INITIAL_COUNT, MORE_COUNT } from '../core/session';
  import type { Session } from '../core/types';
  import { isExample } from '../providers/demo';
  import { ProviderError } from '../providers/types';
  import About from './About.svelte';
  import MapView from './MapView.svelte';
  import Settings from './Settings.svelte';
  import { currentProvider, detectDevKey } from './settings.svelte';
  import Start from './Start.svelte';
  import Summary from './Summary.svelte';
  import Lock from './Lock.svelte';
  import { askForMigration, askForUnlock, lockVault, saveSession, startAutoLock, vault } from './vault.svelte';
  import type { SavedEntry } from '../core/saved';

  let session = $state.raw<Session | null>(null);
  /** Gespeicherter Stand dieser Sitzung (Kennung, Zeitpunkt und genau das gespeicherte Objekt). */
  let stored = $state.raw<{ id: string; savedAt: string; session: Session } | null>(null);
  const dirty = $derived(stored !== null && stored.session !== session);
  let view = $state<'map' | 'summary'>('map');
  let busy = $state(false);
  let error = $state('');
  let crisis = $state(false);
  let about = $state<About>();
  let settingsDialog = $state<Settings>();

  const provider = $derived(currentProvider());
  const feeling = $derived(findFeeling(session?.feelingId ?? null));

  onMount(() => {
    detectDevKey();
    startAutoLock();
    askForMigration();
    askForUnlock();
  });

  async function save(s: Session) {
    const entry = await saveSession(s, stored?.id);
    if (entry) stored = entry;
    return Boolean(entry);
  }

  const message = (e: unknown) =>
    e instanceof ProviderError ? e.message : 'Es konnten keine Vermutungen geladen werden. Versuch es bitte noch einmal.';

  async function begin(problem: string, feelingId: string | null) {
    busy = true;
    error = '';
    try {
      const result = await provider.suggest({ problem, feelingId, bubbles: [] }, INITIAL_COUNT);
      session = createSession(problem, feelingId, result.suggestions);
      stored = null;
      crisis = result.crisis;
      view = 'map';
    } catch (e) {
      error = message(e);
    } finally {
      busy = false;
    }
  }

  /** „Irgendwas fehlt.“ Liefert eine Meldung, falls nichts dazukam. */
  async function more(): Promise<string> {
    if (!session) return '';
    try {
      const result = await provider.suggest(session, MORE_COUNT);
      crisis ||= result.crisis;
      session = addSuggestions(session, result.suggestions);
      return result.suggestions.length ? '' : 'Keine weiteren Vorschläge. Du kannst eigene Bubbles ergänzen.';
    } catch (e) {
      return message(e);
    }
  }

  function openSaved(entry: SavedEntry) {
    session = entry.session;
    stored = entry;
    crisis = false;
    view = 'summary';
  }

  function restart() {
    const touched =
      session?.problemChat?.length ||
      Object.values(session?.problemNotes ?? {}).some(Boolean) ||
      session?.bubbles.some(
        (b) => b.status !== 'open' || Object.values(b.notes).some(Boolean) || b.chat?.length,
      );
    const unsaved = stored ? dirty : touched;
    if (unsaved && !confirm('Neu anfangen? Nicht gespeicherte Änderungen gehen verloren.')) return;
    session = null;
    stored = null;
    crisis = false;
  }
</script>

<div class="app">
  <header>
    <button class="brand" onclick={restart} aria-label="VisBed, zum Anfang">VisBed</button>
    <nav>
      {#if session}<button class="btn" onclick={restart}>Neu anfangen</button>{/if}
      <button class="btn" onclick={() => settingsDialog?.open()}>
        <span class={["dot", { ai: provider.id !== "demo" }]} aria-hidden="true"></span>
        {provider.id === 'demo' ? 'Demo' : 'KI'}<span class="wide">&nbsp;· Einstellungen</span>
      </button>
      <button class="btn" onclick={() => about?.open()}>Über</button>
      {#if vault.status === 'open'}<button class="btn" onclick={lockVault} aria-label="App sperren">🔒<span class="wide">&nbsp;Sperren</span></button>{/if}
    </nav>
  </header>

  <main>
    {#if !session}
      <Start {begin} {busy} open={openSaved} />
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
        {#if crisis}
          <p class="crisis" role="alert">
            Es klingt, als ginge es dir gerade sehr schlecht. Bitte sprich mit einem Menschen: Die Telefonseelsorge ist
            kostenlos und rund um die Uhr da, <a href="tel:08001110111">0800 111 0 111</a>. In akuter Gefahr wähle
            <a href="tel:112">112</a>.
          </p>
        {/if}
      </div>
      {#if view === 'map'}
        <MapView {session} {provider} change={(s) => (session = s)} {more} finish={() => (view = 'summary')}
          onCrisis={() => (crisis = true)} />
      {:else}
        <Summary {session} {provider} change={(s) => (session = s)} onCrisis={() => (crisis = true)} back={() => (view = 'map')}
          {save} savedAt={stored?.savedAt ?? null} {dirty} />
      {/if}
    {/if}
  </main>

  <footer class="muted small">
    Werkzeug zur Selbstreflexion{provider.id === 'demo' ? '' : ', KI-gestützt und daher nicht fehlerfrei'}. Keine Diagnose, kein
    Ersatz für Beratung oder Therapie.
  </footer>
</div>

<About bind:this={about} ai={provider.id !== 'demo'} />
<Settings bind:this={settingsDialog} />
{#if vault.request}<Lock />{/if}

<style>
  .app { min-height: 100dvh; display: flex; flex-direction: column; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.6rem 1rem; }
  .brand { border: 0; background: none; font-weight: 700; font-size: 1.05rem; padding: 0.5rem 0; }
  nav { display: flex; gap: 0.5rem; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 0.4rem; background: var(--open-line); }
  .dot.ai { background: var(--need); }
  @media (max-width: 560px) { .wide { display: none; } }
  main { flex: 1; display: flex; flex-direction: column; min-height: 0; }
  .problem { padding: 0 1rem 0.5rem; text-align: center; max-width: 60rem; margin: 0 auto; display: grid; gap: 0.3rem; }
  .problem h1 { font-size: clamp(1.05rem, 2.5vw, 1.4rem); line-height: 1.3; overflow-wrap: anywhere; }
  .crisis { padding: 0.7rem 1rem; border-radius: 14px; background: var(--card); border: 2px solid var(--reason); text-align: left; }
  .crisis a { color: inherit; font-weight: 700; }
  footer { padding: 0.6rem 1rem; text-align: center; }
  .error { text-align: center; padding: 1rem; }
</style>
