// Membuat mesin terjemahan melihat kalimat sebelumnya.
//
// Mesin Chrome menerjemahkan tiap kalimat sendiri-sendiri: apa pun yang dipisah
// titik tidak saling melihat. Tetapi bila dua kalimat disambung dengan koma atau
// tanda hubung, mesin membacanya sebagai satu kalimat dan memakai artinya:
//
//   "He's by the bank."                               -> "Dia dari bank."
//   "Did you check the river - he's by the bank."     -> "... - dia di tepi sungai."
//
// Jadi setiap kalimat diterjemahkan beberapa kali: sendirian, disambung dengan
// kalimat-kalimat sebelumnya, dan disambung dengan kalimat netral. Arti yang berbeda
// dipakai hanya bila semua cara menyambung sepakat. Bila ada beberapa, urutannya:
//
//   1. Arti yang muncul bersama kalimat sebelumnya tetapi tidak dengan kalimat
//      netral. Berarti kejadiannya yang mengubah artinya.
//   2. Arti yang juga muncul dengan kalimat netral. Berarti mesin memang keliru
//      bila kalimatnya terlalu pendek: "There we go." -> "Di sana kita pergi."
//
// Semua percobaan ini hanya memakai mesin di komputer ini, tidak pernah yang online.
// Berkas ini tidak menyentuh halaman.

