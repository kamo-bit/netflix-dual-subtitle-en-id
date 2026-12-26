// Tes jadwal latihan dan pengosongan kata. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const review = require("../review.js");

const today = new Date(2026, 11, 26, 23, 59); // hampir tengah malam
const hidden = (word, sentence, translation = "") => {
  const pieces = review.hideWord({ word, sentence, translation });
  if (pieces) assert.equal(pieces.map(({ text }) => text).join(""), sentence); // tidak ada huruf yang hilang
  return pieces && pieces.filter((piece) => piece.hidden).map(({ text }) => text);
};

test("jarak latihan makin panjang selama ingat, dan kembali ke besok saat lupa", () => {
  let item = {};
  const days = [];
  for (let i = 0; i < 7; i++) {
    const result = review.next(item, true, today);
    days.push(result.days);
    item = { ...item, ...result.record };
  }
  assert.deepEqual(days, [3, 7, 14, 30, 60, 60, 60]);
  assert.deepEqual(review.next(item, false, today), { days: 1, record: { step: 0, due: "2026-12-27" } });
});

test("tanggal berikutnya benar saat bulan dan tahun berganti", () => {
  assert.equal(review.next({ step: 1 }, true, today).record.due, "2027-01-02");
});

test("yang siap: jadwal terlama dulu, lalu yang belum pernah dilatih", () => {
  const items = [
    { word: "baru" },
    { word: "besok", due: "2026-12-27" },
    { word: "hari ini", due: "2026-12-26" },
    { word: "terlambat", due: "2026-12-20" },
  ];
  assert.deepEqual(review.ready(items, today).map(({ word }) => word), ["terlambat", "hari ini", "baru"]);
  assert.deepEqual(review.upcoming([...items, { due: "2026-12-27" }, { due: "2027-01-02" }], today), { due: "2026-12-27", count: 2 });
  assert.equal(review.upcoming([{ word: "baru" }], today), null);
});

test("kata dikosongkan walau bentuknya berubah", () => {
  assert.deepEqual(hidden("leave", "She left him."), ["left"]);
  assert.deepEqual(hidden("child", "The children are asleep."), ["children"]);
  assert.deepEqual(hidden("Boston", "I live in Boston."), ["Boston"]);
});

test("ungkapan dikosongkan per kata, juga bila terpisah", () => {
  assert.deepEqual(hidden("give up", "She gave it up."), ["gave", "up"]);
  assert.deepEqual(hidden("give up", "Never give up!"), ["give", "up"]);
});

test("semua kemunculan katanya ikut dikosongkan", () => {
  assert.deepEqual(hidden("wait", "Wait, wait! I waited."), ["Wait", "wait", "waited"]);
});

test("kata lain yang mirip tidak ikut dikosongkan", () => {
  assert.deepEqual(hidden("up", "She gave up. Look up."), ["up", "up"]);
  assert.deepEqual(hidden("car", "She cares about the car."), ["car"]);
});

test("null bila katanya tidak ada di kalimat", () => {
  assert.equal(hidden("leave", "Hello there."), null);
  assert.equal(hidden("leave", ""), null);
});
