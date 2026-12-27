const BOARD_URL = "https://phbtpsoncrioueatmpcj.supabase.co/functions/v1/board";   // the address of your Supabase function, see board-setup/README.txt

/* The soft board: every visitor can draw or write one card, and it is pinned straight away. */
(() => {
  const $ = id => document.getElementById(id);
  if (!BOARD_URL) {                           // not connected yet: say that cards stay with the person who made them
    document.querySelectorAll(".art-say p, .board-how:not(.thanks)").forEach(n => { n.textContent = "Draw something or leave a note, one card each. For now, only you will see your card, in this browser."; });
    document.querySelector(".thanks").textContent = "Yours is up, just for you for now. Thank you!";
    const hint = document.createElement("p");
    hint.textContent = "For now, only you will see this card.";
    $("makerSays").before(hint);
  }

  const PAPERS = ["#ffffff", "#dcebb9", "#ffe9a8", "#e4d8fa", "#cfe6f7"];
  const PENS = ["#1d1328", "#8230c9", "#e0483c", "#2e7d50", "#2662c4", "#f09614"];
  const PEN_NAMES = ["Black", "Violet", "Red", "Green", "Blue", "Orange"], PAPER_NAMES = ["White", "Matcha", "Butter", "Lilac", "Sky"];
  const WIDTHS = [8, 18, 40], WIDTH_NAMES = ["Thin", "Medium", "Thick"];
  const PROBLEMS = {
    rude: "This one can't go on the board. Please keep it friendly and try again.",
    contact: "Please leave out links, emails and phone numbers.",
    used: "You've already pinned one. It's one each!",
    long: "That's too much for one card. Clear a little and try again.",
    empty: "Draw or write something first.",
    busy: "The board is getting a lot of visitors. Please try again tomorrow.",
    owner: "That owner key isn't right."
  };

  /* ── Remembering this browser ───────────────────────────── */
  const keep = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private window */ } }
  };
  const me = keep.get("board-me") || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
  keep.set("board-me", me);
  const key = location.hash.match(/^#owner=(.+)$/);
  if (key) {
    keep.set("board-owner", key[1] === "off" ? null : decodeURIComponent(key[1]));
    history.replaceState(null, "", location.pathname + location.search);   // don't leave the key in the address bar
  }

  /* ── Talking to the board ───────────────────────────────── */
  async function ask(what) {
    if (!BOARD_URL) return preview(what);
    const res = await fetch(BOARD_URL, { method: "POST", body: JSON.stringify({ ...what, me, owner: keep.get("board-owner") || undefined }) });
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.error), { code: data.error });
    return data;
  }
  async function checkWords(polite, open) {
    if (!window.boardWords) await new Promise(done => {
      const s = make("script");
      s.src = "board-setup/words.js"; s.onload = s.onerror = done;
      document.head.append(s);
    });
    const filter = window.boardWords;
    const code = filter && (filter.hasContact(open) ? "contact" : filter.rude(polite) ? "rude" : "");
    if (code) throw Object.assign(new Error(code), { code });
  }
  /* Before it is connected, pins live only in this browser */
  async function preview(what) {
    const pins = JSON.parse(keep.get("board-preview") || "[]"), save = () => keep.set("board-preview", JSON.stringify(pins));
    if (what.do === "list") return { pins, more: false, used: pins.length > 0, owner: false };
    const songs = JSON.parse(keep.get("songs-preview") || "[]"), saveSongs = () => keep.set("songs-preview", JSON.stringify(songs));
    if (what.do === "songs") return { songs };
    if (what.do === "unsong") { songs.splice(songs.findIndex(s => s.id === what.id), 1); saveSongs(); return { done: true }; }
    if (what.do === "song") {
      const res = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${what.track}`);
      if (!res.ok) throw Object.assign(new Error("link"), { code: "link" });
      const { title } = await res.json();
      await checkWords(`${title}\n${what.name}`, what.name);
      const song = { id: Date.now(), track: what.track, title, name: what.name };
      songs.push(song); saveSongs();
      return { song };
    }
    if (what.do === "pin") {
      const words = `${what.pin.name}\n${what.pin.note}`;
      await checkWords(words, words);
      const pin = { ...what.pin, id: Date.now(), mine: true, state: "up" };
      pins.unshift(pin); save();
      return { pin };
    }
    pins.splice(pins.findIndex(p => p.id === what.id), 1); save();
    return { done: true };
  }

  /* ── Drawing a card ─────────────────────────────────────── */
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const button = (text, act) => { const b = make("button", "", text); b.type = "button"; b.onclick = act; return b; };
  function trace(canvas, strokes) {
    const size = canvas.width, k = size / 1000, g = canvas.getContext("2d");
    g.clearRect(0, 0, size, size);
    g.lineCap = g.lineJoin = "round";
    for (const { c, w, p } of strokes) {
      g.strokeStyle = PENS[c]; g.lineWidth = WIDTHS[w] * k;
      g.beginPath();
      g.moveTo(p[0] * k, p[1] * k);
      for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i] * k, p[i + 1] * k, (p[i] + p[i + 2]) / 2 * k, (p[i + 1] + p[i + 3]) / 2 * k);
      g.lineTo(p[p.length - 2] * k, p[p.length - 1] * k);
      g.stroke();
    }
  }
  const textSize = t => (t.length < 24 ? 15 : t.length < 60 ? 11 : 8.5);
  /* Three places show the same cards: the back of the board and the gallery section (newest few), and the full gallery */
  const lists = [...document.querySelectorAll("[data-pins]")], NEWEST = { back: 9, art: 5 };
  const everywhere = id => document.querySelectorAll(`.slip[data-id="${id}"]`);
  let owner = false, oldest = null;

  function card(pin) {
    const li = make("li", "slip"), paper = make("div", "paper");
    li.dataset.id = pin.id;
    li.style.setProperty("--tilt", `${(pin.id * 37 % 90) / 10 - 4.5}deg`);
    li.style.setProperty("--pin", ["#8230c9", "#e0483c", "#2e7d50", "#fbf9ff"][pin.id % 4]);
    paper.style.background = PAPERS[pin.paper];
    if (pin.note) { const n = make("p", "", pin.note); n.style.fontSize = `${textSize(pin.note)}cqw`; paper.append(n); }
    if (pin.drawing.length) {
      const c = make("canvas"); c.width = c.height = 480;
      c.setAttribute("role", "img"); c.setAttribute("aria-label", `A drawing by ${pin.name || "a visitor"}`);
      trace(c, pin.drawing);
      paper.append(c);
    }
    const foot = make("div", "by");
    foot.append(make("span", "", pin.name || (pin.mine ? "you" : "")));
    const act = async (what) => { await ask({ do: what, id: pin.id }); everywhere(pin.id).forEach(n => (what === "restore" ? n.classList.remove("reported") : n.remove())); };
    const guard = (b, sure, what) => {          // two taps, so nobody hides a card by accident
      b.onclick = () => {
        if (b.dataset.sure) { b.disabled = true; act(what).catch(() => { b.disabled = false; b.textContent = "Try again"; }); return; }
        const was = b.textContent;
        b.dataset.sure = 1; b.textContent = sure;
        setTimeout(() => { if (!b.disabled) { delete b.dataset.sure; b.textContent = was; } }, 4000);
      };
      return b;
    };
    if (owner) {
      if (pin.state === "reported") { li.classList.add("reported"); foot.append(button("Put back", e => act("restore").then(() => e.target.remove()))); }
      foot.append(guard(button("Remove"), "Remove for good?", "remove"));
    } else if (!BOARD_URL) foot.append(button("Remove", () => act("remove").then(() => fresh(false))));
    else if (!pin.mine) foot.append(guard(button("Report"), "Hide this card?", "report"));
    li.append(paper, foot);
    return li;
  }
  function fresh(used) {
    document.querySelectorAll(".slip.blank, [data-draw]").forEach(n => { n.hidden = used; });
    document.querySelector(".thanks").hidden = !used;
  }
  function put(pins, start) {
    lists.forEach(list => {
      const cards = pins.map(card), blank = list.firstElementChild;
      start ? blank.after(...cards) : list.append(...cards);
      [...list.children].slice((NEWEST[list.dataset.pins] || Infinity) + 1).forEach(n => n.remove());
    });
  }

  async function show() {
    $("boardMore").disabled = true;
    try {
      const data = await ask({ do: "list", id: oldest });
      owner = data.owner;
      put(data.pins);
      if (data.pins.length) oldest = data.pins[data.pins.length - 1].id;
      $("boardMore").hidden = !data.more;
      fresh(data.used);
      $("boardNote").textContent = "";
    } catch (e) {
      if (e.code === "owner") keep.set("board-owner", null);
      $("boardNote").textContent = PROBLEMS[e.code] || "The board couldn't load. Please refresh to try again.";
    }
    $("boardMore").disabled = false;
  }
  $("boardMore").onclick = show;
  const ready = show();
  window.board = { ask, ready, problems: PROBLEMS, isOwner: () => owner || !BOARD_URL, shared: !!BOARD_URL };   // music.js keeps the playlist the same way

  /* ── The full gallery, at a link ending in #gallery ─────── */
  const gallery = $("gallery");
  const route = () => { if (location.hash === "#gallery") { if (!gallery.open) gallery.showModal(); } else if (gallery.open) gallery.close(); };
  addEventListener("hashchange", route);
  document.querySelector("[data-open-gallery]").onclick = () => { location.hash = "gallery"; };
  $("galleryClose").onclick = () => gallery.close();
  gallery.onclose = () => { if (location.hash === "#gallery") history.replaceState(null, "", location.pathname + location.search); };
  route();

  /* ── Signing in as the owner, at the foot of the full gallery ─ */
  const door = $("owner"), doorOpen = $("ownerOpen"), doorSays = $("ownerSays");
  ready.then(() => {
    door.hidden = !BOARD_URL;
    if (!owner) return;
    doorOpen.textContent = "Sign out"; doorOpen.removeAttribute("aria-expanded");
    doorSays.textContent = "You're signed in. You can remove any card, and any song a visitor added.";
  });
  doorOpen.onclick = () => {
    if (owner) { keep.set("board-owner", null); location.reload(); return; }
    const show = $("ownerAsk").hidden;
    $("ownerAsk").hidden = !show;
    doorOpen.setAttribute("aria-expanded", show);
    if (show) $("ownerKey").focus();
  };
  door.onsubmit = async e => {
    e.preventDefault();
    const go = door.querySelector(".go");
    go.disabled = true; doorSays.textContent = "";
    keep.set("board-owner", $("ownerKey").value.trim());
    try {
      if (!(await ask({ do: "list" })).owner) throw new Error();
      location.reload();                        // everything comes back with its Remove button
    } catch (err) {
      keep.set("board-owner", null);
      doorSays.textContent = { owner: PROBLEMS.owner, busy: "Too many tries today. Please try again tomorrow." }[err.code] || "That didn't go through. Please try again.";
      go.disabled = false;
    }
  };

  /* ── Making a card ──────────────────────────────────────── */
  const box = $("maker"), sheet = $("makerPaper"), canvas = $("makerInk"), note = $("makerNote"), says = $("makerSays");
  const now = { pen: 1, width: 1, paper: 0, strokes: [] };
  let line = null;
  const redraw = () => trace(canvas, now.strokes);
  function mode(write) {
    sheet.classList.toggle("writing", write);
    $("modeDraw").setAttribute("aria-pressed", !write);
    $("modeWrite").setAttribute("aria-pressed", write);
    if (write) note.focus();
  }
  $("modeDraw").onclick = () => mode(false);
  $("modeWrite").onclick = () => mode(true);
  function choices(holder, names, prop, paint) {
    names.forEach((name, i) => {
      const b = button("", () => pick(i));
      b.setAttribute("aria-label", name); b.title = name;
      paint(b, i);
      holder.append(b);
    });
    const pick = i => {
      now[prop] = i;
      [...holder.children].forEach((b, k) => b.setAttribute("aria-pressed", k === i));
      if (prop === "paper") sheet.style.background = PAPERS[i];
    };
    pick(now[prop]);
  }
  choices($("pens"), PEN_NAMES, "pen", (b, i) => { b.style.background = PENS[i]; });
  choices($("widths"), WIDTH_NAMES, "width", (b, i) => { const dot = make("i"); dot.style.width = dot.style.height = `${[6, 11, 19][i]}px`; b.append(dot); });
  choices($("papers"), PAPER_NAMES, "paper", (b, i) => { b.style.background = PAPERS[i]; });

  const spot = e => {
    const r = canvas.getBoundingClientRect(), at = v => Math.max(0, Math.min(1000, Math.round(v * 1000)));
    return [at((e.clientX - r.left) / r.width), at((e.clientY - r.top) / r.height)];
  };
  const used = () => now.strokes.reduce((n, s) => n + s.p.length / 2, 0);
  canvas.onpointerdown = e => {
    if (line || e.button) return;
    if (now.strokes.length >= 300 || used() > 4900) { says.textContent = "This card is full. Undo a little to keep drawing."; return; }
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ }
    const p = spot(e);
    line = { id: e.pointerId, s: { c: now.pen, w: now.width, p: [...p, ...p] } };
    now.strokes.push(line.s);
    says.textContent = "";
    redraw();
  };
  canvas.onpointermove = e => {
    if (!line || e.pointerId !== line.id) return;
    for (const m of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) {
      const [x, y] = spot(m), p = line.s.p, n = p.length;
      if (Math.hypot(x - p[n - 2], y - p[n - 1]) > 5 && used() < 5000) p.push(x, y);
    }
    redraw();
  };
  canvas.onpointerup = canvas.onpointercancel = e => { if (line && e.pointerId === line.id) line = null; };
  $("undo").onclick = () => { now.strokes.pop(); redraw(); };
  $("clear").onclick = () => { now.strokes = []; note.value = ""; fitNote(); redraw(); };
  function fitNote() {
    note.style.fontSize = `${textSize(note.value)}cqw`;
    note.style.height = "auto";
    note.style.height = `${note.scrollHeight}px`;
  }
  note.oninput = fitNote;

  document.querySelectorAll(".slip.blank button, [data-draw]").forEach(b => { b.onclick = () => { box.showModal(); redraw(); fitNote(); }; });
  $("makerClose").onclick = () => box.close();

  $("maker").querySelector("form").onsubmit = async e => {
    e.preventDefault();
    const pin = { paper: now.paper, name: $("makerName").value.trim(), note: note.value.trim(), drawing: now.strokes };
    if (!pin.note && !pin.drawing.length) { says.textContent = PROBLEMS.empty; return; }
    const go = $("makerGo");
    go.disabled = true; go.textContent = "Pinning…"; says.textContent = "";
    try {
      const made = await ask({ do: "pin", pin });
      box.close();
      fresh(true);
      put([made.pin], true);
      everywhere(made.pin.id).forEach(n => n.classList.add("new"));
      if (gallery.open) gallery.scrollTo(0, 0);
    } catch (err) {
      says.textContent = PROBLEMS[err.code] || "The board couldn't take your card just now. It's still here, so please try again in a minute.";
      if (err.code === "used") fresh(true);
    }
    go.disabled = false; go.textContent = "Pin it";
  };
})();
