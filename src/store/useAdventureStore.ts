import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Milestone, RoutePlan, StartLocation } from '../types';

const STORAGE_KEY = 'milestonego.store.v1';

export interface AdventureState {
  milestones: Milestone[];
  currentRoute: RoutePlan | null;
  startLocation: StartLocation | null;
  addMilestone: (milestone: Omit<Milestone, 'order' | 'completed'>) => void;
  removeMilestone: (id: string) => void;
  reorderMilestones: (orderedIds: string[]) => void;
  toggleComplete: (id: string, completed?: boolean) => void;
  setRoute: (route: RoutePlan | null) => void;
  setStartCurrent: (coords: { latitude: number; longitude: number } | null) => void;
  setStartFromPlace: (place: { name: string; placeId: string; latitude: number; longitude: number }) => void;
  load: () => Promise<void>;
  save: () => Promise<void>;
  clearAll: () => Promise<void>;
}

const initializeState = async (): Promise<Pick<AdventureState, 'milestones' | 'currentRoute' | 'startLocation'>> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { milestones: Milestone[]; currentRoute: RoutePlan | null; startLocation: StartLocation | null };
      return {
        milestones: parsed.milestones ?? [],
        currentRoute: parsed.currentRoute ?? null,
        startLocation: parsed.startLocation ?? null,
      };
    }
  } catch {}
  return { milestones: [], currentRoute: null, startLocation: null };
};

export const useAdventureStore = create<AdventureState>((set, get) => ({
  milestones: [],
  currentRoute: null,
  startLocation: null,
  addMilestone: (milestone) =>
    set((state) => {
      const newMilestone: Milestone = {
        ...milestone,
        order: state.milestones.length,
        completed: false,
      };
      const milestones = [...state.milestones, newMilestone];
      return { ...state, milestones };
    }),
  removeMilestone: (id) =>
    set((state) => {
      const remaining = state.milestones.filter((m) => m.id !== id);
      const reindexed = remaining.map((m, idx) => ({ ...m, order: idx }));
      return { ...state, milestones: reindexed };
    }),
  reorderMilestones: (orderedIds) =>
    set((state) => {
      const idToMilestone = new Map(state.milestones.map((m) => [m.id, m] as const));
      const reordered = orderedIds
        .map((id, idx) => ({ ...idToMilestone.get(id)!, order: idx }))
        .filter(Boolean) as Milestone[];
      return { ...state, milestones: reordered };
    }),
  toggleComplete: (id, completed) =>
    set((state) => {
      const milestones = state.milestones.map((m) =>
        m.id === id ? { ...m, completed: completed ?? !m.completed } : m,
      );
      return { ...state, milestones };
    }),
  setRoute: (route) => set({ currentRoute: route }),
  setStartCurrent: (coords) =>
    set(() => ({ startLocation: { type: 'current', coordinates: coords, name: 'Current Location' } })),
  setStartFromPlace: (place) =>
    set(() => ({ startLocation: { type: 'place', coordinates: { latitude: place.latitude, longitude: place.longitude }, name: place.name, placeId: place.placeId } })),
  load: async () => {
    const data = await initializeState();
    set(data);
  },
  save: async () => {
    const state = get();
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ milestones: state.milestones, currentRoute: state.currentRoute, startLocation: state.startLocation }),
    );
  },
  clearAll: async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    set({ milestones: [], currentRoute: null, startLocation: null });
  },
})); 