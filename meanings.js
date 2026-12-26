// Memilih arti satu kata Inggris yang paling cocok dengan kalimatnya.
//
// Kamusnya ada di words.js. Petunjuk yang dipakai, dari yang paling kuat:
//   1. kata penanda yang kuat, misalnya "tire" untuk "flat" (ban kempis)
//   2. arti yang juga muncul di terjemahan kalimat
//   3. kata penanda biasa
//   4. jenis kata, dilihat dari kata sebelum dan sesudahnya
//   5. urutan di kamus
//
// File ini tidak menyentuh halaman web, jadi bisa diuji dengan Node.
//
// Pemakaian:
//   NDS_MEANINGS.findMeaning("She left him.", 4, "left", "Dia meninggalkannya.")
//   -> { base: "leave", meaning: "pergi, meninggalkan", others: ["kiri", ...] }

(function () {
  const isNode = typeof module !== "undefined";
  const { WORDS } = isNode ? require("./words.js") : globalThis.NDS_WORDS;
  const { tokenize, baseForms } = isNode ? require("./expressions.js") : globalThis.NDS_EXPRESSIONS;

  const words = (text) => new Set(text.split(/\s+/).filter(Boolean));

  const SCORE = { strongCue: 5, shown: 4, hidden: 3, cue: 3, kind: 2, order: -0.3 };

  // ---------- Membaca kamus ----------

  function readSense(text) {
    const [, kind, rest] = text.trim().match(/^([nvadpx]) (.+)$/);
    const pick = (pattern) => (rest.match(pattern) || [])[1] || "";
    const [shown, hidden = ""] = rest.replace(/\[.*?\]|@.*$/g, "").split(" / ");
    return {
      kind,
      meaning: shown.trim(),
      phrases: shown.replace(/\(.*?\)/g, "").split(",").map(stemsOfPhrase).filter((phrase) => phrase.length),
      hidden: hidden.split(/\s+/).filter(Boolean).map(stems),
      cues: words(pick(/\[!?(.*?)\]/)),
      cueScore: /\[!/.test(rest) ? SCORE.strongCue : SCORE.cue,
      base: pick(/@(.+)$/).trim(),
    };
  }

  // ---------- Mencocokkan kata Indonesia ----------

  const SMALL_WORDS = words("di ke yang untuk dengan se ku mu nya atau adalah sangat");

  // Semua kemungkinan kata dasar: "meninggalkannya" -> ..., "tinggal".
  function stems(word) {
    const found = new Set([word]);
    const strip = (pattern, least, replacements = [""]) => {
      for (const form of [...found]) {
        if (!pattern.test(form)) continue;
        for (const replacement of replacements) {
          const stem = form.replace(pattern, replacement);
          if (stem.length >= least) found.add(stem);
        }
      }
    };
    strip(/(lah|kah|pun)$/, 3);
    strip(/(nya|ku|mu)$/, 3);
    strip(/(kan|an|i)$/, 4);
    strip(/^(ku|kau)/, 4);
    strip(/^(meny|peny)/, 4, ["s"]);
    strip(/^(meng|peng)/, 4, ["", "k"]);
    strip(/^(mem|pem)/, 4, ["", "p"]);
    strip(/^(men|pen)/, 4, ["", "t"]);
    strip(/^(me|di|ter|ber|be|ke|se|per|pe)/, 4);
    return found;
  }

  const splitWords = (text) => text.toLowerCase().match(/\p{L}+/gu) || [];
  const stemsOfPhrase = (phrase) => splitWords(phrase).filter((word) => !SMALL_WORDS.has(word)).map(stems);
  const overlaps = (stemSet, allStems) => [...stemSet].some((stem) => allStems.has(stem));

  const dictionary = new Map(
    WORDS.trim()
      .split("\n")
      .map((row) => {
        const [word, senses] = row.split(" = ");
        return [word, senses.split(";").map(readSense)];
      })
  );

  // ---------- Mencari kata di kamus ----------

  // Bentuk tak beraturan yang belum ada di expressions.js.
  const IRREGULAR = {};
  (
    "child children|man men|woman women|wife wives|knife knives|wolf wolves|mouse mice|thief thieves|" +
    "begin began begun|become became|choose chose chosen|swim swam swum|sing sang sung|ride rode ridden|" +
    "forgive forgave forgiven|understand understood|spend spent|bleed bled|feed fed|burn burnt|dream dreamt|" +
    "learn learnt|smell smelt"
  )
    .split("|")
    .forEach((row) => {
      const [base, ...forms] = row.split(" ");
      forms.forEach((form) => (IRREGULAR[form] = base));
    });

  // "bigger" -> "big", "happiest" -> "happy"
  function comparison(word) {
    const match = word.match(/^(.{2,}?)(er|est)$/);
    if (!match) return null;
    const [, stem, ending] = match;
    const bases = [stem, stem + "e", stem.replace(/i$/, "y"), stem.replace(/([^aeiou])\1$/, "$1")];
    const base = bases.find((item) => (dictionary.get(item) || []).some((sense) => sense.kind === "a"));
    return base ? { base, prefix: ending === "er" ? "lebih" : "paling" } : null;
  }

  // Mengembalikan daftar { sense, base, prefix } untuk kata ini.
  function lookUp(word) {
    const list = (key, kinds) =>
      (dictionary.get(key) || [])
        .filter((sense) => !kinds || kinds.includes(sense.kind))
        .map((sense) => ({ sense, base: sense.base || key }));

    if (dictionary.has(word)) return list(word);
    if (/'(s|d|ll|re|ve)$/.test(word)) return lookUp(word.replace(/'\w+$/, ""));
    if (IRREGULAR[word]) return list(IRREGULAR[word]);

    // "caring" berasal dari "care", bukan "car": akhiran kata kerja hanya
    // boleh menempel pada kata kerja.
    const kinds = /(ing|ed)$/.test(word) ? "v" : /s$/.test(word) ? "nv" : null;
    const forms = [...baseForms(word)];
    const regular = forms.flatMap((form) => list(form, kinds || "v"));
    if (regular.length) return regular;
    if (!kinds && forms.length > 1) return forms.flatMap((form) => list(form)); // "feet" -> "foot"

    const compared = comparison(word);
    return compared ? list(compared.base, "a").map((item) => ({ ...item, prefix: compared.prefix })) : [];
  }

  // ---------- Menebak jenis kata ----------

  const BEFORE_VERB = words(
    "to will can could would should must might may shall don't doesn't didn't can't won't couldn't wouldn't " +
      "shouldn't i you we they he she let's please i'll you'll we'll they'll he'll she'll i'd you'd we'd they'd " +
      "never always who and did do does"
  );
  const BEFORE_NOUN = words(
    "the a an my your his her our their its this that these those some any no every each another whose"
  );
  const BEFORE_ADJECTIVE = words(
    "is are was were am be been being i'm you're we're they're he's she's it's that's isn't aren't wasn't weren't " +
      "so very too really pretty how feel feels felt look looks looked seem seems sound sounds more less getting"
  );
  const PREPOSITIONS = words("in on at for of with from about by into without under over after before");

  const hasKind = (token, kind) => lookUp(token.lower).some(({ sense }) => sense.kind === kind);

  function guessKinds(tokens, index) {
    const word = tokens[index].lower;
    const previous = tokens[index].softBreak ? null : tokens[index - 1];
    const next = tokens[index + 1] && !tokens[index + 1].softBreak ? tokens[index + 1] : null;
    if (!previous) return /(ing|ed)$/.test(word) ? "v" : "";
    if (BEFORE_NOUN.has(previous.lower) || previous.possessive) {
      const describesNext = next && !BEFORE_NOUN.has(next.lower) && !PREPOSITIONS.has(next.lower) && hasKind(next, "n");
      return describesNext ? "a" : "n";
    }
    if (BEFORE_ADJECTIVE.has(previous.lower)) return /(ing|ed)$/.test(word) ? "va" : "a";
    if (BEFORE_VERB.has(previous.lower)) return "v";
    if (PREPOSITIONS.has(previous.lower)) return "n";
    const [first] = lookUp(previous.lower);
    return first && first.sense.kind === "a" ? "n" : "";
  }

  // ---------- Memilih arti ----------

  // "W-what" -> "what". Kata bertanda hubung lain dibiarkan utuh.
  function cleanWord(word) {
    const lower = word.toLowerCase().replace(/’/g, "'");
    const parts = lower.split("-");
    const last = parts[parts.length - 1];
    return parts.every((part) => last.startsWith(part)) ? last : lower;
  }

  /**
   * text        : baris subtitle Inggris
   * start       : letak kata di dalam text
   * word        : kata yang diklik, persis seperti tertulis
   * translation : terjemahan barisnya, boleh kosong
   *
   * Mengembalikan null bila katanya tidak ada di kamus.
   */
  function findMeaning(text, start, word, translation = "") {
    const key = cleanWord(word);
    const tokens = tokenize(text);
    const index = tokens.findIndex((token) => token.start <= start && start < token.end);
    const inTranslation = new Set(splitWords(translation).flatMap((item) => [...stems(item)]));

    const others = new Set(tokens.flatMap((token, i) => (i === index ? [] : [token.lower, ...token.forms])));
    const kinds = index < 0 ? "" : guessKinds(tokens, index);
    const found = lookUp(key);
    // "goin'" diklik sebagai "goin", sedangkan tokenize mengenalinya sebagai "going".
    if (!found.length && index >= 0 && !key.includes("-")) found.push(...lookUp(tokens[index].lower));
    const choices = found.map((choice, order) => {
      const { sense } = choice;
      let score = order * SCORE.order;
      if (sense.phrases.some((phrase) => phrase.every((item) => overlaps(item, inTranslation)))) score += SCORE.shown;
      else if (sense.hidden.some((item) => overlaps(item, inTranslation))) score += SCORE.hidden;
      if ([...sense.cues].some((cue) => others.has(cue))) score += sense.cueScore;
      if (kinds.includes(sense.kind)) score += SCORE.kind;
      return { ...choice, score };
    });
    if (!choices.length) return null;

    const best = choices.reduce((a, b) => (b.score > a.score ? b : a));
    const withPrefix = ({ sense, prefix }) => (prefix ? `${prefix} ${sense.meaning}` : sense.meaning);
    const meaning = withPrefix(best);
    return {
      base: (best.prefix ? key : best.base).replace(/^i\b/, "I"),
      meaning,
      others: [...new Set(choices.map(withPrefix))].filter((item) => item !== meaning),
    };
  }

  const api = { findMeaning };
  globalThis.NDS_MEANINGS = api;
  if (isNode) module.exports = api;
})();
