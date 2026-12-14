/** Turn raw Shopify spec paragraphs into sizes and notes. Nothing is added that the text did not say. */

const NUM = String.raw`\d+(?:\.\d+|\s+\d+\/\d+)?`;
const PART = new RegExp(String.raw`(${NUM})\s*["”″]\s*([HWDLhwdl])\b`, 'gi');
const WORD_SIZE = new RegExp(
  String.raw`(?:([A-Za-z][A-Za-z0-9' /-]*?)\s+)?Dimensions\s*:\s*Height\s*:\s*(${NUM})\s*["”″]\s*Width\s*:\s*(${NUM})\s*["”″]\s*Depth\s*:\s*(${NUM})\s*["”″]`,
  'gi',
);
const LENGTH = new RegExp(String.raw`Overall\s+Length\s*:\s*(${NUM})\s*["”″]`, 'gi');
const AXIS = { H: 'high', W: 'wide', D: 'deep', L: 'long' };

function separateGluedFractions(text) {
  return String(text || '').replace(/(\d)([1-9]\/(?:2|4|8|16))(?=\s*["”″])/g, '$1 $2');
}

function stripNoise(text) {
  return text
    .replace(/\(\s*SKU[^)]*\)/gi, ' ')
    .replace(/\bSKU\s*[:#]?\s*[A-Z0-9][A-Z0-9-]*/gi, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\bDimensions\s*&\s*Options\s*:?/gi, ' ')
    .replace(/\bItem\s*Code\s*:\s*\S+/gi, ' ')
    .replace(/\|\s*[A-Z]{1,3}-\d+\b/g, ' ')
    .replace(/\bFC\s*\d+\b/gi, ' ')
    .replace(/\bC\d+-\d+\b/g, ' ')
    .replace(/\bO\.?\s*C\.?\s*S\.?\b/gi, ' ')
    .replace(/\bStandard Features\b[\s\S]*$/i, ' ')
    .replace(/\bOptional Features\b[\s\S]*$/i, ' ');
}

export function isSpecText(text) {
  return /\d+(?:\.\d+|\s+\d+\/\d+)?\s*["”″]\s*(W|D|H|x|×|Long|L\b)/i.test(text)
    || /\d+(?:\.\d+|\s+\d+\/\d+)?\s*["”″]\s*[x×]\s*\d/i.test(text)
    || /^(Available|Pictured|SKU)/i.test(text.trim())
    || /\b(SKU|Item Code)\b/i.test(text);
}

function norm(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(wood|solid|shown|pictured|in|with|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function covers(shown, mentioned) {
  const a = norm(shown);
  const b = norm(mentioned);
  if (!a || !b) return false;
  if (a === 'your choice' || a === 'choice of wood') return false;
  return a.includes(b) || b.includes(a);
}

function cleanLabel(label) {
  if (!label) return '';
  const text = String(label)
    .replace(/\bDimensions\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[:\s]+$/g, '')
    .replace(/^[HWDLhwdl]\s+(?=[A-Za-z])/, '')
    .trim();
  if (!text || /^dimensions$/i.test(text)) return '';
  if (/^[A-Z]{1,3}-\d+$/.test(text)) return '';
  if (/^(nightstand|dresser|chest|bed|table|chair|desk|cabinet|bench)$/i.test(text)) return '';
  return text;
}

function formatParts(parts, label) {
  const body = parts.map((part) => `${part.value.trim()}" ${AXIS[part.axis]}`).join(' × ');
  const nice = cleanLabel(label);
  return nice ? `${nice}: ${body}` : body;
}

function blankOut(text, spans) {
  const chars = text.split('');
  for (const span of spans) {
    for (let i = span.start; i < span.end && i < chars.length; i += 1) chars[i] = ' ';
  }
  return chars.join('');
}

function wordSizes(text) {
  const found = [];
  for (const match of text.matchAll(WORD_SIZE)) {
    found.push({
      start: match.index,
      end: match.index + match[0].length,
      formatted: formatParts([
        { value: match[2], axis: 'H' },
        { value: match[3], axis: 'W' },
        { value: match[4], axis: 'D' },
      ], match[1] || ''),
    });
  }
  return found;
}

function overlaps(spans, start, end) {
  return spans.some((span) => start < span.end && end > span.start);
}

function compactSizes(text, taken) {
  const matches = [];
  for (const match of text.matchAll(PART)) {
    const start = match.index;
    const end = start + match[0].length;
    if (overlaps(taken, start, end)) continue;
    matches.push({
      index: start,
      end,
      value: match[1].replace(/\s+/g, ' ').trim(),
      axis: match[2].toUpperCase(),
    });
  }
  const groups = [];
  let current = [];
  for (const match of matches) {
    if (!current.length) {
      current.push(match);
      continue;
    }
    const gap = text.slice(current[current.length - 1].end, match.index);
    if (/^\s*[x×]\s*$/i.test(gap) && current.length < 4) current.push(match);
    else {
      groups.push(current);
      current = [match];
    }
  }
  if (current.length) groups.push(current);
  return groups.map((group) => {
    const before = text.slice(Math.max(0, group[0].index - 50), group[0].index);
    const labeled = before.match(/(?:^|[\s•|])([A-Za-z][A-Za-z0-9' ]*?)\s*:?\s*$/);
    return {
      start: group[0].index,
      end: group[group.length - 1].end,
      formatted: formatParts(group, labeled ? labeled[1] : ''),
    };
  });
}

function pairSizes(text, taken) {
  const pair = new RegExp(String.raw`(${NUM})\s*["”″]\s*[x×]\s*(${NUM})\s*["”″]`, 'gi');
  const found = [];
  for (const match of text.matchAll(pair)) {
    const start = match.index;
    const end = start + match[0].length;
    if (overlaps(taken, start, end)) continue;
    const left = match[1].replace(/\s+/g, ' ').trim();
    const right = match[2].replace(/\s+/g, ' ').trim();
    found.push({ start, end, formatted: `${left}" × ${right}"` });
  }
  return found;
}

function lengths(text, taken) {
  const found = [];
  for (const match of text.matchAll(LENGTH)) {
    const start = match.index;
    const end = start + match[0].length;
    if (overlaps(taken, start, end)) continue;
    found.push({
      start,
      end,
      formatted: `Overall length: ${match[1].replace(/\s+/g, ' ').trim()}" long`,
    });
  }
  return found;
}

function picturedNotes(chunk, wood, stain) {
  const notes = [];
  const body = chunk.replace(/^pictured in\s+/i, '').replace(/\.$/, '').trim();
  const [woodPart, ...restParts] = body.split(/\s+with\s+/i);
  const woodName = woodPart.replace(/\b(solid\s+)?wood\b/i, '').trim();
  if (woodName && !covers(wood, woodName)) notes.push(`Wood: ${woodName}`);
  const rest = restParts.join(' with ');
  const stainMatch = rest.match(/([A-Za-z][A-Za-z' ]{1,40}?)\s+stain\b/i);
  if (stainMatch) {
    const name = stainMatch[1].replace(/\b(and|finish|fc)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    if (name && !covers(stain, name)) notes.push(`Stain: ${name}`);
  }
  const fabric = rest.match(/([A-Za-z][A-Za-z' ]{1,30}?)\s+fabric\b/i);
  if (fabric) notes.push(`Fabric: ${fabric[1].trim()}`);
  return notes;
}

function notesFrom(text, wood, stain) {
  const notes = [];
  const chunks = text.split(/•|\n|(?<=\.)\s+/).map((chunk) => chunk.replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const chunk of chunks) {
    if (/sku|item code|standard features|optional features/i.test(chunk)) continue;
    const drawers = chunk.match(/^(\d+\s+Drawers?)$/i);
    if (drawers) {
      notes.push(drawers[1]);
      continue;
    }
    if (/^no bevel$/i.test(chunk)) {
      notes.push('No Bevel');
      continue;
    }
    const woodLine = chunk.match(/^Wood\s*:\s*(.+)$/i);
    if (woodLine) {
      const name = woodLine[1].split(/[•|]/)[0].trim();
      if (name && !covers(wood, name)) notes.push(`Wood: ${name}`);
      continue;
    }
    const stainLine = chunk.match(/^Stain\s*:\s*(.+)$/i);
    if (stainLine) {
      const name = stainLine[1].split(/[•|]/)[0].trim();
      if (name && !covers(stain, name)) notes.push(`Stain: ${name}`);
      continue;
    }
    if (/^Available in\s+\S.{0,70}$/i.test(chunk)) {
      notes.push(chunk.replace(/\.$/, '').trim());
      continue;
    }
    if (/^pictured in\b/i.test(chunk)) notes.push(...picturedNotes(chunk, wood, stain));
  }
  return notes;
}

function foldChoice(notes, wood) {
  if (!/^(your choice|choice of wood)$/i.test(String(wood || '').trim())) return { notes, shown: '' };
  const woods = [];
  const stains = [];
  const rest = [];
  for (const note of notes) {
    const woodLine = note.match(/^Wood:\s*(.+)$/i);
    const stainLine = note.match(/^Stain:\s*(.+)$/i);
    if (woodLine) woods.push(woodLine[1].trim());
    else if (stainLine) {
      const name = stainLine[1].trim();
      stains.push(/stain$/i.test(name) ? name : `${name} stain`);
    } else rest.push(note);
  }
  return { notes: rest, shown: [...woods, ...stains].join(', ') };
}

function dedupe(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function presentSpecs({ dims = '', paras = [], wood = '', stain = '' } = {}) {
  const blobs = [];
  if (String(dims || '').trim()) blobs.push(String(dims).trim());
  for (const para of paras || []) {
    const text = String(para || '').trim();
    if (!text || text === String(dims || '').trim()) continue;
    if (!isSpecText(text)) continue;
    blobs.push(text);
    if (blobs.length >= 3) break;
  }

  const sizes = [];
  const notes = [];
  for (const blob of blobs) {
    const text = stripNoise(separateGluedFractions(blob));
    const taken = wordSizes(text);
    taken.push(...compactSizes(text, taken));
    taken.push(...pairSizes(text, taken));
    taken.push(...lengths(text, taken));
    taken.sort((a, b) => a.start - b.start);
    for (const size of taken) sizes.push(size.formatted);
    const cleared = blankOut(text, taken).replace(/\s+/g, ' ').trim();
    const parsed = notesFrom(cleared, wood, stain);
    notes.push(...parsed);
    const alreadyHandled = /sku|item code|dimensions\s*&\s*options|^pictured in\b|^wood\s*:|^stain\s*:/i.test(cleared);
    if (!taken.length && !parsed.length && cleared && cleared.length <= 80 && !alreadyHandled && /[A-Za-z0-9]/.test(cleared)) notes.push(cleared);
  }
  const folded = foldChoice(dedupe(notes), wood);
  return { sizes: dedupe(sizes), notes: folded.notes, shown: folded.shown };
}
