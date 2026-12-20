import { describe, expect, it } from 'vitest';
import { addSuggestions, createSession, INITIAL_COUNT, MAX_BUBBLES, MORE_COUNT, toggleRejected } from '../src/core/session';
import { demoProvider, EXAMPLES } from '../src/providers/demo';
import { createSseParser, textOf } from '../src/providers/mistral/client';
import { BASE_RULES, buildChatMessages, buildSuggestMessages, parseSuggestResult, SUGGEST_SCHEMA } from '../src/providers/mistral/prompts';

const example = EXAMPLES[0]!;

describe('Irgendwas fehlt (Demo)', () => {
  it('liefert erst wenige, dann neue Vorschläge ohne Wiederholung', async () => {
    const first = await demoProvider.suggest({ problem: example.problem, feelingId: null, bubbles: [] }, INITIAL_COUNT);
    let session = createSession(example.problem, null, first.suggestions);
    expect(session.bubbles).toHaveLength(INITIAL_COUNT);
    const more = await demoProvider.suggest(session, MORE_COUNT);
    session = addSuggestions(session, more.suggestions);
    expect(session.bubbles).toHaveLength(example.suggestions.length);
    expect(new Set(session.bubbles.map((b) => b.label)).size).toBe(session.bubbles.length);
    expect((await demoProvider.suggest(session, MORE_COUNT)).suggestions).toEqual([]);
  });

  it('überschreitet nie die Höchstzahl', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ kind: 'need' as const, label: `N${i}`, question: '?' }));
    expect(addSuggestions(createSession('P', null, []), many).bubbles).toHaveLength(MAX_BUBBLES);
  });
});

describe('Mistral-Prompts', () => {
  const session = toggleRejected(createSession('Ich schlafe schlecht', 'anxious', example.suggestions.slice(0, 2)), 'b1');

  it('nennt Problem, Gefühl, Vorhandenes und Abgelehntes', () => {
    const [system, user] = buildSuggestMessages(session, 3);
    expect(system!.content).toContain('genau 3');
    expect(system!.content).toContain('0800 111 0 111');
    expect(user!.content).toContain('Ich schlafe schlecht');
    expect(user!.content).toContain('ängstlich');
    expect(user!.content).toContain(`„${session.bubbles[1]!.label}“ (spielt eher nicht mit)`);
  });

  it('prüft die Antwort und wirft Doppeltes und Kaputtes heraus', () => {
    const text = JSON.stringify({
      crisis: false,
      suggestions: [
        { kind: 'need', label: 'Sicherheit', why: 'Unsicherheit macht *müde*.', question: 'Brauchst du Halt?', needId: 'security' },
        { kind: 'need', label: session.bubbles[0]!.label, question: 'doppelt', needId: 'recognition' },
        { kind: 'quatsch', label: 'X', question: 'Y', needId: 'none' },
        { kind: 'reason', label: 'Grübeln', question: 'Kreisen Gedanken?', needId: 'security' },
        { kind: 'reason', label: 'grübeln', question: 'doppelt klein', needId: 'none' },
      ],
    });
    const result = parseSuggestResult(text, session.bubbles, 3);
    expect(result.suggestions).toEqual([
      { kind: 'need', label: 'Sicherheit', why: 'Unsicherheit macht müde.', question: 'Brauchst du Halt?', needId: 'security' },
      { kind: 'reason', label: 'Grübeln', question: 'Kreisen Gedanken?' },
    ]);
    expect(parseSuggestResult('{"crisis":true,"suggestions":[]}', [], 3).crisis).toBe(true);
    expect(() => parseSuggestResult('kein json', [], 3)).toThrow();
  });

  it('Chat kennt die Bubble und den Verlauf', () => {
    const messages = buildChatMessages(session, session.bubbles[0]!, [{ role: 'user', text: 'Was ist damit gemeint?' }]);
    expect(messages[0]!.content).toContain(BASE_RULES);
    expect(messages[0]!.content).toContain(session.bubbles[0]!.label);
    expect(messages.at(-1)).toEqual({ role: 'user', content: 'Was ist damit gemeint?' });
  });

  it('Schema verlangt alle Felder (strict)', () => {
    expect(SUGGEST_SCHEMA.schema.properties.suggestions.items.required).toEqual(['kind', 'label', 'why', 'question', 'needId']);
  });
});

