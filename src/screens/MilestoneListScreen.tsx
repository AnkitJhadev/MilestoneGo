import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useAdventureStore } from '../store/useAdventureStore';
import { Milestone } from '../types';

function Item({ item, index, moveUp, moveDown, remove, toggle }: {
  item: Milestone;
  index: number;
  moveUp: () => void;
  moveDown: () => void;
  remove: () => void;
  toggle: () => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.name, item.completed && styles.completed]}>{index + 1}. {item.name}</Text>
      <View style={styles.actions}>
        <TouchableOpacity onPress={toggle}><Text style={styles.action}>Done</Text></TouchableOpacity>
        <TouchableOpacity onPress={moveUp}><Text style={styles.action}>↑</Text></TouchableOpacity>
        <TouchableOpacity onPress={moveDown}><Text style={styles.action}>↓</Text></TouchableOpacity>
        <TouchableOpacity onPress={remove}><Text style={[styles.action, styles.delete]}>Delete</Text></TouchableOpacity>
      </View>
    </View>
  );
}

export default function MilestoneListScreen() {
  const { milestones, reorderMilestones, removeMilestone, toggleComplete } = useAdventureStore();

  const move = (from: number, to: number) => {
    if (to < 0 || to >= milestones.length) return;
    const orderedIds = milestones
      .map((m) => m.id)
      .slice();
    const [id] = orderedIds.splice(from, 1);
    orderedIds.splice(to, 0, id);
    reorderMilestones(orderedIds);
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {milestones.length === 0 ? (
        <Text>No milestones yet. Add some from Search.</Text>
      ) : (
        <FlatList
          data={milestones}
          keyExtractor={(m) => m.id}
          renderItem={({ item, index }) => (
            <Item
              item={item}
              index={index}
              moveUp={() => move(index, index - 1)}
              moveDown={() => move(index, index + 1)}
              remove={() => removeMilestone(item.id)}
              toggle={() => toggleComplete(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#e5e5e5',
  },
  name: { fontSize: 16, fontWeight: '600' },
  completed: { textDecorationLine: 'line-through', color: '#999' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  action: { color: '#2563eb', fontWeight: '600' },
  delete: { color: '#dc2626' },
}); 