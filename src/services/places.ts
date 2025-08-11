const API_KEY = (process as any)?.env?.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY as string | undefined;

export interface AutocompletePrediction {
  placeId: string;
  primaryText: string;
  secondaryText?: string;
}

export interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

function assertApiKey() {
  if (!API_KEY) {
    throw new Error('Missing EXPO_PUBLIC_GOOGLE_MAPS_API_KEY. See README for setup.');
  }
}

export async function autocompletePlaces(query: string, opts?: { latitude?: number; longitude?: number }): Promise<AutocompletePrediction[]> {
  assertApiKey();
  if (!query.trim()) return [];
  const params = new URLSearchParams({
    input: query,
    key: API_KEY!,
    types: 'establishment|geocode',
  });
  if (opts?.latitude != null && opts?.longitude != null) {
    params.append('location', `${opts.latitude},${opts.longitude}`);
    params.append('radius', '50000');
  }
  const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?${params.toString()}`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.status !== 'OK' && json.status !== 'ZERO_RESULTS') {
    console.warn('Places autocomplete error', json.status, json.error_message);
    return [];
  }
  const predictions = (json.predictions ?? []).map((p: any) => ({
    placeId: p.place_id,
    primaryText: p.structured_formatting?.main_text ?? p.description,
    secondaryText: p.structured_formatting?.secondary_text ?? undefined,
  })) as AutocompletePrediction[];
  return predictions;
}

export async function getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  assertApiKey();
  const params = new URLSearchParams({
    place_id: placeId,
    key: API_KEY!,
    fields: 'name,formatted_address,geometry',
  });
  const url = `https://maps.googleapis.com/maps/api/place/details/json?${params.toString()}`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.status !== 'OK') {
    console.warn('Place details error', json.status, json.error_message);
    return null;
  }
  const r = json.result;
  const loc = r.geometry?.location;
  return {
    placeId,
    name: r.name,
    address: r.formatted_address,
    latitude: loc?.lat,
    longitude: loc?.lng,
  } as PlaceDetails;
}

export function haversineMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6371000; // meters
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const x = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return R * c;
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters == null || !isFinite(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
} 