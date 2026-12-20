// 13 Grundbedürfnisse, sinngemäß übersetzt und gekürzt nach:
// Desmet, P.; Fokkinga, S. (2020): Beyond Maslow's Pyramid. Multimodal Technologies
// and Interaction 4(3), 38. https://doi.org/10.3390/mti4030038 (CC BY 4.0)

export interface Need {
  id: string;
  label: string;
  question: string;
  /** Kurzbeschreibung und Unterbedürfnisse, vor allem als Wissen für die KI. */
  description: string;
  subNeeds: string[];
}

export const NEEDS = {
  autonomy: { id: 'autonomy', label: 'Autonomie', question: 'Geht es dir darum, selbst entscheiden zu können und Dinge auf deine Art zu machen?',
    description: 'Selbst bestimmen, was man tut, und Dinge auf die eigene Art machen, statt von Umständen oder anderen gesteuert zu werden.',
    subNeeds: ['Entscheidungsfreiheit', 'Individualität', 'kreativer Ausdruck', 'Eigenständigkeit'] },
  beauty: { id: 'beauty', label: 'Schönheit', question: 'Fehlt dir etwas Schönes, Stimmiges um dich herum?',
    description: 'Die Umgebung und die Welt als stimmig, harmonisch und ansprechend erleben.',
    subNeeds: ['Ordnung und Einheit', 'Eleganz', 'künstlerische Erlebnisse', 'Natur'] },
  comfort: { id: 'comfort', label: 'Ruhe', question: 'Wünschst du dir, dass es leichter, ruhiger oder übersichtlicher wird?',
    description: 'Ein leichtes, einfaches, entspanntes Leben statt Anstrengung, Druck oder Reizüberflutung.',
    subNeeds: ['innere Ruhe', 'Bequemlichkeit', 'Einfachheit', 'Überblick und Struktur'] },
  community: { id: 'community', label: 'Zugehörigkeit', question: 'Geht es dir darum, dazuzugehören und angenommen zu sein?',
    description: 'Teil einer Gruppe sein, die einem wichtig ist, und dort angenommen werden.',
    subNeeds: ['Harmonie in der Gruppe', 'Gruppenzugehörigkeit', 'Verwurzelung (Herkunft, Tradition)', 'dazupassen'] },
  competence: { id: 'competence', label: 'Kompetenz', question: 'Ist dir wichtig, dich fähig zu fühlen und das gut zu meistern?',
    description: 'Herausforderungen mit den eigenen Fähigkeiten meistern und die Dinge im Griff haben.',
    subNeeds: ['Wissen und Verstehen', 'Herausforderung', 'Kontrolle über die Situation', 'besser werden'] },
  fitness: { id: 'fitness', label: 'Energie', question: 'Braucht dein Körper gerade Erholung, Kraft oder Gesundheit?',
    description: 'Einen gesunden, kräftigen Körper mit genug Energie haben.',
    subNeeds: ['Ernährung', 'Gesundheit', 'Energie und Kraft', 'Erholung und Schlaf'] },
  impact: { id: 'impact', label: 'Wirksamkeit', question: 'Möchtest du merken, dass dein Handeln etwas bewirkt?',
    description: 'Merken, dass das eigene Handeln etwas bewirkt und zu etwas beiträgt.',
    subNeeds: ['Einfluss', 'Beitrag', 'etwas aufbauen', 'etwas hinterlassen'] },
  morality: { id: 'morality', label: 'Werte', question: 'Geht es dir darum, nach deinen Werten zu handeln oder fair behandelt zu werden?',
    description: 'Nach den eigenen Werten handeln können und die Welt als fair erleben.',
    subNeeds: ['Leitprinzipien', 'richtig handeln', 'Gerechtigkeit', 'Pflichten erfüllen'] },
  purpose: { id: 'purpose', label: 'Sinn', question: 'Suchst du nach Sinn oder einer Richtung?',
    description: 'Wissen, was dem eigenen Leben Sinn und Richtung gibt.',
    subNeeds: ['Ziele und Richtung', 'sinnvolle Tätigkeit', 'persönliches Wachstum', 'Spiritualität'] },
  recognition: { id: 'recognition', label: 'Anerkennung', question: 'Geht es dir auch darum, gesehen, geschätzt oder respektiert zu werden?',
    description: 'Wertschätzung für das, was man tut, und Respekt für das, wer man ist.',
    subNeeds: ['Wertschätzung', 'Respekt', 'Status', 'gemocht werden'] },
  relatedness: { id: 'relatedness', label: 'Nähe', question: 'Wünschst du dir mehr Nähe, Vertrauen oder Unterstützung?',
    description: 'Warme, vertrauensvolle, gegenseitige Beziehungen zu Menschen, die einem wichtig sind.',
    subNeeds: ['Liebe und Intimität', 'Freundschaft', 'sich um jemanden kümmern', 'emotionale Unterstützung'] },
  security: { id: 'security', label: 'Sicherheit', question: 'Brauchst du mehr Sicherheit oder Verlässlichkeit?',
    description: 'Sich vor Bedrohung, Verlust und Ungewissheit geschützt fühlen.',
    subNeeds: ['körperliche Sicherheit', 'finanzielle Sicherheit', 'verlässliche Beziehungen und Verhältnisse', 'Bewährtes bewahren'] },
  stimulation: { id: 'stimulation', label: 'Anregung', question: 'Fehlt dir Abwechslung, Neues oder Spiel?',
    description: 'Durch Neues, Abwechslung und Spiel angeregt werden statt sich zu langweilen.',
    subNeeds: ['Neues', 'Abwechslung', 'Spiel und Spaß', 'körperlicher Genuss'] },
} satisfies Record<string, Need>;

export type NeedId = keyof typeof NEEDS;
