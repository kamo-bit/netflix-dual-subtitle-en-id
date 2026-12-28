// Tes perapian terjemahan. Jalankan: node --test

const test = require("node:test");
const assert = require("node:assert/strict");
const { known, plain, casual, translate } = require("../wording.js");
const { LINES, VERBS, FIXED } = require("../phrasebook.js");
const { ENTRIES } = require("../dictionary.js");

const check = (convert, pairs) => pairs.forEach(([input, expected]) => assert.equal(convert(input), expected, input));

test("setiap ungkapan di phrasebook ada di kamus, dengan arti yang sama", () => {
  const meanings = new Map(ENTRIES.map(([base, , meaning]) => [base, meaning.split(";").map((item) => item.trim())]));
  const seen = new Set();
  [...VERBS, ...FIXED].forEach(([base, , meaning]) => {
    assert.ok(meanings.has(base), `tidak ada di kamus: ${base}`);
    if (meaning) assert.ok(meanings.get(base).includes(meaning), `arti tidak ada: ${base} = ${meaning}`);
    const key = `${base}|${meaning}`;
    assert.ok(!seen.has(key), `ganda: ${key}`);
    seen.add(key);
  });
});

test("kunci ucapan pendek ditulis dengan bentuk yang bisa dicocokkan", () => {
  Object.keys(LINES).forEach((key) => assert.match(key, /^[a-z][a-z' ,-]*\??$/, key));
});

test("ucapan pendek memakai terjemahan yang sudah ditulis", () => {
  check(known, [
    ["My bad.", "Salahku."],
    ["COME ON!", "Ayo!"],
    ["Oh, come on, man!", "Oh, ayo, bung!"],
    ["Nice try, Tom.", "Usaha bagus, Tom."],
    ["Come on, Mr. Alvarez.", "Ayo, Pak Alvarez."],
    ["Excuse me?", "Maaf, apa?"],
    ["Excuse me.", "Permisi."],
    ["Did he?", "Benarkah?"],
    ["It is.", "Memang."],
    ["I don’t.", "Tidak."],
    ["Duck!", "Menunduk!"],
    ["I like it, Tom.", null],
    ["Saturday, was it?", null],
    ["...", null],
    ["constructor", null],
  ]);
});

test("ungkapan diganti dengan bentuk waktu dan objek yang benar", () => {
  check(plain, [
    ["He ripped you off.", "He cheated you."],
    ["They ripped off my uncle.", "They cheated my uncle."],
    ["He's always sucking up to the boss.", "He's always flattering the boss."],
    ["You been hittin' on my wife?", "You been flirting with my wife?"],
    ["He hit on my wife.", "He flirted with my wife."],
    ["Don't hit on my wife.", "Don't flirt with my wife."],
    ["My aunt set us up, and now we're married.", "My aunt introduced us, and now we're married."],
    ["The old man kicked the bucket last winter.", "The old man died last winter."],
    ["That ring must have cost an arm and a leg.", "That ring must have been very expensive."],
    ["You hit the nail on the head, Detective.", "You are exactly right, Detective."],
    ["I'll level with you.", "I'll be honest with you."],
    ["Let's cut to the chase.", "Let's get straight to the point."],
    ["She's way out of your league.", "She's way too good for you."],
    ["I'm sorry, my hands are tied.", "I'm sorry, there is nothing I can do."],
    ["Opera isn't really my cup of tea.", "Opera isn't really my favorite."],
    ["She threw me under the bus.", "She betrayed me."],
    ["You led that poor boy on all summer.", "You gave that poor boy false hope all summer."],
    ["Your own cousin ratted you out.", "Your own cousin reported you."],
    ["I'm done being pushed around by men like you.", "I'm done being bullied by men like you."],
    ["There are still a few details to iron out.", "There are still a few details to fix."],
    ["He's new, but he spaced out again.", "He's new, but he daydreamed again."],
  ]);
});

test("kalimat tanpa ungkapan, atau yang artinya lain, tidak diubah", () => {
  [
    "She left him last year.",
    "Can you turn it off?",
    "Did it fall on deaf ears?", // "did it be ignored" lebih buruk
    "The plane took off an hour late.",
    "Grandma's coming at six.",
    "Hang out the washing before it rains.",
    "Space out the chairs a bit more.",
    "Lead the horse on to the stables.",
    "Rip off the label before you wrap it.",
    "The goat kicked the bucket of milk over.",
    "We have over sixty guests coming.",
    "Is the shelf level with the window?",
    "We have a new lead on the shooter.",
    "It worked out fine.",
  ].forEach((text) => assert.equal(plain(text), text));
});

test("sapaan menjadi aku/kamu", () => {
  check(casual, [
    ["Saya bertemu mantan Anda di apotek.", "Aku bertemu mantanmu di apotek."],
    ["Apakah Anda ingin makan malam dengan saya?", "Apakah kamu ingin makan malam denganku?"],
    ["Jika Anda tidak pergi, saya akan memanggil polisi.", "Jika kamu tidak pergi, aku akan memanggil polisi."],
    ["Ayah saya bilang Anda bohong.", "Ayahku bilang kamu bohong."],
    ["Anda semua diam.", "Kalian semua diam."],
    ["Dia mencintai Anda.", "Dia mencintaimu."],
    ["Beri saya waktu.", "Beri aku waktu."],
    ["Itu untuk Anda.", "Itu untukmu."],
    ["Apa yang bisa saya lakukan untuk Anda?", "Apa yang bisa aku lakukan untukmu?"],
    ["Kenapa kau menutup teleponku?", "Kenapa kamu menutup teleponku?"],
    ["Dia memberi tahu saya.", "Dia memberi tahu aku."],
    ["Lupakan saya.", "Lupakan aku."],
    ["Kamu akan bertemu saya di sana.", "Kamu akan bertemu aku di sana."],
    ["Dia melupakan saya.", "Dia melupakanku."],
    ["Dia pandai.", "Dia pandai."],
    ["Kerbau itu besar.", "Kerbau itu besar."],
  ]);
});

test("satu baris: bagian yang dikenal tidak dikirim ke mesin", async () => {
  const asked = [];
  const answers = {
    "I thought it was yours.": "Saya pikir itu milik Anda.",
    "It's late. He betrayed me.": "sudah larut. dia mengkhianati saya.",
    "What did you do?": "APA yang Anda lakukan?",
  };
  const ask = async (text) => {
    asked.push(text);
    return answers[text] || null;
  };
  assert.equal(await translate("My bad, I thought it was yours.", ask), "Salahku, aku pikir itu milikmu.");
  assert.equal(
    await translate("Come on. It's late. He threw me under the bus.", ask),
    "Ayo. Sudah larut. Dia mengkhianatiku."
  );
  assert.equal(await translate("What? What did you do?", ask), "Apa? Apa yang kamu lakukan?");
  assert.deepEqual(asked, Object.keys(answers));
  assert.equal(await translate("Nothing works here.", ask), null); // mesin belum siap
});

test("kepemilikan, perintah, ejaan, dan sambungan baris dirapikan", async () => {
  const run = (source, answer) => translate(source, async () => answer);
  assert.equal(await run("My partner likes tea.", "Pasangan saya suka teh."), "Pasanganku suka teh.");
  assert.equal(await run("Change the course.", "Mengubah arah."), "Ubah arah.");
  assert.equal(await run("Follow him slowly.", "Mengikutinya perlahan."), "Ikuti dia perlahan.");
  assert.equal(await run("Changing the course.", "Mengubah arah."), "Mengubah arah.");
  assert.equal(await run("Then keep the box.", "Kemudian simpan kotaknya."), "Kalau begitu, simpan kotaknya.");
  assert.equal(await run("Then he kept the box.", "Kemudian dia menyimpan kotak itu."), "Kemudian dia menyimpan kotak itu.");
  assert.equal(await run("Where is the box, Mrs. Novak?", "Dimana kotaknya, Ny. Novak?"), "Di mana kotaknya, Bu Novak?");
  assert.equal(await run("because I was afraid of it.", "Karena saya takut itu."), "karena aku takut itu.");
  assert.equal(await run("Are you hungry now?", "Apakah Anda Lapar sekarang?"), "Apakah kamu lapar sekarang?");
  assert.equal(await run("He said I shouldn't tell anyone.", "Dia bilang saya tidak harus memberi tahu siapa pun."), "Dia bilang aku sebaiknya tidak memberi tahu siapa pun.");
});

test("gelar yang disingkat tidak memecah kalimat", async () => {
  const asked = [];
  await translate("Please ask Mrs. Novak about it.", async (text) => (asked.push(text), "Tolong tanya Bu Novak."));
  assert.deepEqual(asked, ["Please ask Mrs. Novak about it."]);
});

test("percaya memakai pada", () => {
  assert.equal(casual("Saya percaya Anda.", "I believe you."), "Aku percaya padamu.");
});

test("tolong tidak ditulis dua kali, dan pindah ke depan", async () => {
  const run = (source, answer) => translate(source, async () => answer);
  assert.equal(await run("Step up to the counter, please.", "Naik ke konter, tolong."), "Tolong naik ke konter.");
  assert.equal(await run("Give me the green box, please.", "Tolong beri saya kotak hijau, tolong."), "Tolong beri aku kotak hijau.");
  assert.equal(await run("Can you open the box, please?", "Bisakah Anda membuka kotaknya, tolong?"), "Bisakah kamu membuka kotaknya, tolong?");
});

test("setiap kalimat perintah diperiksa, bukan hanya yang pertama", async () => {
  const run = (source, answer) => translate(source, async () => answer);
  assert.equal(await run("Wants the box.", "Mengambil kotaknya."), "Mengambil kotaknya."); // bukan perintah
  assert.equal(await run("Pass the box.", "Mengambil kotaknya."), "Ambil kotaknya.");
  assert.equal(await run("Open the box. Close the window.", "Membuka kotak. Menutup jendela."), "Buka kotak. Tutup jendela.");
  assert.equal(await run("Open the box. She closed the window.", "Membuka kotak. Dia menutup jendela."), "Buka kotak. Dia menutup jendela.");
});

test("panggilan dikenali, kata biasa di awal kalimat tidak dianggap nama", () => {
  assert.equal(known("Computer, turn that off."), "Komputer, matikan itu.");
  assert.equal(known("Grandma, let me help you."), "Nek, biar kubantu.");
  assert.equal(known("Yeah, Pike, go ahead."), "Ya, Pike, silakan.");
  assert.equal(known("Tonight, go ahead."), null);
});
