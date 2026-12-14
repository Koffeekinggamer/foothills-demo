import flags from './image-flags.json' with { type: 'json' };

/** Precomputed catalog photo treatment. Missing handles stay cutouts so a new row does not crop. */
export function imageFlag(handle) {
  const row = flags[handle];
  if (!row) return { white: true, card: false };
  return { white: row.white !== false, card: !!row.card };
}
