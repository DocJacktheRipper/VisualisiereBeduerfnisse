// Alles, was an Mistral geht, entsteht hier als reine Funktionen. So lässt es
// sich testen und später für andere Anbieter wiederverwenden.

import { findFeeling } from '../../core/feelings';
import { NEEDS } from '../../core/needs';
import type { Bubble, ChatMessage, Session, Suggestion } from '../../core/types';
import type { SuggestContext, SuggestResult } from '../types';

export interface ApiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const NEED_IDS = Object.keys(NEEDS);

export const BASE_RULES = `Du arbeitest in der App VisBed. Sie hilft Menschen, ein eigenes Problem oder Gefühl besser zu verstehen: Welche Gründe und Bedürfnisse könnten dahinterstecken? Du bist keine Therapeutin und kein Therapeut.

Regeln:
- Formuliere Vermutungen immer als Fragen, nie als Feststellungen. Die Person entscheidet, was zutrifft.
- Keine Diagnosen, keine Krankheitsbegriffe, keine Heilversprechen, keine Ratschläge zu Medikamenten.
- Stimme nicht einfach zu. Biete behutsam auch andere Sichtweisen an, wenn sie naheliegen.
- Schreibe auf Deutsch, in Du-Form, warm, einfach und kurz.
- Schreibe reinen Text ohne Markdown (keine Sternchen, keine Überschriften, keine Listenzeichen).
- Wenn jemand von Suizidgedanken, Selbstverletzung, Gewalt oder akuter Gefahr schreibt: Nimm es ernst, sprich es direkt und freundlich an und nenne die Telefonseelsorge (0800 111 0 111, kostenlos, rund um die Uhr) sowie den Notruf 112 bei akuter Gefahr.

Bedürfnisse (nach Desmet & Fokkinga 2020), id: Name:
${Object.values(NEEDS).map((n) => `- ${n.id}: ${n.label}`).join('\n')}`;

/** JSON-Schema für die strukturierte Antwort von Mistral. */
export const SUGGEST_SCHEMA = {
  name: 'vermutungen',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['crisis', 'suggestions'],
    properties: {
      crisis: { type: 'boolean' },
      suggestions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['kind', 'label', 'question', 'needId'],
          properties: {
            kind: { type: 'string', enum: ['reason', 'need'] },
            label: { type: 'string' },
            question: { type: 'string' },
            needId: { type: 'string', enum: [...NEED_IDS, 'none'] },
          },
        },
      },
    },
  },
};

function describeBubble(b: Bubble) {
  const state = b.status === 'fits' ? `passt, ${b.weight} %` : b.status === 'rejected' ? 'passt eher nicht' : 'noch offen';
  const notes = Object.values(b.notes).filter((n) => n.trim());
  return `- ${b.kind === 'need' ? 'Bedürfnis' : 'Grund'} „${b.label}“ (${state})${notes.length ? `, Notizen: ${notes.join(' / ')}` : ''}`;
}

function describeContext(problem: string, feelingId: string | null) {
  const feeling = findFeeling(feelingId);
  return `Problem: ${problem}${feeling ? `\nGefühl: ${feeling.label}` : ''}`;
}

export function buildSuggestMessages(context: SuggestContext, count: number): ApiMessage[] {
  const existing = context.bubbles.length
    ? `\n\nSchon auf der Karte (nicht wiederholen, auch nichts sehr Ähnliches; Abgelehntes nicht neu verpacken):\n${context.bubbles.map(describeBubble).join('\n')}`
    : '';
  return [
    {
      role: 'system',
      content: `${BASE_RULES}

Aufgabe: Schlage genau ${count} mögliche Gründe (kind "reason") oder Bedürfnisse (kind "need") vor, die hinter dem Problem stecken könnten. Mindestens eines davon ist ein Bedürfnis.
- label: höchstens 3 Wörter. Bei Bedürfnissen der Name aus der Liste oder eine genauere Variante davon.
- needId: bei Bedürfnissen die passende id aus der Liste, bei Gründen "none".
- question: eine kurze, behutsame Frage in Du-Form, höchstens 18 Wörter, konkret auf dieses Problem bezogen.
- crisis: true nur, wenn der Text auf Suizidgedanken, Selbstverletzung, Gewalt oder akute Gefahr hindeutet.
- Wenn schon etwas als passend gewichtet ist, nutze das, um tiefer oder in eine neue Richtung zu fragen.`,
    },
    { role: 'user', content: describeContext(context.problem, context.feelingId) + existing },
  ];
}

