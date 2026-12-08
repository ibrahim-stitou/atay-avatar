# Atay Avatar 🫖

A small desktop widget for Windows. It shows an avatar sitting on a Moroccan pouf, holding a **berrad** (Moroccan teapot) and a tea glass.

- **Idle:** the avatar sits on the desktop and breathes slowly. Steam rises from the glass. The window is frameless and transparent, and clicks on empty areas pass through to the desktop.
- **Hover:** the teapot lifts and pours a stream of tea into the glass, and a short tooltip appears.
- **Click:** opens a small chat popover next to the avatar. Click again (or press Esc) to hide it.
- **Drag:** moves the avatar anywhere on screen. The position is saved.
- **Right-click** the avatar, or use the tray icon, for the menu: Settings, show/hide, reset position, Quit.

Clicking him opens **claude.ai** in its own small window (a normal claude.ai account, no API key), or, if you prefer, a built-in chat that talks directly to the Anthropic API with **your own key**: replies stream in, the conversation is kept between sessions, and you can switch models and set effort.

Built with Electron, React, TypeScript, Tailwind CSS v4, `electron-vite` and `@anthropic-ai/sdk`.

---

## 1. Install

You need Node.js 20 or later (tested on Node 26) and, for regenerating avatar assets, Python 3 with Pillow (`pip install pillow`).

```powershell
git clone https://github.com/ibrahim-stitou/atay-avatar.git
cd atay-avatar
npm install
```

`postinstall` downloads the Electron binary. If npm skipped it, run `node node_modules/electron/install.js`.

## 2. Chat mode: claude.ai (default) or the API

**claude.ai (default, no API account needed).** Clicking the avatar opens claude.ai in its own window.
Sign in once with a normal claude.ai account (free or paid). Google, Apple and e-mail sign-in all work.
The session is kept in an isolated, persistent profile (`persist:claudeai`), and the page gets no access
to the app or to Node. Closing the window only hides it, so it reopens instantly. Links that leave
claude.ai open in your default browser. Tray menu: "Recharger claude.ai" and "Ouvrir claude.ai dans le navigateur".

**API.** Switch to it under Réglages, Mode du chat, to get the built-in chat (model picker, Atay prompt,
the avatar pours tea while Claude answers). This needs a Claude Console account with credits, set up as described below.

## 2b. Credentials for API mode (your own account)

Pick one:

| Option | How |
|---|---|
| **Sign in with the CLI** | `ant auth login` (a browser sign-in to your Claude Console account, no key to copy). The app uses that profile automatically when no key is set. |
| **API key in Settings** (recommended for a key) | Run the app → click the avatar → ⚙ → paste your key from console.anthropic.com → *API keys*. It is stored encrypted with Windows DPAPI (Electron `safeStorage`) in `%APPDATA%\atay-avatar\config.json`. |
| **API key in `.env`** | `copy .env.example .env` and set `ANTHROPIC_API_KEY=sk-ant-...`. A key saved in Settings takes precedence. |

The key stays in the Electron **main process**. The chat UI never sees it. Requests go straight to `api.anthropic.com`, with no proxy.

## 3. Run

```powershell
npm run dev       # development, with hot reload for the UI
npm run start     # build, then run the production bundle
npm run typecheck
```

## 4. Install it so it starts with Windows

```powershell
npm run dist      # builds release\AtayAvatar-Setup-<version>.exe (per-user installer, no admin)
```

Run the installer (or `release\AtayAvatar-Setup-1.0.0.exe /S` for a silent install). It installs to
`%LOCALAPPDATA%\Programs\atay-avatar`, adds Start-menu and desktop shortcuts, and launches the app.
On first launch the app registers itself under
`HKCU\Software\Microsoft\Windows\CurrentVersion\Run` (value `AtayAvatar`), so it starts at every sign-in.
Turn this off in Settings ("Start with Windows") or from the tray icon. If it ever crashes, the window reloads itself.

To update, rebuild and run the new installer. `npm run dist:portable` still builds a single portable .exe.
Put a `.env` next to the .exe if you prefer that to the Settings view.

---

## Personality

