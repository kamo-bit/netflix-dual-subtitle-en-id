// Tes pemilihan suara dan pembersihan teks. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const { chooseVoice, cleanText } = require("../speech.js");

const voice = (name, lang, localService = true) => ({ name, lang, localService });

test("hanya suara Inggris yang ada di komputer yang dipakai", () => {
  const google = voice("Google US English", "en-US", false);
  const british = voice("Hazel", "en-GB");
  const american = voice("Zira", "en-US");
  const indonesian = voice("Andika", "id-ID");
  assert.equal(chooseVoice([google, indonesian]), null);
  assert.equal(chooseVoice([]), null);
  assert.equal(chooseVoice([google, british]), british);
  assert.equal(chooseVoice([google, british, american]), american);
  assert.equal(chooseVoice([voice("Samantha", "en_US")]).name, "Samantha");
});

test("yang bukan ucapan tidak dibacakan", () => {
  assert.equal(cleanText("- Where is he?\n- Gone."), "Where is he? Gone.");
  assert.equal(cleanText("[door opens] Come in."), "Come in.");
  assert.equal(cleanText("♪ Happy birthday to you ♪"), "Happy birthday to you");
  assert.equal(cleanText("It's a well-known\nplace."), "It's a well-known place.");
});
