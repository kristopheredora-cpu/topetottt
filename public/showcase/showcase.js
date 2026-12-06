// Showcase engine. Game configs live in public/showcase/games/*.js and call registerShowcase().
const SHOWCASES = {};
const loadedThemes = new Set();
const showcaseEntries = () => Object.entries(SHOWCASES);

function loadThemeCss(href) {
  if (!href || loadedThemes.has(href)) return;
  loadedThemes.add(href);
  const link = document.createElement("link");
  link.rel = "stylesheet"; link.href = href;
  document.head.append(link);
}

function registerShowcase(appid, cfg) {
  SHOWCASES[appid] = cfg;
  loadThemeCss(cfg.css ? `${cfg.css}?v=23` : cfg.css); // ?v= makes browsers pick up redesigned themes
  document.dispatchEvent(new CustomEvent("showcase:changed"));
}

const steamArt = (id, file) => `https://cdn.akamai.steamstatic.com/steam/apps/${id}/${file}`;
const artImg = (cls, primary, fallback) =>
  `<img class="${cls}" src="${escapeHtml(primary)}" ${fallback ? `data-fb="${escapeHtml(fallback)}"` : ""} alt=""
    onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb=''}else{this.style.visibility='hidden';this.parentElement.classList.add('no-art')}">`;

// Photos for a game, best first. kind "wide" is for banners and slices, "tall" for portrait spots like the Top 5 preview.
// Order: hero.jpg / cover.jpg in the game's media folder, the main photo from manifest.js (GAME_PHOTOS),
// a custom image from family-games.json, then Steam's own art.
function gamePhotos(appid, kind) {
  const cfg = SHOWCASES[appid];
  const game = state.games.find((g) => g.appid === Number(appid));
  const main = typeof GAME_PHOTOS !== "undefined" ? GAME_PHOTOS[appid] : null;
  const steam = steamArt(appid, kind === "tall" ? "library_600x900.jpg" : "library_hero.jpg");
  return [cfg ? `/media/${cfg.folder}/${kind === "tall" ? "cover" : "hero"}.jpg` : null, main, game?.image, steam]
    .filter(Boolean)
    .filter((url, i, all) => all.indexOf(url) === i);
}
// Shows the first photo and falls through the rest if one fails to load. Hidden only if all of them fail.
const PHOTO_FALLBACK = "const f=(this.dataset.fb||'').split('|').filter(Boolean);if(f.length){this.src=f.shift();this.dataset.fb=f.join('|')}else{this.style.visibility='hidden'}";
function photoImg(urls, cls = "") {
  const [first, ...rest] = urls;
  return `<img class="${cls}" loading="lazy" src="${escapeHtml(first)}" data-fb="${escapeHtml(rest.join("|"))}" alt="" onerror="${PHOTO_FALLBACK}">`;
}

// Games listed in CARD_PHOTOS (manifest.js) use that photo wherever app.js shows a game image.
const baseGameImage = gameImage;
gameImage = function (game) {
  const photo = typeof CARD_PHOTOS !== "undefined" ? CARD_PHOTOS[game.appid] : null;
  return photo || baseGameImage(game);
};

const scLink = document.createElement("link");
scLink.rel = "stylesheet"; scLink.href = "/showcase/showcase.css";
document.head.append(scLink);
loadThemeCss("/showcase/intros.css?v=23"); // opening animations for each game page
document.body.insertAdjacentHTML("beforeend", '<dialog id="showcase-dialog" class="showcase" aria-label="Game showcase"></dialog>');

