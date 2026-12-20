// 13 Grundbedürfnisse, sinngemäß übersetzt und gekürzt nach:
// Desmet, P.; Fokkinga, S. (2020): Beyond Maslow's Pyramid. Multimodal Technologies
// and Interaction 4(3), 38. https://doi.org/10.3390/mti4030038 (CC BY 4.0)

export interface Need {
  id: string;
  label: string;
  question: string;
}

export const NEEDS = {
  autonomy: { id: 'autonomy', label: 'Autonomie', question: 'Geht es dir darum, selbst entscheiden zu können und Dinge auf deine Art zu machen?' },
  beauty: { id: 'beauty', label: 'Schönheit', question: 'Fehlt dir etwas Schönes, Stimmiges um dich herum?' },
  comfort: { id: 'comfort', label: 'Ruhe', question: 'Wünschst du dir, dass es leichter, ruhiger oder übersichtlicher wird?' },
  community: { id: 'community', label: 'Zugehörigkeit', question: 'Geht es dir darum, dazuzugehören und angenommen zu sein?' },
  competence: { id: 'competence', label: 'Kompetenz', question: 'Ist dir wichtig, dich fähig zu fühlen und das gut zu meistern?' },
  fitness: { id: 'fitness', label: 'Energie', question: 'Braucht dein Körper gerade Erholung, Kraft oder Gesundheit?' },
  impact: { id: 'impact', label: 'Wirksamkeit', question: 'Möchtest du merken, dass dein Handeln etwas bewirkt?' },
  morality: { id: 'morality', label: 'Werte', question: 'Geht es dir darum, nach deinen Werten zu handeln oder fair behandelt zu werden?' },
  purpose: { id: 'purpose', label: 'Sinn', question: 'Suchst du nach Sinn oder einer Richtung?' },
  recognition: { id: 'recognition', label: 'Anerkennung', question: 'Geht es dir auch darum, gesehen, geschätzt oder respektiert zu werden?' },
  relatedness: { id: 'relatedness', label: 'Nähe', question: 'Wünschst du dir mehr Nähe, Vertrauen oder Unterstützung?' },
  security: { id: 'security', label: 'Sicherheit', question: 'Brauchst du mehr Sicherheit oder Verlässlichkeit?' },
  stimulation: { id: 'stimulation', label: 'Anregung', question: 'Fehlt dir Abwechslung, Neues oder Spiel?' },
} satisfies Record<string, Need>;

export type NeedId = keyof typeof NEEDS;
