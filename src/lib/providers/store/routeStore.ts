import { create } from 'zustand';

interface RouteState {
  isTracking: boolean;
  routeCoordinates: { latitude: number; longitude: number }[];
  distance: number;
  seconds: number;
  addCoordinate: (coord: { latitude: number; longitude: number }, newDistance: number) => void;
  startRoute: () => void;
  stopRoute: () => void;
  incrementSeconds: () => void;
}

export const useRouteStore = create<RouteState>((set) => ({
  isTracking: false,
  routeCoordinates: [],
  distance: 0,
  seconds: 0,
  
  addCoordinate: (coord, newDistance) => set((state) => ({
    routeCoordinates: [...state.routeCoordinates, coord],
    distance: state.distance + newDistance
  })),
  
  startRoute: () => set({ isTracking: true, routeCoordinates: [], distance: 0, seconds: 0 }),
  
  stopRoute: () => set({ isTracking: false }),
  
  incrementSeconds: () => set((state) => ({ seconds: state.seconds + 1 })),
}));