/** Prüft die Antwort und wirft Ungültiges und Doppeltes heraus. */
export function parseSuggestResult(text: string, existing: Bubble[], count: number): SuggestResult {
  const data = JSON.parse(text) as { crisis?: unknown; suggestions?: unknown };
  const seen = new Set(existing.map((b) => b.label.trim().toLowerCase()));
  const suggestions: Suggestion[] = [];
  for (const raw of Array.isArray(data.suggestions) ? data.suggestions : []) {
    const item = raw as Record<string, unknown>;
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 40) : '';
    const question = typeof item.question === 'string' ? item.question.trim().slice(0, 200) : '';
    const kind = item.kind === 'need' || item.kind === 'reason' ? item.kind : null;
    if (!label || !question || !kind || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    const needId = typeof item.needId === 'string' && NEED_IDS.includes(item.needId) ? item.needId : undefined;
    suggestions.push({ kind, label, question, ...(kind === 'need' && needId ? { needId } : {}) });
  }
  return { suggestions: suggestions.slice(0, count), crisis: data.crisis === true };
}

function describeChat(messages: ChatMessage[]) {
  return messages.map((m) => `${m.role === 'user' ? 'Person' : 'VisBed'}: ${m.text}`).join('\n');
}

/** Was klingt im Gespräch zu einer Bubble an, das noch nicht auf der Karte ist? */
export function buildRelatedMessages(session: Session, bubble: Bubble, messages: ChatMessage[], count: number): ApiMessage[] {
  return [
    {
      role: 'system',
      content: `${BASE_RULES}

Aufgabe: Lies das Gespräch über die Bubble „${bubble.label}“. Klingen darin weitere Gründe (kind "reason") oder Bedürfnisse (kind "need") an, die noch nicht auf der Karte sind? Schlage 0 bis ${count} vor, aber nur, wenn sie sich wirklich aus dem ergeben, was die Person gesagt hat. Lieber keinen Vorschlag als einen beliebigen.
- label: höchstens 3 Wörter. Bei Bedürfnissen der Name aus der Liste oder eine genauere Variante davon.
- needId: bei Bedürfnissen die passende id aus der Liste, bei Gründen "none".
- question: eine kurze Frage in Du-Form, höchstens 18 Wörter, die an das Gesagte anknüpft.
- crisis: true nur, wenn das Gespräch auf Suizidgedanken, Selbstverletzung, Gewalt oder akute Gefahr hindeutet.`,
    },
    {
      role: 'user',
      content: `${describeContext(session.problem, session.feelingId)}

Schon auf der Karte (nicht wiederholen, auch nichts sehr Ähnliches):
${session.bubbles.map(describeBubble).join('\n')}

Gespräch über „${bubble.label}“:
${describeChat(messages)}`,
    },
  ];
}

export function buildChatMessages(session: Session, bubble: Bubble, messages: ChatMessage[]): ApiMessage[] {
  const others = session.bubbles.filter((b) => b.id !== bubble.id && b.status !== 'open');
  return [
    {
      role: 'system',
      content: `${BASE_RULES}

${describeContext(session.problem, session.feelingId)}

Ihr sprecht über diese Bubble:
${describeBubble(bubble)}
Ursprüngliche Frage dazu: ${bubble.question}${others.length ? `\n\nAndere Einschätzungen der Person:\n${others.map(describeBubble).join('\n')}` : ''}

Hilf der Person, diesen Punkt zu beleuchten. Antworte in 2 bis 4 Sätzen und stelle höchstens eine Frage pro Nachricht. Wählt die Person einen Beleuchtungspunkt (etwa „Was ist damit gemeint?“), geh genau darauf ein. Erkläre ein Bedürfnis bei Bedarf kurz und alltagsnah. Kommt heraus, dass etwas anderes besser passt, sag das als Frage.`,
    },
    ...messages.map((m): ApiMessage => ({ role: m.role, content: m.text })),
  ];
}
