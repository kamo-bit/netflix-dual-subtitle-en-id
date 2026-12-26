// Tes mesin phrasal verb dan idiom.
// Cara menjalankan, dari folder netflix-dual-subtitle-en-id:
//   node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const dictionary = require("../dictionary.js");
const { findExpressions } = require("../expressions.js");

const bases = (text) => findExpressions(text).map((item) => item.base);
const meaningOf = (text, base) => findExpressions(text).find((item) => item.base === base)?.meaning;

// ---------- Kalimat wajib dari PRD bagian 10.4 ----------

const REQUIRED = [
  ["She gave up smoking last year.", ["give up"]],
  ["Please turn it off and pick the book up.", ["turn off", "pick up"]],
  ["He turned the lights off.", ["turn off"]],
  ["I ran into an old friend yesterday.", ["run into"]],
  ["We are looking forward to seeing you.", ["look forward to"]],
  ["Do not let me down, hang in there.", ["let down", "hang in there"]],
  ["It is a piece of cake, break a leg!", ["a piece of cake", "break a leg"]],
  ["Things got out of hand quickly.", ["get out of hand"]],
  ["She broke the ice and everyone calmed down.", ["break the ice", "calm down"]],
  ["You are driving me crazy, stop pulling my leg.", ["drive someone crazy", "pull someone's leg"]],
  ["We ran out of money and had to cut down.", ["run out of", "cut down"]],
  ["She is under the weather, so call it a day.", ["under the weather", "call it a day"]],
  ["That does not add up, figure it out.", ["add up", "figure out"]],
  ["I finally wrapped my head around it.", ["wrap your head around"]],
];

for (const [text, expected] of REQUIRED) {
  test(`PRD 10.4: ${text}`, () => assert.deepEqual(bases(text), expected));
}

// ---------- Kalimat biasa tidak boleh dianggap ungkapan ----------

const NOTHING = [
  "I put the book on the table.",
  "He walked down the stairs and out the door.",
  "Turn right on Main Street.",
  "Let's go on a trip together.",
  "He looked into her eyes.",
  "He hit his head on the door.",
  "Put your hands on the wheel.",
  "The nurse pulled my leg straight and I screamed.",
  "The kid threw his ball under the bus.",
  "We looked for an hour and found nothing.",
  "They went by bus because the car was full.",
  "The elevator holds up to ten people.",
  "The soup she made out of turnips was delicious.",
  "He put the book on the table last night.",
  "",
];

for (const text of NOTHING) {
  test(`tanpa ungkapan: "${text}"`, () => assert.deepEqual(bases(text), []));
}

// ---------- Arti mengikuti kalimat ----------

const MEANINGS = [
  ["The plane takes off in twenty minutes.", "take off", "lepas landas"],
  ["Take off your shoes.", "take off", "melepas"],
  ["I'd better take off, my babysitter is waiting.", "take off", "pergi"],
  ["He made up that story about the robbery.", "make up", "mengarang"],
  ["They had a huge fight but made up by morning.", "make up", "berbaikan"],
  ["I'll pick you up at eight.", "pick up", "menjemput"],
  ["Please pick the book up.", "pick up", "mengambil"],
  ["The bomb goes off at midnight.", "go off", "meledak"],
  ["My alarm didn't go off this morning.", "go off", "berbunyi"],
  ["My mom brought me up alone.", "bring up", "membesarkan (anak)"],
  ["He broke down the second I mentioned his daughter.", "break down", "menangis tersedu-sedu"],
  ["My car broke down two miles from the church.", "break down", "mogok"],
  ["Why do you always bring this up?", "bring up", "menyinggung (topik)"],
];

for (const [text, base, meaning] of MEANINGS) {
  test(`arti: ${text}`, () => assert.equal(meaningOf(text, base), meaning));
}

// ---------- Bentuk santai dan tanda baca ----------

test("mengenali bentuk santai dan sisipan", () => {
  assert.deepEqual(bases("Would you shut the hell up?"), ["shut up"]);
  assert.deepEqual(bases("We're just hangin’ out."), ["hang out"]);
  assert.deepEqual(bases("I'm gonna figure it out."), ["figure out"]);
});