describe('Streaming', () => {
  it('setzt Text aus zerstückelten Ereignissen zusammen', () => {
    const parse = createSseParser();
    const event = (content: unknown) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
    const wire = event('Hal') + event([{ type: 'thinking', thinking: [] }, { type: 'text', text: 'lo' }]) + 'data: [DONE]\n\n';
    const pieces: string[] = [];
    let done = false;
    for (let i = 0; i < wire.length; i += 7) {
      const result = parse(wire.slice(i, i + 7));
      pieces.push(...result.texts);
      done ||= result.done;
    }
    expect(pieces.join('')).toBe('Hallo');
    expect(done).toBe(true);
  });

  it('liest Text aus String oder Teilen', () => {
    expect(textOf('a')).toBe('a');
    expect(textOf([{ type: 'text', text: 'b' }, { type: 'image_url' }])).toBe('b');
    expect(textOf(null)).toBe('');
  });
});

describe('Vorschläge aus dem Gespräch', () => {
  it('hängen an ihrer Bubble und fallen beim Löschen auf das Problem zurück', async () => {
    const { addOwnBubble, removeBubble } = await import('../src/core/session');
    let session = addOwnBubble(createSession('P', null, []), 'Erwartungen', 'reason');
    session = addSuggestions(session, [{ kind: 'need', label: 'Sicherheit', question: '?' }], 'b0');
    expect(session.bubbles[1]!.parentId).toBe('b0');
    expect(addSuggestions(session, [{ kind: 'need', label: 'X', question: '?' }], 'gibt-es-nicht').bubbles[2]!.parentId).toBeUndefined();
    expect(removeBubble(session, 'b0').bubbles[0]!.parentId).toBeUndefined();
  });

  it('Prompt enthält das Gespräch und die Karte', async () => {
    const { buildRelatedMessages } = await import('../src/providers/mistral/prompts');
    const session = createSession('Ich sage zu allem ja', null, example.suggestions.slice(0, 3));
    const [system, user] = buildRelatedMessages(session, session.bubbles[0]!, [
      { role: 'user', text: 'Ich weiß nie, was andere von mir erwarten.' },
    ], 2);
    expect(system!.content).toContain('0 bis 2');
    expect(user!.content).toContain('Person: Ich weiß nie, was andere von mir erwarten.');
    expect(user!.content).toContain(session.bubbles[2]!.label);
  });
});

describe('Problem in der Mitte', () => {
  it('was erzählt wurde, fließt in alle Vorschläge ein', async () => {
    const { setProblemChat, setProblemNote } = await import('../src/core/session');
    const { buildRelatedMessages } = await import('../src/providers/mistral/prompts');
    let session = createSession('Ich schiebe die Steuererklärung auf', null, example.suggestions.slice(0, 2));
    session = setProblemChat(session, [
      { role: 'assistant', text: 'Was ist zuletzt passiert?' },
      { role: 'user', text: 'Ich habe Angst vor einer Nachzahlung.' },
    ]);
    session = setProblemNote(session, 'since', 'Seit dem Jobwechsel.');
    const told = (text: string) => expect(text).toContain('Ich habe Angst vor einer Nachzahlung.');
    told(buildSuggestMessages(session, 3)[1]!.content);
    told(buildChatMessages(session, session.bubbles[0]!, [])[0]!.content);
    expect(buildSuggestMessages(session, 3)[1]!.content).toContain('Seit dem Jobwechsel.');
    expect(buildSuggestMessages(session, 3)[1]!.content).not.toContain('Was ist zuletzt passiert?');
    expect(buildRelatedMessages(session, null, session.problemChat!, 2)[0]!.content).toContain('das Problem selbst');
  });

  it('ein von der KI eröffnetes Gespräch beginnt für die API mit der Person', () => {
    const session = createSession('P', null, []);
    const messages = buildChatMessages(session, null, [
      { role: 'assistant', text: 'Erzähl mal.' },
      { role: 'user', text: 'Also …' },
    ]);
    expect(messages.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(messages[0]!.content).toContain('in der Mitte der Karte');
  });
});
