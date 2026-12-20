import { describe, expect, it } from 'vitest';
import { FEELINGS } from '../src/core/feelings';
import { layoutMap } from '../src/core/layout';
import * as s from '../src/core/session';
import { summarize } from '../src/core/summary';
import type { Session } from '../src/core/types';
import { demoProvider, EXAMPLES } from '../src/providers/demo';

const start = () => s.createSession(' Problem ', null, EXAMPLES[0]!.suggestions);

describe('session', () => {
  it('startet mit ungewichteten Vermutungen', () => {
    const session = start();
    expect(session.problem).toBe('Problem');
    expect(session.bubbles.every((b) => b.status === 'open' && b.weight === null)).toBe(true);
  });

  it('Haken, Kreuz und Slider ändern nur die gewählte Bubble', () => {
    let session = s.confirmFits(start(), 'b0');
    expect(session.bubbles[0]).toMatchObject({ status: 'fits', weight: 50 });
    session = s.setWeight(session, 'b0', 180);
    expect(session.bubbles[0]!.weight).toBe(100);
    // Bestätigen schaltet nicht um und behält das Gewicht vom Slider.
    session = s.confirmFits(session, 'b0');
    expect(session.bubbles[0]).toMatchObject({ status: 'fits', weight: 100 });
    session = s.reject(session, 'b0');
    expect(session.bubbles[0]).toMatchObject({ status: 'rejected', weight: null });
    session = s.reject(session, 'b0');
    expect(session.bubbles[0]!.status).toBe('rejected');
    expect(session.bubbles[1]).toEqual(start().bubbles[1]);
  });

  it('vergibt auch nach dem Löschen eindeutige Kennungen und begrenzt die Anzahl', () => {
    let session = s.removeBubble(s.addOwnBubble(start(), 'Eigenes', 'need'), 'b2');
    for (let i = 0; i < 20; i++) session = s.addOwnBubble(session, `Nr ${i}`, 'reason');
    expect(session.bubbles).toHaveLength(s.MAX_BUBBLES);
    expect(new Set(session.bubbles.map((b) => b.id)).size).toBe(s.MAX_BUBBLES);
    expect(s.addOwnBubble(start(), '  ', 'need').bubbles).toHaveLength(7);
  });

  it('übersteht Speichern und Laden als JSON', () => {
    const session = s.setNote(start(), 'b1', 'wish', 'Mut');
    expect(JSON.parse(JSON.stringify(session))).toEqual(session);
  });
});

describe('summary', () => {
  it('Anteile ergeben genau 100, Abgelehntes zählt nicht', () => {
    let session = start();
    for (const id of ['b0', 'b2', 'b4']) session = s.setWeight(session, id, 33);
    session = s.reject(session, 'b6');
    const rows = summarize(session, 'need');
    expect(rows).toHaveLength(3);
    expect(rows.reduce((sum, r) => sum + r.share, 0)).toBe(100);
  });

  it('kommt mit leerer Auswahl und Gewicht 0 zurecht', () => {
    expect(summarize(start(), 'need')).toEqual([]);
    expect(summarize(s.setWeight(start(), 'b0', 0), 'need')).toEqual([]);
  });
});

describe('layout', () => {
  const fill = (n: number, weight: (i: number) => number | null): Session => {
    let session = s.createSession('P', null, []);
    for (let i = 0; i < n; i++) session = s.addOwnBubble(session, `B${i}`, 'need');
    return {
      ...session,
      bubbles: session.bubbles.map((b, i) => {
        const w = weight(i);
        return { ...b, weight: w, status: w === null ? 'rejected' : 'fits' };
      }),
    };
  };

  for (const [w, h] of [[360, 480], [390, 620], [820, 700], [1400, 760]] as const) {
    it(`keine Überlappung und alles im Bild bei ${w}×${h}`, () => {
      for (const n of [1, 3, 7, 8, 12]) {
        for (const weight of [() => 100, () => 0, () => null, (i: number) => (i * 37) % 101]) {
          const { center, nodes } = layoutMap(fill(n, weight).bubbles, w, h);
          const all = [center, ...Object.values(nodes)];
          all.forEach((a, i) => {
            expect(a.x - a.r).toBeGreaterThanOrEqual(0);
            expect(a.x + a.r).toBeLessThanOrEqual(w);
            expect(a.y - a.r).toBeGreaterThanOrEqual(0);
            expect(a.y + a.r).toBeLessThanOrEqual(h);
            for (const b of all.slice(i + 1)) {
              expect(Math.hypot(a.x - b.x, a.y - b.y), `n=${n}`).toBeGreaterThan(a.r + b.r - 1);
            }
          });
        }
      }
    });
  }

  it('auch mit angehängten Bubbles keine Überlappung', () => {
    for (const [w, h] of [[360, 480], [1280, 700]] as const) {
      let session = s.createSession('P', null, EXAMPLES[0]!.suggestions.slice(0, 5));
      session = s.addSuggestions(session, EXAMPLES[1]!.suggestions.slice(0, 4), 'b1');
      session = s.addSuggestions(session, EXAMPLES[2]!.suggestions.slice(0, 3), 'b6');
      const { center, nodes } = layoutMap(session.bubbles, w, h);
      const all = [center, ...Object.values(nodes)];
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1);
      });
    }
  });

  it('mehr Gewicht heißt größer und näher', () => {
    const at = (weight: number) => {
      const { center, nodes } = layoutMap(s.setWeight(start(), 'b0', weight).bubbles, 1200, 720);
      const n = nodes.b0!;
      return { r: n.r, d: Math.hypot(n.x - center.x, n.y - center.y) };
    };
    expect(at(90).r).toBeGreaterThan(at(20).r);
    expect(at(90).d).toBeLessThan(at(20).d);
  });
});

