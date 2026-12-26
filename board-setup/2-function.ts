// The board's server side. Paste this into Supabase: Edge Functions > board.
// The one secret it needs is OWNER_KEY (see README.txt).
import postgres from "npm:postgres@3";

const env = (name: string) => Deno.env.get(name) ?? "";
const OWNER_KEY = env("OWNER_KEY");

const PAGE = 24;                                         // pins sent at a time
const SONGS_EACH = 3;                                    // songs one person can add
const LIMITS = { device: 12, network: 60, everyone: 500 }; // attempts a day

const sql = postgres(env("SUPABASE_DB_URL"), { max: 2, prepare: false, idle_timeout: 20 });

type Stroke = { c: number; w: number; p: number[] };
type Pin = { paper: number; name: string; note: string; drawing: Stroke[] };

class Refuse extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

/* ── Words ─────────────────────────────────────────────────
   WHOLE words are matched on their own, so "class" and "Scunthorpe" are fine.
   INSIDE words are caught anywhere. Spelling tricks such as f.u.c.k, sh1t,
   fuuuck and f*ck are undone first. */
// <words>
const WHOLE = "ass arse asshole arsehole bastard bitch blowjob bollocks boob boobie boner cock cocksucker coon cum cunt dick dickhead dildo dyke fag handjob hoe jizz kike nude orgasm paki penis piss pussy rape rapist retard semen sex sexy shit bullshit slut spic tit tits titties twat vagina wank wanker whore " +
  "bc mc bkl bsdk mkc chod chodu choot chut gaand gand gandu jhant jhaat kutiya kutti lauda lawda loda lode lund lavda randi raand saala saali tatte tatti harami haramkhor kamina kamini hijra lodu fuk";
const INSIDE = "fuck nigger nigga faggot motherf porn hentai chutiy chootiy madarch maderch behench bhench bhenc bhosd bhosad betich randwa gaandu";
const HINDI = /चूतिय|चुतिय|मादरचो|बहनचो|भोसड|लौड़|गांड|गाँड|रंडी|झांट|हरामी|(?<!\p{M}|\p{L})(चूत|चुत|लंड|चोद)(?!\p{M}|\p{L})/u;
const letters = (w: string) => w.replace(/(.)\1*/g, (run, ch) => `${"aeiou".includes(ch) ? `[${ch}*]` : ch}{${run.length},}`);
const whole = WHOLE.split(" ").map((w) => new RegExp(`^${letters(w)}${w.length > 2 ? "(s|es|ed|ing)?" : ""}$`));
const inside = INSIDE.split(" ").map((w) => new RegExp(letters(w)));
const swaps: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

function rude(text: string) {
  if (HINDI.test(text)) return true;
  const plain = text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, "");
  if (/[a-z]\*{2,}[a-z]/.test(plain)) return true;       // f**k
  const parts = plain.split(/[^a-z0-9*@$!]+/).map((t) => t.replace(/!+$/, ""))
    .flatMap((t) => (/[a-z]/.test(t) ? t.replace(/[013457@$!]/g, (ch) => swaps[ch]) : t).split(/[^a-z*]+/)).filter(Boolean);
  const words: string[] = [];
  let spelled = "";                                      // f u c k
  for (const part of [...parts, "end of note"]) {
    if (part.length === 1) { spelled += part; continue; }
    if (spelled) words.push(spelled);
    spelled = "";
    words.push(part);
  }
  return words.some((w) => whole.some((r) => r.test(w)) || inside.some((r) => r.test(w)));
}
const hasContact = (text: string) =>
  /https?:|www\.|\b[\w-]+\.((com|net|org|dev|xyz|ru|gg|ly)\b|(in|io|co|me|app|link|site|online)(\/|\s*$))|\S+@\S+\.\S+/im.test(text) ||
  /(?:\d[\s().-]*){8,}/.test(text);
// </words>

/* ── Reading what a visitor sent ─────────────────────────── */
const upTo = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;

function line(v: unknown, max: number) {
  if (typeof v !== "string") throw new Refuse(400, "bad");
  const t = v.replace(/\r/g, "").replace(/[^\P{C}\n]/gu, "").replace(/\n{2,}/g, "\n").trim();
  if ([...t].length > max) throw new Refuse(400, "long");
  return t;
}
function readPin(raw: any): Pin {
  if (!raw || !upTo(raw.paper, 4) || !Array.isArray(raw.drawing) || raw.drawing.length > 300) throw new Refuse(400, "bad");
  let points = 0;
  const drawing = raw.drawing.map((s: any): Stroke => {
    if (!s || !upTo(s.c, 5) || !upTo(s.w, 2) || !Array.isArray(s.p) || s.p.length < 2 || s.p.length % 2 || !s.p.every((n: unknown) => upTo(n, 1000))) throw new Refuse(400, "bad");
    points += s.p.length / 2;
    return { c: s.c, w: s.w, p: s.p };
  });
  if (points > 5000) throw new Refuse(400, "long");
  const pin = { paper: raw.paper, name: line(raw.name, 24).replace(/\n/g, " "), note: line(raw.note, 140), drawing };
  if (!pin.note && !drawing.length) throw new Refuse(400, "empty");
  return pin;
}

