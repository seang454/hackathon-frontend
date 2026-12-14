/** The official lists spell one place two ways in English: "Siemreap" (province) and "Siem Reab" (district, communes).
 *  The site shows the common spelling everywhere. The data file and the API keep the original. */
const ENGLISH: Record<string, string> = { Siemreap: 'Siem Reap', 'Siem Reab': 'Siem Reap' };

/** Corrects every `en` name inside an API answer. */
export function withCommonSpelling<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withCommonSpelling) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, k === 'en' && typeof v === 'string' ? (ENGLISH[v] ?? v) : withCommonSpelling(v)]),
    ) as T;
  }
  return value;
}
