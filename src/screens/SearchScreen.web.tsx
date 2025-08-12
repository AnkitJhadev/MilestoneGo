import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAdventureStore } from '../store/useAdventureStore';
import { Milestone } from '../types';
import { autocompletePlaces, formatDistance, haversineMeters, AutocompletePrediction } from '../services/places';
import { useCurrentLocation } from '../hooks/useCurrentLocation';

export default function SearchScreen() {
  const addMilestone = useAdventureStore((s) => s.addMilestone);
  const setStartCurrent = useAdventureStore((s) => s.setStartCurrent);
  const setStartFromPlace = useAdventureStore((s) => s.setStartFromPlace);
  const { coords, loading: locLoading, request: requestLocation } = useCurrentLocation({ requestOnMount: false });

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AutocompletePrediction[]>([]);
  const [searching, setSearching] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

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
      ) : (
        <View style={styles.mapFallback}>
          <Text style={styles.mapFallbackTitle}>Map View (Web Preview)</Text>
          <Text style={styles.mapFallbackText}>
            The interactive map with OpenStreetMap is available on iOS/Android devices.
            Use Expo Go or a simulator to view the full map with markers and search results.
          </Text>
          <Text style={styles.mapFallbackText}>
            Current location: {locLoading ? 'Locating...' : coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : 'Not available'}
          </Text>
          <Text style={styles.mapFallbackText}>
            Search results: {results.length} places found
          </Text>
          
          {results.length > 0 && (
            <View style={styles.webResultsPreview}>
              <Text style={styles.webResultsTitle}>Results Preview:</Text>
              {results.slice(0, 3).map((item, index) => (
                <View key={item.id} style={styles.webResultItem}>
                  <Text style={styles.webResultNumber}>{index + 1}.</Text>
                  <Text style={styles.webResultName}>{item.primaryText}</Text>
                  <Text style={styles.webResultDistance}>
                    {coords ? formatDistance(haversineMeters(coords, { latitude: item.latitude, longitude: item.longitude })) : '—'}
                  </Text>
                </View>
              ))}
              {results.length > 3 && (
                <Text style={styles.webResultMore}>... and {results.length - 3} more</Text>
              )}
            </View>
          )}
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
  webResultsPreview: {
    marginTop: 20,
    width: '100%',
    maxWidth: 300,
  },
  webResultsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#1e293b',
  },
  webResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: 'white',
    borderRadius: 6,
    marginBottom: 4,
  },
  webResultNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#2563eb',
    marginRight: 8,
    minWidth: 20,
  },
  webResultName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  webResultDistance: {
    fontSize: 12,
    color: '#64748b',
  },
  webResultMore: {
    fontSize: 12,
    color: '#64748b',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
}); 