- **Speech bubbles** in Darija and French: a greeting that depends on the time of day, little phrases every 4 to 9 minutes, "Kan-fekker…" while Claude answers, "Bsaha !" when the answer is ready.
- **Eyes and head follow your cursor.**
- **Click the tea glass** to take a sip (click anywhere else on him to open the chat).
- **Falls asleep** (eyes closed, floating "z z Z") after 4 minutes without mouse movement, and wakes up when you come back.
- **Break reminder** after 50 minutes of continuous activity: "pause atay ?".
- **Brass lantern** that lights up and flickers at night (19h to 7h), plus a pot of mint that sways.
- **Chat**: zellige header, greeting and suggestions on an empty chat, a small teapot pouring while it waits.

Each behaviour can be switched off under Settings, Personnalité. Edit the phrases in `src/renderer/src/avatar/personality.ts`.

**Size.** The avatar has one fixed size: the window is 180×224 and the figure 132×182, whatever you do (drag, throw, zoom shortcuts). To change it, edit `AVATAR_WINDOW` and `AVATAR_FIGURE` in `src/shared/types.ts`, then rebuild.

## Playing with him

| Gesture | What happens |
|---|---|
| Click on him | opens the chat (or claude.ai) |
| Double-click | he dances the chaabi, with a short synthesized bendir/krakeb tune |
| Click the glass | a sip, with a glass "clink" |
| Click the mint pot | he brews a new berrad (refills the teapot to 100 %) |
| Wiggle the mouse fast over him | tickles: he laughs and spills a bit of tea |
| Drag and let go while moving fast | you throw him: he flies, bounces off the screen edges and lands dizzy |

Sounds are synthesized with Web Audio (no audio files) and can be turned off under Settings, Personnalité.

## The 3-glass pomodoro

`Ctrl+Alt+P` or tray, "Pomodoro des 3 verres": 25 minutes of work per glass, following the proverb (bitter like life, strong like love, sweet like death), with a 5-minute break between glasses and a 15-minute break after the third. A small pill next to him shows the three glasses filling up and the countdown, and a Windows notification marks each phase. Chatter and the 50-minute reminder are quiet while it runs.

## The berrad, streaks and badges ("Carnet d'Atay")

- The teapot empties as you work (sips, about 1 % per 5 active minutes). When it is empty he sulks until you click the mint to brew a new one.
- Every day you open the PC counts: streak of days in a row, record, total days together.
- 15 badges (first sip, 3/7/30-day streaks, night owl, early bird, 10 pomodoros…). At 30 days he earns a **tarbouche**; at 100 days the **berrad turns gold**.
- Everything is in Settings, "Carnet d'Atay". The data stays in `%APPDATA%\atay-avatar\stats.json`.

## Keyboard shortcuts and screen capture

| Shortcut | Action |
|---|---|
| `Ctrl+Alt+A` | open or close the chat |
| `Ctrl+Alt+S` | capture a region of the screen and send it to Claude |
| `Ctrl+Alt+P` | start, or skip to the next phase of, the pomodoro |
| `Ctrl+Alt+H` | show or hide the avatar |

Capture: drag to select a region (a simple click takes the whole screen, `Échap` cancels). The image is copied to the clipboard and, in claude.ai mode, pasted into the message box of claude.ai: you just type your question. In API mode, paste it with `Ctrl+V`. The capture never leaves your PC until you send the message.

Shortcuts can be turned off under Settings, Raccourcis clavier.

## Moroccan calendar

He knows the dates by himself (Hijri calendar umm al-qura, shifted one day for Morocco, so the date can be off by one day compared with the official moon sighting):

- **Ramadan**: crescent, garland, lit lantern, ftour plate with harira and dates. He doesn't sip during the fast, tells you the iftar time for your city (set under Settings, Personnalité) and announces it 30 minutes before.
- **Aïd al-Fitr, Aïd al-Adha** (a sheep next to him), **Achoura** (taarija), **Mawlid**, **Hijri new year**.
- **Yennayer** (13-14 January, Amazigh flag and ⵣ), **January 1st**.
- **National holidays** (Manifeste, Trône, Oued Ed-Dahab, Révolution, Marche Verte, Indépendance): red and green garland, flag and tarbouche.

## Chat features

