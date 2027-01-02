// Game details dialog: a launcher-style card for every game without a showcase page,
// and for "Edit tracker entry" on showcase pages. Loads right after app.js.
// Saving is handled here (saveFromDialog) so it can never fire twice and always explains a failure.
const DLG_FALLBACK = "const f=(this.dataset.fb||'').split('|').filter(Boolean);if(f.length){this.src=f.shift();this.dataset.fb=f.join('|')}else{this.style.visibility='hidden'}";
const dlgChain = (urls, cls = "") => {
  const [first, ...rest] = urls;
  return `<img class="${cls}" src="${escapeHtml(first)}" data-fb="${escapeHtml(rest.join("|"))}" alt="" onerror="${DLG_FALLBACK}">`;
};

function dialogAchievements(data, panel) {
  if (!data.supported) {
    panel.innerHTML = '<div class="notice">Achievement details are unavailable for this game, or Steam does not expose them.</div>';
    return;
  }
  const list = data.achievements.slice().sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  const total = data.total || list.length;
  const unlocked = data.unlocked ?? list.filter((a) => a.unlocked).length;
  const pct = data.percentage ?? (total ? Math.round((unlocked / total) * 100) : 0);
  const circ = 2 * Math.PI * 44;
  const done = total > 0 && unlocked === total;
  let filter = "all";
  const row = (a) => `<div class="gd-ach-row ${a.unlocked ? "on" : "off"}">
      ${a.icon ? `<img loading="lazy" src="${escapeHtml(a.icon)}" alt="">` : '<span class="gd-ach-ico">🏆</span>'}
      <div><strong>${escapeHtml(a.name)}</strong><small>${escapeHtml(a.description || (a.unlocked ? "Unlocked" : "Hidden achievement"))}</small></div>
      <span class="gd-ach-state">${a.unlocked ? "✓" : ""}</span></div>`;
  panel.classList.toggle("done", done);
  panel.innerHTML = `
    <div class="gd-ach-head">
      <div class="gd-ring-wrap"><svg class="gd-ring" viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct / 100)}"/></svg><b>${pct}%</b></div>
      <div><h3>${unlocked} of ${total} achievements</h3><p>${done ? "Every achievement unlocked." : `${total - unlocked} left to unlock.`}</p></div>
      ${done ? '<span class="gd-done">★ 100% complete</span>' : ""}
    </div>
    ${data.error ? `<div class="notice">${escapeHtml(data.error)}</div>` : ""}
    <div class="gd-filter"><button type="button" data-f="all">All ${total}</button><button type="button" data-f="unlocked">Unlocked ${unlocked}</button><button type="button" data-f="locked">Locked ${total - unlocked}</button></div>
    <div class="gd-ach-list"></div>`;
  const draw = () => {
    panel.querySelector(".gd-ach-list").innerHTML = list.filter((a) => filter === "all" || (filter === "unlocked") === a.unlocked).map(row).join("") || '<p class="muted">Nothing here yet.</p>';
    panel.querySelectorAll(".gd-filter button").forEach((b) => b.classList.toggle("active", b.dataset.f === filter));
  };
  panel.querySelectorAll(".gd-filter button").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; draw(); }));
  draw();
}

// Replaces the edit form with a message and an Owner login button.
function showLoginNeeded(form, message) {
  form.innerHTML = `<h3>Your tracker entry</h3><p class="gd-error" role="alert">${escapeHtml(message)}</p>
    <p class="muted">Only the owner can edit.</p><button class="button button-primary" type="button" data-owner-login>Owner login</button>`;
  form.querySelector("[data-owner-login]").addEventListener("click", () => (window.ownerLogin ? window.ownerLogin() : toast("Open the profile menu and choose Owner login.")));
  toast(message);
}

// An extra tracker status for online, multiplayer and competitive games that are never really "finished".
// statusLabels lives in app.js, so it is added here; if data already loaded before this script ran, the page is drawn again.
if (!statusLabels.online) {
  statusLabels.online = "Online";
  if (state.games && state.games.length) { try { renderRecent(); } catch (error) { console.error(error); } }
}

