/** True when the product's own vendor, title, tags, or description says Amish. */
export function claimsAmish(parts) {
  const text = (Array.isArray(parts) ? parts : [parts]).filter((p) => p != null && String(p).trim()).join('\n');
  return /\bamish\b/i.test(text);
}
