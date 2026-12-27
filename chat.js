/* The questions visitors can tap, and your answers. Edit the words freely.
   sip: true makes the character take a sip after answering.
   gallery: true hides the question while the art gallery isn't connected.
   show: [button text, where it goes]   todo: true keeps it off the published site until you're happy with it (then delete it) */
const CHAT = [
  { ask: "What do you do?", say: "I'm a CS student at Manipal University Jaipur, and I'm into AI. I also care way too much about how things look." },
  { ask: "What have you built?", say: "Web apps, AI that can see, and algorithms for messy problems. Too much for one speech bubble, so go have a look!", show: ["See my projects", "#work"] },
  { ask: "Where have you worked?", say: "I was an AI/ML intern at Capgemini in summer 2026, working on multi-agent systems and AI red teaming. Before that, I did front-end at raahi.online.", show: ["See my experience", "#experience"] },
  { ask: "What are you drinking?", say: "Strawberry matcha! Watch.", sip: true },
  { ask: "What do you do for fun?", say: "Playing one song until everyone around me knows the words, hunting for good matcha, and redecorating things that were already fine.", todo: true },
  { ask: "Can I draw you something?", say: "Yes please! Everyone who visits gets one card in my art gallery.", show: ["Go to the art gallery", "#art"], gallery: true },
  { ask: "How do I reach you?", say: "Email is best. I'm on LinkedIn too.", show: ["Get in touch", "#contact"] }
];

(() => {
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  const calm = document.documentElement.classList.contains("calm");
  const bubble = document.getElementById("bubble"), asks = document.getElementById("asks");
  let timer, again;
  bubble.textContent = "Hi! Pick a question and I'll answer.";
  CHAT.filter(c => (local || !c.todo) && !(c.gallery && document.getElementById("art").hidden)).forEach(c => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = c.ask;
    b.onclick = () => {
      asks.querySelectorAll("[aria-pressed]").forEach(n => n.removeAttribute("aria-pressed"));
      b.setAttribute("aria-pressed", "true"); b.classList.add("asked");
      window.lookAt(innerWidth > innerHeight ? 15 : 0, -2);
      clearTimeout(timer); clearTimeout(again);
      window.setTalk(true);
      if (!calm) { bubble.classList.add("typing"); bubble.innerHTML = "<i></i><i></i><i></i>"; }
      timer = setTimeout(() => {
        bubble.classList.remove("typing");
        bubble.textContent = c.say;
        if (c.show) {
          const a = document.createElement("a");
          a.href = c.show[1]; a.textContent = c.show[0];
          bubble.append(" ", a);
        }
        window.lookAt(0, -2);
        again = setTimeout(() => { window.setTalk(false); if (c.sip) window.sipNow(); }, c.sip ? 700 : 1800 + c.say.length * 45);   // free to sip again once it's read
      }, calm ? 0 : 750);
    };
    asks.append(b);
  });

  /* When the questions sit in one long row, a mouse can drag it or use the arrow. Touch swipes by itself. */
  const next = document.createElement("button");
  next.type = "button"; next.className = "asks-next";
  asks.after(next);
  const end = () => asks.scrollWidth - asks.clientWidth;
  const arrow = () => {
    const back = asks.scrollLeft > end() - 4;
    next.hidden = end() < 4;
    next.classList.toggle("back", back);
    next.setAttribute("aria-label", back ? "Back to the first questions" : "More questions");
  };
  next.onclick = () => asks.scrollTo({ left: next.classList.contains("back") ? 0 : asks.scrollLeft + asks.clientWidth * .6, behavior: calm ? "auto" : "smooth" });
  asks.addEventListener("scroll", arrow, { passive: true });
  addEventListener("resize", arrow);
  document.fonts.ready.then(arrow);
  arrow();

  let from = null, dragged = false;
  asks.addEventListener("pointerdown", e => {
    dragged = false;
    if (e.pointerType === "mouse" && e.button === 0 && end() > 4) from = { x: e.clientX, left: asks.scrollLeft };
  });
  addEventListener("pointermove", e => {
    if (!from) return;
    if (!(e.buttons & 1)) { from = null; return; }
    if (Math.abs(e.clientX - from.x) > 5) dragged = true;
    if (dragged) asks.scrollLeft = from.left - (e.clientX - from.x);
  });
  addEventListener("pointerup", () => { from = null; });
  asks.addEventListener("click", e => {                    // letting go after a drag isn't a click
    if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; }
  }, true);
})();
