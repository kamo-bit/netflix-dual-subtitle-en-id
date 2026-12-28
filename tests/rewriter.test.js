// Tes pembaca adegan dengan Gemini Nano tiruan. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRewriter, accept, isWorthAsking, PROMPTS } = require("../rewriter.js");
const { createEngine } = require("../translator.js");

// answer(teks) = jawaban modelnya. calls mencatat apa saja yang diminta.
function fakeModel({ availability = "available", answer = (text) => text.split("LINE: ").at(-1), createError } = {}) {
  const model = { availability, createError, created: 0, destroyed: 0, copies: 0, asked: [], options: null };
  return Object.assign(model, {
    api: {
      availability: async () => model.availability,
      async create(options) {
        model.created++;
        model.options = options;
        if (model.createError) throw model.createError;
        const target = new EventTarget();
        options.monitor(target);
        target.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: 0.5 }));
        return {
          destroy: () => model.destroyed++,
          async clone() {
            model.copies++;
            return {
              destroy: () => model.copies--,
              async prompt(text) {
                model.asked.push(text);
                return answer(text);
              },
            };
          },
        };
      },
    },
  });
}

test("mati sampai dipakai, dan yang ditanyakan adalah baris sebelumnya bersama kalimatnya", async () => {
  const model = fakeModel({ answer: () => "I'm not a snitch." });
  const rewriter = createRewriter({ api: model.api });
  assert.equal(rewriter.getState().model, "off");
  assert.equal(await rewriter.rewrite("I'm not a grass."), null);
  assert.equal(model.created, 0);

  await rewriter.use(true);
  assert.equal(rewriter.getState().model, "ready");
  assert.equal(model.options.initialPrompts, PROMPTS);
  const recent = ["1.", "2.", "3.", "4.", "[door creaks]", "5.", "- Who did it?\n- Tell me.", "", "Who was with you?"];
  assert.equal(await rewriter.rewrite("I'm not a grass.", recent), "I'm not a snitch.");
  assert.deepEqual(model.asked, ["Before:\n2.\n3.\n4.\n5.\n- Who did it? - Tell me.\nWho was with you?\nLINE: I'm not a grass."]);
  assert.equal(model.copies, 0); // salinannya selalu dibuang
});

test("potongan kalimat, keterangan suara, dan ucapan yang sudah dikenal tidak ditanyakan", () => {
  assert.equal(isWorthAsking("I'm not a grass.", ["Who was with you?"]), true);
  assert.equal(isWorthAsking("I'm not a grass.", ["[door creaks]"]), true);
  assert.equal(isWorthAsking("I never told him", []), false);
  assert.equal(isWorthAsking("that he was wrong.", []), false);
  assert.equal(isWorthAsking("That he was wrong.", ["I never told him"]), false);
  assert.equal(isWorthAsking("[door creaks]", []), false);
  assert.equal(isWorthAsking("There we go.", []), false);
});

test("jawaban yang janggal ditolak", () => {
  const cases = [
    ["My voice is shot.", "My voice is hoarse.", "My voice is hoarse."],
    ["Where's my coat?", "Where is my coat?", null], // tidak ada yang berubah
    ["You sure about this?", "Are you sure about this?", null],
    ["He owes me eighty.", "He owes me a lot.", null], // angkanya hilang
    ["You did it?", "You finished it.", null], // bukan lagi pertanyaan
    ["I can't hack it.", "I can handle it.", null], // artinya terbalik
    ["Leave it with Marcus.", "Leave it with him.", null], // namanya hilang
    ["He bolted.", "He ran away because he was afraid of the police and his father.", null], // mengarang
    ["Kill it.", "Stop it.\nThis means the engine.", null],
    ["Kill it.", "", null],
  ];
  for (const [sentence, answer, expected] of cases) assert.equal(accept(sentence, answer, []), expected, `${sentence} -> ${answer}`);
  assert.equal(accept("Bin it.", "LINE: Throw it away.", []), "Throw it away.");
});

test("kalimat yang sudah ada di buku ungkapan tidak ditimpa", () => {
  assert.equal(accept("There we go. Then bin it.", "It is done. Then throw it away.", []), "There we go. Then throw it away.");
  assert.equal(accept("There we go. Then bin it.", "It is done and it should go in the trash.", []), null);
});