/* ── Who is asking ───────────────────────────────────────── */
async function scramble(text: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(OWNER_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function countTry(what: string, device: string, network: string) {
  await sql`delete from board.tries where at < now() - interval '1 day'`;
  await sql`insert into board.tries (what, device, network) values (${what}, ${device}, ${network})`;
  const [n] = await sql`select count(*) filter (where device = ${device})::int as device,
    count(*) filter (where network = ${network})::int as network, count(*)::int as everyone
    from board.tries where what = ${what}`;
  if (n.device > LIMITS.device || n.network > LIMITS.network || n.everyone > LIMITS.everyone) throw new Refuse(429, "busy");
}

/* ── What the board can do ────────────────────── */
async function answer(req: Request) {
  if (OWNER_KEY.length < 16) throw new Error("OWNER_KEY is missing or shorter than 16 characters");
  const body = await req.text();
  if (body.length > 60_000) throw new Refuse(413, "long");
  let ask: any;
  try { ask = JSON.parse(body); } catch { throw new Refuse(400, "bad"); }
  if (typeof ask?.me !== "string" || !/^[\w-]{16,64}$/.test(ask.me)) throw new Refuse(400, "bad");

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || ask.me;
  const visitor = await scramble(`visitor ${ask.me}`), network = await scramble(`network ${ip}`);
  const device = await scramble(`device ${ip} ${req.headers.get("user-agent") ?? ""}`);
  let owner = false;
  if (typeof ask.owner === "string" && ask.owner) {
    owner = (await scramble(ask.owner)) === (await scramble(OWNER_KEY));
    if (!owner) { await countTry("owner", device, network); throw new Refuse(403, "owner"); }
  }
  const id = Number.isSafeInteger(ask.id) && ask.id > 0 ? ask.id : null;

  if (ask.do === "list") {
    const rows = await sql`select id::int, paper, name, note, drawing, state, visitor = ${visitor} as mine from board.pins
      where (state = 'up' or (${owner} and state = 'reported')) and (${id}::bigint is null or id < ${id})
      order by id desc limit ${PAGE + 1}`;
    const [mine] = await sql`select 1 from board.pins where visitor = ${visitor} or device = ${device} limit 1`;
    return { pins: rows.slice(0, PAGE), more: rows.length > PAGE, used: !!mine, owner };
  }

  if (ask.do === "pin") {
    const pin = readPin(ask.pin);
    const [mine] = await sql`select 1 from board.pins where visitor = ${visitor} or device = ${device} limit 1`;
    if (mine) throw new Refuse(409, "used");
    await countTry("pin", device, network);
    const words = `${pin.name}\n${pin.note}`;
    if (hasContact(words)) throw new Refuse(422, "contact");
    if (rude(words)) throw new Refuse(422, "rude");
    const [made] = await sql`insert into board.pins (paper, name, note, drawing, visitor, device)
      values (${pin.paper}, ${pin.name}, ${pin.note}, ${sql.json(pin.drawing)}, ${visitor}, ${device})
      on conflict do nothing returning id::int`;
    if (!made) throw new Refuse(409, "used");
    return { pin: { id: made.id, ...pin, state: "up", mine: true } };
  }

  if (ask.do === "songs") {
    return { songs: await sql`select id::int, track, title, name from board.songs where state = 'up' order by id limit 200` };
  }
  if (ask.do === "song") {
    if (typeof ask.track !== "string" || !/^[A-Za-z0-9]{22}$/.test(ask.track)) throw new Refuse(422, "link");
    const name = line(ask.name, 24).replace(/\n/g, " ");
    const [n] = await sql`select count(*) filter (where device = ${device})::int as sent, count(*) filter (where track = ${ask.track})::int as there from board.songs`;
    if (n.there) throw new Refuse(409, "there");         // on the list already, or you removed it
    if (n.sent >= SONGS_EACH) throw new Refuse(409, "used");
    await countTry("song", device, network);
    if (hasContact(name)) throw new Refuse(422, "contact");
    const res = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${ask.track}`, { signal: AbortSignal.timeout(8000) });
    if (res.status >= 500 || res.status === 429) throw new Error(`Spotify answered ${res.status}`);
    const title = res.ok ? String((await res.json()).title ?? "").slice(0, 200) : "";
    if (!title) throw new Refuse(422, "link");           // the title always comes from Spotify, not the visitor
    if (rude(`${title}\n${name}`)) throw new Refuse(422, "rude");
    const [made] = await sql`insert into board.songs (track, title, name, device) values (${ask.track}, ${title}, ${name}, ${device})
      on conflict do nothing returning id::int`;
    if (!made) throw new Refuse(409, "there");
    return { song: { id: made.id, track: ask.track, title, name } };
  }

  if (!id) throw new Refuse(400, "bad");
  if (ask.do === "report") {
    await countTry("report", device, network);
    await sql`update board.pins set state = 'reported' where id = ${id} and state = 'up'`;
    return { done: true };
  }
  if (!owner) throw new Refuse(403, "owner");
  if (ask.do === "unsong") {                             // the row stays, so the song can't be added again
    await sql`update board.songs set state = 'removed', name = '' where id = ${id}`;
    return { done: true };
  }
  if (ask.do === "restore") {
    await sql`update board.pins set state = 'up' where id = ${id} and state = 'reported'`;
    return { done: true };
  }
  if (ask.do === "remove") {                             // the row stays, empty, so that person can't pin again
    await sql`update board.pins set state = 'removed', name = '', note = '', drawing = '[]' where id = ${id}`;
    return { done: true };
  }
  throw new Refuse(400, "bad");
}

const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "content-type": "application/json", "cache-control": "no-store" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return new Response('{"error":"bad"}', { status: 405, headers });
  try {
    return new Response(JSON.stringify(await answer(req)), { headers });
  } catch (e) {
    if (e instanceof Refuse) return new Response(JSON.stringify({ error: e.code }), { status: e.status, headers });
    console.error(e);
    return new Response('{"error":"server"}', { status: 500, headers });
  }
});
