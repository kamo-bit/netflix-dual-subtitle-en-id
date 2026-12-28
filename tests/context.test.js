// Tes pembacaan konteks. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const context = require("../context.js");
const { translate } = require("../wording.js");
const { TOPICS, LITERAL, SENSES, LINES, AFTER, NAMES } = require("../scenes.js");

// Beberapa baris yang cukup untuk memancing satu adegan.
const start = (topic) => [TOPICS[topic].split("|")[0].trim().split(/\s+/).slice(0, 3).join(" ") + "."];
const clearIn = (topic, text) => context.clarify(text, context.topics([...(topic ? start(topic) : []), text]));

test("data adegan ditulis dengan bentuk yang bisa dipakai", () => {
  [...Object.keys(SENSES), ...Object.keys(LINES)].forEach((topic) => assert.ok(topic === "any" || TOPICS[topic], `adegan tidak dikenal: ${topic}`));
  Object.values(LINES)
    .flatMap(Object.keys)
    .forEach((key) => assert.match(key, /^[a-z0-9][a-z0-9' ,-]*\??$/, key));
  [...LITERAL, ...Object.values(SENSES).flat().map(([pattern]) => pattern)].forEach((pattern) => {
    assert.ok(pattern.flags.includes("g"), `tanpa g: ${pattern}`);
    assert.ok(!pattern.flags.includes("i") || !/(?<!-i:)\\p\{Lu\}/.test(pattern.source), `\\p{Lu} tidak berarti dengan i: ${pattern}`);
  });
  AFTER.forEach(([topic, source, wrong, right]) => {
    assert.ok(topic === null || TOPICS[topic], `adegan tidak dikenal: ${topic}`);
    assert.ok(source instanceof RegExp && !source.global && wrong instanceof RegExp && right !== undefined);
  });
  Object.values(NAMES).forEach((list) => list.trim().split(/\s+/).forEach((name) => assert.match(name, /^\p{Lu}\p{L}+$/u, name)));
});

test("jenis adegan ditebak dari baris-baris sebelumnya", () => {
  assert.equal(context.topics(["The detective found a body.", "Check the car."])[0], "police");
  assert.equal(context.topics(["Doctor, the patient is awake.", "Good."])[0], "medical");
  assert.deepEqual(context.topics(["I couldn't sleep.", "Do you want some tea?"]), []);
  assert.deepEqual(context.topics([]), []);
});

test("adegan yang sudah lama lewat tidak dipakai lagi", () => {
  const quiet = Array(30).fill("I don't know.");
  assert.ok(context.topics(["The detective called."]).includes("police"));
  assert.ok(!context.topics(["The detective called.", ...quiet]).includes("police"));
});

test("kata bermakna ganda mengikuti adegannya", () => {
  [
    ["police", "The plates are fake.", "The license plates are fake."],
    ["court", "They dropped the charges.", "They withdrew the accusations."],
    ["medical", "How's his pressure?", "How's his blood pressure?"],
    ["war", "How many rounds do you have?", "How many bullets do you have?"],
    ["music", "The label wants a single.", "The record company wants a hit song."],
    ["stage", "He got the part.", "He got the role."],
    ["prison", "I'm out in six months.", "I'm free in six months."],
    ["school", "You owe me a paper.", "You owe me an essay."],
    [null, "Is she mad at me?", "Is she angry at me?"],
    [null, "Call him again.", "Phone him again."],
    [null, "Are you seeing him tonight?", "Are you meeting him tonight?"],
    [null, "Watch the baby for me.", "Take care of the baby for me."],
    [null, "What did he text you?", "What did he send you?"],
    [null, "Text me the address.", "Send me the address."],
    [null, "My feet are killing me.", "My feet hurt so much."],
    [null, "I don't feel like talking.", "I don't want to talk."],
    [null, "She turned thirty.", "She turned thirty years old."],
    [null, "He threw up over there, though.", "But he threw up over there."],
    [null, "Says he didn't.", "He says he didn't."],
    [null, "Call the OR.", "Call the operating room."],
    [null, "The door won't open.", "The door can't be opened."],
    ["war", "Where are you hit?", "Where are you wounded?"],
  ].forEach(([topic, text, expected]) => assert.equal(clearIn(topic, text), expected, text));
});

test("kata yang sama tidak diubah di luar adegannya", () => {
  ["The plates are on the table.", "I'm single.", "The party starts at nine.", "I read it in a magazine.", "He plays the piano.", "Take the next exit."].forEach((text) =>
    assert.equal(clearIn(null, text), text)
  );
});

test("pemakaian apa adanya tidak diubah, walaupun di dalam adegannya", () => {
  [
    ["police", "She washed the plates and left."],
    ["police", "I broke a record last year."],
    ["court", "Write a sentence about your day."],
    ["war", "I read it in a magazine."],
    ["music", "Cross the bridge and turn left."],
    ["music", "A single mistake could ruin everything."],
    ["cards", "Raise your hand."],
    ["bank", "I lost my balance and fell."],
    ["bank", "Close the window."],
    ["business", "Let him go!"],
    ["business", "Give me a round of applause."],
    ["wedding", "He's the best man for the job."],
    ["funeral", "The plot of the movie is silly."],
    ["spy", "The tail of the dog is short."],
    ["royal", "Call him in."],
    [null, "I left the text at home."],
    [null, "Text me back."],
    [null, "Watch the boy run."],
  ].forEach(([topic, text]) => assert.equal(clearIn(topic, text), text, topic));
});

test("jawaban pendek mengikuti pertanyaannya", () => {
  [
    ["I did", "Who wrote this?", "aku"],
    ["Gary did", "Who fixed the report?", "Gary"],
    ["Nobody did", "Who fixed the report?", "tidak ada"],
    ["This is", "Which one is broken?", null],
    ["I do", "What do you want?", null],
    ["I didn't", "Who told her?", "bukan aku"],
    ["You did", "Somebody left the door open.", "kamu"],
    ["I have", "Have you eaten yet?", "sudah"],
    ["No, I haven't", "Have you eaten yet?", "belum"],
    ["I have", "Have you ever been to Rome?", "pernah"],
    ["I can't", "Can you swim?", "tidak bisa"],
    ["I won't", "Will you tell him?", "tidak"],
    ["I do", "Do you love her?", "ya"],
    ["I did", "It's raining.", null],
    ["I like it", "Who wrote this?", null],
    ["I did", "", null],
  ].forEach(([reply, question, expected]) => assert.equal(context.answer(reply, question), expected, `${question} ${reply}`));
});

test("jawaban yang menegaskan bukan jawaban ya atau tidak", () => {
  [
    ["She does", "She has a lovely voice.", "memang"],
    ["I do", "I love you.", "sungguh"],
    ["What about them", "Your boots, sir.", "memangnya kenapa"],
    ["There", "Where did you put it?", "di sana"],
    ["What is it", "I brought you something.", "apa itu"],
    ["What is it", "Dad!", null],
    ["Not here", "Is he there?", "tidak ada di sini"],
    ["Mine", "Whose job is that?", "tugasku"],
    ["Mine", "That's a nice coat.", null],
    ["Of course he did", "He drove me there.", "tentu saja"],
    ["Of course not", "Are you angry?", "tentu saja tidak"],
    ["He does", "She has a lovely voice.", "memang"],
    ["He did", "You look tired.", null],
  ].forEach(([reply, before, expected]) => assert.equal(context.answer(reply, before), expected, `${before} ${reply}`));
});

test("mereka menjadi itu bila yang dibicarakan benda", () => {
  const things = (translation, source, ...recent) => context.things(translation, source, recent);
  assert.equal(things("Mereka ada di atas meja.", "They're on the table.", "Where are the keys?"), "Itu ada di atas meja.");
  assert.equal(things("Aku menjual mereka.", "I sold them.", "What happened to the paintings?"), "Aku menjualnya.");
  // Orang tetap "mereka", dan tanpa petunjuk tidak diubah.
  assert.equal(things("Mereka ada di luar.", "They're outside.", "Where are the kids?"), "Mereka ada di luar.");
  assert.equal(things("Mereka ada di luar.", "They're outside."), "Mereka ada di luar.");
  assert.equal(things("Mereka mencari kunci.", "They're looking for the keys.", "Where are the keys?"), "Mereka mencari kunci.");
});

test("kami menjadi kita bila lawan bicaranya ikut termasuk", () => {
  assert.equal(context.inclusive("Kami kehabisan waktu.", "We're running out of time.", []), "Kita kehabisan waktu.");
  [
    ["Kami belum tahu, Bu Novak.", "We don't know yet, Mrs. Novak."],
    ["Kami bisa membantumu.", "We can help you."],
    ["Beri kami waktu.", "Give us a minute."],
    ["Kami mencari anak kami.", "We're looking for our son."],
    ["Kami bertemu di Paris.", "We met in Paris."],
  ].forEach(([translation, source]) => assert.equal(context.inclusive(translation, source, []), translation));
  assert.equal(context.inclusive("Kami butuh hasil tes.", "We need the test results.", ["medical"]), "Kami butuh hasil tes.");
  // Bercerita tentang kelompoknya sendiri belum tentu mengajak lawan bicara.
  assert.equal(context.inclusive("Mereka mengikuti kami.", "They're following us.", []), "Mereka mengikuti kita.");
  [
    ["Mereka tidak membiarkan kami naik pesawat.", "They wouldn't let us on the plane."],
    ["Dia mengirim kami.", "He sent us."],
    ["Kami tidak ingat namanya.", "We can't remember the name."],
    ["Kami membutuhkan petugas medis.", "We need a medic up here!"],
    ["Kami tidak punya banyak, tapi kami bertahan.", "We don't have much, but we get by."],
  ].forEach(([translation, source]) => assert.equal(context.inclusive(translation, source, []), translation));
});

test("nama orang dikenali, kata biasa tidak", () => {
  const found = (text, familiar) => [...context.findNames(text, new Set(familiar))];
  assert.deepEqual(found("Where's Hope?"), ["Hope"]);
  assert.deepEqual(found("Hannah, wait."), ["Hannah"]);
  assert.deepEqual(found("Mr. King is here."), ["King"]);
  assert.deepEqual(found("Hope is all we have."), []);
  assert.deepEqual(found("Hope is late.", ["Hope"]), ["Hope"]);
  assert.deepEqual(found("See you in June."), []);
  assert.deepEqual(found("The Rose is closed."), []);
  assert.deepEqual(found("Don't worry, Doctor. Is it cancer?"), []);
  assert.deepEqual(found("HOPE IS GONE"), []);
  assert.deepEqual(found("Jack the car up."), []);
  assert.deepEqual(found("I'm headed for Red Fork."), ["Red", "Fork"]);
});

test("nama yang ikut diterjemahkan dikembalikan", async () => {
  const asked = [];
  const ask = async (text) => {
    asked.push(text);
    return text.replace("Where's", "Di mana").replace("Hope", "Harapan");
  };
  assert.equal(await context.keepNames("Where's Hope?", ask), "Di mana Hope?");
  assert.deepEqual(asked, ["Where's Hope?", "Where's Kevin?"]);
  // Nama yang sudah benar tidak ditanyakan dua kali.
  asked.length = 0;
  assert.equal(await context.keepNames("Where's Danny?", ask), "Di mana Danny?");
  assert.equal(asked.length, 1);
  assert.equal(await context.keepNames("Where's Hope?", async () => null), null);
});

test("terjemahan memakai baris sebelumnya", async () => {
  const asked = [];
  const ask = async (text) => {
    asked.push(text);
    return `id:${text}`;
  };
  await translate("No plates.", ask);
  await translate("No plates.", ask, ["The detective is here.", "Is that the car?"]);
  assert.deepEqual(asked, ["No plates.", "No license plates."]);
  assert.equal(await translate("I did.", ask, ["Who wrote this?"]), "Aku.");
  assert.equal(await translate("I did.", ask, ["Did you lock the door?"]), "Ya.");
  assert.equal(await translate("I did.", ask, ["- It's late.\n- Who wrote this?"]), "Aku.");
  assert.equal(await translate("Order!", ask, ["Your Honor, the jury is ready."]), "Harap tenang!");
  assert.equal(await translate("Danny!", ask), "Danny!");
});
