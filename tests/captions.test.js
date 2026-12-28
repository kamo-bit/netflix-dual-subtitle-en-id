// Tes keterangan suara dalam kurung. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const { caption, isCaption } = require("../captions.js");
const { translate } = require("../wording.js");

test("keterangan suara diterjemahkan tanpa mesin", () => {
  [
    ["[door creaks]", "[pintu berderit]"],
    ["[rifle cocks]", "[senapan dikokang]"],
    ["[phone buzzes]", "[telepon bergetar]"],
    ["(sighs)", "(menghela napas)"],
    ["[laughs]", "[tertawa]"],
  ].forEach(([text, expected]) => assert.equal(caption(text), expected, text));
});

test("nama pembicara tidak diterjemahkan", () => {
  assert.equal(caption("[Tom]"), "[Tom]");
  assert.equal(caption("[Mrs. Hill]"), "[Bu Hill]");
  assert.equal(caption("[Anna and Tom]"), "[Anna dan Tom]");
});

test("kata yang tidak dikenal diserahkan ke mesin", () => {
  assert.equal(caption("[flibbertigibbet wobbles]"), null);
  assert.equal(caption("Door creaks."), null);
  assert.ok(isCaption("[door creaks]"));
  assert.ok(!isCaption("The door creaks."));
});

test("bunyi yang sama bisa berbeda namanya menurut adegan", () => {
  assert.equal(caption("[horn sounds]"), "[klakson berbunyi]");
  assert.equal(caption("[horn sounds]", ["royal"]), "[terompet berbunyi]");
});

test("keterangan dan ucapan dalam satu baris tidak saling mengganggu", async () => {
  const asked = [];
  const ask = async (text) => {
    asked.push(text);
    return `id:${text}`;
  };
  assert.equal(await translate("[sighs] Come here.", ask), "[menghela napas] Kemarilah.");
  assert.deepEqual(asked, []);
});
