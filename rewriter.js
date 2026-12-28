// Pembaca adegan: Gemini Nano, model bahasa di dalam Chrome, memperjelas kalimat
// Inggris menurut adegannya sebelum diterjemahkan.
//
//   "Then you're both in the soup."  ->  "Then you're both in trouble."
//                                    ->  "Kalau begitu, kalian berdua dalam masalah."
//
// Modelnya belum mendukung bahasa Indonesia, jadi menerjemahkan tetap tugas
// Translator API. Semuanya berjalan di komputer ini.
//
// Status:
//   off          tidak dipakai
//   checking     sedang diperiksa
//   needs-click  modelnya belum ada; Chrome mewajibkan klik pengguna dulu
//   downloading  modelnya sedang diunduh
//   loading      modelnya sedang dimuat ke memori
//   ready        siap dipakai
//   paused       beristirahat karena berkali-kali gagal atau terlalu lambat
//   unavailable  Chrome atau komputer ini tidak mendukung

(function () {
  const inNode = typeof module !== "undefined";
  const wording = inNode ? require("./wording.js") : globalThis.NDS_WORDING;
  const captions = inNode ? require("./captions.js") : globalThis.NDS_CAPTIONS;
  const context = inNode ? require("./context.js") : globalThis.NDS_CONTEXT;

  const LANGUAGES = {
    expectedInputs: [{ type: "text", languages: ["en"] }],
    expectedOutputs: [{ type: "text", languages: ["en"] }],
  };
  const LINES_BEFORE = 6; // lebih banyak tidak membuat tebakannya lebih baik
  const TIME_LIMIT = 1200; // ms, sesudah ini kalimat aslinya yang diterjemahkan
  const MAX_FAILURES = 3; // berturut-turut
  const PAUSE = 5 * 60 * 1000;
  const RECHECK_AFTER = 30 * 1000;
  const KEEP_LOADED = 60 * 1000; // sesudah film ditutup, lalu memorinya dilepas

  // ---------- Petunjuk untuk modelnya ----------

  const RULES = `You check film subtitles before a simple translation machine translates them. The machine translates every line word for word and cannot see the scene.
You get the lines spoken just before, and one LINE. Copy the LINE, but swap the words that the machine would misunderstand (idioms, slang, trade words, words with several meanings) for plain words with the meaning they have in this scene.
Rules:
- Change as few words as possible. Copy all the other words exactly, including numbers, names, "I", "you", "he", "she", "it", questions and commands.
- Do not improve, shorten, complete or explain the LINE. Do not guess. Never change who or what it is about.
- Most lines are already plain. Then copy the LINE exactly.
Answer with the line only.`;

  // Baris sebelumnya, LINE, jawaban. Separuhnya sengaja dibiarkan sama.
  const EXAMPLES = [
    [["We searched the forest and the road.", "Did you check the river?"], "He's by the bank.", "He's by the riverside."],
    [["What do you want for dinner?"], "I don't know. Whatever you want.", "I don't know. Whatever you want."],
    [["Seventeen.", "Dealer has nineteen."], "Hit me.", "Give me another card."],
    [["It's almost midnight."], "I know what time it is.", "I know what time it is."],
    [["The guards change at twelve.", "And if they see us?"], "Then we run for it, all three of us.", "Then we run away, all three of us."],
    [["My sister called this morning.", "What did she say?"], "She's coming on Sunday.", "She's coming on Sunday."],
    [["Is the coffee any good here?"], "It'll do. Get me two.", "It's good enough. Get me two."],
    [["Where did you put my jacket?"], "On the chair, next to yours.", "On the chair, next to yours."],
    [["The engine is making that noise again."], "Then pull over.", "Then stop the car."],
    [["The lawyer called about the house."], "And? Did we get it?", "And? Did we get it?"],
    [["He won't talk to us.", "Give me ten minutes with him."], "He'll crack.", "He'll confess."],
    [["This is my third interview today."], "Break a leg.", "Good luck."],
    [["What took you so long?"], "The bus was late again.", "The bus was late again."],
    [["He's three points behind.", "Coach?"], "He's choking.", "He's failing under pressure."],
    [["Here he comes."], "Shut up and act normal.", "Shut up and act normal."],
    [["Sir, the pump is making a noise."], "It's seized. Kill the power.", "It's stuck. Turn off the power."],
    [["You never told her?"], "No. And you won't either.", "No. And you won't either."],
  ];

  const question = (before, line) =>
    `Before:\n${before.map((text) => text.replace(/\n/g, " ")).join("\n") || "(start of the film)"}\nLINE: ${line}`;
  const PROMPTS = [
    { role: "system", content: RULES },
    ...EXAMPLES.flatMap(([before, line, answer]) => [
      { role: "user", content: question(before, line) },
      { role: "assistant", content: answer },
    ]),
  ];

  // ---------- Kalimat mana yang ditanyakan ----------

  // Potongan kalimat dibiarkan: modelnya suka melengkapinya sendiri.
  function isWorthAsking(sentence, recent) {
    const last = recent.at(-1) || "";
    const isWhole = /[.!?…"]$/.test(sentence) && !/^\p{Ll}/u.test(sentence) && (!last || /[.!?…"\]]$/.test(last));
    return isWhole && !captions.isCaption(sentence) && !wording.known(sentence);
  }

  // ---------- Memeriksa jawabannya ----------

  const SHORT_FORMS = [
    [/[’]/g, "'"], [/\bwon't\b/g, "will not"], [/\b(?:can't|cannot)\b/g, "can not"], [/n't\b/g, " not"],
    [/'re\b/g, " are"], [/'m\b/g, " am"], [/'ll\b/g, " will"], [/'ve\b/g, " have"], [/\blet's\b/g, "let us"],
    [/'s\b/g, " is"], [/'d\b/g, " would"], [/\bgonna\b/g, "going to"], [/\bwanna\b/g, "want to"],
    [/\bgotta\b/g, "have to"], [/\byeah\b/g, "yes"], [/[^\p{L}\d\s]/gu, " "], [/\s+/g, " "],
  ];
  const spellOut = (text) => SHORT_FORMS.reduce((result, [from, to]) => result.replace(from, to), text.toLowerCase()).trim();
  const SMALL_WORDS = new Set(
    ("a an the is are am was were be been do does did have has had i you he she it we they to of in on at " +
      "and that this there will would just now here").split(" ")
  );
  const mainWords = (text) => spellOut(text).split(" ").filter((word) => !SMALL_WORDS.has(word)).sort().join(" ");
  const NUMBERS =
    /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half)\b/g;
  const numbers = (text) => (spellOut(text).match(NUMBERS) || []).sort().join(" ");
  const names = (text) => (text.match(/(?<=[\p{Ll},] )\p{Lu}\p{L}+/gu) || []).filter((name) => name !== "I");
  const isQuestion = (text) => /\?["”]?$/.test(text);

  // Jawaban yang aman dipakai, atau null bila tidak ada yang berubah atau ada yang janggal.
  function checkAnswer(sentence, answer) {
    const text = answer.trim();
    if (!text || text.includes("\n") || mainWords(text) === mainWords(sentence)) return null;
    if (numbers(text) !== numbers(sentence) || isQuestion(text) !== isQuestion(sentence)) return null;
    const isDenied = /\b(?:not|never|no|nobody|nothing|none)\b/.test(spellOut(sentence));
    const stillDenied = /\b(?:not|never|no|nobody|nothing|none|un\w+|without)\b/.test(spellOut(text));
    if (isDenied !== stillDenied || names(sentence).some((name) => !text.includes(name))) return null;
    const [before, after] = [sentence, text].map((value) => spellOut(value).split(" ").length);
    return after > before * 1.8 + 4 || after < before * 0.6 ? null : text;
  }

  // Kalimat yang sudah ditangani buku ungkapan atau aturan adegan tidak ditimpa.
  function keepOurs(sentence, answer, recent) {
    const active = context.topics([...recent, sentence]);
    const isOurs = (text) => Boolean(wording.known(text)) || context.clarify(text, active) !== text;
    const split = (text) => text.trim().split(/(?<=[.!?…]["”]?)\s+/);
    const [ours, theirs] = [split(sentence), split(answer)];
    if (ours.length === theirs.length) return ours.map((text, index) => (isOurs(text) ? text : theirs[index])).join(" ");
    return ours.some(isOurs) ? sentence : answer;
  }

  const accept = (sentence, answer, recent) =>
    checkAnswer(sentence, keepOurs(sentence, answer.replace(/^\s*LINE:\s*/i, ""), recent));

  // ---------- Menyiapkan modelnya ----------

  function createRewriter({ api = globalThis.LanguageModel, onChange = () => {}, now = Date.now, limit = TIME_LIMIT } = {}) {
    let status = "off";
    let progress = 0;
    let downloadFailed = false;
    let session = null; // berisi petunjuk dan contoh; tiap baris memakai salinannya
    let round = 0; // naik tiap kali dimulai atau dihentikan, supaya jawaban lama diabaikan
    let retryAt = 0;
    let failures = 0;
    let leaving = null;

    function setStatus(next, nextProgress = 0) {
      if (status === next && progress === nextProgress) return;
      status = next;
      progress = nextProgress;
      onChange();
    }

    function forget() {
      round++;
      session?.destroy();
      session = null;
      clearTimeout(leaving);
      leaving = null;
    }

    function stop() {
      if (status === "off") return;
      forget();
      downloadFailed = false;
      setStatus("off");
    }

    function rest() {
      forget();
      retryAt = now() + PAUSE;
      setStatus("paused");
    }

    async function open(mine) {
      const made = await api.create({
        ...LANGUAGES,
        temperature: 0.1,
        topK: 1,
        initialPrompts: PROMPTS,
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            if (mine === round && status === "downloading") setStatus("downloading", event.loaded);
          });
        },
      });
      if (mine !== round) return made.destroy();
      session = made;
      failures = 0;
      downloadFailed = false;
      setStatus("ready");
    }

    async function check() {
      const mine = ++round;
      retryAt = now() + RECHECK_AFTER;
      if (!api) return setStatus("unavailable");
      if (status !== "needs-click") setStatus("checking");
      const availability = await api.availability(LANGUAGES).catch(() => "unavailable");
      if (mine !== round) return;
      if (availability !== "available") return setStatus(availability === "unavailable" ? "unavailable" : "needs-click");
      setStatus("loading");
      await open(mine).catch(() => mine === round && rest());
    }

    // Dipanggil terus selama pengaturannya menyala. isWatching: pemutar sedang terbuka.
    async function use(isWatching) {
      if (!isWatching) {
        if (status !== "off" && !leaving) leaving = setTimeout(stop, KEEP_LOADED);
        return;
      }
      clearTimeout(leaving);
      leaving = null;
      const isWaiting = status === "needs-click" || status === "paused"; // mungkin sekarang sudah bisa
      if (status === "off" || (isWaiting && now() >= retryAt)) await check();
    }

    // Harus dipanggil langsung dari klik. Chrome menolak unduhan tanpa klik.
    async function activate() {
      if (status !== "needs-click") return;
      const mine = ++round;
      downloadFailed = false;
      setStatus("downloading");
      try {
        await open(mine);
      } catch {
        if (mine !== round) return;
        downloadFailed = true;
        setStatus("needs-click");
      }
    }

    // ---------- Memperjelas satu kalimat ----------

    async function ask(text, signal) {
      const copy = await session.clone({ signal });
      try {
        return await copy.prompt(text, { signal });
      } finally {
        copy.destroy();
      }
    }

    // Mengembalikan kalimat yang lebih jelas, atau null bila kalimat aslinya saja yang dipakai.
    async function rewrite(sentence, recent = []) {
      if (status !== "ready" || !isWorthAsking(sentence, recent)) return null;
      const mine = round;
      const controller = new AbortController();
      const before = recent.filter((text) => text && !captions.isCaption(text)).slice(-LINES_BEFORE);
      let timer;
      const tooLate = new Promise((resolve, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error("terlalu lambat"));
        }, limit);
      });
      try {
        const answer = await Promise.race([ask(question(before, sentence), controller.signal), tooLate]);
        failures = 0;
        return accept(sentence, answer, recent);
      } catch {
        if (mine === round && ++failures >= MAX_FAILURES) rest();
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    const getState = () => ({ model: status, modelProgress: progress, modelFailed: downloadFailed });

    return { use, stop, activate, rewrite, getState };
  }

  const api = { createRewriter, accept, isWorthAsking, PROMPTS };
  globalThis.NDS_REWRITER = api;
  if (inNode) module.exports = api;
})();
