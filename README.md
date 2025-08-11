# MilestoneGo

A React Native (Expo + TypeScript) app for planning micro-adventures by selecting places (milestones), previewing routes, and persisting state offline.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Environment variables:
   - No API keys required for place search (uses OpenStreetMap Nominatim).

3. Run the app:
   ```bash
   npm start
   # press w for web, a for Android, i for iOS (macOS)
   ```

## Features implemented (Steps 1–3)

- Navigation with tabs: Search, Milestones, Map, Route
- Global state via Zustand with AsyncStorage persistence
  - Persists `milestones`, `currentRoute`, and selected `startLocation`
- Search integration (OpenStreetMap Nominatim):
  - Autocomplete + details-free coordinates from results (no API key)
  - Show distance from current location (foreground permission required)
  - Add milestone with default visit durations: 15/30/60/120 minutes
  - Select start location as current or from a chosen place
- Map: `react-native-maps` on native; web shows a preview note

## Notes

- If you see a JSON manifest page in the browser, you likely opened the bundle URL. Use the URL printed by Expo (e.g., http://localhost:19006) instead.
- Location: this project uses `expo-location` for foreground location. Background location will be added later. 