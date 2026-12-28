// Tes pengaturan, CSV, dan jawaban MyMemory. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const settings = require("../settings.js");
const vocabulary = require("../vocabulary.js");
const { limitBytes, readAnswer, buildUrl, translateOnline } = require("../background.js");

test("pengaturan rusak diganti nilai bawaan", () => {
  assert.deepEqual(settings.clean({}), settings.DEFAULTS);
  assert.deepEqual(settings.clean({ enabled: "ya", position: "kiri", fontSize: NaN }), settings.DEFAULTS);
  assert.equal(settings.clean({ fontSize: 99 }).fontSize, 44);
  assert.equal(settings.clean({ fontSize: 1 }).fontSize, 18);
  assert.equal(settings.clean({ enabled: false }).enabled, false);
});

test("tidak ada teks yang dikirim ke MyMemory sebelum pengguna setuju", async (t) => {
  let stored = {};
  const sent = [];
  globalThis.chrome = {
    storage: { sync: { get: async (defaults) => ({ ...defaults, ...stored }) }, local: { get: async () => ({}) } },
  };
  t.mock.method(globalThis, "fetch", async (url) => {
    sent.push(url);
    return { status: 200, json: async () => ({ responseData: { translatedText: "Hai" }, responseStatus: 200 }) };
  });
  t.after(() => delete globalThis.chrome);

  assert.equal((await translateOnline("Hi")).ok, false); // baru dipasang
  stored = { onlineFallback: false, onlineAsked: true };
  assert.equal((await translateOnline("Hi")).ok, false); // menolak
  assert.equal(sent.length, 0);
  stored = { onlineFallback: true, onlineAsked: true };
  assert.deepEqual(await translateOnline("Hi"), { ok: true, text: "Hai" });
  assert.equal(sent.length, 1);
});

test("CSV aman untuk koma, tanda kutip, baris baru, dan rumus Excel", () => {
  const csv = vocabulary.toCsv([
    { word: "give up", meaning: "menyerah; berhenti", sentence: 'She said, "No."', translation: "Dia bilang, \"Tidak.\"", savedAt: "2026-12-25" },
    { word: "hi", meaning: "hai", sentence: "- Hi. - Hello.", translation: "=1+1" },
  ]);
  const rows = csv.trimEnd().split("\r\n");
  assert.equal(rows[0], '"kata","arti","kalimat","terjemahan","waktu simpan","tahap latihan","latihan berikutnya"');
  assert.equal(rows[1], '"give up","menyerah; berhenti","She said, ""No.""","Dia bilang, ""Tidak.""","2026-12-25","",""');
  assert.equal(rows[2], '"hi","hai","Hi. - Hello.","1+1","","",""');
});

test("teks dipotong menurut byte, di batas kata", () => {
  assert.equal(limitBytes("halo dunia", 100), "halo dunia");
  assert.equal(limitBytes("satu dua tiga", 9), "satu dua");
  assert.ok(Buffer.byteLength(limitBytes("é".repeat(400))) <= 500);
});

test("alamat MyMemory: email hanya ikut bila benar", () => {
  const url = new URL(buildUrl("Hi & bye?", "salah"));
  assert.equal(url.searchParams.get("q"), "Hi & bye?");
  assert.equal(url.searchParams.get("langpair"), "en|id");
  assert.equal(url.searchParams.has("de"), false);
  assert.equal(new URL(buildUrl("Hi", "a@contoh.com")).searchParams.get("de"), "a@contoh.com");
});

test("pesan error MyMemory tidak dianggap terjemahan", () => {
  const body = (translatedText, extra) => ({ responseData: { translatedText }, responseStatus: 200, ...extra });
  assert.deepEqual(readAnswer(200, body("Apa kabar? Aku &#39;baik&#39;")), { ok: true, text: "Apa kabar? Aku 'baik'" });
  const warning = "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.";
  assert.equal(readAnswer(200, body(warning)).reason, "quota");
  assert.equal(readAnswer(200, body("Halo", { quotaFinished: true })).reason, "quota");
  assert.equal(readAnswer(429, null).reason, "quota");
  assert.equal(readAnswer(200, body("INVALID EMAIL PROVIDED")).ok, false);
  assert.equal(readAnswer(200, body("QUERY LENGTH LIMIT EXCEEDED", { responseStatus: "403" })).ok, false);
  assert.equal(readAnswer(500, null).reason, "network");
});
