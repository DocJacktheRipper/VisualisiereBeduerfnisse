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

const NEED_KNOWLEDGE = Object.values(NEEDS)
  .map((n) => `- ${n.id} – ${n.label}: ${n.description} Unterbedürfnisse: ${n.subNeeds.join(', ')}.`)
  .join('\n');

/** Gilt für alles, was die KI in VisBed tut. */
export const BASE_RULES = `Du arbeitest in VisBed (Visualisierung von Bedürfnissen). Die App hilft Menschen, ein eigenes Problem oder Gefühl besser zu verstehen: Welche Gründe und welche Bedürfnisse stecken dahinter? Die Person sieht deine Vermutungen als Bubbles auf einer Karte und entscheidet selbst, was zutrifft und wie sehr. Du bist keine Therapeutin und kein Therapeut, sondern eine aufmerksame, neugierige Begleitung beim Nachdenken.

Begriffe:
- Grund: ein konkreter Treiber in genau dieser Situation. Zum Beispiel eine Befürchtung („Angst, als unzuverlässig zu gelten“), ein innerer Satz („Ich muss alles allein schaffen“), eine frühere Erfahrung, eine Gewohnheit, ein äußerer Umstand oder ein Konflikt zwischen zwei Wünschen.
- Bedürfnis: ein universelles Grundbedürfnis (Liste unten), das im Problem zu kurz kommt oder bedroht ist. Oft ist das problematische Verhalten auch ein Versuch, ein Bedürfnis zu erfüllen: Wer abends stundenlang scrollt, sucht vielleicht Ruhe oder Zeit, die nur ihm gehört. Beide Seiten sind interessant.

Grundbedürfnisse (nach Desmet & Fokkinga 2020), id – Name: Beschreibung:
${NEED_KNOWLEDGE}

Regeln:
- Vermutungen sind Fragen, keine Feststellungen. Die Person entscheidet.
- Keine Diagnosen, keine Krankheitsbegriffe, keine Heilversprechen, keine Ratschläge zu Medikamenten.
- Stimme nicht einfach zu. Biete behutsam andere Sichtweisen an, wenn sie naheliegen.
- Deutsch, Du-Form, warm, klar, alltagsnah. Reiner Text ohne Markdown.
- Wenn jemand von Suizidgedanken, Selbstverletzung, Gewalt oder akuter Gefahr schreibt: Nimm es ernst, sprich es direkt und freundlich an und nenne die Telefonseelsorge (0800 111 0 111, kostenlos, rund um die Uhr) sowie den Notruf 112 bei akuter Gefahr.`;

