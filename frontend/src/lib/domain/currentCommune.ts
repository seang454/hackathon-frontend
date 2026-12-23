import { getJson } from '@/lib/api/client';

export interface DetectedLocation {
  communeCode: string;
  lat: number;
  lng: number;
  accuracy: number;
}

/** Resolves a GPS / browser coordinate to the nearest Cambodia commune via the live backend. */
export async function communeAtPosition(latitude: number, longitude: number): Promise<string | null> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  try {
    const res = await getJson<{ communeCode?: string; code?: string }>(
      `/locations/nearest?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`,
    );
    const code = res.communeCode ?? res.code ?? null;
    return code && /^\d{6}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

/** Requests the browser's Geolocation (GPS on mobile, Wi-Fi/IP on desktop) and resolves nearest commune. */
export async function detectCurrentPosition(): Promise<DetectedLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('UNSUPPORTED');
  }
  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 60_000,
    });
  });
  const { latitude, longitude, accuracy } = pos.coords;
  const communeCode = await communeAtPosition(latitude, longitude);
  if (!communeCode) {
    throw new Error('NO_COMMUNE');
  }
  return { communeCode, lat: latitude, lng: longitude, accuracy };
}

export function detectCurrentCommune(): Promise<string | null> {
  return detectCurrentPosition()
    .then((loc) => loc.communeCode)
    .catch(() => null);
}
