# TOPETOTTT project notes

My Steam gaming portfolio: a public, view-only site that shows my library, recent games, tracker, achievements and playtime history, plus a custom page and opening animation for each showcased game. This file is the tracker for the showcases and the cheat sheet for the rest.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in (see [Settings](#settings-env)).
3. `node server.js`, then open `http://localhost:3000`.

The first visit in a browser tab plays the site intro (the name spells out and flies into the top bar). It plays once per tab session. Add `?intro` to any address to replay it.

## Tracker

| Game | AppID | Config | Theme | Photos in `public/media/` | Look and opening animation | Status |
|---|---|---|---|---|---|---|
| God of War | 1593500 | `games/god-of-war.js` | `themes/god-of-war.css` | `god-of-war/` | Runic stone; axe slash and embers | Live. Add photos. |
| Cyberpunk 2077 | 1091500 | `games/cyberpunk-2077.js` | `themes/cyberpunk-2077.css` | `cyberpunk-2077/` | Netrunner terminal; glitch | Live. Add photos. |
| Red Dead Redemption 2 | 1174180 | `games/red-dead-redemption-2.js` | `themes/red-dead-redemption-2.css` | `red-dead-redemption-2/` | Newspaper and wanted poster; cinema bars | Live. Add photos. |
| Ghost of Tsushima | 2215430 | `games/ghost-of-tsushima.js` | `themes/ghost-of-tsushima.css` | `ghost-of-tsushima/` | Ink scroll; mist and leaves | Live. Add photos. |
| Detroit: Become Human | 1222140 | `games/detroit-become-human.js` | `themes/detroit-become-human.css` | `detroit-become-human/` | CyberLife interface; scan-line boot | Live. Add photos. |
| Resident Evil 4 | 2050650 | `games/resident-evil-4.js` | `themes/resident-evil-4.css` | `resident-evil-4/` | Attaché case; heartbeat and knife slash | Live. Add photos. |
| Resident Evil 3 | 952060 | `games/resident-evil-3.js` | `themes/resident-evil-3.css` | `resident-evil-3/` | S.T.A.R.S. briefing; hazard tape | Live. Add photos. |
| Resident Evil 2 | 883710 | `games/resident-evil-2.js` | `themes/resident-evil-2.css` | `resident-evil-2/` | RPD case file; power flicker and typewriter | Live. Add photos. |
| Batman: Arkham Knight | 208650 | `games/batman-arkham-knight.js` | `themes/batman-arkham-knight.css` | `batman-arkham-knight/` | Detective Mode; iris and bat swoop | Live. Add photos. |
| Call of Duty: Modern Warfare | 2000950 | `games/call-of-duty-modern-warfare.js` | `themes/call-of-duty-modern-warfare.css` | `call-of-duty-modern-warfare/` | Tactical briefing; night-vision power-on and redaction bars | Live. Add photos. |
| Grand Theft Auto V | 271590 | `games/grand-theft-auto-v.js` | `themes/grand-theft-auto-v.css` | `grand-theft-auto-v/` | Los Santos pop art; comic panels and title | Live. Add photos. |
| The Last of Us Part I | 1888930 | `games/the-last-of-us-part-i.js` | `themes/the-last-of-us-part-i.css` | `the-last-of-us-part-i/` | Overgrown field journal; flashlight sweep and drifting spores | Live. Add photos. |
| The Last of Us Part II | 2531310 | `games/the-last-of-us-part-ii.js` | `themes/the-last-of-us-part-ii.css` | `the-last-of-us-part-ii/` | Rain-soaked Seattle; guitar string, lightning, red scratch | Live. Add photos. |
| Grand Theft Auto IV | 12210 | `games/grand-theft-auto-iv.js` | `themes/grand-theft-auto-iv.css` | `grand-theft-auto-iv/` | Overcast Liberty City; borough sections, LCPD dossier, flip-phone notes; fog, sodium lamp and title slide | Live. Add photos. |
| Resident Evil 7 Biohazard | 418370 | `games/resident-evil-7-biohazard.js` | `themes/resident-evil-7-biohazard.css` | `resident-evil-7-biohazard/` | Found-footage VHS in the Baker estate; static, REC, flashlight beam, sync-glitch title | Live. Add photos. |
| Resident Evil Village | 1196590 | `games/resident-evil-village.js` | `themes/resident-evil-village.css` | `resident-evil-village/` | Snowbound gothic village and castle; falling snow, lantern, moonlight sweep, gold-ruled title | Live. Add photos. |
| Marvel's Spider-Man Remastered | 1817070 | `games/marvels-spider-man-remastered.js` | `themes/marvels-spider-man-remastered.css` | `marvels-spider-man-remastered/` | Manhattan twilight in Advanced Suit colours; viewfinder lock-on, crimson and cyan sweep, title drop | Live. Add photos. |
| Wuthering Waves | 3513350 | - | - | `wuthering-waves/` | None | Photo only (no showcase). Set in `CARD_PHOTOS`. |

Status values: Idea, In progress, Live, Live + photos, Photo only.

## Pages

| Page | File | What's on it |
|---|---|---|
| Home | `index.html` | Hero carousel of the games I'm playing, Recently played (a spotlight card and a 2×2 grid, newest first by the time Steam last saw each game played), Your library (a gateway card with my Top 5 covers and a link to the Library page), Showcase (a stage for the selected game and a shelf of case spines; click a spine to bring it to the stage, click the highlighted one again or press Enter to open it; ← → switch game), Insights (the 100% club lists games with every achievement unlocked) |
| Library | `library.html` | Poster grid like Steam's, with the hours played on each poster; search, sort (including first played), filters (All, Owned, Family, Showcased), size slider |
| Top 5 | `top5.html` | Top 5 list with a live preview |
| Achievements | `achievements.html` | Progress across every game, perfect games, latest unlocks |
| History | `history.html` | Playtime history: daily and weekly charts, activity calendar, top games |
| Tracker | `tracker.html` | Summary, tabs (Backlog, Playing, Completed, Paused, Dropped, Online), star ratings, reviews, "Pick my next game". Online is for multiplayer and competitive games. Click the selected status again to untrack a game |

The top bar (search, profile pop-down), slide-out menu, footer and game dialog come from `shell.js`. Edit it once and every page updates. Press `/` anywhere to search.

The hero carousel shows every game with the status "Playing" in the tracker. With none, it falls back to recently played games.

## Layout

```
server.js            Express server: Steam API, tracker, history, security
.env.example         copy to .env
docs/
  PUBLIC-SETUP.md    running it as a public, view-only site
data/
  family-games.json  family-shared games (content, lives in the repo)
  tracker.json       my ratings, reviews and notes (written by the server)
  history.json       daily playtime snapshots (written by the server, keep it out of git)
  first-played.json  automatic first played dates (written by the server, keep it out of git)
public/
  index.html  library.html  top5.html  achievements.html  history.html  tracker.html
  shell.js           top bar, profile pop-down, menu, footer, dialog, site intro, owner login (loads first)
  app.js             Steam sync, cards, tracker state
  dialog.js          game details card and the tracker edit form
  home.js  library.js  top5.js  tracker.js  achievements.js  history.js     one script per page
  styles.css
  showcase/
    manifest.js      list of showcased games and their main photos (GAME_PHOTOS, CARD_PHOTOS)
    showcase.js      engine: Showcase slices, game pages, achievements, 100% state
    showcase.css     base styles shared by every showcase
    intros.css       the opening animation of every showcase
    games/           one config file per game (_template.js is not loaded)
    themes/          one CSS file per game for its custom look
  media/
    <game-folder>/   hero.jpg, logo.png, cover.jpg, 1.jpg ... 6.jpg
```

## Owner mode (who can change things)

Everyone can browse. Only I can edit.

- Visitors see no edit buttons. A game's card shows my status, rating and review as plain text.
- To edit: profile menu, then **Owner login**, and enter `ADMIN_TOKEN`. It lasts for that browser tab. **Log out of owner mode** clears it.
- The server is what enforces this: saving the tracker and refreshing Steam data are refused without the token.
- Personal notes are hidden from visitors unless `PUBLIC_NOTES=true`.
- If the saved login stops working (for example the token changed), the page drops owner mode and offers Owner login again.

## Playtime history

Steam only reports lifetime minutes per game. The server saves a snapshot whenever it loads the library and every 3 hours by itself, and a day's playtime is the change since the previous snapshot. History starts the day it is deployed. Days when the server was off are counted together on the next snapshot, and a game that newly appears in the library is a starting point, not playtime.

## First played dates

Steam doesn't say when a game was first played, so each date comes from, in this order:

1. **A date I set** in the game's tracker form (shown as is).
2. **Detected by the server**: the playtime went from 0 to more than 0 between two snapshots (exact, but only for games started after the site went live).
3. **Estimated from my earliest unlocked achievement** (shown with a `~`, because the first achievement comes some time after the first launch).

Games with none of these have no date and sort to the end. In the library, sorting by first played (newest or oldest first) shows the date on each poster instead of the hours. Automatic dates are found in the background and saved in `first-played.json`, and games without achievements are checked again after a week.

## Settings (.env)

| Setting | What it does |
|---|---|
| `STEAM_API_KEY`, `STEAM_ID` | Steam access (the game details must be public) |
| `ADMIN_TOKEN` | The owner password. Long and random (20+ characters) |
| `PORT` | Defaults to 3000 |
| `TIMEZONE` | Which time zone counts as "today" for history, for example `Asia/Manila` |
| `DATA_DIR` | Where `tracker.json` and `history.json` are saved. Point it at a persistent disk on the host |
| `TRUST_PROXY` | Set to `1` behind a proxy or host such as Render or Railway |
| `PUBLIC_NOTES` | `true` shows personal notes to visitors |
| `NODE_ENV` | `production` on the live site. Rate limits are skipped on my own computer otherwise |
| `SKIP_LOCAL_RATE_LIMIT` | `false` turns the limits back on locally to test them |
| `DISABLE_CSP` | `1` turns off the Content-Security-Policy header if it blocks something |

Before making the repo public, read `docs/PUBLIC-SETUP.md`: `.env`, `data/history.json` and `data/first-played.json` belong in `.gitignore`, and everything in `data/tracker.json` is visible if it is committed.

## Photos

Each game's folder in `public/media/<game-folder>/` can hold:

- `hero.jpg`: wide banner, about 1920x1080 (Showcase slices)
- `cover.jpg`: portrait 2:3 cover (Top 5 preview)
- `logo.png`: transparent title logo (falls back to Steam logo, then plain text)
- `1.jpg` to `6.jpg`: screenshots for the game page (skipped if missing)

The Top 5 and the Showcase slices pick photos in this order, and use the first one that loads:

1. `hero.jpg` (slices) or `cover.jpg` (Top 5) in the game's media folder
2. The game's main photo listed in `GAME_PHOTOS` in `showcase/manifest.js`
3. A custom `image` from `data/family-games.json`
4. Steam's own art

The library page uses Steam's poster art. `CARD_PHOTOS` in `manifest.js` is separate: it gives a game that Steam has no art for (like Wuthering Waves) a photo everywhere it appears.

## Add a new game

1. Find the Steam appid in the store URL (`store.steampowered.com/app/<appid>`).
2. Copy `games/_template.js` to `games/<slug>.js` and fill it in.
3. Create `public/media/<slug>/` and drop in your photos.
4. Add `"<slug>"` to the list in `manifest.js`. No page edits are needed.
5. Add `themes/<slug>.css` (scope every rule to `.theme-<slug>`) and set `css` in the config.
6. Add the opening animation to `intros.css` (key it to `.theme-<slug>`; keep it inside the `prefers-reduced-motion: no-preference` block, and keep overlays `pointer-events: none` so they never block clicks).
7. Add a row to the tracker above.

## Config fields

| Field | What it does |
|---|---|
| `title`, `tagline`, `description` | The text on the game page |
| `folder` | Its folder in `public/media/` |
| `css` | Path to its theme file |
| `theme` | `accent`, `accent2`, `gold`: colors the engine uses |
| `details` | Rows in the details list, as `["Label", "Value"]` |
| `photos` | Screenshot file names from its media folder |
| `featuredAchievements` | Optional. Names to show first in a "Featured" block (matched ignoring case and punctuation) |
| `titleAccent` | Optional. A part of the title (for example `"7"`) that the theme can colour; it is wrapped in `<em class="sc-accent">`. |
| `notes` | Optional. `true` also shows my tracker notes on the page (owner only) |

## After changing a file

Pages load scripts and styles with a version number (`?v=NN`), and the showcase engine uses one for theme and intro CSS. Raise the number when you change one of those files, so browsers fetch the new copy instead of an old cached one. A hard refresh (Ctrl+Shift+R) does the same on your own machine.

## Change the Top 5

Edit the appids in the `TOP5` list at the top of `public/top5.js` (currently Red Dead Redemption 2, Cyberpunk 2077, The Last of Us Part II Remastered, Ghost of Tsushima Director's Cut, God of War).
