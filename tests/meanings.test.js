// Tes kamus arti kata. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const { WORDS } = require("../words.js");
const { findMeaning } = require("../meanings.js");

// Arti untuk satu kata di kalimatnya. Terjemahan kalimat boleh kosong.
const look = (text, word, translation) => findMeaning(text, text.indexOf(word), word, translation);
const meaning = (...args) => look(...args)?.meaning;

test("bentuk setiap baris kamus benar dan tidak ada kata ganda", () => {
  const seen = new Set();
  for (const row of WORDS.trim().split("\n")) {
    const [word, senses, extra] = row.split(" = ");
    assert.ok(word && senses && extra === undefined, row);
    assert.ok(!seen.has(word), `ganda: ${word}`);
    seen.add(word);
    for (const sense of senses.split(";")) {
      assert.match(sense.trim(), /^[nvadpx] [^[\]@/]+( \/ [^[\]@/]+)?( \[!?[a-z' ]+\])?( @[a-z' ]+)?$/, row);
    }
  }
  assert.ok(seen.size >= 1900);
});

test("arti mengikuti terjemahan kalimat", () => {
  assert.equal(meaning("She left him last year.", "left", "Dia meninggalkannya tahun lalu."), "pergi, meninggalkan");
  assert.equal(meaning("Turn left here.", "left", "Belok kiri di sini."), "kiri");
  assert.equal(meaning("Nothing left.", "left", "Tidak ada yang tersisa."), "tersisa, sisa");
  assert.equal(meaning("You'll pay a fine.", "fine", "Anda akan membayar denda."), "denda");
});

test("arti mengikuti kata lain di kalimat, walau terjemahannya harfiah", () => {
  assert.equal(meaning("We have a flat tire.", "flat", "Kami punya ban datar."), "kempis, bocor");
  assert.equal(meaning("The meeting starts at nine sharp.", "sharp", "Mulai pukul sembilan tajam."), "tepat (jam)");
  assert.equal(meaning("We sat by the river bank.", "bank"), "tepi sungai");
});

test("arti mengikuti jenis kata bila belum ada terjemahan", () => {
  assert.equal(meaning("Don't be mean.", "mean"), "jahat, kejam");
  assert.equal(meaning("I love you.", "love"), "mencintai, cinta");
  assert.equal(meaning("This is my love.", "love"), "cinta, kasih sayang");
});

test("bentuk berubah dikembalikan ke kata dasar", () => {
  const base = (text, word) => look(text, word)?.base;
  assert.equal(base("She left him.", "left"), "leave");
  assert.equal(base("He was caring for them.", "caring"), "care"); // bukan "car"
  assert.equal(base("My feet hurt.", "feet"), "foot");
  assert.equal(base("The wolves came.", "wolves"), "wolf");
  assert.equal(base("I'm home.", "I'm"), "I am");
  assert.equal(meaning("This one is bigger.", "bigger"), "lebih besar");
  assert.equal(meaning("The happiest day.", "happiest"), "paling bahagia, senang");
});

test("gagap, 's, dan akhiran lisan", () => {
  assert.equal(look("W-What is it?", "W-What").base, "what");
  assert.equal(look("That is mom's car.", "mom's").base, "mom");
  assert.equal(look("I'm goin' home.", "goin").base, "go");
});

test("kata di luar kamus diserahkan ke mesin terjemahan", () => {
  assert.equal(look("Quinoa is great.", "Quinoa"), null);
  assert.equal(look("A well-known man.", "well-known"), null);
  assert.equal(look("He kept staring.", "staring"), null); // bukan "star"
});

test("arti lain tidak mengulang arti yang dipilih", () => {
  const { meaning: chosen, others } = look("She left him.", "left", "Dia meninggalkannya.");
  assert.ok(others.length >= 2);
  assert.ok(!others.includes(chosen));
});