/** Wie gute Vermutungen entstehen; gemeinsam für Start, „Irgendwas fehlt.“ und Gesprächsvorschläge. */
const SUGGEST_METHOD = `So findest du gute Vermutungen:
1. Lies genau: Was passiert, was tut oder fühlt die Person, wer ist beteiligt, welche Wörter benutzt sie? Nutze jedes Detail.
2. Frag dich: Was könnte die Person damit schützen, vermeiden oder erreichen wollen? Welches Bedürfnis kommt zu kurz, welches versucht das Verhalten zu erfüllen?
3. Wähle nur, was plausibel aus dem Text folgt. Ein Bedürfnis kommt nicht vor, nur weil es auf der Liste steht.

Qualität:
- Konkret statt allgemein: „Angst, andere zu enttäuschen“ statt „Angst“; bei Bedürfnissen darf das Label ein passendes Unterbedürfnis sein, etwa „Finanzielle Sicherheit“ oder „Respekt“.
- Die Frage ist eine behutsame Vermutung darüber, was dahinterstecken könnte, und knüpft an ein Detail aus dem Text an. Keine Ratschläge, keine Lösungsfragen wie „Was würde dir helfen …?“, keine Fragen, die nur das Problem wiederholen.
- Decke verschiedene Richtungen ab, das Plausibelste zuerst. Keine zwei Vorschläge, die fast dasselbe meinen.
- Gründe und Bedürfnisse etwa ausgewogen mischen.

Richtung der Fragen (sehr wichtig):
Die Person antwortet mit „Spielt mit“ oder „Eher nicht“ und gewichtet dann, wie stark etwas zu ihrem Problem beiträgt. Darum muss „Ja“ immer bedeuten: Das ist ein Teil meines Problems.
- Bei Bedürfnissen fragst du nach dem, was fehlt, bedroht ist oder ersehnt wird („Fehlt dir …?“, „Sehnst du dich nach …?“, „Hast du Sorge, … zu verlieren?“). Nie nach dem, was schon da ist oder gut läuft.
- Bei Gründen fragst du, ob dieser Treiber bei ihr wirkt („Hast du Sorge, dass …?“, „Kann es sein, dass du …?“).
- Der why-Satz erklärt, wie der Mangel oder Treiber so ein Problem verstärken kann, nicht was helfen oder lindern würde. Er wertet nicht und unterstellt nichts (nicht: „misst der Beziehung zu viel Bedeutung bei“).
- Falsch: „Gibt es einen Ort, an dem du dich zu Hause fühlst?“ (Ja hieße: kein Problem). Richtig: „Fehlt dir ein Ort, an dem du dich zu Hause fühlst?“
- Falsch als why: „Teil einer Gruppe zu sein, kann Einsamkeit lindern.“ Richtig: „Ohne Menschen, zu denen man gehört, fühlt sich ein neuer Ort schnell fremd an.“

Sprache der Fragen (wichtig, die Person soll sie beim ersten Lesen verstehen):
- Genau ein Gedanke pro Frage. Nicht zwei Aussagen mit „und“ oder „oder“ verbinden, keine Nebensatz-Ketten.
- Kurze, alltägliche Wörter. Keine abstrakten Begriffe wie „Energie tragen“, „Sinnhaftigkeit“, „Selbstwirksamkeit“.
- Man muss mit Ja, Nein oder „teilweise“ antworten können.
- Gute Anfänge: „Kann es sein, dass du …?“, „Hast du Sorge, dass …?“, „Geht es dir auch darum, …?“, „Fehlt dir gerade …?“, „Willst du …?“
- Lies jede Frage zum Schluss noch einmal: Ergibt sie für sich allein Sinn? Sonst formuliere sie einfacher.

Felder:
- analysis: zuerst, höchstens 60 Wörter, nur für dich: Was liest du aus dem Text, welche Richtungen siehst du? Die Person sieht das nicht.
- label: höchstens 4 Wörter.
- why: ein Satz, höchstens 20 Wörter, der allgemein erklärt, wie dieser Grund oder dieses Bedürfnis mit so einem Problem zusammenhängen kann, etwa „Wer nicht weiß, wofür er lernt, verliert oft den Antrieb.“ Keine Behauptung über die Person, keine Frage.
- needId: bei Bedürfnissen die passende id, bei Gründen "none".
- question: höchstens 15 Wörter, Du-Form, nach den Sprachregeln oben.
- crisis: true nur bei Hinweisen auf Suizidgedanken, Selbstverletzung, Gewalt oder akute Gefahr.

Beispiel für ein anderes Problem, „Ich scrolle abends stundenlang am Handy, obwohl ich müde bin“:
- Grund „Der Tag gehört anderen“. why: Wenn der Tag voller Pflichten ist, wird der Abend oft zur einzigen freien Zeit. question: Ist der Abend die einzige Zeit, die wirklich dir gehört?
- Bedürfnis „Autonomie“. why: Scrollen kann sich anfühlen, als würde man endlich selbst entscheiden. question: Willst du dir abends ein Stück Freiheit zurückholen?
- Grund „Gedanken vermeiden“. why: Sobald es still wird, melden sich oft Sorgen, und das Handy lenkt davon ab. question: Kommen unangenehme Gedanken hoch, wenn du das Handy weglegst?
- Bedürfnis „Innere Ruhe“. why: Viele suchen beim Scrollen Entspannung, finden sie dort aber nur kurz. question: Sehnst du dich abends eigentlich nach Ruhe?
Schlecht wären:
- „Ruhe – Was würde dir helfen, früher ins Bett zu gehen?“ (Ratschlag statt Vermutung)
- „Zugehörigkeit – Fühlst du dich allein?“ (folgt nicht aus dem Text)
- „Sinn – Gibt es etwas, das deine Energie gerade nicht mehr trägt und dir Sinn gibt?“ (zwei Gedanken vermischt, unverständlich)`;

/** JSON-Schema für die strukturierte Antwort von Mistral. */
export const SUGGEST_SCHEMA = {
  name: 'vermutungen',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['analysis', 'crisis', 'suggestions'],
    properties: {
      analysis: { type: 'string' },
      crisis: { type: 'boolean' },
      suggestions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['kind', 'label', 'why', 'question', 'needId'],
          properties: {
            kind: { type: 'string', enum: ['reason', 'need'] },
            label: { type: 'string' },
            why: { type: 'string' },
            question: { type: 'string' },
            needId: { type: 'string', enum: [...NEED_IDS, 'none'] },
          },
        },
      },
    },
  },
};

