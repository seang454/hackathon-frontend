/**
 * Sanitizes common malformed Khmer Unicode sequences emitted by LLMs
 * (which otherwise render with broken dotted-circle `◌` glyphs in browsers).
 */
export function cleanKhmerAi(text: string): string {
  if (!text) return text;
  return (
    text
      // Strip literal dotted-circle placeholder if emitted
      .replace(/\u25CC/g, '')
      // Common LLM typo: "សុរោចស្រព" (missing coeng ្រ) -> "ស្រោចស្រព"
      .replace(/សុរ[\u17C4\u17C1\u17B6]+ចស្រព/g, 'ស្រោចស្រព')
      .replace(/សុរ[\u17C4\u17C1\u17B6]+ច/g, 'ស្រោច')
      // Normalize non-canonical decomposed Khmer two-part vowels
      .replace(/\u17C1\u17B6/g, '\u17C4') // េ + ា -> ោ
      .replace(/\u17C1\u17B8/g, '\u17BE') // េ + ី -> ើ
      // Collapse accidental double coeng (្្ -> ្)
      .replace(/\u17D2{2,}/g, '\u17D2')
      // Remove orphaned dependent vowel directly after whitespace or opening punctuation
      .replace(/(^|[\s([{"'«•-])[\u17B6-\u17C5]+/g, '$1')
  );
}
