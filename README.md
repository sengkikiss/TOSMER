# TOSMERL — Movie & TV Streaming Web App

Full-stack cinema streaming application built with **React.js (Vite)**, **Node.js (Express)**, **Firebase (Firestore + Auth)**, and **YouTube Links** for video storage and playback.

## Features
- **Full Figma Design System Fidelity**: Dark canvas (`#0A0A0F`), surface (`#14141D`), raised (`#21212D`), action red (`#FF504D`), rating gold (`#F8CD77`), and `Inter` typography.
- **All Screens Implemented**:
  - `/` — Landing Page (`TOSMERL` pink film-reel branding, staggered poster mosaic, `Watch now` / `Explore`)
  - `/home` — Hero Spotlight carousel (with 3 preview cards), `Trending Now`, `Continue Watching`, `New Releases`, `Top Rated`
  - `/movies`, `/tv`, `/my-list` — Browse catalog with Genre, Year, Rating, Language filters and sorting
  - `/title/:id` — Film / Series detail page with full-bleed backdrop, trailer modal, cast avatars, episodes, and similar titles
  - `/watch/:id` — Custom YouTube IFrame cinema player with auto-hiding controls, captions toggle, quality selector, Episodes / Up Next drawer, and live Watch Progress saving
  - `/search` — Instant live search with `/` keyboard shortcut and empty state
  - `/manage` — Catalog Studio to add/edit/delete movies and TV episodes directly from YouTube URLs
- **YouTube Link Storage**: Paste any YouTube URL (`watch?v=`, `youtu.be/`, `embed/`, `shorts/`) to auto-extract the Video ID, title, and HD thumbnails via YouTube oEmbed.
- **Firebase Ready (with Automatic Local JSON Fallback)**: Works out of the box using `server/data/db.json`, and switches automatically to **Firebase Firestore** the moment you configure credentials.

## Quick Start
```bash
npm run install:all
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

## Connecting Your Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Firestore Database** and **Authentication**. Under **Sign-in method**, enable [Google](https://firebase.google.com/docs/auth/web/google-signin) and [Facebook](https://firebase.google.com/docs/auth/web/facebook-login). Enable Email/Password to support email sign-in and registration.
   - Enter the Facebook App ID and App Secret in the Firebase console. Keep the secret out of the client. Add the OAuth redirect URI shown by Firebase to the valid redirect URIs in Facebook Login settings.
   - Check that the site domain is listed under Authentication > Settings > Authorized domains. Include `localhost` for local testing.
3. **Backend (Firestore)**:
   - Project Settings → Service accounts → **Generate new private key**.
   - Save the file as `server/serviceAccountKey.json` (already gitignored).
   - Copy `server/.env.example` to `server/.env` (or provide `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`).
   - Restart the server — it will print `Connected to Firebase Firestore` and auto-seed the catalog if empty.
4. **Frontend (Auth)**:
   - Project Settings → General → Your apps → Add Web App.
   - Copy `client/.env.example` to `client/.env` and fill in `VITE_FIREBASE_*` values, including `VITE_FIREBASE_AUTH_DOMAIN` for social sign-in. Restart the dev server and select **Get Access** or visit `/login`.
