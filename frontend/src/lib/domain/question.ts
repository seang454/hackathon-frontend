/** Finds which day a question is about: 0 today, 1 tomorrow, 2 the day after. Null when it names no day. */
export function dayInQuestion(text: string): 0 | 1 | 2 | null {
  const q = text.toLowerCase();
  // "ខានស្អែក" (day after tomorrow) contains "ស្អែក" (tomorrow), so the longer one goes first.
  if (/day after tomorrow|ខានស្អែក/.test(q)) return 2;
  if (/tomorrow|ស្អែក/.test(q)) return 1;
  if (/today|tonight|\bnow\b|ថ្ងៃនេះ|យប់នេះ|ឥឡូវ|ពេលនេះ/.test(q)) return 0;
  return null;
}
