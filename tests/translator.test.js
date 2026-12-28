// Tes mesin terjemahan dengan Translator API tiruan. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const { createEngine } = require("../translator.js");

function fakeApi({ availability = "available", translate = async (text) => `id:${text}`, createError } = {}) {
  const calls = { create: 0, translate: [] };
  return {
    calls,
    availability: async () => availability,
    async create({ monitor }) {
      calls.create++;
      if (createError) throw createError;
      const target = new EventTarget();
      monitor(target);
      target.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: 0.5 }));
      return {
        translate(text) {
          calls.translate.push(text);
          return translate(text);
        },
      };
    },
  };
}
const noOnline = async () => assert.fail("jalur online tidak boleh dipakai");

test("memakai jalur utama, satu mesin saja, dan menyimpan hasil", async () => {
  const api = fakeApi();
  const engine = createEngine({ api, askOnline: noOnline });
  engine.allowOnline(true);
  await engine.start();
  assert.equal(engine.getState().status, "ready");
  assert.equal(await engine.translateLine("Hi"), "id:Hi");
  assert.equal(await engine.translateLine("Hi"), "id:Hi");
  assert.equal(await engine.translate("Bye"), "id:Bye");
  assert.deepEqual(api.calls.translate, ["Hi", "Bye"]);
  assert.equal(api.calls.create, 1);
});

test("baris pertama menunggu pemeriksaan, tidak langsung dikirim ke layanan online", async () => {
  const engine = createEngine({ api: fakeApi(), askOnline: noOnline });
  engine.allowOnline(true);
  engine.start(); // sengaja tidak ditunggu
  assert.equal(await engine.translateLine("First"), "id:First");
});

test("dialog cepat: baris yang sudah lewat dibatalkan, yang terbaru tetap jalan", async () => {
  const finish = [];
  const api = fakeApi({ translate: (text) => new Promise((resolve) => finish.push(() => resolve(`id:${text}`))) });
  const engine = createEngine({ api, askOnline: noOnline });
  await engine.start();
  const [a, b, c] = ["a", "b", "c"].map((text) => engine.translateLine(text));
  assert.equal(await b, null);
  finish[0]();
  assert.equal(await a, "id:a");
  await new Promise(setImmediate);
  finish[1]();
  assert.equal(await c, "id:c");
  assert.deepEqual(api.calls.translate, ["a", "c"]);
});

test("paket bahasa belum ada: menunggu klik, lalu mengunduh dengan progres", async () => {
  const api = fakeApi({ availability: "downloadable" });
  const seen = [];
  const engine = createEngine({
    api,
    askOnline: async (text) => ({ ok: true, text: `online:${text}` }),
    onChange: () => seen.push(engine.getState().status + engine.getState().progress),
  });
  engine.allowOnline(true);
  await engine.start();
  assert.equal(engine.getState().status, "needs-click");
  assert.equal(api.calls.create, 0);
  assert.equal(await engine.translateLine("Hi"), "online:Hi"); // cadangan dipakai sementara
  await engine.activate();
  assert.equal(engine.getState().status, "ready");
  assert.ok(seen.includes("downloading0.5"));
  assert.equal(await engine.translateLine("Yes"), "id:Yes");
});

test("unduhan gagal: bisa dicoba lagi", async () => {
  const engine = createEngine({ api: fakeApi({ availability: "downloadable", createError: new Error("x") }), askOnline: noOnline });
  await engine.start();
  await engine.activate();
  assert.equal(engine.getState().status, "needs-click");
  assert.equal(engine.getState().activationFailed, true);
});

test("tanpa Translator API dan tanpa izin online: tidak ada teks yang dikirim", async () => {
  const engine = createEngine({ api: undefined, askOnline: noOnline });
  engine.allowOnline(false);
  await engine.start();
  assert.equal(engine.getState().status, "unavailable");
  assert.equal(await engine.translateLine("Hi"), null);
});

