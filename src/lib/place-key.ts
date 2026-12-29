/** Spelling-insensitive key for a place name: "St. Louis", "Saint Louis" and "st louis" all match. */
export function placeKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^saint\b/, 'st')
    .replace(/^ft\b/, 'fort')
    .replace(/^mt\b/, 'mount');
}
