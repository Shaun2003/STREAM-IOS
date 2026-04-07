# Sean Stream Mobile

Sean Stream Mobile is a premium, high-performance music streaming application built natively with React Native and Expo. Experience unlimited audio streaming directly from YouTube seamlessly converted on-the-fly, backed by a bespoke dark-neon aesthetic.

## 🚀 Features

- **Endless Audio Streaming:** Listen to tracks, 2-hour long DJ mixes, and podcasts natively within the app.
- **Offline Playback Engine:** Save and download your favorite songs directly to the filesystem (bypassing persistent network usage).
- **Dynamic & Predictive Auto-Scrolling Lyrics:** A custom-built rendering engine accurately sweeps your currently active lyric to the dead-center of your screen by calculating text-wrap and layout sizes on the fly.
- **Premium UI/UX System:** Powered by smooth micro-animations, skeleton loaders during network latency, and perfectly mathematical tolerances using the `#C8FF00` accent over ultra-dark `#0F0F14` surfaces.
- **Persistent State Contexts:** Fully localized `PlayerContext` and `LibraryContext` ensures your current queued track instantly synchronizes between your active screens, the bottom pop-up PlayerBar, and your playlists.

## 🛠 Tech Stack

- **Frontend:** React Native, Expo SDK, React Navigation
- **State Management:** React Context API + Local AsyncStorage Persistence
- **Audio Decoding Engine:** `expo-av`
- **Backend Streamer:** Node.js, Express, `ytdl-core`, `yt-search`

## 🏗 Setup & Installation

### Requirements
- Node.js (`v18` or newer)
- Expo CLI

### 1. Backend Server Initialization
Navigate to the proxy server folder and spin up the ytdl socket layer.
```bash
cd backend
npm install
node server.js
```
*Note: Make sure to update your `src/lib/youtube.ts` API URL mappings to point to wherever you host this server.*

### 2. Frontend App Initialization
```bash
npm install
npx expo start
```
Use the `expo Go` app on your iOS or Android device, or press `i` in the terminal to launch the iOS simulator!

## 📦 Deployment Ready

The project includes all essential scaffolding files to deploy immediately!
- `eas.json` is perfectly configured for you to push to the iOS App Store or Google Play Store via `eas build --profile production`.
- `vercel.json` is mapped out if you prefer to export to the web as a PWA (`npx expo export`) and directly drop the `dist/` block onto Vercel hosting.
