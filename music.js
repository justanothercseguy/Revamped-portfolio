/* Everything about the headphones: the songs, the notes floating out of them,
   the song sign, and visitors' suggestions. The song list itself is in songs.js */
(() => {
  const $ = id => document.getElementById(id);
  const calm = document.documentElement.classList.contains("calm");
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  /* ── Real songs, in Spotify's own player ─────────────────────
     Visitors signed in to Spotify can hear whole songs there, others get
     a 30 second preview. The player loads out of sight with the page, so
     pressing play can start it straight away. Nothing plays before that. */
  const trackOf = link => (String(link || "").trim().match(/^(?:https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})(?:[?#].*)?$/) || [])[1];
  let spotify = null, loaded = "", prior = "", heard = false, ended = false, slow;
  const list = SONGS.map(s => ({ ...s, track: trackOf(s.link) })).filter(s => s.track);
  function getSpotify(song) {
    spotify = new Promise((ok, no) => {
      window.onSpotifyIframeApiReady = api => {
        api.createController($("embed").firstElementChild, { uri: `spotify:track:${song.track}`, width: "100%", height: 80 }, c => {
          loaded = song.track;
          c.addListener("ready", () => ok(c));
          c.addListener("playback_update", e => update(e.data));
        });
      };
      const s = make("script");
      s.src = "https://open.spotify.com/embed/iframe-api/v1"; s.onerror = no;
      document.head.append(s);
      setTimeout(no, 15000);
    });
    spotify.then(c => { spotify.now = c; }, () => {});
    return spotify;
  }
  function update(d) {
    if (prior && d.playingURI && d.playingURI.endsWith(prior)) return;   // still about the song before
    if (d.duration && d.position >= d.duration) { if (!ended) { ended = true; choose(now + 1); } return; }
    if (d.position > 0 && !d.isPaused) {
      ended = false; clearTimeout(slow);
      $("tunesSays").textContent = "";
      if (!on || !heard) { heard = true; state(true); }
    } else if (d.isPaused && on && heard) state(false);
  }
  function stuck(why) {                          // no music after all: say what to do, on the card
    if (!wanted) return;
    state(false);
    $("tunesSays").textContent = why;
    show(null);
  }
  function playSpotify(song) {
    const begin = c => {
      if (list[now] !== song || !wanted) return;
      if (loaded !== song.track) { prior = loaded; loaded = song.track; ended = false; c.loadEntity(`spotify:track:${song.track}`); c.play(); }
      else heard ? c.resume() : c.play();
    };
    clearTimeout(slow);
    slow = setTimeout(() => { if (list[now] === song) stuck(`Press play on the Spotify card to hear "${song.title}".`); }, 6000);
    if (spotify && spotify.now) begin(spotify.now);      // no waiting, so it still counts as part of the click
    else (spotify || getSpotify(song)).then(begin, () => {
      spotify = null; $("embed").replaceChildren(make("div")); clearTimeout(slow);
      if (list[now] === song) stuck("Spotify isn't loading right now. Please try again in a bit.");
    });
  }

  /* ── Playing, pausing, changing ─────────────────────────── */
  const panel = $("tunes");
  let now = 0, on = false, wanted = false;
  function state(playing) {
    on = playing;
    [$("podPlay"), $("signPlay")].forEach(b => { b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Pause music" : "Play music"); });
    if (calm) { air.replaceChildren(); if (on) { float(); float(); } }     // still notes
    label();
  }
  function label() {
    const s = list[now];
    $("signTitle").textContent = $("podSong").textContent = s.title;
    $("sign").classList.toggle("spin", on);
    $("tunes").classList.toggle("playing", on);
    $("signState").textContent = on ? "Now playing" : "Paused";
    [...$("songs").children].forEach((li, i) => li.firstChild.setAttribute("aria-pressed", i === now));
  }
  function play() {
    wanted = true;
    state(true); playSpotify(list[now]); show(null);
  }
  function pause() {
    wanted = false;
    clearTimeout(slow);
    if (spotify && spotify.now) spotify.now.pause();
    $("tunesSays").textContent = "";
    state(false);
  }
  function choose(i) {
    now = (i + list.length) % list.length;
    heard = false;
    $("tunesSays").textContent = "";
    play();
  }
  $("podPlay").onclick = $("signPlay").onclick = () => (on ? pause() : play());

  /* ── The song panel ─────────────────────────────────────── */
  /* true: whole panel. false: close it. null: just keep a linked song's player in view */
  function show(open) {
    if (open === null && !panel.hidden) return;
    const keep = open === null || (open === false && on);
    panel.hidden = !open && !keep;
    panel.classList.toggle("mini", !open);
    $("signOpen").setAttribute("aria-expanded", !!open); $("podOpen").setAttribute("aria-expanded", !!open);
  }
  const toggle = () => show(panel.hidden || panel.classList.contains("mini"));
  $("signOpen").onclick = $("podOpen").onclick = $("record").onclick = toggle;
  [$("record").children[2].textContent, $("record").children[3].textContent] = [list[0].title, list[0].by];   // the record on the soft board
  $("tunesClose").onclick = () => {
    if (panel.classList.contains("mini")) { pause(); panel.hidden = true; } else show(false);   // a linked song never plays out of sight
    ($("podOpen").offsetParent ? $("podOpen") : $("podPlay")).focus({ preventScroll: true });
  };
  panel.onkeydown = e => { if (e.key === "Escape") $("tunesClose").click(); };

  /* ── The playlist: your songs, then the ones visitors add ─── */
  const board = window.board, form = $("suggest"), says = $("suggestSays");
  function row(s) {
    const li = make("li"), b = make("button", "song");
    b.type = "button";
    b.append(make("b", "", s.title), make("span", "", s.id ? `added by ${s.name || "a visitor"}` : s.by));
    b.onclick = () => { const i = list.indexOf(s); i === now ? (on ? pause() : play()) : choose(i); };
    li.append(b);
    if (s.id && board.isOwner()) {
      const x = make("button", "off", "Remove");
      x.type = "button"; x.setAttribute("aria-label", `Remove ${s.title}`);
      x.onclick = async () => {
        x.disabled = true;
        try { await board.ask({ do: "unsong", id: s.id }); } catch { x.disabled = false; x.textContent = "Try again"; return; }
        const i = list.indexOf(s);
        if (i === now) { pause(); now = 0; } else if (i < now) now--;
        list.splice(i, 1); li.remove(); label();
      };
      li.append(x);
    }
    return li;
  }
  list.forEach(s => $("songs").append(row(s)));
  function add(s) {
    if (list.some(x => x.track === s.track)) return;
    const song = { ...s, by: "" };
    list.push(song);
    $("songs").append(row(song));
  }
  if (board) {
    board.ready.then(() => board.ask({ do: "songs" })).then(({ songs }) => { songs.forEach(add); label(); }).catch(() => {});
    form.onsubmit = async e => {
      e.preventDefault();
      const go = form.querySelector("button"), link = $("songLink"), track = trackOf(link.value);
      if (!track) { says.textContent = "That isn't a Spotify song link. In Spotify, tap Share, then Copy song link."; link.focus(); return; }
      if (list.some(s => s.track === track)) { says.textContent = "That one's already on the playlist. Good taste!"; return; }
      go.disabled = true; says.textContent = "";
      try {
        const { song } = await board.ask({ do: "song", track, name: $("songFrom").value.trim() });
        add(song); label(); form.reset();
        says.textContent = `"${song.title}" is on the playlist${board.shared ? "" : ", just for you for now"}!`;
        $("songs").children[list.findIndex(s => s.track === track)].scrollIntoView({ block: "nearest" });
      } catch (err) {
        says.textContent = {
          used: "You've added three already. Thank you!", there: "That song can't be added. Try another one?", link: "Spotify doesn't know that link. Try copying it again.",
          rude: "The song's title or your name can't go up here. Try another one?"
        }[err.code] || board.problems[err.code] || "That didn't go through. Please try again in a minute.";
      }
      go.disabled = false;
    };
  }

  /* ── Notes floating out of the headphones ────────────────── */
  const NOTES = ["M9 3v11.2A3.6 3.6 0 1 0 11 17.4V8h5V3z", "M8 4v10.3A3.4 3.4 0 1 0 10 17.4V8.2l8-1.6v5.7a3.4 3.4 0 1 0 2 3.1V2z"];
  const air = $("notes"), INKS = ["#8230c9", "#e0483c", "#2e7d50", "#8230c9"];
  let count = 0;
  function float() {
    const right = count % 2, n = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    n.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", NOTES[(count >> 1) % 2]);
    n.append(path);
    n.style.color = INKS[count % 4];
    n.style.setProperty("--size", `${7 + count * 5 % 4}%`);
    n.style.left = right ? "87%" : "13%";
    n.style.setProperty("--x", `${(right ? 1 : -1) * (90 + count * 47 % 90)}%`);
    n.style.setProperty("--sway", `${(right ? 1 : -1) * (12 + count * 13 % 14)}deg`);
    n.onanimationend = () => n.remove();
    air.append(n); count++;
  }
  /* notes float up only while a song is playing */
  if (!calm) setInterval(() => { if (on && !document.hidden && scrollY < innerHeight * 0.4) float(); }, 620);

  panel.classList.add("mini");
  getSpotify(list[0]).catch(() => {});
  label();
})();