- **Streaming** with a *Stop* button. Partial answers are kept.
- **History** is saved in `%APPDATA%\atay-avatar\history.json`. The **+** button starts a new chat. Assistant turns are stored exactly as the API returned them, so they can be sent back unchanged.
- **Models:** Claude Opus 5.5 (default), Sonnet 5.5, Haiku 5.5. Switch from the header dropdown or Settings.
- **Effort:** low → max. Lower is faster and cheaper. *Low* is usually enough for casual chat.
- **Refusals:** for Opus and Sonnet the app turns on Anthropic's server-side `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`). If a safety classifier declines a request, the API retries it on a fallback model and the reply is marked *answered by …*. If nothing can answer, you get a short notice and can rephrase. Haiku 5.5 has no server-side fallback.
- **Editable system prompt** in Settings.

## Avatar styles

Settings → *Avatar*:

1. **Illustrated** (default): a layered SVG figure based on the portrait (curly top with faded sides, short beard, blue-and-white striped button-down, navy trousers, yellow babouches, leather pouf). Every part animates separately.
2. **Photo head:** a face image (cut out of a portrait with a soft oval mask) on the illustrated body. The repository ships a placeholder drawn from the illustrated head; run `npm run assets` with your own photo to put your face there.
3. **Custom sprite:** your own artwork, as two images: *idle* and *hover* (teapot lifted). Use transparent PNG, GIF, APNG or WebP, ideally **480×660** (the figure is a fixed 132×182 on screen, so this leaves room for 3× screens). Animated GIF/WebP work, so a looping pour animation is fine. With only an idle image, hovering gives it a small lift and tilt.

### Regenerating the photo assets

`scripts/make_avatar_assets.py` builds `src/renderer/public/avatar/face.png` and `resources/icon.png` locally, using Pillow only. Nothing is uploaded. It overwrites the two placeholders with your photo: if your fork is public, keep those two files out of your commits (for example copy your versions into the ignored `private/` folder and restore the placeholders with `git checkout -- resources/icon.png src/renderer/public/avatar/face.png`).

```powershell
npm run assets
# or with another photo / head box (left,top,right,bottom in pixels, hair to chin):
python scripts/make_avatar_assets.py C:\path\to\photo.jpg --box 338,392,698,922
```

### Swapping in a fully illustrated version of you

If you commission or generate an illustration (for example with an image model, using the portrait as reference), you have two options:

- **Easiest:** export two transparent frames (idle and teapot lifted) and choose them under *Custom sprite*. No code changes.
- **Animated layers:** edit `src/renderer/src/avatar/AvatarFigure.tsx`. Keep the group classes `.head`, `.tea-arm`, `.tea-pot` and `.glass-arm`, and the two marker circles `.spout-tip` and `.glass-top`. The stream is drawn between those markers, and the poses are set in `styles.css` (`.lifted .tea-arm { transform: rotate(...) }`).

## Project layout

```
atay-avatar/
├─ src/
│  ├─ main/          Electron main process
│  │  ├─ index.ts      windows (avatar, chat, claude.ai), tray, shortcuts, throw physics, IPC
│  │  ├─ claude.ts     Anthropic SDK streaming, history, fallbacks, errors
│  │  ├─ config.ts     settings, DPAPI-encrypted key, .env loading
│  │  ├─ stats.ts      tea level, day streaks, badges (stats.json)
│  │  ├─ pomodoro.ts   3-glass pomodoro timer
│  │  └─ capture.ts    screen capture, region crop, clipboard
│  ├─ preload/       safe IPC bridge (window.api)
│  ├─ shared/        types shared by main and renderer
│  └─ renderer/      React + Tailwind UI (index.html#avatar / #chat / #capture)
│     ├─ public/avatar/face.png
│     ├─ src/avatar/   AvatarFigure.tsx, AvatarApp.tsx, personality.ts, calendar.ts, sound.ts
│     ├─ src/chat/     ChatApp.tsx, Settings.tsx
│     └─ src/capture/  CaptureApp.tsx (region selection overlay)
├─ scripts/make_avatar_assets.py
├─ resources/icon.png
├─ electron.vite.config.ts
└─ .env.example
```

## Troubleshooting

- **Clicks don't reach the avatar:** move the mouse over it once; it switches off click-through when you hover. Use the tray icon → *Reset avatar position* if it went off-screen.
- **"API key was rejected"**: re-paste the key in Settings, or remove the saved key so the `.env` key or CLI sign-in is used.
- **Hide it for a while:** tray → *Show / hide avatar*. To quit: tray → *Quit*.
