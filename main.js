(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  root.classList.toggle("calm", calm);

  /* ── Slides, built from projects.js ─────────────────────── */
  const room = $("work"), wall = $("wall"), slides = $("slides");
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const link = (href, text) => {
    const a = el("a", "", text);
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    return a;
  };
  const deck = PROJECTS.map((p, i) => {
    const img = el("img");
    img.src = p.image; img.alt = p.alt || `Screenshot of ${p.title}`;
    wall.append(img);

    const s = el("article", "slide");
    s.append(el("div", "count", `${i + 1} / ${PROJECTS.length}${p.note ? `  ${p.note}` : ""}`), el("h2", "", p.title), el("p", "", p.about));
    if (p.built && p.built.length) s.append(el("p", "built", p.built.join(", ")));
    const act = el("div", "act");
    if (p.demo) { const a = link(p.demo, "Open live demo"); a.className = "main"; act.append(a); }
    let run = null;
    if (p.demo && p.embed) {
      run = el("button", "", "Run it here");
      run.type = "button";
      run.onclick = () => (frame ? stopDemo() : startDemo(p, run));
      act.append(run);
    }
    if (p.points && p.points.length) {
      const more = el("button", "", "Details");
      more.type = "button";
      more.onclick = () => {
        $("moreTitle").textContent = p.title;
        $("moreList").replaceChildren(...p.points.map(t => el("li", "", t)));
        $("more").showModal();
      };
      act.append(more);
    }
    if (p.code) act.append(link(p.code, "See the code"));
    s.append(act);
    slides.append(s);
    return { img, s };
  });
  room.style.height = `${PROJECTS.length * 130 + 40}vh`;

  $("moreClose").onclick = () => $("more").close();
  $("more").onclick = e => { if (e.target === $("more")) $("more").close(); };   // click outside to close

  /* Live demo inside the projected picture */
  let frame = null, frameBtn = null;
  function fitFrame() {
    if (frame) frame.style.transform = `scale(${wall.clientWidth / 1280})`;
  }
  function startDemo(p, btn) {
    frame = el("iframe");
    frame.title = `${p.title} live demo`;
    frame.src = p.demo;
    wall.append(frame);
    frameBtn = btn; btn.textContent = "Stop demo";
    fitFrame();
  }
  function stopDemo() {
    if (!frame) return;
    frame.remove(); frame = null;
    frameBtn.textContent = "Run it here";
  }

  let current = -1;
  function showSlide(i) {
    if (i === current) return;
    const first = current < 0;
    current = i;
    stopDemo();
    deck.forEach((d, k) => {
      d.s.classList.toggle("on", k === i);
      d.img.classList.toggle("on", k === i);
      d.img.classList.toggle("past", k < i);
      d.img.setAttribute("aria-hidden", k !== i);
    });
    if (!first && !calm) {
      wall.classList.remove("change");
      void wall.offsetWidth;
      wall.classList.add("change");
    }
  }

  /* ── Opening: measure once per resize, then follow scroll ─ */
  const opening = $("top"), figure = $("figure"), screen = $("screen"), hello = $("hello");
  const intro = $("intro"), kit = $("kit"), dim = $("dim"), lid = $("lid");
  const board = $("boardWrap"), chat = $("chat");
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  if (!local) document.querySelectorAll(".todo").forEach(n => n.remove());   // reminders to yourself never get published
  let vw, vh, rest, fig, overflow = 0, lidOver = 0;

  /* ── The back of the laptop: one sticker for each skill, from skills.js ── */
  let nth = 0;
  SKILLS.forEach(({ area, skills }) => {
    const group = el("section", "area"), list = el("ul");
    group.append(el("h3", "", area), list);
    skills.forEach(name => {
      const li = el("li"), icon = window.SKILL_ICONS[name];
      if (icon) li.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24" fill="${icon[0]}" aria-hidden="true"><path d="${icon[1]}"/></svg>`);
      else li.classList.add(["hand", "serif", "mono"][nth % 3]);
      li.append(name);
      li.style.setProperty("--n", nth);
      li.style.setProperty("--lean", `${(nth * 37 % 7) - 3}deg`);
      list.append(li); nth++;
    });
    lid.append(group);
  });

  /* The character was rendered in Blender twice: holding a laptop, and
     holding a phone for upright screens. Numbers are shares of the picture. */
  const SHAPE = 4.9 / 6.1;
  const DEVICE = {
    wide: { src: "assets/me/body-wide.webp", x: 0.23664, y: 0.61577, w: 0.52673, h: 0.26446 },
    tall: { src: "assets/me/body-tall.webp", x: 0.39064, y: 0.61666, w: 0.21873, h: 0.33170 }
  };

  function measure() {
    vw = root.clientWidth; vh = innerHeight;
    const pin = document.querySelector(".pin");
    if (!calm) vh = pin.clientHeight;
    const narrow = (vw <= 820 && vh > 480) || vw <= vh;
    kind = vw <= vh ? "tall" : "wide";
    const d = DEVICE[kind];
    if (!$("body").src.endsWith(d.src)) $("body").src = d.src;
    const height = Math.min(narrow ? vh - 294 : vh * 0.93, vw * (narrow ? 1.36 : 0.8)), width = height * SHAPE;
    fig = { left: (vw - width) / 2 - (vw <= vh ? vw * 0.07 : 0), top: vh - height + 12, w: width, h: height };
    figure.style.width = `${width}px`;
    figure.style.height = `${height}px`;
    Object.assign($("glass").style, { left: `${d.x * 100}%`, top: `${d.y * 100}%`, width: `${d.w * 100}%`, height: `${d.h * 100}%` });
    rest = { x: d.x * width, y: d.y * height, w: d.w * width, h: d.h * height };
    rest.k = Math.min(rest.w / vw, rest.h / vh);            // page fitted inside the device glass
    if (calm) {
      figure.style.transform = `translate(${fig.left}px,${fig.top}px)`;
    }
    overflow = Math.max(0, board.offsetHeight + board.offsetTop + 84 - vh);
    lidOver = calm ? 0 : Math.max(0, kit.scrollHeight - vh);
    fitRoom();
    fitFrame();
    aimBeam();
  }

  /* Leaves space for the words, the buttons and the projector at any window size:
     the picture shrinks first, then the projector, and as a last resort it goes. */
  function fitRoom() {
    const machine = $("projector"), all = deck.map(d => d.s), h = innerHeight;
    room.style.removeProperty("--fit");
    room.classList.remove("dark-lens");
    machine.style.width = "";
    if (getComputedStyle(machine).display === "none") return;           // phones held sideways
    const words = Math.max(...all.map(s => s.offsetHeight));
    const foot = machine.offsetHeight + parseFloat(getComputedStyle(machine).bottom) + 14;
    const stacked = all[0].offsetTop >= wall.offsetTop + wall.offsetHeight;
    if (stacked) {
      const rest = h - wall.offsetTop - (all[0].offsetTop - wall.offsetTop - wall.offsetHeight) - words;
      const keep = rest - foot >= Math.min(170, wall.offsetHeight);
      if (!keep) room.classList.add("dark-lens");
      const tall = Math.max(110, rest - (keep ? foot : 86));            // 86 clears the play button
      if (tall < wall.offsetHeight) room.style.setProperty("--fit", `${Math.floor(tall * 1.83)}px`);
    } else {
      const spare = h - (all[0].offsetTop + words) - (foot - machine.offsetHeight);
      if (spare < 56) room.classList.add("dark-lens");
      else if (spare < machine.offsetHeight) machine.style.width = `${Math.floor(machine.offsetWidth * spare / machine.offsetHeight)}px`;
    }
  }

  function aimBeam() {
    const box = $("roomPin").getBoundingClientRect();
    const w = wall.getBoundingClientRect(), p = $("projector").getBoundingClientRect();
    const lens = { x: p.left - box.left + p.width * 0.95, y: p.top - box.top + p.height * 0.658 };
    const r = p.height * 0.13;
    const L = w.left - box.left, R = w.right - box.left, T = w.top - box.top, B = w.bottom - box.top;
    const below = L < lens.x;           // stacked layout: the picture hangs above the lens
    const pts = below
      ? [[lens.x, lens.y - r], [L, B], [R, B], [lens.x, lens.y + r]]
      : [[lens.x, lens.y - r], [L, T], [L, B], [R, B], [lens.x, lens.y + r]];
    const poly = $("beam").querySelector("polygon"), g = $("beamFill");
    poly.setAttribute("points", pts.map(q => q.join()).join(" "));
    g.setAttribute("x1", lens.x); g.setAttribute("y1", lens.y);
    g.setAttribute("x2", below ? (L + R) / 2 : L + (R - L) * 0.4); g.setAttribute("y2", below ? B : (T + B) / 2);
  }

  let breath = 0, kind = "wide";
  /* Where each part of the opening happens, as a share of its scroll */
  const T = { zoom: [0.02, 0.24], read: [0.29, 0.55], leave: [0.6, 0.72], lid: [0.61, 0.71], pan: [0.76, 0.92], dark: [0.94, 1] };

  function drawOpening(p) {
    const z = smooth(span(p, ...T.zoom));
    const s = Math.pow(1 / rest.k, z);                      // even-feeling zoom
    const cx0 = fig.left + rest.x + rest.w / 2, cy0 = fig.top + rest.y + rest.h / 2 + breath * (1 - z);
    const reach = (s - 1) / (1 / rest.k - 1);
    const cx = cx0 + (vw / 2 - cx0) * reach, cy = cy0 + (vh / 2 - cy0) * reach;
    const left = cx - (rest.x + rest.w / 2) * s, top = cy - (rest.y + rest.h / 2) * s, k0 = rest.k * s;
    figure.style.transform = `translate(${left}px,${top}px) scale(${s})`;
    figure.style.visibility = z === 1 ? "hidden" : "";
    screen.style.transform = z === 1 ? "none" : `translate(${cx - vw * k0 / 2}px,${cy - vh * k0 / 2}px) scale(${k0})`;
    root.classList.toggle("zooming", z > 0.02 && z < 0.98);
    chat.style.opacity = hello.style.opacity = 1 - span(z, 0, 0.3);
    chat.style.visibility = hello.style.visibility = z > 0.3 ? "hidden" : "";

    // on phones the board is taller than the screen, so scrolling pans down it first
    const gone = span(p, ...T.leave);
    board.style.transform = `translateY(${-overflow * span(p, ...T.read)}px)`;
    intro.style.transform = `translateY(${-gone * gone * 105}%)`;
    intro.style.visibility = gone === 1 ? "hidden" : "";

    const k = smooth(span(p, ...T.lid));                    // the laptop waits behind the board, then gets its stickers
    kit.style.visibility = k > 0 ? "visible" : "hidden";
    kit.style.transform = `translateY(${(1 - k) * 60 - lidOver * span(p, ...T.pan)}px)`;      // phones scroll down the laptop too
    kit.classList.toggle("stuck", p > 0.69);
    dim.style.opacity = span(p, ...T.dark);
  }

  /* ── Sections, for the menu bar and the player ──────────── */
  const y = n => n.getBoundingClientRect().top + scrollY;
  const stops = [
    { name: "hello", at: () => 0 },
    ...(calm ? [] : [
      { name: "my board", at: () => (opening.offsetHeight - vh) * 0.26 },
      { name: "toolkit", at: () => (opening.offsetHeight - vh) * 0.74 }
    ]),
    ...PROJECTS.map((p, i) => ({ name: p.title.toLowerCase(), at: () => y(room) + (room.offsetHeight - vh) * (i + 0.25) / PROJECTS.length })),
    { name: "experience", at: () => y($("experience")) },
    { name: "education", at: () => y($("education")) },
    ...($("art").hidden ? [] : [{ name: "art gallery", at: () => y($("art")) }]),
    { name: "contact", at: () => y($("contact")) }
  ];
  const here = () => {
    let k = 0;
    stops.forEach((s, i) => { if (scrollY >= Math.min(s.at(), root.scrollHeight - innerHeight) - vh * 0.35) k = i; });
    return k;
  };
  const go = i => scrollTo({ top: stops[clamp(i, 0, stops.length - 1)].at(), behavior: calm ? "auto" : "smooth" });
  document.querySelectorAll("[data-stop]").forEach(a => {               // posters on the board jump to their project
    a.onclick = e => { e.preventDefault(); go(stops.findIndex(s => s.name === a.dataset.stop)); };
  });

  /* ── The board turns over ───────────────────────────────── */
  $("flip").onclick = () => {
    const back = $("flipper").classList.toggle("over");
    $("front").inert = back; $("back").inert = !back;
    $("flip").textContent = back ? "Flip it back to me" : "Flip the board to see the art gallery";
  };
  $("podTop").onclick = () => go(0);
  $("podPrev").onclick = () => go(here() - 1);
  $("podNext").onclick = () => go(here() + 1);

  function draw() {
    const top = scrollY;
    if (!calm && top < opening.offsetHeight) drawOpening(clamp(top / (opening.offsetHeight - vh)));
    const r = room.getBoundingClientRect();
    showSlide(Math.floor(clamp(-r.top / (r.height - vh), 0, 0.9999) * PROJECTS.length));
    root.classList.toggle("at-top", top < vh * 0.5);
    root.classList.toggle("lights-out", r.top < 60 + (calm ? 0 : vh * 0.3) && r.bottom > 40);
    $("podTitle").textContent = stops[here()].name;
    $("podBar").style.transform = `scaleX(${clamp(top / (root.scrollHeight - innerHeight))})`;
  }
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  addEventListener("scroll", ask, { passive: true });
  document.fonts.ready.then(() => { measure(); ask(); });
  addEventListener("resize", () => { measure(); ask(); });

  /* The still version keeps the greeting and character on one screen */
  if (calm) {
    kit.classList.add("stuck");
    const still = el("div", "stillpage");
    hello.before(still);
    still.append(hello, figure, chat);
  }

  /* ── The character: 153 rendered head poses, joined up live ──
     The pictures are 3 degrees apart. Showing one at a time would jump, so
     the graphics card bends the four nearest ones to the exact angle and
     blends them (drawing code: head.js). Each sheet is one up/down angle with
     17 left/right angles; a second sheet holds half-shut and shut eyes. */
  const TURN = 24, TILT = [-14, 10], COLS = 17, ROWS = 9;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const dir = `assets/me/${small ? "s" : "l"}`;
  const [FW, FH] = small ? [370, 285] : [628, 485];
  const face = window.makeHead($("head"), { FW, FH, TURN, TILT, COLS, ROWS });
  const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  let talking = false;

  /* The sip: sixteen rendered pictures of the whole figure. The arm goes up,
     the eyes close over the straw, then the same pictures run backwards. */
  const LIFT = 14, UP = 1000, DRINK = 1500, SIP = UP * 2 + DRINK;
  const sipBox = $("sip"), sipInk = sipBox.getContext("2d"), sips = {};
  const SW = small ? 402 : 684, SH = small ? 500 : 851;
  sipBox.width = SW; sipBox.height = SH;
  function getSip() {
    const k = kind;
    if (!sips[k]) { sips[k] = {}; load(`${dir}/sip-${k}.webp`).then(img => { sips[k].img = img; }).catch(() => {}); }
    return sips[k].img;
  }
  let sipFrame = -1;
  function paintSip(t) {                                   // t: ms since the arm started to move, or -1 to put it all back
    const ramp = v => Math.round(smooth(clamp(v / UP)) * (LIFT - 1));
    let f = -1;
    if (t >= 0) {
      const d = t - UP;
      f = d < 0 ? ramp(t) : d > DRINK ? ramp(SIP - t) : d < 90 || d > DRINK - 90 ? LIFT : LIFT + 1;
    }
    if (f === sipFrame) return;
    if ((f < 0) !== (sipFrame < 0)) figure.classList.toggle("sipping", f >= 0);
    sipFrame = f;
    if (f < 0) return;
    sipInk.clearRect(0, 0, SW, SH);
    sipInk.drawImage(sips[kind].img, f % 4 * SW, Math.floor(f / 4) * SH, SW, SH, 0, 0, SW, SH);
  }

  const me = { sipAt: 5200, sipFrom: 0, yaw: 0, tilt: -2, aimYaw: 0, aimTilt: -2, toYaw: 0, toTilt: -2, blinkAt: 2600, winkAt: 0, moved: -1e9, nextLook: 0 };
  const settled = () => Math.abs(me.yaw) < 0.25 && Math.abs(me.tilt + 2) < 0.25;
  const faceUs = () => { me.toYaw = 0; me.toTilt = -2; };
  const eyelids = t => (t < 0 || t > 230 ? 0 : t < 50 || t > 170 ? 1 : 2);
  let start = 0, before = 0, ready = false;
  function live(now) {
    requestAnimationFrame(live);
    if (scrollY > vh * 1.6 || document.hidden) { before = now; return; }
    if (!start) start = before = now;
    const t = now - start, dt = Math.min(now - before, 50);
    before = now;

    if (t < 750) { me.toYaw = 9; me.toTilt = -14; }                  // looks at the laptop,
    else if (t < 1900) { faceUs(); if (!me.winkAt) me.winkAt = start + 1500; }   // then up at you, and winks
    else if (now - me.moved > 5000 && now > me.nextLook) {               // left alone, looks around
      me.toYaw = Math.random() < 0.35 ? 0 : (Math.random() * 2 - 1) * 17;
      me.toTilt = me.toYaw ? -8 + Math.random() * 13 : -2;
      me.nextLook = now + 1500 + Math.random() * 2200;
    }

    // a wink or a sip starts once the head has turned to the front
    const winkDue = me.winkAt > 0 && now >= me.winkAt;
    let sipDue = !winkDue && t > me.sipAt;
    if (sipDue && (!getSip() || talking)) { me.sipAt = t + 600; sipDue = false; }
    if (winkDue || sipDue || me.sipFrom) faceUs();

    // two gentle followers in a row: the head speeds up and slows down instead of darting
    const ease = 1 - Math.exp(-dt / 85), [low, high] = face.range();
    me.aimYaw += (me.toYaw - me.aimYaw) * ease;
    me.aimTilt += (clamp(me.toTilt, low, high) - me.aimTilt) * ease;
    me.yaw += (me.aimYaw - me.yaw) * ease;
    me.tilt += (me.aimTilt - me.tilt) * ease;

    if (sipDue && !me.sipFrom && settled()) me.sipFrom = now;
    if (me.sipFrom) {
      const s = now - me.sipFrom;
      me.nextLook = now + 1500; me.blinkAt = now + 1200;
      if (s < SIP && getSip()) paintSip(s);
      else { paintSip(-1); me.sipFrom = 0; me.sipAt = t + 9000 + Math.random() * 4000; }
    }

    let shut = 0, winking = false;
    if (winkDue) {
      if (!me.winking && settled()) me.winking = now;
      if (me.winking) {
        const w = now - me.winking;
        if (w > 520) { me.winkAt = -1; me.winking = 0; me.blinkAt = now + 2200; }
        else { shut = w < 60 || w > 450 ? 1 : 2; winking = true; }
      }
    } else if (now > me.blinkAt) {
      shut = eyelids(now - me.blinkAt);
      if (!shut) me.blinkAt = now + 1800 + Math.random() * 3600;
    }
    face.paint(winking ? 0 : me.yaw, winking ? -2 : me.tilt, shut, winking);

    breath = -4 + 4 * Math.sin(t / 900);
    if (!queued && scrollY < vh * 1.5) drawOpening(clamp(scrollY / (opening.offsetHeight - vh)));
  }

  if (!calm) {
    // middle angles first, so the character comes alive before everything has arrived
    const row = r => Promise.all([load(`${dir}/face-${r}.webp`), load(`${dir}/eyes-${r}.webp`)]).then(([f, e]) => face.addRow(r, f, e));
    Promise.all([row(4), ...[0, 1].map(n => load(`${dir}/wink-${n}.webp`).then(i => face.addWink(n, i)))])
      .then(() => {
        ready = true;
        requestAnimationFrame(live);
        return [3, 5, 2, 6, 1, 7, 0, 8].reduce((wait, r) => wait.then(() => row(r)), Promise.resolve(getSip()));
      })
      .catch(() => {});                                     // the still picture stays if a sheet fails

    const look = e => {
      if (scrollY > vh) return;
      const ox = fig.left + fig.w / 2, oy = fig.top + fig.h * 0.26;
      const x = clamp((e.clientX - ox) / (vw * 0.42), -1, 1), yy = clamp((e.clientY - oy) / (vh * 0.6), -1, 1);
      if (performance.now() - start < 1900) return;
      me.toYaw = x * TURN;
      me.toTilt = -2 - yy * 12;
      me.moved = performance.now();
    };
    addEventListener("pointermove", look, { passive: true });
    addEventListener("pointerdown", e => {
      look(e);
      const r = $("head").getBoundingClientRect();
      const hit = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if (ready && hit && scrollY < vh * 0.3 && me.winkAt < 0 && !me.sipFrom) me.winkAt = performance.now();   // tap for a wink
    }, { passive: true });
  }

  measure(); draw();
  if (document.fonts) document.fonts.ready.then(() => { measure(); draw(); });
  addEventListener("load", () => { measure(); draw(); });

  /* Lets chat.js turn the character's head */
  window.lookAt = (yaw, tilt) => { me.toYaw = yaw; me.toTilt = tilt; me.moved = performance.now(); };
  window.setTalk = on => { talking = on; };
  window.sipNow = () => { me.sipAt = 0; };
  window.winkNow = () => { if (ready && me.winkAt < 0 && !me.sipFrom) me.winkAt = performance.now(); };
})();
