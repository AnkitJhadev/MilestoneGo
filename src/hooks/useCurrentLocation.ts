import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { useCallback, useEffect, useState } from 'react';

export function useCurrentLocation(options?: { requestOnMount?: boolean }) {
  const shouldRequestOnMount =
    options?.requestOnMount ?? (Platform.OS !== 'web');

  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Permission denied');
        return null;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoords(next);
      return next;
    } catch (e: any) {
      setError(e?.message ?? 'Failed to get location');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!shouldRequestOnMount) return;
    // Fire and forget; don't await so it doesn't block UI
    request();
  }, [request, shouldRequestOnMount]);

  return { coords, loading, error, request } as const;
} 