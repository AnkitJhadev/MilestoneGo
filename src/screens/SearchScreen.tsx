import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, TextInput, Button, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Dimensions, Alert } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useAdventureStore } from '../store/useAdventureStore';
import { Milestone } from '../types';
import { autocompletePlaces, formatDistance, haversineMeters, AutocompletePrediction } from '../services/places';
import { useCurrentLocation } from '../hooks/useCurrentLocation';

const { width, height } = Dimensions.get('window');

export default function SearchScreen() {
  const addMilestone = useAdventureStore((s) => s.addMilestone);
  const setStartCurrent = useAdventureStore((s) => s.setStartCurrent);
  const setStartFromPlace = useAdventureStore((s) => s.setStartFromPlace);
  const { coords, loading: locLoading, request: requestLocation } = useCurrentLocation({ requestOnMount: false });

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AutocompletePrediction[]>([]);
  const [searching, setSearching] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mapError, setMapError] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);

  // Auto-detect map loading issues after 5 seconds
  useEffect(() => {
    if (viewMode === 'map' && !mapError) {
      setMapLoading(true);
      const timer = setTimeout(() => {
        setMapError(true);
        setMapLoading(false);
        Alert.alert(
          'Map Loading Issue',
          'The map is not loading properly on this emulator. This is likely due to missing Google Play Services.\n\nTry using a physical device or an emulator with Google Play Services.',
          [{ text: 'OK' }]
        );
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [viewMode, mapError]);

  const onSearch = async () => {
    setSearching(true);
    try {
      const r = await autocompletePlaces(query, coords ?? undefined);
      setResults(r);
    } finally {
      setSearching(false);
    }
  };

  const addWithDuration = async (prediction: AutocompletePrediction, duration: number) => {
    const payload: Omit<Milestone, 'order' | 'completed'> = {
      id: prediction.id,
      name: prediction.primaryText,
      address: prediction.address,
      coordinates: { latitude: prediction.latitude, longitude: prediction.longitude },
      estimatedDuration: duration,
    };
    addMilestone(payload);
  };

  const setStartToPlace = async (prediction: AutocompletePrediction) => {
    setStartFromPlace({ name: prediction.primaryText, placeId: prediction.id, latitude: prediction.latitude, longitude: prediction.longitude });
  };

  const mapRegion: Region = useMemo(() => {
    if (results.length === 0) {
      return coords ? {
        ...coords,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      } : {
        latitude: 37.4219983, // Use the coordinates from your logs
        longitude: -122.084,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      };
    }

    // Calculate bounds to fit all results
    const lats = results.map(r => r.latitude);
    const lngs = results.map(r => r.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max((maxLat - minLat) * 1.2, 0.01),
      longitudeDelta: Math.max((maxLng - minLng) * 1.2, 0.01),
    };
  }, [results, coords]);

  const handleMapError = () => {
    setMapError(true);
    setMapLoading(false);
    Alert.alert(
      'Map Loading Issue',
      'The map is not loading properly. This might be due to:\n\n• Missing Google Play Services on emulator\n• Network connectivity issues\n• Map provider restrictions\n\nTry using a physical device or an emulator with Google Play Services.',
      [{ text: 'OK' }]
    );
  };

  const retryMap = () => {
    setMapError(false);
    setMapLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Search Places</Text>

      <View style={styles.row}>
        <TextInput
          placeholder="Search for places"
          value={query}
          onChangeText={setQuery}
          style={styles.input}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <Button title="Search" onPress={onSearch} disabled={!query.trim() || searching} />
      </View>

      <View style={[styles.row, { alignItems: 'center' }]}>
        <Text style={{ flex: 1 }}>Start location:</Text>
        <Button title={locLoading ? 'Locating...' : (coords ? 'Use current' : 'Get location')} onPress={async () => {
          const c = coords ?? (await requestLocation());
          setStartCurrent(c ?? null);
        }} />
      </View>

      {/* View Mode Toggle */}
      <View style={styles.viewToggle}>
        <TouchableOpacity
          style={[styles.toggleButton, viewMode === 'list' && styles.activeToggle]}
          onPress={() => setViewMode('list')}
        >
          <Text style={[styles.toggleText, viewMode === 'list' && styles.activeToggleText]}>List</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleButton, viewMode === 'map' && styles.activeToggle]}
          onPress={() => setViewMode('map')}
        >
          <Text style={[styles.toggleText, viewMode === 'map' && styles.activeToggleText]}>Map</Text>
        </TouchableOpacity>
      </View>

      {searching ? (
        <ActivityIndicator style={{ marginTop: 16 }} />
      ) : viewMode === 'list' ? (
        <FlatList
          style={{ marginTop: 12 }}
          data={results}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <PredictionRow
              item={item}
              userCoords={coords}
              onAdd={(d) => addWithDuration(item, d)}
              onSetStart={() => setStartToPlace(item)}
            />
          )}
        />
      ) : mapError ? (
        <View style={styles.mapFallback}>
          <Text style={styles.mapFallbackTitle}>Map Unavailable</Text>
          <Text style={styles.mapFallbackText}>
            The map is not loading properly on this device/emulator.
          </Text>
          <Text style={styles.mapFallbackText}>
            This is likely because your Android emulator doesn't have Google Play Services installed.
          </Text>
          <Text style={styles.mapFallbackText}>
            Try using a physical device or an emulator with Google Play Services.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={retryMap}
          >
            <Text style={styles.retryButtonText}>Retry Map</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.mapContainer}>
          {mapLoading && (
            <View style={styles.mapLoadingOverlay}>
              <ActivityIndicator size="large" color="#2563eb" />
              <Text style={styles.mapLoadingText}>Loading map...</Text>
            </View>
          )}
          <MapView
            style={styles.map}
            initialRegion={mapRegion}
            showsUserLocation={true}
            showsMyLocationButton={true}
            mapType="standard"
            loadingEnabled={true}
            loadingIndicatorColor="#2563eb"
            loadingBackgroundColor="#ffffff"
          >
            {results.map((item, index) => (
              <Marker
                key={item.id}
                coordinate={{
                  latitude: item.latitude,
                  longitude: item.longitude,
                }}
                title={`${index + 1}. ${item.primaryText}`}
                description={item.secondaryText || item.address}
                pinColor="#2563eb"
              />
            ))}
          </MapView>
          
          {/* Map Results Overlay */}
          <View style={styles.mapResultsOverlay}>
            <Text style={styles.mapResultsTitle}>Search Results ({results.length})</Text>
            <FlatList
              data={results}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(i) => i.id}
              renderItem={({ item, index }) => (
                <TouchableOpacity
                  style={styles.mapResultCard}
                  onPress={() => {
                    // Center map on this result
                    // You could add map ref and animateToRegion here
                  }}
                >
                  <Text style={styles.mapResultNumber}>{index + 1}</Text>
                  <Text style={styles.mapResultName} numberOfLines={1}>{item.primaryText}</Text>
                  <Text style={styles.mapResultDistance}>
                    {coords ? formatDistance(haversineMeters(coords, { latitude: item.latitude, longitude: item.longitude })) : '—'}
                  </Text>
                  <View style={styles.mapResultActions}>
                    <TouchableOpacity
                      style={styles.mapActionButton}
                      onPress={() => addWithDuration(item, 30)}
                    >
                      <Text style={styles.mapActionText}>30m</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.mapActionButton}
                      onPress={() => addWithDuration(item, 60)}
                    >
                      <Text style={styles.mapActionText}>60m</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      )}
    </View>
  );
}

