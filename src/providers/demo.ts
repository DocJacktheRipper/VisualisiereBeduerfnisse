import { findFeeling } from '../core/feelings';
import { NEEDS, type NeedId } from '../core/needs';
import type { Suggestion } from '../core/types';
import type { Provider } from './types';

export interface Example {
  problem: string;
  suggestions: Suggestion[];
}

const reason = (label: string, question: string): Suggestion => ({ kind: 'reason', label, question });
const need = (id: NeedId, question: string = NEEDS[id].question): Suggestion => ({
  kind: 'need',
  needId: id,
  label: NEEDS[id].label,
  question,
});

export const EXAMPLES: Example[] = [
  {
    problem: 'Ich schiebe ein wichtiges Gespräch mit meiner Chefin vor mir her.',
    suggestions: [
      need('recognition', 'Geht es dir auch darum, dass deine Arbeit gesehen wird?'),
      reason('Angst vor Ablehnung', 'Befürchtest du, dass sie Nein sagt oder dich abweist?'),
      need('security', 'Hast du Sorge, dass das Gespräch deine Stelle oder euer Verhältnis gefährdet?'),
      reason('Unklares Ziel', 'Weißt du vielleicht selbst noch nicht genau, was du erreichen willst?'),
      need('autonomy', 'Möchtest du mehr mitbestimmen, wie du arbeitest?'),
      reason('Schlechte Erfahrung', 'Ist ein ähnliches Gespräch früher einmal schiefgelaufen?'),
      need('competence', 'Möchtest du im Gespräch souverän wirken und fürchtest, dass es nicht klappt?'),
    ],
  },
  {
    problem: 'Ich fühle mich in meinem Freundeskreis oft außen vor.',
    suggestions: [
      need('community', 'Wünschst du dir, selbstverständlich dazuzugehören?'),
      reason('Selten eingeladen', 'Erfährst du oft erst hinterher von Treffen?'),
      need('relatedness', 'Fehlt dir eher eine enge, vertraute Person als eine ganze Gruppe?'),
      reason('Andere Interessen', 'Habt ihr euch in unterschiedliche Richtungen entwickelt?'),
      need('recognition', 'Möchtest du, dass die anderen dich mehr wahrnehmen?'),
      reason('Ich melde mich kaum', 'Wartest du eher darauf, dass andere auf dich zukommen?'),
      need('stimulation', 'Fehlen dir gemeinsame Erlebnisse und Abwechslung?'),
    ],
  },
  {
    problem: 'Ich komme abends nicht zur Ruhe und scrolle stundenlang am Handy.',
    suggestions: [
      need('comfort', 'Suchst du eigentlich nach Entspannung und einem freien Kopf?'),
      reason('Tag war fremdbestimmt', 'Ist der Abend die einzige Zeit, die wirklich dir gehört?'),
      need('autonomy', 'Möchtest du mehr Zeit haben, über die du selbst bestimmst?'),
      reason('Sorgen kommen hoch', 'Tauchen Gedanken auf, sobald es still wird?'),
      need('stimulation', 'War der Tag eintönig, sodass du abends noch etwas erleben möchtest?'),
      need('relatedness', 'Suchst du am Handy auch Kontakt zu anderen?'),
      need('fitness', 'Ist dein Körper müde, ohne dass du ihm die Pause gibst?'),
    ],
  },
];

const GENERAL_NEEDS: NeedId[] = ['security', 'autonomy', 'recognition', 'relatedness', 'comfort'];

const GENERAL_REASONS: Suggestion[] = [
  reason('Alte Erfahrung', 'Erinnert dich das an etwas, das du schon einmal erlebt hast?'),
  reason('Hoher Anspruch', 'Erwartest du dabei sehr viel von dir selbst?'),
  reason('Ungesagtes', 'Gibt es etwas, das du bisher niemandem gesagt hast?'),
];

/** Zeigt die Oberfläche an, wenn der eigene Text nicht ausgewertet werden kann. */
export const isExample = (problem: string) => EXAMPLES.some((e) => e.problem === problem.trim());

export const demoProvider: Provider = {
  id: 'demo',
  name: 'Demo ohne KI',
  async suggest({ problem, feelingId, bubbles }, count) {
    const example = EXAMPLES.find((e) => e.problem === problem.trim());
    const pool =
      example?.suggestions ??
      // Abwechselnd anordnen, damit Gründe und Bedürfnisse gemischt kommen.
      (findFeeling(feelingId)?.needs ?? GENERAL_NEEDS)
        .map((id) => need(id))
        .flatMap((n, i) => (GENERAL_REASONS[i] ? [n, GENERAL_REASONS[i]!] : [n]));
    const used = new Set(bubbles.map((b) => b.label.toLowerCase()));
    return { suggestions: pool.filter((s) => !used.has(s.label.toLowerCase())).slice(0, count), crisis: false };
  },
};
