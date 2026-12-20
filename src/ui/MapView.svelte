<script lang="ts">
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion, Tween } from 'svelte/motion';
  import { layoutMap, type Layout, type Node } from '../core/layout';
  import { addOwnBubble, MAX_BUBBLES, setPin } from '../core/session';
  import type { BubbleKind, Session } from '../core/types';
  import type { Provider } from '../providers/types';
  import BubblePanel from './BubblePanel.svelte';
  import ProblemPanel from './ProblemPanel.svelte';

  /** Auswahl-Kennung für das Problem in der Mitte. */
  const PROBLEM = 'problem';

  let { session, provider, change, more, finish, onCrisis }: {
    session: Session;
    provider: Provider;
    change: (s: Session) => void;
    more: () => Promise<string>;
    finish: () => void;
    onCrisis: () => void;
  } = $props();

  let loadingMore = $state(false);
  let moreMessage = $state('');

  async function askMore() {
    selected = null;
    loadingMore = true;
    moreMessage = '';
    moreMessage = await more();
    loadingMore = false;
  }

  const PANEL_WIDTH = 330;
  /** Ab so vielen Pixeln Bewegung ist es ein Verschieben und kein Antippen. */
  const DRAG_THRESHOLD = 6;

  let mapEl = $state<HTMLElement>();
  let drag = $state<{ id: string; dx: number; dy: number; startX: number; startY: number; x: number; y: number; moved: boolean } | null>(null);
  let suppressClick = false;

  function startDrag(event: PointerEvent, id: string) {
    const node = shown.current.nodes[id];
    if (event.button !== 0 || !node || !mapEl) return;
    const rect = mapEl.getBoundingClientRect();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag = {
      id,
      dx: event.clientX - rect.left - node.x,
      dy: event.clientY - rect.top - node.y,
      startX: event.clientX,
      startY: event.clientY,
      x: node.x,
      y: node.y,
      moved: false,
    };
  }

  function moveDrag(event: PointerEvent) {
    if (!drag || !mapEl) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD) return;
    if (!drag.moved) selected = null;
    const rect = mapEl.getBoundingClientRect();
    drag.moved = true;
    drag.x = Math.min(width, Math.max(0, event.clientX - rect.left - drag.dx));
    drag.y = Math.min(height, Math.max(0, event.clientY - rect.top - drag.dy));
  }

  function endDrag() {
    if (!drag) return;
    const { id, x, y, moved } = drag;
    drag = null;
    if (!moved) return;
    suppressClick = true;
    // Die Animation startet an der losgelassenen Stelle, nicht am alten Platz.
    const node = shown.current.nodes[id];
    if (node) shown.set({ ...shown.current, nodes: { ...shown.current.nodes, [id]: { ...node, x, y } } }, { duration: 0 });
    change(setPin(session, id, { x: x / width, y: y / height }));
  }

  /** Aktuelle Anzeigeposition, beim Ziehen direkt unter dem Finger. */
  function at(id: string): Node | undefined {
    const node = shown.current.nodes[id];
    return node && drag?.moved && drag.id === id ? { ...node, x: drag.x, y: drag.y } : node;
  }

  let width = $state(0);
  let height = $state(0);
  let panelHeight = $state(0);
  let panel = $state<HTMLElement>();

  /** Klick neben das Pop-up schließt es. Klicks auf Bubbles wählen weiter direkt um. */
  function closeOnOutside(event: PointerEvent) {
    const target = event.target as Element | null;
    if (!selected || !target || panel?.contains(target) || target.closest('.bubble, .center')) return;
    selected = null;
  }
  let selected = $state<{ id: string; x: number; y: number; r: number } | null>(null);
  let adding = $state(false);
  let newLabel = $state('');
  let newKind = $state<BubbleKind>('need');

  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const mixNode = (a: Node, b: Node, t: number): Node => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), r: mix(a.r, b.r, t) });

  // Neue Bubbles wachsen aus der Mitte heraus.
  const shown = new Tween<Layout>(
    { center: { x: 0, y: 0, r: 0 }, nodes: {} },
    {
      easing: cubicOut,
      interpolate: (from, to) => (t) => ({
        center: from.center.r ? mixNode(from.center, to.center, t) : to.center,
        nodes: Object.fromEntries(
          Object.entries(to.nodes).map(([id, node]) => [id, mixNode(from.nodes[id] ?? { ...to.center, r: 0 }, node, t)]),
        ),
      }),
    },
  );

  const target = $derived(width && height ? layoutMap(session.bubbles, width, height) : null);

  $effect(() => {
    if (target) shown.set(target, { duration: prefersReducedMotion.current ? 0 : 450 });
  });

  const selectedBubble = $derived(session.bubbles.find((b) => b.id === selected?.id));
  const narrow = $derived(width < 700);
  const rated = $derived(session.bubbles.filter((b) => b.status === 'fits').length);

  // Das Pop-up bleibt stehen, auch wenn die Bubble beim Schieben wandert.
  const panelPosition = $derived.by(() => {
    if (!selected || narrow) return null;
    const right = selected.x + selected.r + 14;
    const left = selected.x - selected.r - 14 - PANEL_WIDTH;
    const x = right + PANEL_WIDTH <= width ? right : Math.max(8, left);
    const y = Math.max(8, Math.min(height - panelHeight - 8, selected.y - panelHeight / 2));
    return { x, y };
  });

  function select(id: string) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const node = id === PROBLEM ? target?.center : target?.nodes[id];
    selected = node && selected?.id !== id ? { id, ...node } : null;
  }

  function close() {
    const id = selected?.id;
    selected = null;
    if (id) document.getElementById(id === PROBLEM ? 'problem-center' : `bubble-${id}`)?.focus();
  }

  /** Schriftgröße so, dass das längste Wort in den Kreis passt. */
  function fontSize(label: string, r: number) {
    // Lange Wörter dürfen einmal getrennt werden (Silbentrennung per CSS).
    const longest = Math.max(...label.split(/[\s-]+/).map((w) => (w.length > 10 ? Math.ceil(w.length / 2) + 1 : w.length)), 4);
    return Math.max(10, Math.min(17, (r * 1.7) / (longest * 0.62)));
  }

  function add(event: Event) {
    event.preventDefault();
    change(addOwnBubble(session, newLabel, newKind));
    newLabel = '';
    adding = false;
  }

  const stateText = { open: 'Vermutung', fits: 'spielt mit', rejected: 'eher nicht' };
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && selected && close()} onpointerdown={closeOnOutside} />

