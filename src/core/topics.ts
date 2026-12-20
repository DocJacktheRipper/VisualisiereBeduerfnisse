/** Beleuchtungspunkte im Pop-up. Später startet hier jeweils ein Chat. */
export const TOPICS = [
  { id: 'meaning', label: 'Was ist damit gemeint?', prompt: 'Was bedeutet das für dich, in deinen eigenen Worten?' },
  { id: 'notice', label: 'Woran merke ich das?', prompt: 'In welchen Momenten zeigt es sich? Was denkst, fühlst oder tust du dann?' },
  { id: 'different', label: 'Wann war es anders?', prompt: 'Gab es eine Zeit oder Situation, in der das kein Thema war? Was war da anders?' },
  { id: 'wish', label: 'Was bräuchte ich?', prompt: 'Was würde dir helfen, und sei es nur ein kleiner Schritt?' },
] as const;