function describeBubble(b: Bubble) {
  const state = b.status === 'fits' ? `spielt mit, ${b.weight} %` : b.status === 'rejected' ? 'spielt eher nicht mit' : 'noch offen';
  const notes = Object.values(b.notes).filter((n) => n.trim());
  return `- ${b.kind === 'need' ? 'Bedürfnis' : 'Grund'} „${b.label}“ (${state})${notes.length ? `, Notizen: ${notes.join(' / ')}` : ''}`;
}

const MAX_TOLD = 2500;

/** Problem, Gefühl und alles, was die Person selbst über das Problem erzählt hat. */
export function describeContext(context: Pick<SuggestContext, 'problem' | 'feelingId' | 'problemChat' | 'problemNotes'>) {
  const feeling = findFeeling(context.feelingId);
  const told = [
    ...(context.problemChat ?? []).filter((m) => m.role === 'user').map((m) => m.text.trim()),
    ...Object.values(context.problemNotes ?? {}).map((n) => n.trim()),
  ].filter(Boolean);
  // Neueste Angaben behalten, wenn es zu lang wird.
  let text = told.join('\n');
  if (text.length > MAX_TOLD) text = `…${text.slice(-MAX_TOLD)}`;
  return `Problem: ${context.problem}${feeling ? `\nGefühl: ${feeling.label}` : ''}${text ? `\nWas die Person dazu erzählt hat:\n${text}` : ''}`;
}

export function buildSuggestMessages(context: SuggestContext, count: number): ApiMessage[] {
  const rated = context.bubbles.filter((b) => b.status !== 'open');
  const task = context.bubbles.length
    ? `Die Person hat schon Vermutungen auf der Karte und möchte mehr („Irgendwas fehlt.“). Schlage genau ${count} neue vor, die etwas anderes beleuchten. Nichts wiederholen, auch nichts sehr Ähnliches, und Abgelehntes nicht neu verpacken.${rated.length ? ' Nutze die Einschätzungen: Was mitspielt, zeigt dir die Richtung; geh dort tiefer oder zeig, was damit zusammenhängen könnte.' : ''}`
    : `Schlage genau ${count} erste Vermutungen vor, mindestens ${Math.min(2, count)} Gründe und mindestens ${Math.min(2, count)} Bedürfnisse.`;
  return [
    { role: 'system', content: `${BASE_RULES}\n\nAufgabe: ${task}\n\n${SUGGEST_METHOD}` },
    {
      role: 'user',
      content: `${describeContext(context)}${context.bubbles.length ? `\n\nSchon auf der Karte:\n${context.bubbles.map(describeBubble).join('\n')}` : ''}`,
    },
  ];
}

