// Halaman latihan: menebak kata tersimpan dari kalimat filmnya.

(function () {
  const vocabulary = globalThis.NDS_VOCABULARY;
  const review = globalThis.NDS_REVIEW;
  const speech = globalThis.NDS_SPEECH;
  const $ = (id) => document.getElementById(id);
  const ROUND = 10; // kata dalam satu putaran
  const date = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" });

  let queue = []; // kata yang belum selesai di putaran ini, yang pertama sedang tampil
  let forgotten = new Set(); // sudah tercatat lupa, tinggal diulang sampai ingat
  let total = 0;
  let busy = false;

  const inDays = (days) => (days === 1 ? "besok" : `${days} hari lagi`);

  // ---------- Satu kata ----------

  function sentencePieces(item, revealed) {
    return (review.hideWord(item) || []).map(({ text, hidden }) => {
      if (!hidden) return text;
      const node = document.createElement("span");
      node.className = revealed ? "answer" : "blank";
      if (revealed) node.textContent = text;
      else {
        node.setAttribute("role", "img");
        node.setAttribute("aria-label", "bagian kosong");
      }
      return node;
    });
  }

  function showCard() {
    const [item] = queue;
    speech.stop();
    $("card").hidden = false;
    $("end").hidden = true;
    $("left").textContent = `Sisa ${queue.length} kata`;
    $("meaning").textContent = `Kata apa yang artinya "${item.meaning}"?`;
    $("sentence").replaceChildren(...sentencePieces(item, false));
    $("translation").textContent = item.translation;
    $("answer").hidden = true;
    $("show").hidden = false;
    $("show").focus();
  }

  function showAnswer() {
    const [item] = queue;
    const pieces = sentencePieces(item, true);
    // Katanya tidak ditemukan? Tampilkan kalimatnya utuh, sekarang sudah tidak membocorkan jawaban.
    $("sentence").replaceChildren(...(pieces.length ? pieces : [item.sentence]));
    $("word").textContent = item.word;
    $("hearSentence").hidden = !item.sentence;
    $("sound").textContent = $("problem").textContent = "";
    const again = forgotten.has(item);
    $("forgotWait").textContent = again ? "diulang lagi" : "diulang nanti dan besok";
    $("rememberedWait").textContent = again ? "muncul lagi besok" : `muncul lagi ${inDays(review.next(item, true).days)}`;
    $("show").hidden = true;
    $("answer").hidden = false;
    $("answer").focus();
  }

  async function finishCard(remembered) {
    if (busy) return;
    busy = true;
    const [item] = queue;
    try {
      // Yang dicatat hanya tebakan pertama. Pengulangan sesudah lupa hanya untuk mengingat.
      if (!forgotten.has(item)) await vocabulary.update(item, review.next(item, remembered).record);
      queue.shift();
      if (!remembered) {
        forgotten.add(item);
        queue.push(item);
      }
      if (queue.length) showCard();
      else await showEnd();
    } catch {
      $("problem").textContent = "Hasilnya gagal disimpan. Coba klik lagi.";
    } finally {
      busy = false;
    }
  }

  // ---------- Awal dan akhir putaran ----------

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1));
      [list[i], list[other]] = [list[other], list[i]];
    }
    return list;
  }

  async function startRound() {
    queue = shuffle(review.ready(await vocabulary.load()).slice(0, ROUND));
    forgotten = new Set();
    total = queue.length;
    if (total) showCard();
    else await showEnd();
  }

  async function showEnd() {
    const items = await vocabulary.load();
    const waiting = review.ready(items).length;
    const next = review.upcoming(items);
    speech.stop();
    $("card").hidden = true;
    $("end").hidden = false;
    $("left").textContent = "";
    $("more").hidden = !waiting;
    $("more").textContent = `Lanjut latihan (${waiting})`;

    if (!items.length) {
      $("endTitle").textContent = "Belum ada kata untuk dilatih.";
      $("endText").textContent =
        "Nyalakan Mode belajar di popup ekstensi, klik kata di subtitle Netflix, lalu klik Simpan.";
      return;
    }
    $("endTitle").textContent = total
      ? `Selesai. ${total - forgotten.size} dari ${total} kata kamu ingat.`
      : "Tidak ada kata yang perlu dilatih hari ini.";
    $("endText").textContent = waiting
      ? `Masih ada ${waiting} kata yang siap dilatih.`
      : next
        ? `Latihan berikutnya ${date.format(new Date(`${next.due}T00:00`))}: ${next.count} kata.`
        : "";
    if (waiting) $("more").focus();
  }

  // ---------- Suara dan tombol ----------

  async function hear(text) {
    $("sound").textContent = "";
    try {
      await speech.speak(text);
    } catch (error) {
      $("sound").textContent = error.message === "no-voice"
        ? "Komputer ini belum punya suara bahasa Inggris."
        : "Suaranya tidak bisa diputar. Coba lagi.";
    }
  }

  $("show").addEventListener("click", showAnswer);
  $("forgot").addEventListener("click", () => finishCard(false));
  $("remembered").addEventListener("click", () => finishCard(true));
  $("hearWord").addEventListener("click", () => hear(queue[0].word));
  $("hearSentence").addEventListener("click", () => hear(queue[0].sentence));
  $("more").addEventListener("click", startRound);
  $("openList").addEventListener("click", () => (location.href = "saved.html"));

  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || $("answer").hidden || $("card").hidden) return;
    if (event.key === "1") finishCard(false);
    if (event.key === "2") finishCard(true);
  });

  // Kata baru disimpan dari Netflix selagi halaman ini terbuka tanpa latihan.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && vocabulary.KEY in changes && !$("end").hidden) showEnd();
  });

  startRound();
})();
