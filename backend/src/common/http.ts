import { BadRequestException } from '@nestjs/common';
import type { Envelope, Meta } from '../contracts/api.types';

/** Every endpoint answers `{ data, meta }` so the frontend always knows where numbers come from. */
export const wrap = <T>(data: T, meta: Meta): Envelope<T> => ({ data, meta });

export const referenceMeta = (): Meta => ({
  source: 'reference',
  asOf: '2025-01-01',
  note: 'MLMUPC 2025 lists, OCHA boundaries, NIS 2024 population (via DataEF)',
});

/** Validates an administrative code: province 2 digits, district 4, commune 6. */
export function adminCode(value: string | undefined, digits: 2 | 4 | 6, what: string): string {
  if (!value || !new RegExp(`^\\d{${digits}}$`).test(value)) throw new BadRequestException(`${what} must be ${digits} digits`);
  return value;
}
