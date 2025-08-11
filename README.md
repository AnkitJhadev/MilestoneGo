# MilestoneGo

A React Native (Expo + TypeScript) app for planning micro-adventures by selecting places (milestones), previewing routes, and persisting state offline.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and set your Google Maps Places API key:
   ```bash
   cp .env.example .env
   # Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_KEY
   ```
   - Enable in Google Cloud Console: Places API (Autocomplete + Details).
   - Do not commit the actual key. `.gitignore` should already exclude `.env`.

3. Run the app:
   ```bash
   npm start
   # press w for web, a for Android, i for iOS (macOS)
   ```

## Features implemented (Steps 1–3)

- Navigation with tabs: Search, Milestones, Map, Route
- Global state via Zustand with AsyncStorage persistence
  - Persists `milestones`, `currentRoute`, and selected `startLocation`
- Search integration (Google Places):
  - Autocomplete + details using your API key
  - Show distance from current location (foreground permission required)
  - Add milestone with default visit durations: 15/30/60/120 minutes
  - Select start location as current or from a chosen place

## Environment Variables

- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`: Public web key for Google Places API (Autocomplete/Details). This is embedded in the client; restrict it to your development origins or use a proxy for production.

## Notes

- If you see a JSON manifest page in the browser, you likely opened the bundle URL. Use the URL printed by Expo (e.g., http://localhost:19006) instead.
- Location: this project uses `expo-location` for foreground location. Background location will be added later. 