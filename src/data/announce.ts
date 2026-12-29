// Announcement bar promo. Labels and links switch on the Eastern Time
// windows in src/data/promo.mjs. `label` shows on wide screens; `short`
// replaces it below 1280px so the bar never wraps awkwardly.
import { PROMOS } from './promo.mjs';

export const ANNOUNCE = {
  show: true,
  ...PROMOS.december,
};

export { PROMOS };
