// Membacakan kata dan kalimat dengan suara bahasa Inggris yang ada di komputer.

(function () {
  const RATE = { normal: 0.9, slow: 0.55 };
  const VOICE_WAIT = 1500; // ms, daftar suara kadang terlambat dimuat
  const START_WAIT = 4000; // ms, lebih lama dari ini dianggap gagal

  // Hanya suara di komputer. Suara lain ("Google ...") mengirim teksnya ke internet.
  function chooseVoice(voices) {
    const local = voices.filter((voice) => voice.localService && /^en([-_]|$)/i.test(voice.lang));
    return local.find((voice) => /^en[-_]US/i.test(voice.lang)) || local[0] || null;
  }

  // Membuang yang bukan ucapan: "[door opens]", tanda musik, dan garis pembicara.
  function cleanText(text) {
    return text
      .replace(/\[[^\]]*\]/g, " ")
      .replace(/[♪♫#*]+/g, " ")
      .replace(/^\s*[-–]\s*/gm, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function findVoice() {
    const find = () => chooseVoice(speechSynthesis.getVoices());
    const ready = find();
    if (ready) return Promise.resolve(ready);
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        speechSynthesis.removeEventListener("voiceschanged", check);
        resolve(find());
      };
      const check = () => find() && finish();
      const timer = setTimeout(finish, VOICE_WAIT);
      speechSynthesis.addEventListener("voiceschanged", check);
    });
  }

  let turn = 0; // naik setiap ada permintaan baru, supaya yang lama diabaikan
  let current = null; // disimpan, karena Chrome bisa membuang ucapan yang tidak dipegang

  // Selesai saat ucapannya selesai atau dihentikan. Gagal dengan pesan "no-voice" atau "failed".
  async function speak(text, { slow = false } = {}) {
    const mine = ++turn;
    const voice = await findVoice();
    if (mine !== turn) return;
    if (!voice) throw new Error("no-voice");

    await new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(cleanText(text) || text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = slow ? RATE.slow : RATE.normal;
      const fail = () => (mine === turn ? reject(new Error("failed")) : resolve());
      const timer = setTimeout(fail, START_WAIT);
      utterance.onstart = () => clearTimeout(timer);
      utterance.onend = () => {
        clearTimeout(timer);
        resolve();
      };
      utterance.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      current = utterance;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    });
  }

  function stop() {
    turn++;
    if (!current) return;
    current = null;
    speechSynthesis.cancel();
  }

  // Meminta daftar suara lebih awal, karena Chrome baru memuatnya setelah diminta.
  if (globalThis.speechSynthesis) speechSynthesis.getVoices();

  const api = { RATE, chooseVoice, cleanText, speak, stop };
  globalThis.NDS_SPEECH = api;
  if (typeof module !== "undefined") module.exports = api;
})();