describe('demo', () => {
  it('liefert für jedes Gefühl und für freien Text Gründe und Bedürfnisse', async () => {
    for (const feelingId of [null, ...FEELINGS.map((f) => f.id)]) {
      const { suggestions: list } = await demoProvider.suggest({ problem: 'etwas Eigenes', feelingId, bubbles: [] }, 20);
      expect(list).toHaveLength(8);
      expect(new Set(list.map((x) => x.kind)).size).toBe(2);
    }
  });
});

describe('verschieben', () => {
  it('verschobene Bubbles bleiben liegen, andere weichen aus', () => {
    let session = s.createSession('P', null, EXAMPLES[0]!.suggestions);
    session = s.setPin(session, 'b2', { x: 0.15, y: 0.2 });
    session = s.setPin(session, 'b4', { x: 0.8, y: 0.85 });
    const { center, nodes } = layoutMap(session.bubbles, 1200, 700);
    expect(nodes.b2!.x).toBeCloseTo(180, 0);
    expect(nodes.b2!.y).toBeCloseTo(140, 0);
    expect(nodes.b4!.x).toBeCloseTo(960, 0);
    const all = [center, ...Object.values(nodes)];
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1);
    });
  });

  it('auf die Mitte oder den Rand gezogen, bleibt sie trotzdem sichtbar und frei', () => {
    let session = s.createSession('P', null, EXAMPLES[0]!.suggestions.slice(0, 3));
    session = s.setPin(session, 'b0', { x: 0.5, y: 0.5 });
    session = s.setPin(session, 'b1', { x: 2, y: -1 });
    expect(session.bubbles[1]!.pin).toEqual({ x: 1, y: 0 });
    const { center, nodes } = layoutMap(session.bubbles, 390, 520);
    const b0 = nodes.b0!;
    expect(Math.hypot(b0.x - center.x, b0.y - center.y)).toBeGreaterThan(center.r + b0.r - 1);
    for (const n of Object.values(nodes)) {
      expect(n.x - n.r).toBeGreaterThanOrEqual(0);
      expect(n.y + n.r).toBeLessThanOrEqual(520);
    }
    expect(s.setPin(session, 'b0', null).bubbles[0]!.pin).toBeUndefined();
  });
});

describe('Speichern', () => {
  it('liest gespeicherte Einträge, überspringt Kaputtes und löscht gezielt', async () => {
    const { parseSaved, upsertEntry, removeEntry, strongest } = await import('../src/core/saved');
    const session = s.setWeight(s.setWeight(start(), 'b0', 30), 'b1', 80);
    const a = { id: 'a', savedAt: '2026-12-20T10:00:00.000Z', session };
    const b = { id: 'b', savedAt: '2026-12-20T11:00:00.000Z', session };
    let list = upsertEntry(upsertEntry([], a), b);
    expect(list.map((e) => e.id)).toEqual(['b', 'a']);
    list = upsertEntry(list, { ...a, savedAt: '2026-12-20T12:00:00.000Z' });
    expect(list.map((e) => e.id)).toEqual(['a', 'b']);
    expect(parseSaved(JSON.stringify([...list, { id: 1 }, null]))).toHaveLength(2);
    expect(parseSaved('kaputt')).toEqual([]);
    expect(removeEntry(list, 'a').map((e) => e.id)).toEqual(['b']);
    const kind = session.bubbles[1]!.kind;
    expect(strongest(session, kind)[0]!.id).toBe('b1');
  });
});

describe('Tresor', () => {
  it('verschlüsselt, entschlüsselt nur mit dem richtigen Passwort und speichert nichts im Klartext', async () => {
    const v = await import('../src/core/vault');
    const key = await v.newKey('geheim123', 1000);
    const content = { entries: [{ problem: 'Ich traue mich nicht' }], apiKey: 'abc' };
    const file = await v.seal(key, content);
    const raw = JSON.stringify(file);
    expect(raw).not.toContain('traue');
    expect(raw).not.toContain('abc');
    expect(v.parseVaultFile(raw)).toEqual(file);
    expect((await v.open(file, 'geheim123')).content).toEqual(content);
    await expect(v.open(file, 'falsch')).rejects.toBeInstanceOf(v.WrongPasswordError);
    // Neues IV bei jedem Speichern
    expect((await v.seal(key, content)).iv).not.toBe(file.iv);
    expect(v.parseVaultFile('kaputt')).toBeNull();
  });
});
