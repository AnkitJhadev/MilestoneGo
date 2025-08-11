import React, { useEffect, useMemo, useRef } from 'react';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { View, Text } from 'react-native';
import { useAdventureStore } from '../store/useAdventureStore';
import { useCurrentLocation } from '../hooks/useCurrentLocation';

export default function MapScreen() {
  const { coords } = useCurrentLocation();
  const milestones = useAdventureStore((s) => s.milestones);
  const mapRef = useRef<MapView | null>(null);

  const region: Region | undefined = useMemo(() => {
    const first = milestones[0]?.coordinates;
    const base = first ?? coords ?? { latitude: 37.78825, longitude: -122.4324 };
    return { ...base, latitudeDelta: 0.05, longitudeDelta: 0.05 };
  }, [coords, milestones]);

  useEffect(() => {
    if (!mapRef.current) return;
    const points = [
      ...(coords ? [coords] : []),
      ...milestones.map((m) => m.coordinates),
    ];
    if (points.length === 0) return;
    mapRef.current.fitToCoordinates(points, {
      edgePadding: { top: 60, left: 40, right: 40, bottom: 60 },
      animated: true,
    });
  }, [coords, milestones]);

  const polylineCoords = useMemo(() => {
    return milestones.map((m) => ({ latitude: m.coordinates.latitude, longitude: m.coordinates.longitude }));
  }, [milestones]);

  return (
    <View style={{ flex: 1 }}>
      {region ? (
        <MapView
          ref={(r) => {
            mapRef.current = r;
          }}
          style={{ flex: 1 }}
          initialRegion={region}
          showsUserLocation
          showsMyLocationButton
        >
          {milestones.map((m, idx) => (
            <Marker
              key={m.id}
              coordinate={m.coordinates}
              title={`${idx + 1}. ${m.name}`}
              description={m.address}
            />
          ))}
          {polylineCoords.length >= 2 && (
            <Polyline coordinates={polylineCoords} strokeColor="#2563eb" strokeWidth={4} />
          )}
        </MapView>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text>Loading map...</Text>
        </View>
      )}
    </View>
  );
} 