test("ungkapan tidak melompati batas kalimat", () => {
  assert.deepEqual(bases("I gave. Up there is the moon."), []);
});

test("posisi hasil sama dengan potongan teks aslinya", () => {
  const text = "Please turn it off, then calm down.";
  const [turnOff, calmDown] = findExpressions(text);
  assert.equal(text.slice(turnOff.start, turnOff.end), "turn it off");
  assert.equal(turnOff.text, "turn it off");
  assert.deepEqual(
    turnOff.ranges.map(({ start, end }) => text.slice(start, end)),
    ["turn", "off"]
  );
  assert.equal(calmDown.text, "calm down");
  assert.equal(turnOff.meaning, "mematikan");
});

// ---------- Kalimat uji dialog ----------

// Kalimat dan jawabannya dibuat terpisah dari mesin ini, lalu dipakai untuk
// menjaga agar perubahan berikutnya tidak merusak yang sudah benar.
test("984 kalimat dialog tetap dikenali dengan benar", () => {
  const wrong = require("./sentences.json").filter(
    ({ text, expected }) => bases(text).join("|") !== expected.join("|")
  );
  assert.deepEqual(wrong.map(({ text }) => text), []);
});

test("arti mengikuti konteks untuk ungkapan tambahan", () => {
  const meaning = (text) => findExpressions(text)[0].meaning;
  assert.equal(meaning("He hung up on me."), "menutup telepon saat bicara dengan");
  assert.equal(meaning("She's so hung up on her ex."), "terlalu memikirkan");
  assert.equal(meaning("The judge threw out his confession."), "menolak (bukti, kasus)");
  assert.equal(meaning("Word got around fast."), "menyebar");
  assert.equal(meaning("That dress set me back two hundred bucks."), "menghabiskan (uang)");
  assert.equal(meaning("Give it up for the band!"), "beri tepuk tangan untuk");
});

test("bentuk singkat dan bentuk panjang sama-sama dikenali", () => {
  assert.deepEqual(bases("That's it!"), bases("That is it!"));
  assert.deepEqual(bases("What's the catch?"), bases("What is the catch?"));
  assert.deepEqual(bases("I'm good at math."), []);
});

// ---------- Isi kamus ----------

test("kamus: minimal 5.000 entri, tanpa entri ganda, semua lengkap", () => {
  const names = dictionary.ENTRIES.map(([base]) => base);
  assert.ok(names.length >= 5000);
  assert.equal(new Set(names).size, names.length);
  for (const [base, type, meaning] of dictionary.ENTRIES) {
    assert.ok(["pv", "idiom"].includes(type), base);
    assert.ok(meaning.split(";").every((item) => item.trim()), base);
  }
});

test("kamus: setiap aturan menunjuk entri dan arti yang ada", () => {
  const meanings = new Map(
    dictionary.ENTRIES.map(([base, , meaning]) => [base, meaning.split(";").map((item) => item.trim())])
  );
  for (const table of ["CONTEXT", "LITERAL", "LITERAL_NEXT", "LITERAL_OBJECT"]) {
    for (const base of Object.keys(dictionary[table])) assert.ok(meanings.has(base), `${table}: ${base}`);
  }
  for (const [base, rules] of Object.entries(dictionary.CONTEXT)) {
    for (const [meaning] of rules) assert.ok(meanings.get(base).includes(meaning), `${base}: ${meaning}`);
  }
});

// ---------- Temuan dari Netflix ----------

test("'up to' tidak dianggap 'something is up'", () => {
  for (const text of ["I know what you are up to.", "I don't know what he's up to.", "See what she was up to."]) {
    assert.equal(meaningOf(text, bases(text)[0]), "apa yang sedang direncanakan", text);
  }
  assert.deepEqual(bases("I know you are up."), []);
  assert.deepEqual(bases("Something is up."), ["something is up"]);
});

test("'take in' di akhir anak kalimat arah bukan 'menampung'", () => {
  assert.deepEqual(bases("When you finally stop fighting\nthe direction life is taking you in…"), []);
  assert.equal(meaningOf("They took him in.", "take in"), "menampung");
});