(function () {
  const inNode = typeof module !== "undefined";
  const { WORDS } = inNode ? require("./words.js") : globalThis.NDS_WORDS;
  const { knowsName } = inNode ? require("./context.js") : globalThis.NDS_CONTEXT;

  const words = (text) => new Set(text.split(/\s+/).filter(Boolean));

  // Cara menyambung, dan cara menemukan kembali batasnya di hasil terjemahan.
  const JOINS = [
    { mark: " - ", split: /\s[-–—]\s/ },
    { mark: ", ", split: /,\s/, isComma: true },
    { mark: " / ", split: /\s\/\s/ },
  ];
  const NEUTRAL = "He told me about it yesterday";
  const LOOK_BACK = 4; // kalimat
  const LONGEST = 90; // huruf
  const TIME_LIMIT = 350; // ms, supaya terjemahan tidak terlambat di komputer lambat

  // ---------- Menyambung dan memotong ----------

  const COMMON = new Set(WORDS.split("\n").map((row) => row.split(" =")[0].trim().toLowerCase()));
  // Kata biasa ditulis kecil di tengah kalimat. Yang tidak dikenal mungkin nama, jadi dibiarkan.
  function lowerFirst(text) {
    const [first] = text.match(/\p{L}[\p{L}'’]*/u) || [""];
    const isCommon = COMMON.has(first.toLowerCase().replace(/’/g, "'")) && !knowsName(first);
    if (!isCommon || /^I(?:['’]|$)/.test(first)) return text;
    return text.replace(/\p{L}/u, (letter) => letter.toLowerCase());
  }

  const withoutEnd = (text) => text.replace(/["“”]/g, "").replace(/[\s.!?…,]+$/, "");
  const commas = (text) => (text.match(/,(?=\s)/g) || []).length;

  // Bagian sesudah batas, atau null bila batasnya tidak jelas.
  function afterMark(translation, before, sentence, join) {
    if (!translation) return null;
    const parts = translation.split(join.split);
    if (!join.isComma) return parts.length === 2 ? parts[1] : null;
    const skipped = commas(before) + 1;
    return parts.length === skipped + 1 + commas(sentence) ? parts.slice(skipped).join(", ") : null;
  }

  async function joined(before, sentence, join, ask) {
    if (!join.isComma && (join.split.test(before) || join.split.test(sentence))) return null;
    return afterMark(await ask(before + join.mark + lowerFirst(sentence)), before, sentence, join);
  }

  // ---------- Membandingkan arti ----------

  const EMPTY = words(
    "itu ini adalah yang akan sudah telah aku kamu saya anda dia mereka kami kita apakah ada di ke dari pada untuk dan lalu kemudian tapi " +
      "tetapi sangat begitu benar-benar hanya cuma jika kalau bahwa agar supaya dengan dalam sebuah seorang satu bisa dapat bagi oleh saja"
  );
  // Kata dasar kira-kira. Huruf depan p, t, s, k ikut dibuang karena luluh sesudah
  // "me-": "tembak" dan "menembak" sama-sama menjadi "embak".
  const root = (word) =>
    word
      .replace(/(?:nya|ku|mu|lah|kah)$/, "")
      .replace(/^(?:me(?:ng|ny|m|n)?|di|ber|ter)(?=\p{L}{4})/u, "")
      .replace(/^[ptsk](?=[aiueo]\p{L}{2})/u, "")
      .replace(/(?<=\p{L}{4})kan$/u, "");
  const contentWords = (text) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\d\s-]/gu, " ")
      .split(/\s+/)
      .filter((word) => word && !EMPTY.has(word))
      .map(root)
      .filter((word) => word && !EMPTY.has(word));
  // Dua terjemahan dianggap sama artinya bila kata isinya sama, tanpa imbuhan:
  // "Aku mendapat pekerjaan." dan "aku mendapatkan pekerjaan itu."
  const meaning = (text) => contentWords(text).sort().join(" ");

  const STARTS_ME = /^[^\p{L}]*(?:(?:dan|lalu|kemudian|maka|jadi|tapi) )?me\p{L}{4}/iu; // "Meniup semua tangki"

  // Yang ada di terjemahan sendirian dan tidak boleh hilang: larangan, jam, diri,
  // "tolong", dan "sampai" ("he's got till six").
  const MUST_KEEP = [/\bjangan\b/i, /\b(?:jam|pukul)\b/i, /\bdiri(?:ku|mu|nya)?\b/i, /\btolong\b/i, /\b(?:sampai|hingga)\b/i];
  const isLost = (pattern, text, alone) => pattern.test(alone) && !pattern.test(text);

  // Nama yang dibiarkan mesin: "It's Cutter's bench." -> "Itu bangku Cutter."
  const namesKept = (alone, spoken) => (alone.match(/(?<=[\p{L},] )\p{Lu}\p{L}+/gu) || []).filter((name) => spoken.has(name.toLowerCase()));

  // Hasil yang rusak: ada kata Inggris yang tertinggal, Huruf Besar Di Mana-mana,
  // nama yang ikut diterjemahkan, kalimat perintah yang berubah menjadi "me-",
  // jumlah yang berubah ("a minute" menjadi "beberapa menit"), atau "Terus dia bicara".
  function isBroken(text, alone, sentence) {
    const spoken = words(sentence.toLowerCase().replace(/['’]s\b/g, "").replace(/[^\p{L}\s'-]/gu, " "));
    const left = (value) => value.toLowerCase().match(/\p{L}{2,}/gu)?.filter((word) => spoken.has(word)).length || 0;
    const capitals = (value) => (value.match(/(?<=\p{L} )\p{Lu}\p{Ll}/gu) || []).length;
    const lostCommand = STARTS_ME.test(text) && !STARTS_ME.test(alone) && !/^\P{L}*\p{L}+ing\b/u.test(sentence);
    const lostName = namesKept(alone, spoken).some((name) => !text.includes(name));
    const added = isLost(/\bbeberapa\b/i, alone, text) || /^\P{L}*terus (?:aku|dia|mereka|kami|kita)\b/iu.test(text);
    const lost = lostCommand || lostName || MUST_KEEP.some((pattern) => isLost(pattern, text, alone));
    return !text.trim() || lost || added || left(text) > left(alone) || capitals(text) > Math.max(capitals(alone), capitals(sentence));
  }

  // "They're all long." -> "Semuanya panjang." Artinya sama, tetapi "mereka" hilang
  // karena mesin tahu yang dibicarakan benda. Begitu juga "kami" dan "kita".
  const people = (text) => (text.toLowerCase().match(/\b(?:mereka|kami|kita)\b/g) || []).join(" ");

  // ---------- Memilih ----------

  // sentence   : kalimat yang diterjemahkan
  // ask(teks)  : mesin untuk kalimat itu sendiri (boleh online)
  // local(teks): mesin di komputer ini, untuk percobaan sambungan
  // before     : kalimat-kalimat sebelumnya, yang terbaru di belakang
  // unfinished : potongan kalimat di baris sebelumnya yang disambung kalimat ini
  // tidy(teks) : menyamakan sapaan, supaya "Anda" dan "kamu" tidak dianggap berbeda
  async function translate(sentence, { ask, local, before = [], unfinished = "", tidy = (text) => text, now = Date.now, limit = TIME_LIMIT }) {
    const alone = await ask(sentence);
    if (!alone || !local || /(?:\.{3}|…)\s/.test(sentence)) return alone; // "I just... I mean it."
    const started = now();
    const inTime = () => now() - started < limit;

    // "I've read every letter" / "including the one from your mother."
    if (unfinished) {
      const [slash] = JOINS.filter(({ mark }) => mark === " / ");
      const rest = await joined(unfinished.replace(/["“”]/g, "").trim(), sentence, slash, local);
      const isWhole = rest && contentWords(rest).length >= contentWords(alone).length * 0.75; // ada yang pindah ke baris sebelumnya
      if (isWhole && !isBroken(rest, alone, sentence)) return rest;
    }

    const aloneKey = meaning(tidy(alone));
    const sameAsAlone = (text) => meaning(tidy(text)) === aloneKey;

    // Menyambung dengan satu kalimat lain, memakai semua cara. Hasilnya dipakai hanya
    // bila semua cara sepakat, jadi berhenti begitu ada yang sama dengan hasil sendirian.
    async function tryWith(other) {
      const texts = [];
      for (const join of JOINS) {
        if (!inTime()) return null;
        const text = await joined(other, sentence, join, local);
        if (!text || isBroken(text, alone, sentence)) continue;
        if (sameAsAlone(text) && people(text) === people(alone)) return null;
        texts.push(text);
      }
      const isAgreed = texts.length >= 2 && texts.every((text) => meaning(tidy(text)) === meaning(tidy(texts[0])));
      return isAgreed ? texts[0] : null;
    }

    const contexts = before
      .map(withoutEnd)
      .filter((text) => text.length <= LONGEST && text.split(/\s+/).length >= 3)
      .slice(-LOOK_BACK)
      .reverse();
    // "Bold." terlalu pendek untuk dipengaruhi kalimat yang jauh.
    if (sentence.trim().split(/\s+/).length <= 2) contexts.splice(1);

    const found = [];
    for (const [index, other] of contexts.entries()) {
      const text = await tryWith(other);
      if (text) found.push({ text, isNearest: index === 0 });
    }
    // Tanpa kalimat sebelumnya, atau bila ada arti lain: bandingkan dengan kalimat netral.
    const usual = contexts.length && !found.length ? null : await tryWith(NEUTRAL);
    const usualKey = usual && meaning(tidy(usual));

    // "Mereka" yang hilang atau "kami" yang menjadi "kita" dipercaya dari kalimat terdekat saja.
    const changed = found.filter(({ text, isNearest }) => !sameAsAlone(text) || isNearest);
    const fromScene = changed.find(({ text }) => !sameAsAlone(text) && meaning(tidy(text)) !== usualKey);
    const best = fromScene || changed.find(({ isNearest }) => isNearest) || (usual && !sameAsAlone(usual) && { text: usual });
    return best ? best.text : alone;
  }

  const api = { translate, joined, meaning, lowerFirst };
  globalThis.NDS_NEARBY = api;
  if (inNode) module.exports = api;
})();
