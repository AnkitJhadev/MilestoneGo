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

      {searching ? (
        <ActivityIndicator style={{ marginTop: 16 }} />
      ) : (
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
}); 