test("model belum ada: menunggu klik, mengunduh dengan progres, dan bisa dicoba lagi", async () => {
  const model = fakeModel({ availability: "downloadable", createError: new Error("putus") });
  const seen = [];
  const rewriter = createRewriter({ api: model.api, onChange: () => seen.push(rewriter.getState().model + rewriter.getState().modelProgress) });
  await rewriter.use(true);
  await rewriter.use(true);
  assert.equal(rewriter.getState().model, "needs-click");
  assert.equal(model.created, 0); // tidak pernah mengunduh sendiri

  await rewriter.activate();
  assert.deepEqual(rewriter.getState(), { model: "needs-click", modelProgress: 0, modelFailed: true });
  model.createError = null;
  await rewriter.activate();
  assert.deepEqual(rewriter.getState(), { model: "ready", modelProgress: 0, modelFailed: false });
  assert.ok(seen.includes("downloading0.5"));
});

test("unduhan yang selesai di tempat lain diketahui tanpa klik", async () => {
  const model = fakeModel({ availability: "downloading" });
  let time = 0;
  const rewriter = createRewriter({ api: model.api, now: () => time });
  await rewriter.use(true);
  model.availability = "available";
  await rewriter.use(true);
  assert.equal(rewriter.getState().model, "needs-click");
  time = 31 * 1000;
  await rewriter.use(true);
  assert.equal(rewriter.getState().model, "ready");
});

test("tidak didukung: cukup diberi tahu", async () => {
  for (const api of [null, fakeModel({ availability: "unavailable" }).api, { availability: async () => { throw new Error("x"); } }]) {
    const rewriter = createRewriter({ api });
    await rewriter.use(true);
    assert.equal(rewriter.getState().model, "unavailable");
    assert.equal(await rewriter.rewrite("Bin it."), null);
  }
});

test("terlalu lambat: kalimat aslinya dipakai, dan sesudah tiga kali beristirahat", async () => {
  const model = fakeModel({ answer: () => new Promise(() => {}) });
  let time = 0;
  const rewriter = createRewriter({ api: model.api, limit: 5, now: () => time });
  await rewriter.use(true);
  for (let i = 0; i < 3; i++) assert.equal(await rewriter.rewrite("Then bin it."), null);
  assert.equal(rewriter.getState().model, "paused");
  assert.equal(model.destroyed, 1); // memorinya dilepas
  await rewriter.use(true);
  assert.equal(rewriter.getState().model, "paused");
  time = 5 * 60 * 1000;
  await rewriter.use(true);
  assert.equal(rewriter.getState().model, "ready");
});

test("dimatikan: modelnya dilepas, juga bila sedang dimuat", async () => {
  const model = fakeModel();
  const rewriter = createRewriter({ api: model.api });
  await rewriter.use(true);
  rewriter.stop();
  assert.deepEqual([rewriter.getState().model, model.destroyed], ["off", 1]);
  const loading = rewriter.use(true);
  rewriter.stop();
  await loading;
  assert.equal(rewriter.getState().model, "off");
  assert.equal(model.created, model.destroyed);
});

test("film ditutup sebentar: modelnya tetap dimuat", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const model = fakeModel();
  const rewriter = createRewriter({ api: model.api });
  await rewriter.use(true);
  rewriter.use(false);
  t.mock.timers.tick(59 * 1000);
  rewriter.use(false);
  rewriter.use(true);
  t.mock.timers.tick(59 * 1000);
  assert.equal(rewriter.getState().model, "ready");
  rewriter.use(false);
  t.mock.timers.tick(60 * 1000);
  assert.equal(rewriter.getState().model, "off");
});

test("mesin terjemahan memakai kalimat yang lebih jelas, tetapi tidak pernah mengirimnya online", async () => {
  const clarified = [];
  const clarify = async (sentence, recent) => {
    clarified.push([sentence, recent]);
    return sentence === "Bin it." ? "Throw it away." : null;
  };
  const translator = { availability: async () => "available", create: async () => ({ translate: async (text) => `id:${text}` }) };
  const engine = createEngine({ api: translator, askOnline: async () => assert.fail("online"), clarify });
  await engine.start();
  assert.equal(await engine.translateLine("- It split.\n- Bin it.", ["How's that sauce?"]), "- id:It split.\n- id:Throw it away.");
  assert.deepEqual(clarified, [["It split.", ["How's that sauce?"]], ["Bin it.", ["How's that sauce?", "- It split."]]]);

  const online = createEngine({ api: undefined, askOnline: async (text) => ({ ok: true, text: `online:${text}` }), clarify: async () => assert.fail("model") });
  online.allowOnline(true);
  await online.start();
  assert.equal(await online.translateLine("Bin it."), "online:Bin it.");
});