let dialogSaving = false;
async function saveFromDialog(form) {
  if (dialogSaving) return; // a save is already in flight
  const game = state.selectedGame;
  if (!game) return;
  const button = form.querySelector("button[type=submit]");
  const errorBox = form.querySelector(".gd-error");
  const fail = (message) => { if (errorBox) { errorBox.textContent = message; errorBox.hidden = false; } toast(message); };
  if (errorBox) errorBox.hidden = true;

  const data = new FormData(form);
  const token = state.adminToken; // always the owner login's token, never a value typed or auto-filled into the form
  if (!token) return showLoginNeeded(form, "You're not logged in as the owner.");
  const ratingText = String(data.get("rating") || "").trim();
  let rating = null;
  if (ratingText !== "") {
    rating = Number(ratingText);
    if (!Number.isFinite(rating) || rating < 0 || rating > 10) return fail("Rating must be a number from 0 to 10.");
  }
  const untrack = !data.get("status");
  const current = state.tracker[String(game.appid)];
  if (untrack && !current) return fail("Pick a status to track this game.");
  if (untrack && (typeof current.rating === "number" || (current.review || "").trim() || (current.notes || "").trim())
      && !confirm(`Remove ${game.name} from your tracker? Its rating, review and notes will be deleted.`)) return;
  const payload = { status: data.get("status"), rating, review: String(data.get("review") || ""), notes: String(data.get("notes") || ""), firstPlayed: String(data.get("firstPlayed") || "") };

  dialogSaving = true;
  const label = button ? button.textContent : "";
  if (button) { button.disabled = true; button.textContent = "Saving…"; }
  try {
    const response = await fetch(`/api/tracker/${game.appid}`, {
      method: untrack ? "DELETE" : "PUT",
      headers: { "Content-Type": "application/json", "x-admin-token": token },
      body: untrack ? undefined : JSON.stringify(payload),
      signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) { // the saved owner login is no longer valid, so drop it and ask for a new one
        state.adminToken = "";
        try { sessionStorage.removeItem("portfolioAdminToken"); } catch (error) { /* ignore */ }
        document.documentElement.classList.remove("is-owner");
        return showLoginNeeded(form, "Your owner login isn't valid any more (the token was rejected). Log in again to keep editing.");
      }
      const wait = Number(response.headers.get("Retry-After"));
      const hint = response.status === 429 && wait && !/try again/i.test(result.error || "") ? ` Try again in about ${Math.max(1, Math.ceil(wait / 60))} min.` : "";
      throw new Error(`${result.error || `Could not save (HTTP ${response.status}).`}${hint}`);
    }
    state.adminToken = token;
    try { sessionStorage.setItem("portfolioAdminToken", token); } catch (error) { /* ignore */ }
    document.documentElement.classList.add("is-owner");
    if (untrack) delete state.tracker[String(game.appid)];
    else state.tracker[String(game.appid)] = result.entry;
    try { state.games = (await api("/api/games")).games; } catch (error) { /* the old dates stay until the next refresh */ }
    [renderStats, renderLibrary, renderTracker].forEach((render) => { try { render(); } catch (error) { console.error(error); } });
    toast(untrack ? "Removed from your tracker." : "Tracker entry saved.");
    $("#game-dialog").close();
  } catch (error) {
    fail(error.name === "TimeoutError" ? "The server took too long to answer. Try again." : (error.message || "Could not save."));
  } finally {
    dialogSaving = false;
    if (button) { button.disabled = false; button.textContent = label; }
  }
}

