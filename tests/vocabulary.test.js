// Tes penyimpanan kata dengan chrome.storage tiruan. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const vocabulary = require("../vocabulary.js");

function fakeStorage(start = {}) {
  const wait = () => new Promise((resolve) => setTimeout(resolve, 2));
  const stored = structuredClone(start);
  globalThis.chrome = {
    storage: {
      local: {
        async get(key) {
          await wait();
          return structuredClone({ [key]: stored[key] });
        },
        async set(values) {
          await wait();
          Object.assign(stored, structuredClone(values));
        },
      },
    },
  };
}
const item = (word, sentence = `${word}.`) => ({ word, meaning: `arti ${word}`, sentence, translation: "" });
const savedWords = async () => (await vocabulary.load()).map(({ word }) => word);

test("kata yang sama dari kalimat yang sama hanya disimpan sekali", async () => {
  fakeStorage();
  assert.equal(await vocabulary.add(item("leave", "She left.")), true);
  assert.equal(await vocabulary.add(item("leave", "She left.")), false);
  assert.equal(await vocabulary.add(item("leave", "Don't leave.")), true);
  assert.deepEqual(await savedWords(), ["leave", "leave"]);
});

test("beberapa perubahan sekaligus tidak saling menimpa", async () => {
  fakeStorage();
  await Promise.all(["a", "b", "c"].map((word) => vocabulary.add(item(word))));
  assert.deepEqual(await savedWords(), ["a", "b", "c"]);
  await Promise.all([vocabulary.remove([item("a")]), vocabulary.remove([item("c")])]);
  assert.deepEqual(await savedWords(), ["b"]);
});

test("kata yang dihapus bisa dikembalikan ke urutan semula, tanpa ganda", async () => {
  const list = ["a", "b", "c"].map((word, i) => ({ ...item(word), savedAt: `2026-12-2${i}T00:00:00.000Z` }));
  fakeStorage({ [vocabulary.KEY]: list });
  await vocabulary.remove([list[1]]);
  assert.deepEqual(await savedWords(), ["a", "c"]);
  await vocabulary.restore([list[1]]);
  await vocabulary.restore([list[1]]);
  assert.deepEqual(await savedWords(), ["a", "b", "c"]);
});

test("pencarian melihat kata, arti, kalimat, dan terjemahan", () => {
  const list = [
    { word: "leave", meaning: "pergi", sentence: "She left him.", translation: "Dia meninggalkannya." },
    { word: "fine", meaning: "denda", sentence: "Pay the fine." }, // terjemahan boleh tidak ada
  ];
  const find = (query) => vocabulary.search(list, query).map(({ word }) => word);
  assert.deepEqual(find("LEAVE"), ["leave"]);
  assert.deepEqual(find("denda"), ["fine"]);
  assert.deepEqual(find("meninggal"), ["leave"]);
  assert.deepEqual(find(""), ["leave", "fine"]);
  assert.deepEqual(find("tidak ada"), []);
});

test("hasil latihan dicatat, kecuali katanya sudah dihapus", async () => {
  fakeStorage({ [vocabulary.KEY]: [item("a"), item("b")] });
  assert.equal(await vocabulary.update(item("a"), { step: 1, due: "2026-12-29" }), true);
  assert.equal(await vocabulary.update(item("hilang"), { step: 1 }), false);
  assert.deepEqual((await vocabulary.load()).map(({ step }) => step), [1, undefined]);
});

// ---------- CSV ----------

const practiced = {
  word: "give up",
  meaning: "menyerah; berhenti dari",
  sentence: 'He said, "Never give up," twice.',
  translation: "Dia berkata, \"Jangan menyerah,\" dua kali.",
  savedAt: "2026-12-26T01:00:00.000Z",
  step: 2,
  due: "2027-01-02",
};
const fresh = { ...item("leave", "She left."), savedAt: "2026-12-25T01:00:00.000Z" };

test("isi CSV kembali utuh, termasuk kemajuan latihannya", () => {
  assert.deepEqual(vocabulary.fromCsv("\ufeff" + vocabulary.toCsv([fresh, practiced])), [fresh, practiced]);
});

test("CSV yang disimpan ulang oleh Excel tetap terbaca", () => {
  const list = vocabulary.fromCsv(
    "kata;arti;kalimat;terjemahan;waktu simpan;tahap latihan;latihan berikutnya\r\n" +
      'give up;"menyerah; berhenti";Never give up, John.;;2026-12-26T01:00:00.000Z;2;02/01/2027\r\n;;;;;;\r\n'
  );
  assert.equal(list.length, 1);
  assert.equal(list[0].meaning, "menyerah; berhenti");
  assert.equal(list[0].sentence, "Never give up, John.");
  assert.equal(list[0].step, 2);
  assert.equal("due" in list[0], false); // tanggalnya tidak jelas, jadi dianggap siap dilatih
});

test("CSV dari versi lama, tanpa kolom latihan, tetap terbaca", () => {
  const [found] = vocabulary.fromCsv('"kata","arti","kalimat","terjemahan","waktu simpan"\r\n"leave","pergi","She left.","","rusak"\r\n');
  assert.equal(found.word, "leave");
  assert.equal("step" in found, false);
  assert.ok(!Number.isNaN(Date.parse(found.savedAt)));
});

test("file lain ditolak", () => {
  for (const text of ["", "halo", "nama,umur\nAni,20", "\u0000\u0001PK"]) {
    assert.throws(() => vocabulary.fromCsv(text), /not-a-list/);
  }
});

test("impor menambah yang belum ada dan tidak mengubah yang sudah ada", async () => {
  const old = { ...item("wait", "- Wait!"), savedAt: "2026-12-24T01:00:00.000Z" };
  fakeStorage({ [vocabulary.KEY]: [old, { ...practiced, step: 4, due: "2027-02-01" }] });
  // Garis pembicara di awal kalimat hilang di CSV, tetapi tetap dikenali sebagai kata yang sama.
  const file = vocabulary.fromCsv(vocabulary.toCsv([{ ...old, step: 1, due: "2026-12-29" }, practiced, fresh]));
  assert.deepEqual(await vocabulary.merge(file), { added: 1, known: 2 });
  assert.deepEqual(await vocabulary.load(), [
    { ...old, step: 1, due: "2026-12-29" },
    fresh,
    { ...practiced, step: 4, due: "2027-02-01" },
  ]);
  assert.deepEqual(await vocabulary.merge(file), { added: 0, known: 3 });
});

test("simpanan dikelompokkan menurut kata, tanpa membedakan huruf besar", () => {
  const groups = vocabulary.groupByWord([item("Leave", "Leave!"), item("leave", "She left."), item("give up")]);
  assert.equal(groups.get("leave").length, 2);
  assert.equal(groups.get("give up").length, 1);
});
