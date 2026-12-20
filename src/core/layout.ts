import type { Bubble } from './types';

export interface Node {
  x: number;
  y: number;
  r: number;
}

export interface Layout {
  center: Node;
  nodes: Record<string, Node>;
}

const GAP = 6;
const ROUNDS = 160;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/**
 * Ordnet die Bubbles um das Problem an: je höher das Gewicht, desto größer und
 * näher an der Mitte. Deterministisch, gleiche Eingabe ergibt gleiche Karte.
 */
export function layoutMap(bubbles: Bubble[], width: number, height: number): Layout {
  const n = bubbles.length;
  // Grundmaß aus der Fläche pro Bubble, damit es auf Handy und Desktop passt.
  const unit = Math.min(1, Math.sqrt((width * height) / (Math.max(n, 6) + 2)) / 215);
  const minR = Math.max(36, 54 * unit);
  const maxR = Math.max(minR + 12, 84 * unit);
  const center: Node = { x: width / 2, y: height / 2, r: Math.max(46, 92 * unit) };

  const ids = new Set(bubbles.map((b) => b.id));
  const roots = bubbles.filter((b) => !b.parentId || !ids.has(b.parentId));
  const placed = new Map<string, Node>();
  const childCount = new Map<string, number>();

  // Eltern stehen in der Liste immer vor ihren Kindern, weil Kinder später dazukommen.
  const list = bubbles.map((b) => {
    const t = b.status === 'fits' ? (b.weight ?? 0) / 100 : 0;
    const r = b.status === 'fits' ? mix(minR, maxR, t) : b.status === 'open' ? mix(minR, maxR, 0.3) : minR;
    const parent = b.parentId ? placed.get(b.parentId) : undefined;
    let x: number;
    let y: number;
    if (b.pin) {
      x = b.pin.x * width;
      y = b.pin.y * height;
    } else if (parent) {
      // Kinder starten außen neben ihrer Eltern-Bubble, abwechselnd links und rechts.
      const k = childCount.get(b.parentId!) ?? 0;
      childCount.set(b.parentId!, k + 1);
      const angle = Math.atan2(parent.y - center.y, parent.x - center.x) + (k % 2 ? -1 : 1) * (0.5 + 0.3 * Math.floor(k / 2));
      x = parent.x + Math.cos(angle) * (parent.r + r + 44);
      y = parent.y + Math.sin(angle) * (parent.r + r + 44);
    } else {
      // closeness 1 = direkt an der Mitte, 0 = am Rand
      const closeness = b.status === 'fits' ? mix(0.25, 1, t) : b.status === 'open' ? 0.3 : 0;
      const angle = -Math.PI / 2 + ((roots.indexOf(b) + 0.5) / roots.length) * Math.PI * 2;
      const near = center.r + r + 18;
      x = center.x + Math.cos(angle) * mix(Math.max(near, width / 2 - r - GAP), near, closeness);
      y = center.y + Math.sin(angle) * mix(Math.max(near, height / 2 - r - GAP), near, closeness);
    }
    const node = { id: b.id, x, y, r, fixed: Boolean(b.pin) };
    placed.set(b.id, node);
    return node;
  });

  // Überlappungen auflösen: Paare auseinanderschieben, im Rahmen halten.
  for (let round = 0; round < ROUNDS; round++) {
    let moved = false;
    for (let i = 0; i < list.length; i++) {
      const a = list[i]!;
      moved = push(center, a, 1) || moved;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]!;
        // Verschobene Bubbles bleiben liegen, die anderen weichen ihnen aus.
        moved = (a.fixed && !b.fixed ? push(a, b, 1) : !a.fixed && b.fixed ? push(b, a, 1) : push(a, b, 0.5)) || moved;
      }
    }
    for (const a of list) {
      a.x = Math.min(width - a.r - 2, Math.max(a.r + 2, a.x));
      a.y = Math.min(height - a.r - 2, Math.max(a.r + 2, a.y));
    }
    if (!moved) break;
  }

  return { center, nodes: Object.fromEntries(list.map(({ id, x, y, r }) => [id, { x, y, r }])) };
}

/** Schiebt b (und bei share < 1 auch a) weg, falls sie sich zu nahe sind. */
function push(a: Node, b: Node, share: number): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const overlap = a.r + b.r + GAP - distance;
  if (overlap <= 0.5) return false;
  // Genau übereinander (z. B. auf die Mitte gezogen): nach unten schieben.
  const ux = distance > 0.01 ? dx / distance : 0;
  const uy = distance > 0.01 ? dy / distance : 1;
  b.x += ux * overlap * share;
  b.y += uy * overlap * share;
  if (share < 1) {
    a.x -= ux * overlap * (1 - share);
    a.y -= uy * overlap * (1 - share);
  }
  return true;
}
