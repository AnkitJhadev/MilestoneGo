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
      console.log('Requesting location permission...');
      
      const { status } = await Location.requestForegroundPermissionsAsync();
      console.log('Location permission status:', status);
      
      if (status !== 'granted') {
        const errorMsg = 'Location permission denied. Please enable location access in your device settings.';
        console.warn(errorMsg);
        setError(errorMsg);
        return null;
      }
      
      console.log('Getting current position...');
      const position = await Location.getCurrentPositionAsync({ 
        accuracy: Location.Accuracy.Balanced,
      });
      
      const next = { 
        latitude: position.coords.latitude, 
        longitude: position.coords.longitude 
      };
      console.log('Location obtained:', next);
      setCoords(next);
      return next;
    } catch (e: any) {
      const errorMsg = e?.message ?? 'Failed to get location';
      console.error('Location error:', e);
      setError(errorMsg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!shouldRequestOnMount) {
      console.log('Skipping auto location request on web');
      return;
    }
    console.log('Auto-requesting location on mount');
    // Fire and forget; don't await so it doesn't block UI
    request();
  }, [request, shouldRequestOnMount]);

  return { coords, loading, error, request } as const;
} 