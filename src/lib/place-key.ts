/** "D.C." becomes "DC"; any other period separates words, as in "St.Louis". */
export function splitPeriods(text: string): string {
  return text.replace(/\b([a-z])\.\s?(?=[a-z]\b)/gi, '$1').replace(/\./g, ' ');
}

/** Spelling-insensitive key for a place name: "St. Louis", "Saint Louis" and "st louis" all match. */
export function placeKey(name: string): string {
  return splitPeriods(name)
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^saint\b/, 'st')
    .replace(/^ft\b/, 'fort')
    .replace(/^mt\b/, 'mount');
}