// Renders the Showcase section on the home page as expanding slices
// ---------- Home page Showcase: a stage for the selected game and a shelf of game case spines ----------
let showcaseActive = null;   // appid (as text) of the game on the stage
let showcasePicked = false;  // false until I choose one myself: until then the most recently played game is shown
let showcaseSwap = 0;        // lets a newer click cancel an older stage change
let showcaseFirstPaint = true;
let showcaseFrom = null;     // where the next showcase page is opened from. "showcase" = the home page shelf, which changes the back button.
let showcaseLaunching = false;
let showcaseReturnPulse = false; // true after opening a showcase from the shelf, so closing it pulses the stage cover
let showcaseArrivalDone = false;
const scReduceMotion = () => Boolean(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const scGame = (id) => state.games.find((g) => String(g.appid) === String(id));

function showcaseBadge(id) {
  const game = scGame(id);
  if (!game) return { status: "none", text: "NOT IN LIBRARY" };
  const status = trackerStatus(id);
  const label = status === "untracked" ? "Not tracked" : (statusLabels[status] || status);
  return { status, text: `${label} · ${hours(game.playtimeForever)}`.toUpperCase() };
}

// The showcased game played most recently (hours in the last two weeks); otherwise the first on the shelf.
function showcaseDefault(entries) {
  let best = entries[0][0], most = 0;
  for (const [id] of entries) {
    const recent = scGame(id)?.playtimeTwoWeeks || 0;
    if (recent > most) { best = id; most = recent; }
  }
  return best;
}

function stageMarkup(id, cfg) {
  const game = scGame(id);
  const badge = showcaseBadge(id);
  const ach = game?.achievementSummary;
  const rating = state.tracker[String(id)]?.rating;
  const stats = [];
  if (typeof rating === "number") stats.push(`<span>${rating}/10 <i class="star">★</i></span>`);
  if (ach?.total) stats.push(`<span>${ach.unlocked}/${ach.total} Achievements${ach.percentage >= 100 ? " · complete" : ""}</span>`);
  const title = escapeHtml(cfg.title);
  const cover = gamePhotos(id, "tall");
  return {
    info: `
      <span class="stage-badge" data-status="${badge.status}">${escapeHtml(badge.text)}</span>
      <h3 class="stage-title">${title}</h3>
      <p class="stage-tagline">${escapeHtml(cfg.tagline)}</p>
      ${stats.length ? `<p class="stage-meta">${stats.join('<span class="sep" aria-hidden="true">·</span>')}</p>` : ""}
      <div class="stage-actions">
        <button class="button button-primary" type="button" data-act="open">Open Showcase →</button>
        <button class="button button-secondary stage-more" type="button" data-act="more" aria-label="Quick details and tracker for ${title}">•••</button>
      </div>`,
    // The case comes before the disc so that hovering the case can nudge the disc (".case:hover ~ .disc").
    art: `
      <div class="case-wrap" style="--sc:${escapeHtml(cfg.theme.accent)}">
        <button class="case" type="button" data-act="open" aria-label="Open ${title} showcase">
          <span class="case-cover">${photoImg(cover)}</span><span class="case-gloss"></span>
        </button>
        <button class="disc" type="button" data-act="open" tabindex="-1" aria-label="Open ${title} showcase">
          <span class="disc-art">${photoImg(cover)}</span><span class="disc-shine"></span>
        </button>
      </div>`
  };
}

// Puts a game on the stage. With reveal, the old case tucks downward (150ms) while the new case rises from the shelf (280ms) and its disc rolls out.
// The two overlap, so the stage never goes empty or dark between games.
function paintStage(stage, id, reveal) {
  const cfg = SHOWCASES[id];
  const token = ++showcaseSwap;
  const markup = stageMarkup(id, cfg);
  const art = stage.querySelector(".stage-art");
  const info = stage.querySelector(".stage-info");
  stage.style.setProperty("--sc", cfg.theme.accent); // the ambient glow eases to the new colour
  stage.dataset.appid = id;
  const rise = (wrap) => {
    wrap.classList.add("is-in", "is-rolling"); // start low and tilted, disc tucked behind the case
    void wrap.offsetWidth;
    requestAnimationFrame(() => wrap.classList.remove("is-in")); // ...then ease into place
    setTimeout(() => wrap.classList.remove("is-rolling"), 1000);
  };
  const outgoing = art.querySelectorAll(".case-wrap:not(.is-out)");
  if (!reveal || !outgoing.length) {
    art.innerHTML = markup.art;
    info.innerHTML = markup.info;
    if (reveal) rise(art.querySelector(".case-wrap"));
    return;
  }
  outgoing.forEach((old) => { old.classList.add("is-out"); setTimeout(() => old.remove(), 220); });
  art.insertAdjacentHTML("beforeend", markup.art);
  rise(art.lastElementChild);
  stage.classList.add("is-swapping"); // the text dips for a moment and comes straight back
  setTimeout(() => { if (token !== showcaseSwap) return; info.innerHTML = markup.info; stage.classList.remove("is-swapping"); }, 90);
}

// A soft glow on the stage cover (350ms), used when coming back to the Showcase section.
function pulseArrival() {
  const wrap = document.querySelector("#showcase-stage .case-wrap:not(.is-out)");
  if (!wrap) return;
  wrap.classList.remove("is-arriving");
  void wrap.offsetWidth;
  wrap.classList.add("is-arriving");
  setTimeout(() => wrap.classList.remove("is-arriving"), 400);
}
window.addEventListener("hashchange", () => { if (location.hash === "#showcase") pulseArrival(); });
// Closing a showcase page that was opened from the shelf is a return to the stage: pulse the cover.
document.addEventListener("close", (event) => {
  if (event.target && event.target.id === "showcase-dialog" && showcaseReturnPulse) { showcaseReturnPulse = false; setTimeout(pulseArrival, 60); }
}, true);

function renderShowcase() {
  const grid = $("#showcase-grid");
  if (!grid) return;

  // Alphabetical by title, with numbers in natural order (Resident Evil 2, 3, 4; Part I before Part II).
  const entries = showcaseEntries().sort(([, a], [, b]) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
  const countEl = $("#showcase-count");
  if (countEl) countEl.textContent = entries.length ? `${entries.length} featured` : "";

  if (!entries.length) {
    grid.innerHTML = '<p class="muted">No showcases yet. Add one in public/showcase/games/.</p>';
    return;
  }

  const ids = entries.map(([id]) => id);
  const before = showcaseActive;
  if (!ids.includes(showcaseActive)) { showcaseActive = null; showcasePicked = false; }
  if (!showcasePicked) showcaseActive = showcaseDefault(entries);

  grid.innerHTML = `
    <div class="stage" id="showcase-stage">
      <div class="stage-info"></div>
      <div class="stage-art"></div>
    </div>
    <div class="shelf">
      <p class="deck-label">The shelf</p>
      <div class="shelf-scroll" role="listbox" aria-label="Showcased games. Arrow keys switch game, Enter opens it.">
        <div class="shelf-row">
          ${entries.map(([id, cfg]) => {
            const game = scGame(id);
            const done = game?.achievementSummary?.total && game.achievementSummary.percentage >= 100;
            const title = escapeHtml(cfg.title);
            return `
          <button class="spine ${done ? "done" : ""}" type="button" role="option" data-appid="${id}" aria-selected="false" tabindex="-1" style="--sc:${escapeHtml(cfg.theme.accent)}" aria-label="${title}"
            data-tip="${title} · ${game ? hours(game.playtimeForever) : "Not in library"}" data-tip-open="${title} · Open Showcase →">
            <span class="spine-body">
              ${photoImg(gamePhotos(id, "tall"))}
              <i class="spine-stripe top"></i><i class="spine-stripe bottom"></i>
              <span class="spine-title">${title}</span>
            </span>
            <span class="spine-tip" role="presentation">${title} · ${game ? hours(game.playtimeForever) : "Not in library"}</span>
          </button>`;
          }).join("")}
          <span class="shelf-ledge" aria-hidden="true"></span>
        </div>
      </div>
    </div>`;
  grid.insertAdjacentHTML("afterbegin", '<p class="deck-label">The stage</p>');

  const stage = grid.querySelector("#showcase-stage");
  const scroll = grid.querySelector(".shelf-scroll");
  const spines = [...grid.querySelectorAll(".spine")];

  const mark = (id, smooth) => {
    spines.forEach((spine) => {
      const on = spine.dataset.appid === id;
      spine.classList.toggle("active", on);
      spine.setAttribute("aria-selected", String(on));
      spine.tabIndex = on ? 0 : -1;
      const tip = spine.querySelector(".spine-tip");
      if (tip) tip.textContent = on ? spine.dataset.tipOpen : spine.dataset.tip; // the active spine says what a click will do
      if (on) {
        const left = spine.offsetLeft - (scroll.clientWidth - spine.offsetWidth) / 2; // centre it on the shelf without moving the page
        if (scroll.scrollTo) scroll.scrollTo({ left, behavior: smooth && !scReduceMotion() ? "smooth" : "auto" });
        else scroll.scrollLeft = left;
      }
    });
  };
  const choose = (id) => {
    showcasePicked = true;
    if (id === showcaseActive) { launch(stage.querySelector(".case-wrap:not(.is-out)")); return; } // the active spine again: open its showcase
    showcaseActive = id;
    mark(id, true);
    paintStage(stage, id, true);
  };

  mark(showcaseActive, false);
  // The very first paint (and a change of the default once my games have loaded) is revealed; a plain refresh of the same game is not.
  paintStage(stage, showcaseActive, showcaseFirstPaint || showcaseActive !== before);
  showcaseFirstPaint = false;
  // Arriving with #showcase in the address (the menu link, a reload, coming back): pulse the cover once it has risen into place.
  if (location.hash === "#showcase" && !showcaseArrivalDone && state.games.length) { showcaseArrivalDone = true; setTimeout(pulseArrival, 850); }

  spines.forEach((spine) => spine.addEventListener("click", () => choose(spine.dataset.appid)));
  const launch = (wrap) => {
    if (showcaseLaunching) return;
    const go = () => {
      showcaseLaunching = false;
      wrap?.classList.remove("is-pulsing");
      showcaseFrom = "showcase"; // the page's back button will say "Back to showcase"
      showcaseReturnPulse = true;
      try { history.replaceState(null, "", "#showcase"); } catch (error) { /* not essential */ }
      openGame(Number(showcaseActive));
    };
    if (!wrap || scReduceMotion()) return go();
    showcaseLaunching = true;
    wrap.classList.add("is-pulsing"); // 180ms lift and glow, then the page opens
    setTimeout(go, 180);
  };
  stage.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    if (button.dataset.act === "more") baseOpenGame(Number(showcaseActive)); // quick details and tracker card
    else if (button.closest(".case-wrap")) launch(button.closest(".case-wrap")); // the case or the disc
    else launch(null); // the Open Showcase button
  });
  scroll.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const now = spines.findIndex((spine) => spine.dataset.appid === showcaseActive);
      const next = spines[(now + (event.key === "ArrowRight" ? 1 : -1) + spines.length) % spines.length];
      choose(next.dataset.appid);
      next.focus({ preventScroll: true });
    } else if (event.key === "Enter") {
      event.preventDefault();
      launch(null);
    }
  });
}

