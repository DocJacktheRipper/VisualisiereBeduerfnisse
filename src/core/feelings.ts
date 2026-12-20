import type { NeedId } from './needs';

export interface Feeling {
  id: string;
  label: string;
  emoji: string;
  /** Farbton (0–360) für die Auswahlkachel. */
  hue: number;
  /**
   * Bedürfnisse, nach denen zuerst gefragt wird. Eigene Setzung für die Demo,
   * keine wissenschaftliche Zuordnung.
   */
  needs: NeedId[];
}

export const FEELINGS: Feeling[] = [
  { id: 'anxious', label: 'ängstlich', emoji: '😟', hue: 265, needs: ['security', 'comfort', 'competence', 'relatedness', 'autonomy'] },
  { id: 'angry', label: 'wütend', emoji: '😠', hue: 10, needs: ['recognition', 'morality', 'autonomy', 'impact', 'security'] },
  { id: 'sad', label: 'traurig', emoji: '😢', hue: 220, needs: ['relatedness', 'community', 'purpose', 'comfort', 'recognition'] },
  { id: 'lonely', label: 'einsam', emoji: '😶', hue: 240, needs: ['relatedness', 'community', 'recognition', 'stimulation', 'security'] },
  { id: 'overwhelmed', label: 'überfordert', emoji: '😫', hue: 320, needs: ['comfort', 'competence', 'fitness', 'autonomy', 'relatedness'] },
  { id: 'exhausted', label: 'erschöpft', emoji: '😩', hue: 200, needs: ['fitness', 'comfort', 'purpose', 'autonomy', 'recognition'] },
  { id: 'insecure', label: 'unsicher', emoji: '😕', hue: 45, needs: ['security', 'competence', 'recognition', 'community', 'purpose'] },
  { id: 'hurt', label: 'verletzt', emoji: '💔', hue: 345, needs: ['recognition', 'relatedness', 'security', 'morality', 'community'] },
  { id: 'ashamed', label: 'beschämt', emoji: '😳', hue: 25, needs: ['community', 'recognition', 'morality', 'competence', 'security'] },
  { id: 'guilty', label: 'schuldig', emoji: '😔', hue: 90, needs: ['morality', 'relatedness', 'autonomy', 'community', 'comfort'] },
  { id: 'bored', label: 'gelangweilt', emoji: '😑', hue: 70, needs: ['stimulation', 'purpose', 'impact', 'competence', 'community'] },
  { id: 'stuck', label: 'festgefahren', emoji: '😣', hue: 160, needs: ['autonomy', 'impact', 'purpose', 'stimulation', 'competence'] },
];

export const findFeeling = (id: string | null) => FEELINGS.find((f) => f.id === id);
