import type { UniverseMetadata } from './types.js';

export const universeMetadata: UniverseMetadata = {
  id: 'capoeira-beta-universe',
  name: 'Capoeira Beta Universe',
  sequences: [],
  dialogues: [],
  rhythms: [
    {
      id: 'beta_even_7',
      name: 'Beta standard rhythm',
      composition_rule:
        'A sequence is well-formed when each movement exit pose is the next movement entry pose under the active rhythm contract.',
    },
  ],
  lineages: [
    {
      id: 'neutral_beta',
      name: 'Neutral beta',
      dialect_notes:
        'Smallest shared grammar for beta rendering; lineage can later specialize timing, emphasis, and styling without replacing pose atoms.',
    },
  ],
};
