export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Milestone {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  estimatedDuration: number; // minutes
  order: number;
  completed: boolean;
}

export interface RoutePlan {
  milestoneIdsInOrder: string[];
  totalEstimatedMinutes: number;
}

export type StartLocation =
  | { type: 'current'; coordinates: Coordinates | null; name?: 'Current Location' }
  | { type: 'place'; coordinates: Coordinates; name: string; placeId: string }; 