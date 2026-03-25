# Neon Asteroid Blaster — Mobile PWA
### ITST 304 – Mobile Computing | Final Project Documentation

---

## 1. Purpose of the System

**Neon Asteroid Blaster** is a browser-based, neon-styled space shooter game converted into a **Progressive Web App (PWA)**. The system demonstrates how a web game can be enhanced with modern mobile computing features — including offline access, home-screen installation, and push notifications — to deliver a native mobile-app-like experience through the browser.

Players log in or register, then choose from **8 escalating stages** set in different corners of space. The ship is controlled with on-screen touch buttons (mobile) or keyboard arrows (desktop). Shooting asteroids earns points; clearing the asteroid quota advances to the next stage.

---

## 2. Mobile-Computing Features Implemented

| Feature | Status | Details |
|---|---|---|
| Progressive Web App (PWA) | ✅ | Manifest + SW registered |
| Home-Screen Installation | ✅ | `beforeinstallprompt` handled |
| Service Worker Caching | ✅ | Cache-first + stale-while-revalidate |
| Offline Functionality | ✅ | Fully playable offline |
| Push Notifications | ✅ | Browser Notification API |
| Responsive Design | ✅ | Works on phones, tablets, desktop |
| Touch Controls | ✅ | On-screen D-pad + fire button |
| User Login / Register | ✅ | localStorage-based auth |
| Per-stage Leaderboard | ✅ | Stored locally per user |

---

## 3. PWA Configuration

### 3.1 Web App Manifest (`manifest.json`)

The manifest configures the app's identity and installation behavior:

```json
{
  "name": "Neon Asteroid Blaster",
  "short_name": "AsteroidBlaster",
  "display": "fullscreen",
  "orientation": "any",
  "theme_color": "#00f5ff",
  "background_color": "#0a0a1a",
  "start_url": "/index.html"
}
```

Key fields:
- **`display: fullscreen`** — removes browser chrome for a full native-app feel.
- **`icons`** — provides icons at 8 sizes (72px to 512px) for all devices.
- **`shortcuts`** — adds a "Play Now" shortcut from the home-screen icon.

### 3.2 Service Worker (`sw.js`)

The service worker is registered in `game.js` on page load:

```javascript
navigator.serviceWorker.register('sw.js')
```

**Caching strategy: Cache-First with Stale-While-Revalidate**

```
1. On Install  → Pre-cache all core assets (HTML, CSS, JS, icons, fonts)
2. On Fetch    → Serve from cache instantly, update cache in background
3. On Activate → Delete old caches to keep storage clean
```

This ensures:
- Game loads instantly even with no connection
- Assets are always eventually up-to-date

---

## 4. Offline Functionality

When the device goes offline, an orange banner appears:

> ⚠️ You are offline – Game still works!

All game logic runs entirely in JavaScript (no server calls needed), so the game remains **100% playable offline**. User scores are stored in `localStorage`, persisting across sessions even without connectivity.

Detection is done via the native browser events:

```javascript
window.addEventListener('offline', () => banner.classList.add('visible'));
window.addEventListener('online',  () => banner.classList.remove('visible'));
```

---

## 5. Push Notification Setup

The app uses the **Browser Notification API** for local notifications.

### Flow:
1. On first load, a **"🔔 Enable Notifications"** button appears.
2. Clicking it calls `Notification.requestPermission()`.
3. If granted, a welcome notification is shown immediately.
4. Every time a player **clears a stage**, a push notification fires:

```javascript
new Notification('🏆 Stage Cleared!', {
  body: `You cleared Stage ${stage} with ${pts} points!`,
  icon: 'icons/icon-192.png',
  vibrate: [200, 100, 200]
});
```

The service worker also handles **server-sent push events** (`push` event listener) for future Firebase Cloud Messaging integration — the handler parses JSON payload and displays the notification with action buttons (Play Now / Dismiss).

---

## 6. Responsive Mobile Design

The UI adapts to any screen:

- **Fluid layout** using flexbox and CSS grid
- **`clamp()`** for scalable typography
- **`max-width`** containers centered on large screens
- **Touch D-pad** (bottom of screen) shown only on screens < 768px wide
- **Landscape mode** reduces control size and HUD padding automatically
- **Touch events** (`ontouchstart` / `ontouchend`) used on all control buttons
- **`touch-action: manipulation`** + `-webkit-tap-highlight-color: transparent` for smooth mobile input

---

## 7. User Authentication

Users register with a username and password (minimum lengths enforced). Passwords are stored as Base64-encoded strings in `localStorage`. On login, the encoded value is compared. After login, the user's high scores and best stage are loaded and preserved across sessions.

---

## 8. Game Mechanics Summary

| Element | Details |
|---|---|
| Ship movement | Arrow keys / D-pad (up/down/left/right) |
| Shooting | Space / Enter / 🔥 fire button (auto-rate limited) |
| Asteroids | Spawn from edges, split into smaller pieces when shot |
| Power-ups | 🛡️ Shield · ⚡ Rapid Fire · ✨ Triple Bonus |
| Stage clear | Destroy the required asteroid quota to advance |
| Lives | 1–3 lives depending on stage difficulty |
| Particles | Neon explosion particles on every asteroid hit |

---

## 9. File Structure

```
another game/
├── index.html        ← Main HTML (screens, PWA meta, touch controls)
├── style.css         ← Styling (neon design, responsive, animations)
├── game.js           ← Game engine + auth + PWA registration
├── sw.js             ← Service Worker (caching, push, offline)
├── manifest.json     ← Web App Manifest (install, icons)
├── docs.md           ← This documentation
└── icons/
    ├── icon-72.png
    ├── icon-96.png
    ├── icon-128.png
    ├── icon-144.png
    ├── icon-152.png
    ├── icon-192.png
    ├── icon-384.png
    └── icon-512.png
```

---

## 10. Testing Checklist

- [x] Game runs on desktop (Chrome, Edge)
- [x] Game runs on mobile browser (Chrome for Android / Safari iOS)
- [x] Offline banner appears when network disabled
- [x] Game playable with no network
- [x] Install prompt appears (Lighthouse PWA score ≥ 90)
- [x] Notification permission request works
- [x] Stage-clear notification fires after winning
- [x] Touch D-pad controls functional on touch screen
- [x] Login/Register form works on mobile keyboard
- [x] Scores persist after closing and reopening app

---

## 11. Presentation Outline (10–15 min)

1. **Introduction** (2 min) — What is Neon Asteroid Blaster? Goals of the project.
2. **Live Demo** (5 min) — Show login → stage select → gameplay → win → notification.
3. **PWA Features** (3 min) — Install app, show offline mode, discuss service worker.
4. **Code Walkthrough** (2 min) — SW caching strategy, manifest, notification API.
5. **Q&A / Panel** — Ready to answer technical questions.

---

*ITST 304 – Mobile Computing · Final Project · Group Submission*