function showcaseAchievements(data, panel, cfg = {}) {
  if (!data.supported) {
    panel.innerHTML = '<div class="notice">Steam does not expose achievements for this game, or your game details are private.</div>';
    return;
  }
  const done = data.total > 0 && data.unlocked === data.total;
  const circ = 2 * Math.PI * 50;
  const list = data.achievements.slice().sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  // Optional: a showcase can name achievements to feature (cfg.featuredAchievements). Matching ignores case and punctuation.
  const norm = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const featured = [...new Set((cfg.featuredAchievements || []).map((name) => {
    const wanted = norm(name);
    return data.achievements.find((a) => norm(a.name) === wanted) || data.achievements.find((a) => norm(a.name).includes(wanted));
  }).filter(Boolean))];
  const featuredHtml = featured.length ? `<div class="sc-featured"><h4>Featured achievements</h4><div class="sc-featured-row">${featured.map((a) => `<div class="sc-fa ${a.unlocked ? "unlocked" : "locked"}">
      ${a.icon ? `<img loading="lazy" src="${escapeHtml(a.icon)}" alt="">` : ""}<strong>${escapeHtml(a.name)}</strong><small>${escapeHtml(a.description || (a.unlocked ? "Unlocked" : "Hidden achievement"))}</small><span class="mark">${a.unlocked ? "✓" : ""}</span></div>`).join("")}</div></div>` : "";
  let filter = "all";
  const tile = (a) => `<div class="sc-ach-tile ${a.unlocked ? "unlocked" : "locked"}">
      ${a.icon ? `<img loading="lazy" src="${escapeHtml(a.icon)}" alt="">` : '<span class="noicon">🏆</span>'}
      <div><strong>${escapeHtml(a.name)}</strong><small>${escapeHtml(a.description || (a.unlocked ? "Unlocked" : "Hidden achievement"))}</small></div>
      <span class="mark">${a.unlocked ? "✓" : ""}</span></div>`;
  const draw = () => {
    panel.querySelector(".sc-ach-grid").innerHTML = list.filter((a) => filter === "all" || (filter === "unlocked") === a.unlocked).map(tile).join("");
    panel.querySelectorAll(".sc-chip").forEach((c) => c.classList.toggle("active", c.dataset.f === filter));
  };
  panel.innerHTML = `<div class="sc-ach-head">
      <div class="sc-ring-wrap"><svg class="sc-ring" viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="50"/><circle class="val" cx="60" cy="60" r="50" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - data.percentage / 100)}"/></svg><div class="sc-ring-num">${data.percentage}%</div></div>
      <div><h3>${data.unlocked} of ${data.total} achievements</h3><p>${done ? "Every achievement unlocked." : `${data.total - data.unlocked} left to unlock.`}</p></div>
    </div>
    ${done ? '<div class="sc-complete">100% complete. Every achievement in this game is unlocked.</div>' : ""}
    ${featuredHtml}
    <div class="sc-chips"><button class="sc-chip" data-f="all">All ${data.total}</button><button class="sc-chip" data-f="unlocked">Unlocked ${data.unlocked}</button><button class="sc-chip" data-f="locked">Locked ${data.total - data.unlocked}</button></div>
    <div class="sc-ach-grid"></div>`;
  panel.querySelectorAll(".sc-chip").forEach((c) => c.addEventListener("click", () => { filter = c.dataset.f; draw(); }));
  draw();
  if (done) {
    $("#showcase-dialog").classList.add("done");
    $("#sc-done-slot").innerHTML = '<span class="sc-done-pill">★ 100% complete</span>';
  }
}

