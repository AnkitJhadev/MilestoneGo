const API_KEY = (process as any)?.env?.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY as string | undefined;

export interface AutocompletePrediction {
  id: string; // composed from osm_type+osm_id
  primaryText: string;
  secondaryText?: string;
  latitude: number;
  longitude: number;
  address: string;
}

export interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';

function splitPrimarySecondary(displayName: string): { primary: string; secondary?: string } {
  const parts = displayName.split(',').map((p) => p.trim());
  const primary = parts[0] ?? displayName;
  const secondary = parts.slice(1).join(', ');
  return { primary, secondary: secondary || undefined };
}

export async function autocompletePlaces(query: string, opts?: { latitude?: number; longitude?: number }): Promise<AutocompletePrediction[]> {
  if (!query.trim()) return [];
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '10',
  });
  // Optional: bias results around user location using a small viewbox
  if (opts?.latitude != null && opts?.longitude != null) {
    const lat = opts.latitude;
    const lon = opts.longitude;
    const delta = 0.1; // ~11km
    const viewbox = `${lon - delta},${lat - delta},${lon + delta},${lat + delta}`;
    params.append('viewbox', viewbox);
    params.append('bounded', '1');
  }
  const url = `${NOMINATIM_BASE}/search?${params.toString()}`;
  const res = await fetch(url, {
    headers: {
      // Nominatim usage policy recommends providing a valid Referer
      // The browser will set Referer automatically; avoid custom UA headers in browser
    } as any,
  });
  if (!res.ok) return [];
  const json = await res.json();
  const predictions: AutocompletePrediction[] = (json as any[]).map((i) => {
    const { primary, secondary } = splitPrimarySecondary(i.display_name);
    const osmType = String(i.osm_type || 'N').charAt(0).toUpperCase(); // N/W/R
    return {
      id: `${osmType}${i.osm_id}`,
      primaryText: i.name || primary,
      secondaryText: i.name ? i.display_name : secondary,
      latitude: parseFloat(i.lat),
      longitude: parseFloat(i.lon),
      address: i.display_name,
    } as AutocompletePrediction;
  });
  return predictions;
}

export async function getPlaceDetails(id: string): Promise<PlaceDetails | null> {
  // For Nominatim we already have lat/lon from search results. This function remains for API parity
  // and attempts a lookup if needed.
  const match = id.match(/^([NWR])(\d+)$/i);
  if (!match) return null;
  const type = match[1].toUpperCase();
  const osmId = match[2];
  const params = new URLSearchParams({ format: 'jsonv2', osm_ids: `${type}${osmId}` });
  const url = `${NOMINATIM_BASE}/lookup?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const arr = (await res.json()) as any[];
  const i = arr[0];
  if (!i) return null;
  return {
    placeId: id,
    name: i.name || i.display_name,
    address: i.display_name,
    latitude: parseFloat(i.lat),
    longitude: parseFloat(i.lon),
  } as PlaceDetails;
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<PlaceDetails | null> {
  const params = new URLSearchParams({
    lat: latitude.toString(),
    lon: longitude.toString(),
    format: 'jsonv2',
    addressdetails: '1',
  });
  const url = `${NOMINATIM_BASE}/reverse?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  if (!data) return null;
  
  return {
    placeId: `reverse_${Date.now()}`,
    name: data.name || data.display_name.split(',')[0] || 'Unknown Location',
    address: data.display_name,
    latitude: parseFloat(data.lat),
    longitude: parseFloat(data.lon),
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