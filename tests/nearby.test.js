// Tes pembacaan kalimat sebelumnya, dengan mesin tiruan. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const nearby = require("../nearby.js");
const wording = require("../wording.js");

// Mesin tiruan: jawabannya sudah ditulis. Yang tidak ada di daftar dijawab null.
function engine(answers) {
  const asked = [];
  const ask = async (text) => {
    asked.push(text);
    return answers[text] || null;
  };
  return { ask, asked };
}
const plates = {
  "The plates are fake.": "Piringnya palsu.",
  "We found the car - the plates are fake.": "Kami menemukan mobilnya - pelatnya palsu.",
  "We found the car, the plates are fake.": "Kami menemukan mobilnya, pelatnya palsu.",
  "We found the car / the plates are fake.": "Kami menemukan mobilnya / pelatnya palsu.",
};
const translate = (text, answers, options) => {
  const { ask, asked } = engine(answers);
  return nearby.translate(text, { ask, local: ask, ...options }).then((result) => ({ result, asked }));
};

test("arti mengikuti kalimat sebelumnya bila semua cara menyambung sepakat", async () => {
  assert.equal((await translate("The plates are fake.", plates, { before: ["We found the car."] })).result, "pelatnya palsu.");
  const split = { ...plates, "We found the car, the plates are fake.": "Kami menemukan mobilnya, lempengannya palsu." };
  assert.equal((await translate("The plates are fake.", split, { before: ["We found the car."] })).result, "Piringnya palsu.");
});

test("berhenti mencoba begitu hasilnya sama dengan hasil sendirian", async () => {
  const same = { "He left.": "Dia pergi.", "I saw the car - he left.": "Aku melihat mobilnya - dia pergi." };
  const { result, asked } = await translate("He left.", same, { before: ["I saw the car."] });
  assert.equal(result, "Dia pergi.");
  assert.deepEqual(asked, ["He left.", "I saw the car - he left."]);
});

test("tanpa mesin lokal atau bila waktunya habis, dipakai hasil sendirian", async () => {
  const { ask, asked } = engine(plates);
  assert.equal(await nearby.translate("The plates are fake.", { ask, local: null, before: ["We found the car."] }), "Piringnya palsu.");
  assert.deepEqual(asked, ["The plates are fake."]);
  let time = 0;
  const slow = { before: ["We found the car."], now: () => (time += 1000) };
  assert.equal((await translate("The plates are fake.", plates, slow)).result, "Piringnya palsu.");
});

test("potongan kalimat disambung dengan baris sebelumnya", async () => {
  const letters = {
    "including the one from your mother.": "Termasuk salah satu dari ibumu.",
    "I've read every letter, / including the one from your mother.": "Aku sudah membaca setiap surat, / termasuk surat dari ibumu.",
  };
  const { result } = await translate("including the one from your mother.", letters, { unfinished: "I've read every letter," });
  assert.equal(result, "termasuk surat dari ibumu.");
});

test("hasil sambungan yang rusak tidak dipakai", async () => {
  const cases = [
    ["Seal the hatch.", "Segel palka.", "seal palka."], // kata Inggris tertinggal
    ["Tie the rope.", "Ikat talinya.", "menyimpul talinya."], // bukan lagi perintah
    ["Don't handle it.", "Jangan menanganinya.", "tidak menyentuhnya."], // bukan lagi larangan
    ["You said a minute.", "Kamu bilang satu menit.", "kamu bilang beberapa menit."], // jumlahnya berubah
    ["It's Cutter's bench.", "Itu bangku Cutter.", "itu bangku pemotong."], // namanya ikut diterjemahkan
    ["The ceremony's at four.", "Upacaranya jam empat.", "upacaranya di empat."], // jamnya hilang
    ["Tie yourself on.", "Ikat dirimu.", "ikat sendiri."], // dirinya hilang
    ["Keep him talking.", "Biarkan dia berbicara.", "terus dia berbicara."],
    ["Get back in, eh?", "Masuk lagi, ya?", "masuk kembali, eh?"], // dua huruf pun tertinggal
  ];
  for (const [sentence, alone, bad] of cases) {
    const inside = nearby.lowerFirst(sentence);
    const answers = { [sentence]: alone, [`We are ready now - ${inside}`]: `Kami siap - ${bad}`, [`We are ready now, ${inside}`]: `Kami siap, ${bad}`, [`We are ready now / ${inside}`]: `Kami siap / ${bad}` };
    assert.equal((await translate(sentence, answers, { before: ["We are ready now."] })).result, alone, sentence);
  }
});

test("huruf pertama dikecilkan, kecuali nama dan kata I", () => {
  assert.equal(nearby.lowerFirst("The plates are fake."), "the plates are fake.");
  assert.equal(nearby.lowerFirst("I'm here."), "I'm here.");
  assert.equal(nearby.lowerFirst("Danny had them."), "Danny had them.");
  assert.equal(nearby.lowerFirst("Sully is late."), "Sully is late.");
});

test("arti yang sama dikenali walaupun imbuhannya berbeda", () => {
  assert.equal(nearby.meaning("Tembak bola itu."), nearby.meaning("menembak bola."));
  assert.notEqual(nearby.meaning("Piringnya palsu."), nearby.meaning("Pelatnya palsu."));
});

test("satu baris penuh: keterangan suara dan ucapan yang dikenal tidak ikut disambung", async () => {
  const { ask, asked } = engine({
    "He's by the bank.": "Dia dari bank.",
    "We checked the river - he's by the bank.": "Kami memeriksa sungai - dia di tepi sungai.",
    "We checked the river, he's by the bank.": "Kami memeriksa sungai, dia di tepi sungai.",
  });
  assert.equal(await wording.translate("Yes. He's by the bank.", ask, ["We checked the river.", "[door creaks]"], ask), "Ya. Dia di tepi sungai.");
  assert.ok(asked.every((text) => !/creaks|\byes\b/i.test(text)), asked.join("\n"));
});

test("keterangan suara yang tidak ada di daftar diterjemahkan sendirian", async () => {
  const { ask, asked } = engine({ "[wobbly thing hums]": "[benda goyah berdengung]" });
  assert.equal(await wording.translate("[wobbly thing hums]", ask, ["We checked the river."], ask), "[benda goyah berdengung]");
  assert.deepEqual(asked, ["[wobbly thing hums]"]);
});

test("ungkapan umum ditulis ulang sebelum diterjemahkan", async () => {
  const sent = async (text) => {
    const { ask, asked } = engine({});
    await wording.translate(text, ask);
    return asked[0];
  };
  assert.equal(await sent("Twelve thousand, give or take."), "Twelve thousand, approximately.");
  assert.equal(await sent("The horses are sorted, love."), "The horses are already taken care of, love.");
  assert.equal(await sent("The files are sorted by date."), "The files are sorted by date.");
  assert.equal(await sent("Put her on or you get nothing."), "Let me talk to her on the phone or you get nothing.");
  assert.equal(await sent("Put her on the list."), "Put her on the list.");
  assert.equal(await sent("He passed last night."), "He died last night.");
  assert.equal(await sent("He passed the test."), "He passed the test.");
});