<div class="legend small muted">
  <span><i class="need"></i>Bedürfnis</span>
  <span><i class="reason"></i>Grund</span>
  <span><i class="open"></i>Vermutung, tippe sie an</span>
  <span>Bubbles lassen sich verschieben</span>
</div>

<div class="map" bind:this={mapEl} bind:clientWidth={width} bind:clientHeight={height}>
  {#if width}
    <svg {width} {height} aria-hidden="true">
      {#each session.bubbles as b (b.id)}
        {const node = $derived(at(b.id))}
        {const from = $derived((b.parentId && at(b.parentId)) || shown.current.center)}
        {#if node}
          <line x1={from.x} y1={from.y} x2={node.x} y2={node.y}
            class="{b.status} {b.kind}" stroke-width={b.status === 'fits' ? 1.5 + (b.weight ?? 0) / 16 : 1.5} />
        {/if}
      {/each}
    </svg>

    {const c = $derived(shown.current.center)}
    <button id="problem-center" class={["center", { selected: selected?.id === PROBLEM }]} style:width="{c.r * 2}px" style:height="{c.r * 2}px"
      style:transform="translate({c.x - c.r}px, {c.y - c.r}px)" style:font-size="{Math.max(10.5, c.r * 0.165)}px"
      aria-expanded={selected?.id === PROBLEM} aria-label="Dein Problem: {session.problem}. Mehr erzählen"
      onclick={() => select(PROBLEM)}>
      <span>{session.problem}</span>
      <small class="more">mehr erzählen</small>
    </button>

    {#each session.bubbles as b (b.id)}
      {const node = $derived(at(b.id))}
      {#if node}
        <button id="bubble-{b.id}" class={["bubble", b.status, b.kind, { selected: selected?.id === b.id, dragging: drag?.moved && drag.id === b.id }]}
          style:width="{node.r * 2}px" style:height="{node.r * 2}px"
          style:transform="translate({node.x - node.r}px, {node.y - node.r}px)"
          style:font-size="{fontSize(b.label, node.r)}px"
          aria-expanded={selected?.id === b.id}
          aria-label="{b.label}, {b.kind === 'need' ? 'Bedürfnis' : 'Grund'}, {stateText[b.status]}{b.weight === null ? '' : `, ${b.weight} Prozent`}"
          onpointerdown={(e) => startDrag(e, b.id)} onpointermove={moveDrag} onpointerup={endDrag}
          onpointercancel={() => (drag = null)} onclick={() => select(b.id)}>
          <span>{b.label}</span>
          {#if b.status === 'fits'}<span class="value">{b.weight} %</span>{/if}
        </button>
      {/if}
    {/each}
  {/if}

  {#if selected && (selectedBubble || selected.id === PROBLEM)}
    <div class={["panel", { sheet: narrow }]} bind:this={panel} bind:clientHeight={panelHeight}
      style:width={narrow ? null : `${PANEL_WIDTH}px`}
      style:left={panelPosition && `${panelPosition.x}px`} style:top={panelPosition && `${panelPosition.y}px`}>
      {#key selected.id}
        {#if selectedBubble}
          <BubblePanel {session} bubble={selectedBubble} {provider} {change} {close} {onCrisis} />
        {:else}
          <ProblemPanel {session} {provider} {change} {close} {onCrisis} />
        {/if}
      {/key}
    </div>
  {/if}
</div>

{#if moreMessage}<p class="more-message small" role="status">{moreMessage}</p>{/if}
{#if session.bubbles.length >= MAX_BUBBLES}<p class="more-message small muted">Die Karte ist voll ({MAX_BUBBLES} Bubbles).</p>{/if}
<div class="actions">
  {#if adding}
    <form onsubmit={add}>
      <!-- svelte-ignore a11y_autofocus -->
      <input class="field" aria-label="Name der eigenen Bubble" placeholder="Was fehlt noch?" maxlength="40" autofocus bind:value={newLabel} />
      <select class="field" aria-label="Art" bind:value={newKind}>
        <option value="need">Bedürfnis</option>
        <option value="reason">Grund</option>
      </select>
      <button class="btn primary" disabled={!newLabel.trim()}>Hinzufügen</button>
      <button class="btn" type="button" onclick={() => (adding = false)}>Abbrechen</button>
    </form>
  {:else}
    <button class="btn" disabled={loadingMore || session.bubbles.length >= MAX_BUBBLES} onclick={askMore}>
      {loadingMore ? 'Suche …' : 'Irgendwas fehlt.'}
    </button>
    <button class="btn" disabled={session.bubbles.length >= MAX_BUBBLES} onclick={() => { selected = null; adding = true; }}>
      + Eigene
    </button>
    <button class="btn primary" disabled={!rated} onclick={finish}>Auswerten</button>
  {/if}
</div>

<style>
  .legend { display: flex; flex-wrap: wrap; gap: 0.2rem 1rem; justify-content: center; padding: 0 1rem; }
  .legend span { display: inline-flex; align-items: center; gap: 0.4rem; }
  .legend i { width: 12px; height: 12px; border-radius: 50%; }
  i.need { background: var(--need); }
  i.reason { background: var(--reason); }
  i.open { background: var(--open); border: 1.5px dashed var(--open-line); }

  .map { position: relative; flex: 1; min-height: 480px; width: 100%; max-width: 1300px; margin: 0 auto; }
  svg { position: absolute; inset: 0; }
  line { stroke: var(--open-line); stroke-linecap: round; }
  line.open { stroke-dasharray: 5 6; }
  line.rejected { opacity: 0.3; }
  line.fits.need { stroke: var(--need); }
  line.fits.reason { stroke: var(--reason); }

  .center, .bubble { position: absolute; top: 0; left: 0; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; line-height: 1.2; }
  .center { background: var(--center); color: var(--on-center); padding: 0.8em; font-weight: 600; border: 0; gap: 0.3em; }
  .center:hover, .center.selected { box-shadow: 0 0 0 3px var(--surface), 0 0 0 6px var(--need); }
  .more { font-weight: 500; font-size: 0.8em; opacity: 0.75; }
  .more::after { content: ' ›'; }
  .center span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; overflow-wrap: anywhere; hyphens: auto; }
  .bubble { padding: 2px; overflow: hidden; touch-action: none; cursor: grab; user-select: none; transition: background-color 0.3s, color 0.3s, opacity 0.3s, box-shadow 0.2s; }
  .bubble span { max-width: 100%; hyphens: auto; overflow-wrap: break-word; }
  .bubble.open { background: var(--open); border: 1.5px dashed var(--open-line); }
  .bubble.rejected { background: var(--surface); border: 1.5px solid var(--line); color: var(--muted); text-decoration: line-through; }
  .bubble.fits { border: 0; color: var(--on-color); font-weight: 600; }
  .bubble.fits.need { background: var(--need); }
  .bubble.fits.reason { background: var(--reason); }
  .bubble:hover, .bubble.selected { box-shadow: 0 0 0 3px var(--surface), 0 0 0 6px var(--ink); }
  .value { font-size: 0.85em; font-weight: 500; }
  .bubble.dragging { cursor: grabbing; z-index: 1; box-shadow: var(--shadow); transition: none; }

  .panel { position: absolute; z-index: 2; max-height: calc(100% - 16px); overflow: auto; background: var(--card); border: 1px solid var(--line); border-radius: 20px; box-shadow: var(--shadow); }
  .panel.sheet { position: fixed; left: 0; right: 0; bottom: 0; max-height: 62dvh; overflow: auto; border-radius: 20px 20px 0 0; }

  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; padding: 0.6rem 1rem; }
  .more-message { text-align: center; padding: 0 1rem; }
  form { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; }
  form .field { width: auto; min-height: 44px; padding-block: 0.4rem; }
</style>
