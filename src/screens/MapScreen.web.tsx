import React from 'react';
import { View, Text } from 'react-native';
import { useAdventureStore } from '../store/useAdventureStore';
import { useCurrentLocation } from '../hooks/useCurrentLocation';

export default function MapScreen() {
  const { coords, loading } = useCurrentLocation();
  const milestones = useAdventureStore((s) => s.milestones);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Map (Web Preview)</Text>
      <Text style={{ marginBottom: 8 }}>
        The interactive map uses native modules and is available on iOS/Android.
        Use Expo Go or a simulator to view the full map with markers and route.
      </Text>
      <Text style={{ marginBottom: 8 }}>Milestones: {milestones.length}</Text>
      <Text>Current location: {loading ? 'Locating…' : coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : 'Unavailable'}</Text>
    </View>
  );
} 