openGame = async function (appid) {
  const game = state.games.find((item) => item.appid === appid)
    || state.recent.find((item) => item.appid === appid)
    || { appid, name: `Steam App ${appid}`, playtimeForever: 0, playtimeTwoWeeks: 0 };
  state.selectedGame = game;
  const entry = state.tracker[String(appid)] || { status: "", rating: null, review: "", notes: "" };
  const dialog = $("#game-dialog");
  const cdn = `https://cdn.akamai.steamstatic.com/steam/apps/${appid}`;
  const status = trackerStatus(appid);
  const owner = document.documentElement.classList.contains("is-owner");
  const tracked = Boolean(state.tracker[String(appid)]);
  const rated = typeof entry.rating === "number";
  const visitorPanel = `<section class="gd-form gd-readonly">
          <h3>My tracker entry</h3>
          ${tracked ? `<div class="gd-ro-row"><span class="pill ${entry.status}">${escapeHtml(statusLabels[entry.status] || entry.status)}</span>
            ${rated ? `<span class="tr-stars" style="--r:${entry.rating / 10}" role="img" aria-label="Rated ${entry.rating} out of 10">★★★★★</span><b>${entry.rating}/10</b>` : '<span class="muted">Not rated</span>'}</div>
            ${entry.review ? `<p class="gd-ro-review">${escapeHtml(entry.review)}</p>` : ""}
            ${entry.notes ? `<p class="gd-ro-notes"><strong>Notes</strong> ${escapeHtml(entry.notes)}</p>` : ""}` : '<p class="muted">I haven\'t tracked this game yet.</p>'}
          <p class="muted gd-ro-foot">This site is view-only. Only its owner can edit.</p>
        </section>`;
  $("#dialog-content").innerHTML = `
    <div class="gd">
      <header class="gd-hero">
        ${dlgChain([`${cdn}/library_hero.jpg`, gameImage(game)], "gd-art")}
        <div class="gd-head">
          ${dlgChain([`${cdn}/library_600x900.jpg`, gameImage(game)], "gd-poster")}
          <div class="gd-title">
            <p class="gd-kicker">Game details</p>
            <h2>${escapeHtml(game.name)}</h2>
            <div class="gd-chips">
              <span>${hours(game.playtimeForever)} total</span>
              ${game.firstPlayed ? `<span title="${game.firstPlayedSource === "manual" ? "Date I set" : game.firstPlayedSource === "achievement" ? "Estimated from my first achievement" : "Seen by the server"}">First played ${game.firstPlayedSource === "achievement" ? "~" : ""}${escapeHtml(new Date(...game.firstPlayed.split("-").map((v, i) => (i === 1 ? v - 1 : +v))).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }))}</span>` : ""}
              ${game.playtimeTwoWeeks > 0 ? `<span>${hours(game.playtimeTwoWeeks)} in 2 weeks</span>` : ""}
              <span class="pill ${status}">${escapeHtml(statusLabels[status] || "Not tracked")}</span>
              <a href="https://store.steampowered.com/app/${appid}/" target="_blank" rel="noreferrer">Steam store ↗</a>
              <a class="gd-play" href="steam://run/${appid}">▶ Play</a>
            </div>
          </div>
        </div>
      </header>
      <div class="gd-body">
        <section class="gd-main"><div id="achievement-panel" class="gd-ach"><p class="muted">Loading achievement data…</p></div></section>
        ${owner ? `        <form id="tracker-form" class="dialog-form gd-form">
          <h3>Your tracker entry</h3>
          <div class="gd-seg" role="radiogroup" aria-label="Status">
            ${Object.entries(statusLabels).map(([key, label]) => `<label class="gd-opt"><input type="radio" name="status" value="${key}" ${entry.status === key ? "checked" : ""}><span><i class="dot s-${key}"></i>${label}</span></label>`).join("")}
          </div>
          <p class="muted gd-hint gd-track-hint"></p>
          <div class="form-row">
            <label>Rating (0–10)<input name="rating" type="number" min="0" max="10" step="0.5" value="${entry.rating ?? ""}" placeholder="Not rated"></label>
            <label>First played<input name="firstPlayed" type="date" min="1990-01-01" value="${escapeHtml(game.firstPlayedSource === "manual" ? game.firstPlayed : "")}"></label>
          </div>
          <p class="muted gd-hint">${game.firstPlayed && game.firstPlayedSource !== "manual" ? `Automatic: ${game.firstPlayedSource === "achievement" ? "estimated from my first achievement" : "seen by the server"}. Leave the date empty to keep it.` : "Steam doesn't say when a game was first played. Set it here, or leave it empty for an automatic date."}</p>
          <label>Review<textarea name="review" maxlength="3000" placeholder="What did you think of this game?">${escapeHtml(entry.review || "")}</textarea></label>
          <label>Personal notes<textarea name="notes" maxlength="3000" placeholder="Progress, endings, DLC, things to remember…">${escapeHtml(entry.notes || "")}</textarea></label>
          <button class="button button-primary" type="submit">Save tracker entry</button>
          <p class="gd-error" role="alert" hidden></p>
          <p class="muted">Saving uses your owner login. Use Log out of owner mode in the profile menu when you are done.</p>
        </form>` : visitorPanel}
      </div>
    </div>`;
  dialog.showModal();
  dialog.scrollTop = 0;
  // Status chips: click the selected one again to unselect it. With nothing selected, saving untracks the game.
  const trackForm = $("#tracker-form");
  if (trackForm && trackForm.querySelector) {
    const radios = [...trackForm.querySelectorAll('input[name="status"]')];
    const saveButton = trackForm.querySelector("button[type=submit]");
    const hint = trackForm.querySelector(".gd-track-hint");
    const wasTracked = Boolean(state.tracker[String(appid)]);
    const refresh = () => {
      const chosen = radios.some((r) => r.checked);
      if (saveButton) {
        saveButton.disabled = !chosen && !wasTracked;
        saveButton.classList.toggle("button-danger", !chosen && wasTracked);
        saveButton.textContent = chosen ? "Save tracker entry" : wasTracked ? "Untrack this game" : "Choose a status to track";
      }
      if (hint) hint.textContent = chosen ? "Tap the selected status again to untrack this game."
        : wasTracked ? "No status selected. Saving removes this game from my tracker, with its rating, review and notes."
        : "Not tracked. Pick a status to start tracking it.";
    };
    radios.forEach((radio) => {
      radio.dataset.was = radio.checked ? "1" : "0";
      radio.addEventListener("click", () => {
        if (radio.dataset.was === "1") { radio.checked = false; radio.dataset.was = "0"; }
        else { radios.forEach((r) => { r.dataset.was = "0"; }); radio.dataset.was = "1"; }
        refresh();
      });
    });
    refresh();
  }

  // One save handler for the whole dialog, bound once. Capture phase, so any other submit handler on the form never runs.
  if (!dialog.dataset.saveBound) {
    dialog.dataset.saveBound = "1";
    dialog.addEventListener("submit", (event) => {
      const form = event.target.closest && event.target.closest("#tracker-form");
      if (!form) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      saveFromDialog(form);
    }, true);
  }
  try {
    const data = await api(`/api/games/${appid}/achievements`);
    if (state.selectedGame?.appid !== appid) return;
    dialogAchievements(data, $("#achievement-panel"));
  } catch (error) {
    $("#achievement-panel").innerHTML = `<div class="notice">Couldn't load achievements: ${escapeHtml(error.message)}. Some games do not expose achievement data, or your game details may be private.</div>`;
  }
};