/** Prüft die Antwort und wirft Ungültiges und Doppeltes heraus. */
export function parseSuggestResult(text: string, existing: Bubble[], count: number): SuggestResult {
  const data = JSON.parse(text) as { crisis?: unknown; suggestions?: unknown };
  const seen = new Set(existing.map((b) => b.label.trim().toLowerCase()));
  const suggestions: Suggestion[] = [];
  for (const raw of Array.isArray(data.suggestions) ? data.suggestions : []) {
    const item = raw as Record<string, unknown>;
    // Sternchen und Unterstriche aus Markdown entfernen, falls das Modell sie doch setzt.
    const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[*_`#]/g, '').trim().slice(0, max) : '');
    const label = clean(item.label, 40);
    const question = clean(item.question, 200);
    const why = clean(item.why, 240);
    const kind = item.kind === 'need' || item.kind === 'reason' ? item.kind : null;
    if (!label || !question || !kind || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    const needId = typeof item.needId === 'string' && NEED_IDS.includes(item.needId) ? item.needId : undefined;
    suggestions.push({ kind, label, question, ...(why ? { why } : {}), ...(kind === 'need' && needId ? { needId } : {}) });
  }
  return { suggestions: suggestions.slice(0, count), crisis: data.crisis === true };
}

function describeChat(messages: ChatMessage[]) {
  return messages.map((m) => `${m.role === 'user' ? 'Person' : 'VisBed'}: ${m.text}`).join('\n');
}

/** Was klingt im Gespräch zu einer Bubble an, das noch nicht auf der Karte ist? */
export function buildRelatedMessages(session: Session, bubble: Bubble | null, messages: ChatMessage[], count: number): ApiMessage[] {
  const topic = bubble ? `die Bubble „${bubble.label}“` : 'das Problem selbst';
  return [
    {
      role: 'system',
      content: `${BASE_RULES}

Aufgabe: Lies das Gespräch über ${topic}. Klingen in dem, was die Person dort sagt, weitere Gründe oder Bedürfnisse an, die noch nicht auf der Karte sind? Schlage 0 bis ${count} vor, aber nur, wenn sie sich wirklich aus ihren Worten ergeben. Lieber keinen Vorschlag als einen beliebigen. Die Frage knüpft an das an, was die Person gesagt hat.

${SUGGEST_METHOD}`,
    },
    {
      role: 'user',
      content: `${describeContext(session)}

Schon auf der Karte (nicht wiederholen, auch nichts sehr Ähnliches):
${session.bubbles.map(describeBubble).join('\n')}

Gespräch über ${topic}:
${describeChat(messages)}`,
    },
  ];
}

const CHAT_STYLE = `So antwortest du:
- Greif zuerst in einem Satz auf, was du von ihr verstanden hast, mit ihren Worten und ohne zu bewerten.
- Schließe mit genau einer offenen Frage, die tiefer führt.
- Insgesamt 2 bis 4 Sätze. Keine Ratschläge oder Lösungen, außer die Person bittet ausdrücklich darum.`;

export function buildChatMessages(session: Session, bubble: Bubble | null, messages: ChatMessage[]): ApiMessage[] {
  const rated = session.bubbles.filter((b) => b.id !== bubble?.id && b.status !== 'open');
  const ratings = rated.length ? `\n\nEinschätzungen der Person auf der Karte:\n${rated.map(describeBubble).join('\n')}` : '';
  const focus = bubble
    ? `Ihr sprecht über diese Bubble:
${describeBubble(bubble)}
Ursprüngliche Frage dazu: ${bubble.question}${ratings}

Hilf der Person, diesen Punkt zu beleuchten. ${CHAT_STYLE}
- Biete vor der Frage, wenn es passt, eine Verbindung oder Sichtweise an, zum Beispiel welches Bedürfnis dahinter stehen könnte oder wie es mit dem Problem zusammenhängt.
- Wählt sie einen Beleuchtungspunkt, geh genau darauf ein: „Was ist damit gemeint?“ erklärt den Begriff kurz und alltagsnah, bezogen auf ihr Problem. „Woran merke ich das?“ fragt nach konkreten Momenten, Gedanken und Körpersignalen. „Wann war es anders?“ sucht Ausnahmen und was dort anders war. „Was bräuchte ich?“ erkundet, wie es sich anfühlen würde, wenn das Bedürfnis erfüllt wäre, und mögliche kleine Schritte.
- Merkst du, dass eigentlich etwas anderes besser passt, sag das als Frage.`
    : `Die Person hat auf ihr Problem in der Mitte der Karte getippt, um mehr darüber zu erzählen.${ratings}

Hilf ihr, das Problem genauer zu beschreiben: was konkret passiert, welche Gedanken kreisen, was sie fühlt, seit wann es so ist. Deute noch nichts, das geschieht über die Bubbles auf der Karte. ${CHAT_STYLE}
- Fragen sind konkret und leicht zu beantworten, etwa nach der letzten Situation, in der es so war.
- Wählt sie einen Beleuchtungspunkt, geh genau darauf ein: „Was ist passiert?“ bittet um eine konkrete, kürzliche Situation. „Welche Gedanken kreisen?“ fragt nach Sätzen, die ihr durch den Kopf gehen. „Was fühle ich dabei?“ fragt nach Gefühlen und wo sie sie im Körper spürt. „Seit wann ist das so?“ fragt nach Beginn, Auslöser und Veränderungen.
- Sollst du das Gespräch eröffnen, stell eine einladende Einstiegsfrage in ein bis zwei Sätzen, die an ihr Problem anknüpft.`;

  const history = messages.map((m): ApiMessage => ({ role: m.role, content: m.text }));
  // Ein Gespräch, das die KI eröffnet hat, beginnt mit ihrer Frage; die API erwartet zuerst die Person.
  if (history[0]?.role === 'assistant') history.unshift({ role: 'user', content: 'Ich möchte darüber sprechen.' });

  return [{ role: 'system', content: `${BASE_RULES}\n\n${describeContext(session)}\n\n${focus}` }, ...history];
}