// The hero title as HTML. A config can set titleAccent (for example "7") to wrap that part in <em class="sc-accent"> so a theme can colour it.
function showcaseTitleHtml(cfg) {
  const text = escapeHtml(cfg.title);
  if (!cfg.titleAccent) return text;
  const accent = escapeHtml(cfg.titleAccent);
  return text.replace(accent, () => `<em class="sc-accent">${accent}</em>`);
}

async function openShowcase(appid) {
  const cfg = SHOWCASES[appid];
  const backLabel = showcaseFrom === "showcase" ? "← Back to showcase" : "← Back to library";
  showcaseFrom = null;
  const game = state.games.find((g) => g.appid === appid) || state.recent.find((g) => g.appid === appid)
    || { appid, name: cfg.title, playtimeForever: 0, playtimeTwoWeeks: 0 };
  state.selectedGame = game;
  const entry = state.tracker[String(appid)];
  const dlg = $("#showcase-dialog");
  const media = (f) => `/media/${cfg.folder}/${f}`;
  dlg.className = `showcase theme-${cfg.folder}`;
  dlg.style.setProperty("--sc", cfg.theme.accent);
  dlg.style.setProperty("--sc2", cfg.theme.accent2);
  dlg.style.setProperty("--gold", cfg.theme.gold);
  const rating = entry && entry.rating !== null && entry.rating !== undefined ? `${entry.rating}/10` : "Not rated";
  dlg.innerHTML = `
    <section class="sc-hero">
      ${artImg("sc-hero-art", media("hero.jpg"), steamArt(appid, "library_hero.jpg"))}
      <div class="sc-top"><button class="sc-back" id="sc-close">${backLabel}</button></div>
      <div class="sc-hero-body">
        <div class="sc-brand">${artImg("sc-logo", media("logo.png"), steamArt(appid, "logo.png"))}<h2 class="sc-title">${showcaseTitleHtml(cfg)}</h2></div>
        <p class="sc-tagline">${escapeHtml(cfg.tagline)}</p>
        <div class="sc-actions">
          <button class="sc-btn owner-only" id="sc-edit">Edit tracker entry</button>
          <a class="sc-btn ghost" href="https://store.steampowered.com/app/${appid}/" target="_blank" rel="noreferrer">Steam store ↗</a>
          <span id="sc-done-slot"></span>
        </div>
      </div>
    </section>
    <div class="sc-body">
      <div>
        <h3>About</h3>
        <p class="sc-desc">${escapeHtml(cfg.description)}</p>
        <div class="sc-stats">
          <div class="sc-stat"><span>Total playtime</span><strong>${hours(game.playtimeForever)}</strong></div>
          <div class="sc-stat"><span>Last two weeks</span><strong>${hours(game.playtimeTwoWeeks)}</strong></div>
          <div class="sc-stat"><span>Status</span><strong>${escapeHtml(statusLabels[entry?.status] || "Not tracked")}</strong></div>
          <div class="sc-stat"><span>My rating</span><strong>${escapeHtml(rating)}</strong></div>
        </div>
        ${entry?.review ? `<div class="sc-review">${escapeHtml(entry.review)}<small>My review</small></div>` : ""}
        ${cfg.notes && entry?.notes ? `<div class="sc-notes"><h3>Notes</h3><p>${escapeHtml(entry.notes)}</p></div>` : ""}
        <div class="sc-ach" id="sc-ach"><p class="muted">Loading achievements…</p></div>
        <div class="sc-gallery"><h3>Screenshots</h3><div class="sc-gallery-grid">
          ${(cfg.photos || []).map((p) => `<figure>${artImg("", media(p), "")}</figure>`).join("")}
        </div></div>
      </div>
      <aside class="sc-aside">
        ${artImg("sc-cover", media("cover.jpg"), steamArt(appid, "library_600x900.jpg"))}
        <dl class="sc-details">${cfg.details.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join("")}</dl>
      </aside>
    </div>`;
  dlg.querySelectorAll(".sc-gallery figure").forEach((f) => f.addEventListener("click", () => f.classList.toggle("zoom")));
  $("#sc-close").addEventListener("click", () => dlg.close());
  $("#sc-edit").addEventListener("click", () => { dlg.close(); baseOpenGame(appid); });
  dlg.showModal();
  dlg.scrollTop = 0;
  try {
    const data = await api(`/api/games/${appid}/achievements`);
    if (state.selectedGame?.appid !== appid || !dlg.open) return;
    showcaseAchievements(data, $("#sc-ach"), cfg);
  } catch (error) {
    $("#sc-ach").innerHTML = `<div class="notice">Couldn't load achievements: ${escapeHtml(error.message)}</div>`;
  }
}

