// Used only by the preview on your own computer. The live board uses the copy in 2-function.ts.
(() => {
const WHOLE = "ass arse asshole arsehole bastard bitch blowjob bollocks boob boobie boner cock cocksucker coon cum cunt dick dickhead dildo dyke fag handjob hoe jizz kike nude orgasm paki penis piss pussy rape rapist retard semen sex sexy shit bullshit slut spic tit tits titties twat vagina wank wanker whore " +
  "bc mc bkl bsdk mkc chod chodu choot chut gaand gand gandu jhant jhaat kutiya kutti lauda lawda loda lode lund lavda randi raand saala saali tatte tatti harami haramkhor kamina kamini hijra lodu fuk";
const INSIDE = "fuck nigger nigga faggot motherf porn hentai chutiy chootiy madarch maderch behench bhench bhenc bhosd bhosad betich randwa gaandu";
const HINDI = /चूतिय|चुतिय|मादरचो|बहनचो|भोसड|लौड़|गांड|गाँड|रंडी|झांट|हरामी|(?<!\p{M}|\p{L})(चूत|चुत|लंड|चोद)(?!\p{M}|\p{L})/u;
const letters = (w) => w.replace(/(.)\1*/g, (run, ch) => `${"aeiou".includes(ch) ? `[${ch}*]` : ch}{${run.length},}`);
const whole = WHOLE.split(" ").map((w) => new RegExp(`^${letters(w)}${w.length > 2 ? "(s|es|ed|ing)?" : ""}$`));
const inside = INSIDE.split(" ").map((w) => new RegExp(letters(w)));
const swaps = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

function rude(text) {
  if (HINDI.test(text)) return true;
  const plain = text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, "");
  if (/[a-z]\*{2,}[a-z]/.test(plain)) return true;       // f**k
  const parts = plain.split(/[^a-z0-9*@$!]+/).map((t) => t.replace(/!+$/, ""))
    .flatMap((t) => (/[a-z]/.test(t) ? t.replace(/[013457@$!]/g, (ch) => swaps[ch]) : t).split(/[^a-z*]+/)).filter(Boolean);
  const words = [];
  let spelled = "";                                      // f u c k
  for (const part of [...parts, "end of note"]) {
    if (part.length === 1) { spelled += part; continue; }
    if (spelled) words.push(spelled);
    spelled = "";
    words.push(part);
  }
  return words.some((w) => whole.some((r) => r.test(w)) || inside.some((r) => r.test(w)));
}
const hasContact = (text) =>
  /https?:|www\.|\b[\w-]+\.((com|net|org|dev|xyz|ru|gg|ly)\b|(in|io|co|me|app|link|site|online)(\/|\s*$))|\S+@\S+\.\S+/im.test(text) ||
  /(?:\d[\s().-]*){8,}/.test(text);
window.boardWords = { rude, hasContact };
})();
