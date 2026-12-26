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

test("simpanan dikelompokkan menurut kata, tanpa membedakan huruf besar", () => {
  const groups = vocabulary.groupByWord([item("Leave", "Leave!"), item("leave", "She left."), item("give up")]);
  assert.equal(groups.get("leave").length, 2);
  assert.equal(groups.get("give up").length, 1);
});
