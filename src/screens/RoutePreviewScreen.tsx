import React from 'react';
import { View, Text } from 'react-native';
import { useAdventureStore } from '../store/useAdventureStore';

export default function RoutePreviewScreen() {
  const milestones = useAdventureStore((s) => s.milestones);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Route Preview</Text>
      {milestones.length === 0 ? (
        <Text>No milestones yet.</Text>
      ) : (
        milestones.map((m, idx) => (
          <Text key={m.id}>{idx + 1}. {m.name} ({m.estimatedDuration}m)</Text>
        ))
      )}
    </View>
  );
} 