function PredictionRow({ item, userCoords, onAdd, onSetStart }: { item: AutocompletePrediction; userCoords: { latitude: number; longitude: number } | null; onAdd: (duration: number) => void; onSetStart: () => void; }) {
  const distance = userCoords ? formatDistance(haversineMeters(userCoords, { latitude: item.latitude, longitude: item.longitude })) : '—';

  return (
    <View style={styles.prediction}>
      <View style={{ flex: 1 }}>
        <Text style={styles.predTitle}>{item.primaryText}</Text>
        {!!item.secondaryText && <Text style={styles.predSecondary}>{item.secondaryText}</Text>}
        <Text style={styles.predSecondary}>Distance: {distance}</Text>
      </View>
      <View style={styles.durationRow}>
        {[15, 30, 60, 120].map((d) => (
          <TouchableOpacity key={d} onPress={() => onAdd(d)} style={styles.durationBtn}>
            <Text style={styles.durationText}>{d}m</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity onPress={onSetStart} style={styles.setStartBtn}><Text style={styles.setStartText}>Set as Start</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    flex: 1,
  },
  viewToggle: {
    flexDirection: 'row',
    marginTop: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  activeToggle: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  activeToggleText: {
    color: '#2563eb',
  },
  prediction: {
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  predTitle: { fontSize: 16, fontWeight: '600' },
  predSecondary: { color: '#666', marginTop: 2 },
  durationRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  durationBtn: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#eef2ff', borderRadius: 6 },
  durationText: { color: '#3730a3', fontWeight: '700' },
  setStartBtn: { marginTop: 8 },
  setStartText: { color: '#2563eb', fontWeight: '600' },
  mapContainer: {
    flex: 1,
    marginTop: 12,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  mapLoadingText: {
    marginTop: 8,
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
  mapResultsOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 16,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  mapResultsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  mapResultCard: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginRight: 8,
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mapResultNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 4,
  },
  mapResultName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  mapResultDistance: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  mapResultActions: {
    flexDirection: 'row',
    gap: 4,
  },
  mapActionButton: {
    flex: 1,
    backgroundColor: '#eef2ff',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 4,
    alignItems: 'center',
  },
  mapActionText: {
    fontSize: 10,
    color: '#3730a3',
    fontWeight: '600',
  },
  mapFallback: {
    flex: 1,
    marginTop: 12,
    padding: 20,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapFallbackTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    color: '#1e293b',
  },
  mapFallbackText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 