test("jatah online habis: berhenti bertanya dulu, bukan menampilkan pesan error", async () => {
  let asked = 0;
  let time = 0;
  const engine = createEngine({
    api: undefined,
    now: () => time,
    askOnline: async () => (asked++, { ok: false, reason: "quota" }),
  });
  engine.allowOnline(true);
  await engine.start();
  assert.equal(await engine.translateLine("a"), null);
  assert.equal(await engine.translateLine("b"), null);
  assert.equal(asked, 1);
  assert.equal(engine.getState().onlineProblem, "quota");
  time = 61 * 60 * 1000;
  await engine.translateLine("c");
  assert.equal(asked, 2);
});

test("jalur utama rusak di tengah film: pindah ke cadangan tanpa berhenti", async () => {
  const engine = createEngine({
    api: fakeApi({ translate: async () => { throw new Error("hilang"); } }),
    askOnline: async (text) => ({ ok: true, text: `online:${text}` }),
  });
  engine.allowOnline(true);
  await engine.start();
  assert.equal(await engine.translateLine("Hi"), "online:Hi");
});

test("dialog dua orang tetap dua baris dan diterjemahkan satu per satu", async () => {
  const api = fakeApi();
  const engine = createEngine({ api, askOnline: noOnline });
  await engine.start();
  assert.equal(await engine.translateLine("-Need help?\n- No."), "- id:Need help?\n- id:No.");
  assert.deepEqual(api.calls.translate, ["Need help?", "No."]);
  assert.equal(await engine.translateLine("-Need help?\n- No."), "- id:Need help?\n- id:No.");
  assert.equal(api.calls.translate.length, 2);
});

test("polish merapikan baris subtitle, tetapi tidak menyentuh arti kata lepas", async () => {
  const api = fakeApi();
  const polish = async (sentence, ask) => (sentence === "Easy." ? "Tenang." : `(${await ask(sentence)})`);
  const engine = createEngine({ api, askOnline: noOnline, polish });
  await engine.start();
  assert.equal(await engine.translateLine("- Easy.\n- Hi"), "- Tenang.\n- (id:Hi)");
  assert.equal(await engine.translateLine("Hi"), "(id:Hi)");
  assert.equal(await engine.translate("Hi"), "id:Hi");
  assert.deepEqual(api.calls.translate, ["Hi"]);
});

test("baris sebelumnya ikut dikirim, dan baris yang sama dinilai lagi bila konteksnya berbeda", async () => {
  const seen = [];
  const polish = async (sentence, ask, recent) => {
    seen.push([sentence, recent]);
    return ask(sentence);
  };
  const engine = createEngine({ api: fakeApi(), askOnline: noOnline, polish });
  await engine.start();
  await engine.translateLine("No plates.", ["Is that the car?"]);
  await engine.translateLine("No plates.", ["Is that the car?"]); // sudah tersimpan
  await engine.translateLine("No plates.", ["Set the table."]);
  await engine.translateLine("- Who did it?\n- I did.", ["Hello."]);
  assert.deepEqual(seen, [
    ["No plates.", ["Is that the car?"]],
    ["No plates.", ["Set the table."]],
    ["Who did it?", ["Hello."]],
    ["I did.", ["Hello.", "- Who did it?"]],
  ]);
});

test("mesin untuk membaca kalimat sebelumnya tidak pernah online", async () => {
  const given = [];
  const polish = async (sentence, ask, recent, local) => {
    given.push(local && (await local("Before - " + sentence)));
    return ask(sentence);
  };
  const online = [];
  const askOnline = async (text) => {
    online.push(text);
    return { ok: true, text: `online:${text}` };
  };
  const engine = createEngine({ api: fakeApi({ availability: "downloadable" }), askOnline, polish });
  engine.allowOnline(true);
  await engine.start();
  assert.equal(await engine.translateLine("Hi", ["Before"]), "online:Hi");
  assert.deepEqual([given, online], [[null], ["Hi"]]);
  await engine.activate();
  assert.equal(await engine.translateLine("Yes", ["Before"]), "id:Yes");
  assert.deepEqual([given, online], [[null, "id:Before - Yes"], ["Hi"]]);

  // Mesin lokal yang gagal di tengah jalan tidak menggagalkan barisnya.
  const broken = createEngine({ api: fakeApi({ translate: async (text) => { if (text.includes(" - ")) throw new Error("rusak"); return `id:${text}`; } }), askOnline: noOnline, polish });
  await broken.start();
  assert.equal(await broken.translateLine("No"), "id:No");
});
