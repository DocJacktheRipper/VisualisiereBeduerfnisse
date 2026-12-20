/** Beleuchtungspunkte im Pop-up. Später startet hier jeweils ein Chat. */
export const TOPICS = [
  { id: 'meaning', label: 'Was ist damit gemeint?', prompt: 'Was bedeutet das für dich, in deinen eigenen Worten?' },
  { id: 'notice', label: 'Woran merke ich das?', prompt: 'In welchen Momenten zeigt es sich? Was denkst, fühlst oder tust du dann?' },
  { id: 'different', label: 'Wann war es anders?', prompt: 'Gab es eine Zeit oder Situation, in der das kein Thema war? Was war da anders?' },
  { id: 'wish', label: 'Was bräuchte ich?', prompt: 'Was würde dir helfen, und sei es nur ein kleiner Schritt?' },
  { id: 'origin', label: 'Woher kommt das?', prompt: 'Welche Erlebnisse, vielleicht schon früher im Leben, könnten dazu beigetragen haben?' },
] as const;

/** Der Beleuchtungspunkt, mit dem die Auswertung nach Hintergründen fragt. */
export const ORIGIN_TOPIC = TOPICS[4];

/** Beleuchtungspunkte für das Problem selbst (Mitte der Karte). */
export const PROBLEM_TOPICS = [
  { id: 'happened', label: 'Was ist passiert?', prompt: 'Erzähl von einer konkreten Situation, gern der letzten.' },
  { id: 'thoughts', label: 'Welche Gedanken kreisen?', prompt: 'Was geht dir dabei immer wieder durch den Kopf?' },
  { id: 'feelings', label: 'Was fühle ich dabei?', prompt: 'Welche Gefühle sind da, und wo spürst du sie im Körper?' },
  { id: 'since', label: 'Seit wann ist das so?', prompt: 'Wann hat es angefangen? Hat sich etwas verändert?' },
] as const;

/** Unsichtbare Bitte an die KI, wenn jemand das Problem antippt. */
export const PROBLEM_OPENER =
  'Ich habe auf mein Problem in der Mitte getippt, weil ich mehr darüber erzählen möchte. Stell mir eine einladende, konkrete Einstiegsfrage, die zu meinem Problem passt.';
