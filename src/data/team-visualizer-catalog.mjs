/** Scalable search, Boolean-token filter, and pagination for the team visualizer catalog (~1,900+ items). */

export const TEAM_PAGE_SIZE = 24;

export function catalogSearchText(item) {
  if (!item || typeof item !== 'object') return '';
  if (typeof item._search === 'string') return item._search;
  const parts = [
    item.title,
    item.rawTitle,
    item.handle,
    item.shape,
    item.base,
    Array.isArray(item.styles) ? item.styles.join(' ') : '',
    item.code,
    item.category,
  ];
  return parts.filter(Boolean).join(' ').toLowerCase();
}

export function parseSearchTokens(query) {
  const raw = String(query || '').trim().toLowerCase();
  if (!raw) return { include: [], exclude: [] };
  const include = [];
  const exclude = [];
  for (const token of raw.split(/\s+/)) {
    if (!token) continue;
    if (token.startsWith('-') && token.length > 1) {
      exclude.push(token.slice(1));
    } else if (token !== 'and') {
      include.push(token);
    }
  }
  return { include, exclude };
}

export function filterTeamCatalog(items, { query = '', facet = 'all' } = {}) {
  const list = Array.isArray(items) ? items : [];
  const wantedFacet = String(facet || 'all').trim().toLowerCase();
  const { include, exclude } = parseSearchTokens(query);

  return list.filter((item) => {
    if (wantedFacet && wantedFacet !== 'all') {
      const shape = String(item.shape || '').toLowerCase();
      const base = String(item.base || '').toLowerCase();
      const styles = Array.isArray(item.styles) ? item.styles.map((s) => String(s).toLowerCase()) : [];
      if (shape !== wantedFacet && base !== wantedFacet && !styles.includes(wantedFacet)) {
        return false;
      }
    }
    if (!include.length && !exclude.length) return true;
    const hay = catalogSearchText(item);
    for (const term of include) {
      if (!hay.includes(term)) return false;
    }
    for (const term of exclude) {
      if (hay.includes(term)) return false;
    }
    return true;
  });
}

export function paginateCatalog(items, limit = TEAM_PAGE_SIZE) {
  const list = Array.isArray(items) ? items : [];
  const cap = Math.max(1, Number(limit) || TEAM_PAGE_SIZE);
  const visible = list.slice(0, cap);
  const remaining = Math.max(0, list.length - visible.length);
  return {
    visible,
    total: list.length,
    remaining,
    hasMore: remaining > 0,
  };
}