const baseOpenGame = openGame;
openGame = function (appid) { return SHOWCASES[appid] ? openShowcase(appid) : baseOpenGame(appid); };

const baseCardHtml = cardHtml;
cardHtml = function (game) {
  const cfg = SHOWCASES[game.appid];
  const html = baseCardHtml(game);
  if (!cfg) return html;
  const s = game.achievementSummary;
  const done = s?.total && s.percentage >= 100;
  return html
    .replace('class="game-card"', `class="game-card showcase-card theme-${cfg.folder}${done ? " done" : ""}" style="--sc:${cfg.theme.accent}"`)
    .replace('<div class="game-card-body">', `<span class="card-badge">${done ? "100%" : "Showcase"}</span><div class="game-card-body">`);
};

// Re-render showcase when games or showcases change
let showcaseRefreshTimer;
document.addEventListener("showcase:changed", () => {
  clearTimeout(showcaseRefreshTimer);
  showcaseRefreshTimer = setTimeout(() => {
    if (state.games.length) { renderLibrary(); renderRecent(); }
  }, 60);
});

// The critical hook to trigger the render on page load
const baseRenderRecentShowcase = renderRecent;
renderRecent = function () { baseRenderRecentShowcase(); renderShowcase(); };

// The missing loader that registers your custom games
(typeof SHOWCASE_MANIFEST !== "undefined" ? SHOWCASE_MANIFEST : []).forEach((slug) => {
  const script = document.createElement("script");
  script.src = `/showcase/games/${slug}.js`;
  script.async = false;
  document.head.append(script);
});
