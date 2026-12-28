// Membaca konteks dari baris-baris sebelumnya, karena mesin terjemahan hanya
// melihat satu kalimat. Enam tugas:
//
//   topics(baris)          menebak jenis adegan: polisi, rumah sakit, dapur, ...
//   clarify(teks, adegan)  mengganti kata yang artinya bergantung pada adegan
//                          "The plates are fake." -> "The license plates are fake."
//   answer(kalimat, sebelumnya)
//                          jawaban pendek menurut pertanyaannya
//                          "Who wrote this?" "I did." -> "aku", bukan "ya"
//   inclusive(...)         "kami" menjadi "kita" bila lawan bicaranya ikut termasuk
//   things(...)            "they" untuk benda menjadi "itu", bukan "mereka"
//   keepNames(...)         mengembalikan nama yang ikut diterjemahkan
//                          "Where's Hope?" -> "Di mana Hope?", bukan "Di mana Harapan?"
//
// Datanya ada di scenes.js. Berkas ini tidak menyentuh halaman.

(function () {
  const inNode = typeof module !== "undefined";
  const scenes = inNode ? require("./scenes.js") : globalThis.NDS_SCENES;

  const words = (text) => new Set(text.split(/\s+/).filter(Boolean));

  // ---------- Jenis adegan ----------

  const STRONG = 2;
  const WEAK = 1;
  const FADE = 0.93; // tiap baris berlalu, pengaruhnya berkurang
  const ENOUGH = 1.2; // satu penanda kuat, atau dua penanda lemah
  const UNSURE = 2.4; // hanya penanda lemah, padahal ada adegan lain yang jelas
  const SHARE = 0.35; // jauh di bawah adegan utama berarti kebetulan

  const signs = new Map(); // kata -> [[adegan, bobot], ...]
  Object.entries(scenes.TOPICS).forEach(([topic, list]) => {
    const [strong, weak = ""] = list.split("|");
    const add = (weight) => (word) => {
      if (!signs.has(word)) signs.set(word, []);
      signs.get(word).push([topic, weight]);
    };
    words(weak).forEach(add(WEAK));
    words(strong).forEach(add(STRONG));
  });

  const signsOf = (word) => signs.get(word) || signs.get(word.replace(/'s$/, "")) || signs.get(word.replace(/(?:es|s)$/, "")) || [];

  // Adegan yang sedang berlangsung, yang paling kuat di depan. Baris terbaru di belakang.
  function topics(lines) {
    const scores = new Map();
    const certain = new Set(); // adegan yang penanda kuatnya terlihat
    lines.forEach((line, index) => {
      const weightNow = FADE ** (lines.length - 1 - index);
      new Set(line.toLowerCase().replace(/’/g, "'").match(/[a-z0-9'-]+/g)).forEach((word) =>
        signsOf(word).forEach(([topic, weight]) => {
          scores.set(topic, (scores.get(topic) || 0) + weight * weightNow);
          if (weight === STRONG) certain.add(topic);
        })
      );
    });
    const best = Math.max(0, ...scores.values());
    return [...scores]
      .filter(([topic, score]) => score >= (certain.has(topic) || !certain.size ? ENOUGH : UNSURE) && score >= best * SHARE)
      .sort((a, b) => b[1] - a[1])
      .map(([topic]) => topic);
  }

  // ---------- Kata yang artinya bergantung pada adegan ----------

  const HIDDEN = "\u2060"; // disisipkan supaya kata itu tidak dicocokkan lagi

  const fill = (template, groups) => template.replace(/\$(\d)/g, (match, number) => groups[number - 1] || "");
  const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());

  function clarify(text, active) {
    const hide = (found) => found.replace(/(?<=\p{L})(?=\p{L})/gu, HIDDEN);
    let result = scenes.LITERAL.reduce((line, pattern) => line.replace(pattern, hide), text.replace(/’/g, "'"));
    for (const topic of [...active, "any"]) {
      for (const [pattern, plain] of scenes.SENSES[topic] || []) {
        result = result.replace(pattern, (...found) => {
          const [all] = found;
          if (plain === null) return hide(all);
          const groups = found.slice(1, found.findIndex((item) => typeof item === "number"));
          const replaced = (typeof plain === "function" ? plain(all, ...groups) : fill(plain, groups)).replace(/ {2,}/g, " ");
          const startsHere = /^\p{Lu}/u.test(all) && !/^\p{Lu}/u.test(replaced);
          return startsHere ? capitalize(replaced) : replaced;
        });
      }
    }
    result = result.replaceAll(HIDDEN, "");
    if (result === text.replace(/’/g, "'")) return text;
    return result // "a essay" -> "an essay"
      .replace(/\b(a) (?=[aeio])(?!one\b|eu)/gi, "$1n ")
      .replace(/\b(a)n (?=[bcdfgjklmnpqrstvwyz][a-z])/gi, "$1 ");
  }

  // Ucapan pendek yang berlaku di adegan ini, untuk dicari sebelum daftar umum.
  const linesFor = (active) => active.map((topic) => scenes.LINES[topic]).filter(Boolean);

  function correct(translation, source, active) {
    return scenes.AFTER.reduce(
      (text, [topic, pattern, wrong, right]) =>
        (topic === null || active.includes(topic)) && pattern.test(source) ? text.replace(wrong, right) : text,
      translation
    );
  }

  // ---------- Jawaban pendek ----------

  const PEOPLE = { i: "aku", you: "kamu", he: "dia", she: "dia", they: "mereka", we: "kami", nobody: "tidak ada", everyone: "semuanya", everybody: "semuanya" };
  const NOT_NAMES = words("someone somebody anyone anybody who what this these those there one both neither all most everything nothing something");
  const SHORT = /^(?:(yes|yeah|yep|no|nope),? )?(i|you|he|she|they|we|it|that|(?-i:\p{Lu})\p{L}+) (do|does|did|am|are|is|was|were|have|has|can|could|will|would|wo)(n't|'t| not)?(?:,? (yes|yeah|no))?$/iu;
  const ASKS_WHO = /\bwho(?:'s|'d)?\b(?! (?:(?:is|are|was|were|am) (?:he|she|it|they|you|we|this|that|i)\b|(?:do|does|did|will|would|can|should) (?:you|he|she|they|we|i)\b))/i;
  const SOMEONE = /^(?:(?:and|so|but|did|does|has|have|is|was|can|will|could|would) )*(?:nobody|no one|somebody|someone|anybody|anyone)\b/i;
  const YES_NO = /^(?:(?:and|so|but|or|well|wait|okay|hey|then),? |(?-i:\p{Lu})\p{L}+, )*(?:is|are|was|were|am|do|does|did|have|has|had|can|could|will|would|should|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|haven't|hasn't|can't|couldn't|won't|wouldn't)\b/iu;

  // body: kalimat tanpa tanda baca akhir. previous: kalimat sebelum ini.
  // Mengembalikan null bila jawabannya tidak bergantung pada pertanyaan.
  function answer(body, previous) {
    if (!previous) return null;
    const isQuestion = /\?["”]?$/.test(previous) || SOMEONE.test(previous);
    if (/^how old$/i.test(body) && /\b(?:old|ancient)\b/i.test(previous)) return "setua apa";
    if (/^there$/i.test(body)) return /\bwhere\b/i.test(previous) ? "di sana" : null;
    // "I brought you something." "What is it?" menanyakan bendanya, bukan "Ada apa?"
    if (/^what is it$/i.test(body)) return /\b(?:something|gift|present|surprise|package|box|found|brought|got you|made you|called)\b/i.test(previous) ? "apa itu" : null;
    if (/^not here$/i.test(body)) return isQuestion && /\b(?:is|are|was|were|where)\b/i.test(previous) ? "tidak ada di sini" : null;
    // "Of course he did." cukup "Tentu saja."
    const [, denied] = body.match(/^of course (?:i|you|he|she|it|they|we) (?:do|does|did|am|are|is|was|were|has|have|can|could|will|would)(n't| not)?$/i) || body.match(/^of course (?:not)()$/i) || [];
    if (/^of course /i.test(body) && denied !== undefined) return "tentu saja tidak";
    if (/^of course (?:i|you|he|she|it|they|we) \w+$/i.test(body)) return "tentu saja";
    // "Whose job is that?" "Mine." -> "Tugasku."
    const [, owned] = /^mine$/i.test(body) ? previous.match(/\bwhose (job|turn|fault|idea|phone|car|house|bag|coat|room|side)\b/i) || [] : [];
    if (owned) return { job: "tugasku", turn: "giliranku", fault: "salahku", idea: "ideku", phone: "ponselku", car: "mobilku", house: "rumahku", bag: "tasku", coat: "mantelku", room: "kamarku", side: "di pihakku" }[owned.toLowerCase()];
    if (!isQuestion) return agreement(body, previous);

    const [, guessed] = body.match(/^i thought (you|he|she|they|we) (?:did|had|were|was|would)$/i) || [];
    if (guessed) return `kukira ${PEOPLE[guessed.toLowerCase()]}`;

    const [, before, subject, helper, not, after] = body.match(SHORT) || [];
    if (!subject || NOT_NAMES.has(subject.toLowerCase())) return null;
    const who = PEOPLE[subject.toLowerCase()];
    const isThing = /^(?:it|that)$/i.test(subject);
    const no = Boolean(not) || /^no/i.test(before || after || "");

    if (ASKS_WHO.test(previous) || SOMEONE.test(previous)) {
      if (isThing) return null;
      if (no) return ASKS_WHO.test(previous) ? `bukan ${who || subject}` : `${who || subject} tidak`;
      return who || subject;
    }
    if (!YES_NO.test(previous) && !/^\p{Lu}?[^,]*\b(?:right|huh)\?$/u.test(previous) && !isThing) return null;
    if (/^(?:do|did|have|has|does)$/i.test(helper)) {
      if (/\bever\b/i.test(previous)) return no ? "tidak pernah" : "pernah";
      if (/\b(?:yet|already)\b|\b(?:have|has|haven't|hasn't)\b.* \w+(?:ed|en|ne|wn|de|ught|un|id|ld)\b/i.test(previous)) return no ? "belum" : "sudah";
    }
    if (/^(?:can|could)$/i.test(helper)) return no ? "tidak bisa" : "bisa";
    return no ? "tidak" : "ya";
  }

  // Menegaskan kalimat sebelumnya: "She has a lovely voice." "She does." -> "Memang."
  function agreement(body, previous) {
    // "Your boots, sir." "What about them?" menanyakan kenapa disebut, bukan nasibnya.
    if (/^what about (?:it|him|her|them)$/i.test(body)) {
      return /^(?:(?:it's|this is) )?(?:about )?(?:your|the|my|his|her|our) (?:[\p{L}'-]+[ ,.]*){1,5}$/iu.test(previous) ? "memangnya kenapa" : null;
    }
    const [, before, subject, helper, not, after] = body.match(SHORT) || [];
    if (!subject || before || after || !/^(?:do|does|did|am|are|is|was|were|has|have)$/i.test(helper)) return null;
    if (!PEOPLE[subject.toLowerCase()] && !/^(?:it|that)$/i.test(subject)) return null;
    const said = previous.replace(/^["“\s]*(?:no|yes|yeah|well|oh|but|and|so),? /i, "");
    if (!/^(?:i|you|he|she|it|they|we|that|this|there|the|my|your|his|her|our|their|(?-i:\p{Lu})\p{L}+)(?:'\w+)? \p{L}/iu.test(said)) return null;
    if (/\b(?:if|think|thought|hope|heard|wonder|tell|told|ask|asked)\b/i.test(said)) return null;
    // Pokok dan bentuk kalimatnya harus sambung: "It's raining." "I did." tidak.
    if (/^(?:i|you)$/i.test(subject) && !/\b(?:i|you)\b/i.test(said)) return null;
    if (/^(?:he|she|they)$/i.test(subject) && /^(?:i|you|we|it|that|this|there)\b/i.test(said)) return null;
    const isBe = /^(?:am|are|is|was|were)$/i.test(helper);
    if (isBe !== /^[^,]*?(?:'(?:s|re|m)|\b(?:is|are|am|was|were|isn't|aren't|wasn't|weren't|been))\b/i.test(said)) return null;
    if (/^ha/i.test(helper) && !/(?:'ve|'s|\b(?:have|has|haven't|hasn't))\b/i.test(said)) return null;
    if (/(?:n't|\b(?:not|never|nobody|nothing|no one|no))\b/i.test(said) !== Boolean(not)) return null; // membantah, bukan menegaskan
    if (not) return "memang tidak";
    return /^i$/i.test(subject) && /\bI\b/.test(said) ? "sungguh" : "memang"; // "I love you. I do."
  }

  // ---------- Kami atau kita ----------

  // "We" bisa berarti kami atau kita, dan mesin memilihnya asal. Diganti menjadi
  // "kita" hanya bila kalimatnya khas untuk teman sendiri: mengajak, merasa harus,
  // atau bertanya. "Kami" dibiarkan bila lawan bicaranya jelas orang luar.
  const SERVES = words("medical travel property bank court"); // berbicara dengan tamu atau hakim
  const TO_OUTSIDER =
    /\b(?:you|your|yours|sir|ma'am|madam|officer|your (?:honor|majesty|highness)|welcome|reservation|both|everything we can)\b|\b(?:mr|mrs|ms|miss|dr)\.? [a-z]/i;
  const OURS_ONLY =
    /["“]|\bour (?:daughter|son|kids|children|marriage|wedding|baby|parents|anniversary|house|home|family|neighbors?)\b|\bwe(?:'re| are| were)? (?:from|with the|here (?:to|for|about)|looking for|closed|open|married|engaged|together|getting married|in the middle|the police|met|live|lived)\b|\bbetween us\b/i;
  const TOGETHER = [
    /\bwe(?:'ll| will)? (?:all )?(?:have to|need(?: to)?(?! an? (?:medic|doctor|ambulance|priest|room|table)| (?:backup|help)\b)|must|should(?:n't)?|gotta|got to|can(?:'t|not)?(?!'t| (?:remember|thank|have (?:kids|children)))|could(?:n't)?(?! possibly)|might|may|better|don't have(?! (?:much|a lot)\b(?! time))|don't need|don't know|still have|only have|won't make|never)\b/i,
    /\bwe(?:'ll| will) (?:be (?:fine|okay|ok|all right|late|rich|safe|there|dead|killed|caught)|find|get|figure|make it|never|have|lose|win|die|see|think|talk)\b/i,
    /\b(?:think|guess|hope|bet|swear) we(?:'ve| have)? (?:\w+ed|lost|made it|did|forgot|found)\b/i,
    // "They're following us.", "She found us." tetapi bukan "They wouldn't let us on the plane."
    /^(?:and |but |so |because )?(?:he|she|it|they|nobody|somebody|someone|everyone|everybody)(?:'s|'re|'ll| is| are| will| could| might| can| knows?| wants?| needs?)\b.*\b(?:us|our)\b/i,
    /\b(?:found|saw|heard|caught|followed|following|tricked|betrayed|trapped|lied to|played|spotted|recognized|sold|ratted|set|led|beat|warned|tipped|shot at) us\b|\babout our (?:plan|raid|deal|meeting|escape|secret)\b/i,
    /\bwe've been (?!married|together|open|closed|friends)\b/i,
    /\bwe(?:'ve| have) (?:got(?: to)?|only|no|less|about|\w+ (?:minutes|seconds|hours|days))\b/i,
    /\bwe(?:'d| had) better\b/i,
    /\bwe(?:'re| are) (?:all |both |almost |already |still |just |so |not )*(?:going|gonna|late|lost|stuck|trapped|screwed|dead|doomed|leaving|there|here|safe|alone|running|out of|on|in|coming|friends|family|partners|the same|losing|winning|being|waiting|down|up|behind|ahead|close|done|fine|okay|ready|a team|the|supposed|wasting|moving|heading|getting|doing|missing)\b/i,
    /(?:^|[,.!?-] )(?:so |and |but |then |or |wait, )*(?:(?:what|where|when|why|how|who)(?: \w+){0,2} )?(?:are|do|did|don't|didn't|can|can't|could|should|shouldn't|will|would|have|haven't|were|aren't) we\b/i,
    /\b(?:if|when|before|until|once|unless|because|that|think|know|say|hope|guess|sure) we(?:'re|'ve|'ll| are| have| can| don't| do| get| find| go| wait| stay| leave| stick| work| keep| want| need| run)\b/i,
  ];

  function inclusive(translation, source, active) {
    if (!/\bkami\b/i.test(translation) || active.some((topic) => SERVES.has(topic))) return translation;
    // Di ruang ganti pelatih selalu berbicara dengan timnya sendiri.
    if (active[0] === "sport" && !OURS_ONLY.test(source) && /\b(?:we(?:'re| are) (?:down|up|losing|winning|behind|ahead)|we'd (?:get|be|make|win|lose)|we (?:lost|won|play|played|train|trained))\b/i.test(source)) {
      return translation.replace(/\bkami\b/g, "kita").replace(/\bKami\b/g, "Kita");
    }
    const about = source.replace(/\b(?:as you know|you know|if you ask me|i told you|you think)\b/gi, "");
    if (TO_OUTSIDER.test(about) || OURS_ONLY.test(about) || !TOGETHER.some((pattern) => pattern.test(about))) return translation;
    return translation.replace(/\bkami\b/g, "kita").replace(/\bKami\b/g, "Kita");
  }

  // ---------- "They" untuk benda ----------

  const objects = words(scenes.PLURALS.things);
  const persons = words(scenes.PLURALS.people);
  // Kata kerja yang wajar untuk benda: "They're broken", "They smell good".
  const THEY_ARE = /\bthey(?:'re| are| were| look| looked| smell| smelled| taste| tasted| cost| fit| belong| belonged| come in| came with| don't (?:work|fit|match|look|smell|open)| didn't (?:work|fit)| aren't| weren't|'ll be| should be| must be| could be| might be)\b(?! (?:(?!(?:falling|burning|melting|leaking|missing|rotting|ringing|flying|floating)\b)\p{L}+ing\b|here for|after|scared|afraid|angry|mad|happy|asleep|dead|alive|your (?:friends|parents|kids|family)|my (?:friends|parents|kids|family)|good people|people|kids|children))/iu;

  // Benda jamak yang terakhir disebut sebelum "they" atau "them". false bila orang.
  function areThings(recent, source) {
    const lines = [...recent.slice(-2), source.split(/\b(?:they|them)\b/i)[0]];
    const spoken = lines.join(" ").replace(/\[[^\]]*\]/g, " ").toLowerCase().replace(/’/g, "'").match(/[\p{L}'-]+/gu) || [];
    for (const word of spoken.reverse()) {
      if (persons.has(word)) return false;
      if (objects.has(word)) return true;
    }
    return false;
  }

  // "Where are the keys?" "They're on the table." -> "Itu ada di atas meja."
  function things(translation, source, recent) {
    if (!/\bmereka\b/i.test(translation)) return translation;
    const asSubject = /\bthey\b/i.test(source);
    const asObject = /\bthem\b/i.test(source);
    if (/\b(?:their|theirs|themselves|people)\b/i.test(source) || (asSubject && !THEY_ARE.test(source)) || !(asSubject || asObject) || !areThings(recent, source)) return translation;
    return translation
      .replace(/(?<!\p{L})((?:me|di)\p{L}{3,}) mereka\b/gu, (all, verb) => (/nya$/.test(verb) ? all : verb + "nya"))
      .replace(/\b(semua|dari|dengan|tentang|untuk) mereka\b/g, (all, word) => ({ semua: "semuanya", dari: "darinya", dengan: "dengannya", tentang: "tentang itu", untuk: "untuk itu" })[word])
      .replace(/\bMereka\b(?! (?:semua|berdua))/g, "Itu")
      .replace(/\bmereka\b(?! (?:semua|berdua))/g, "itu");
  }

  // ---------- Nama orang ----------

  const names = { sure: words(scenes.NAMES.sure), first: words(scenes.NAMES.first), last: words(scenes.NAMES.last) };
  // Nama yang tidak pernah diubah mesin. Dipinjam sebagai pengganti sementara.
  const STAND_INS = ["Kevin", "Brandon", "Dennis"];
  const TITLE = /\b(?:(?:Mr|Mrs|Ms|Dr)\.?|Miss|Doctor|Detective|Officer|Agent|Captain|Sergeant|Lieutenant|Judge|Professor|Sheriff|Coach|Nurse|Uncle|Aunt|Commander|Inspector|Deputy|Senator|Colonel) $/;
  const OWNED = /\b(?:the|a|an|my|your|our|his|her|their|this|that|these|those|no|some|any|every|of|christmas|year's)\s+$/i;
  const DATED = /\b(?:in|last|next|this|until|since|by|early|late|from|to|before|after|mid|every|all|through|around|for|of|on|and|or)\s+$/i;
  const SEASONS = words("May June Summer Autumn Midnight");
  const startsSentence = (before) => /(?:^|[.!?…:]["”]?\s|\n)[\s"“'([\-–]*$/.test(before);

  const PLACE_END = /^(?:Fork|Creek|Ridge|Falls|Springs|Bluff|Hollow|Grove|Gulch|Crossing|Landing)$/;
  const PLACE = /^\p{Lu}\p{Ll}+ (?:Fork|Creek|Ridge|Falls|Springs|Bluff|Hollow|Grove|Gulch|Crossing|Landing)(?!\p{L})/u;

  // Kata berhuruf besar yang dipakai sebagai nama di teks ini.
  // familiar: nama yang sudah terlihat di baris-baris sebelumnya.
  function findNames(text, familiar = new Set()) {
    const found = new Set();
    if (!/\p{Ll}/u.test(text)) return found; // SEMUA HURUF BESAR: tidak bisa dibedakan
    for (const match of text.matchAll(/\p{Lu}[\p{L}]+/gu)) {
      const [word] = match;
      const before = text.slice(0, match.index);
      const after = text.slice(match.index + word.length);
      const first = startsSentence(before);
      if (names.sure.has(word)) {
        // "Jack the car up." dan "Mark my words." adalah perintah, bukan nama.
        const isVerb = first && /^ (?:the|an?|my|your|his|her|our|their|this|that|these|those|it|him|them|up|down)\b/i.test(after);
        if (!OWNED.test(before) && !isVerb) found.add(word);
      } else if (TITLE.test(before)) {
        found.add(word);
      } else if (names.first.has(word)) {
        if (OWNED.test(before) || (SEASONS.has(word) && (DATED.test(before) || /^ \d/.test(after)))) continue;
        const isCalled = /^(?:,|[.!?]*$|'s )/.test(after);
        if (!first || isCalled || (familiar.has(word) && !/^ (?:you|we|i|they|he|she|it|the|a|this|that|my|your)\b/i.test(after))) found.add(word);
      }
      // "Red Fork", "Miller Creek": nama tempat, kedua katanya dibiarkan.
      if (PLACE.test(text.slice(match.index)) || (PLACE_END.test(word) && /\p{Lu}\p{Ll}+ $/u.test(before) && !OWNED.test(before.replace(/\p{Lu}\p{Ll}+ $/u, "")))) {
        if (!OWNED.test(before) || PLACE_END.test(word)) found.add(word);
      }
      if (names.last.has(word) && (/(?:^|\s)\p{Lu}\p{Ll}+ $/u.test(before) && !first && names.sure.has(before.trim().split(" ").pop()) || familiar.has(word)) && !OWNED.test(before)) found.add(word);
    }
    return found;
  }

  // Apakah seluruh kalimat ini hanya nama: "Danny." atau "Danny Pruitt?"
  function isName(sentence, familiar) {
    const parts = sentence.match(/^[\s"“'([\-–]*(\p{Lu}\p{Ll}+(?: \p{Lu}\p{Ll}+)?)[\s.!?…"”')\]]*$/u);
    if (!parts) return false;
    const [given, family] = parts[1].split(" ");
    return (names.sure.has(given) || familiar.has(given)) && !(family && NOT_FAMILY.has(family));
  }
  const NOT_FAMILY = words("Is Are Was Has Did Does Will Can Come Go Stop Wait Look Please No Yes And Or The My Your");

  function familiarNames(lines) {
    const seen = new Set();
    lines.forEach((line) => findNames(line).forEach((name) => seen.add(name)));
    return seen;
  }

  const count = (text, name) => (text.match(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, "giu")) || []).length;
  const has = (text, name) => count(text, name) > 0;
  const swap = (text, from, to) => text.replace(new RegExp(`(?<!\\p{L})${from}(?!\\p{L})`, "giu"), to);

  // Bila ada nama yang hilang dari terjemahan, ulangi dengan nama pengganti,
  // lalu tukar kembali.
  async function keepNames(text, ask, familiar) {
    const translation = await ask(text);
    if (!translation) return translation;
    const lost = [...findNames(text, familiar)].filter((name) => count(translation, name) < count(text, name)).slice(0, STAND_INS.length);
    if (!lost.length) return translation;
    const free = STAND_INS.filter((name) => !has(text, name));
    if (free.length < lost.length) return translation;
    const second = await ask(lost.reduce((result, name, index) => swap(result, name, free[index]), text));
    if (!second || !lost.every((name, index) => count(second, free[index]) >= count(text, name))) return translation;
    return lost.reduce((result, name, index) => swap(result, free[index], name), second);
  }

  const NAMELIKE = new Set([...names.sure, ...names.first]);
  const knowsName = (word) => NAMELIKE.has(word);

  const api = { knowsName, topics, clarify, linesFor, correct, answer, inclusive, things, findNames, isName, familiarNames, keepNames };
  globalThis.NDS_CONTEXT = api;
  if (inNode) module.exports = api;
})();
