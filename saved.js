// Halaman daftar kata tersimpan: cari, urutkan, hapus, ekspor, dan impor.

(function () {
  const vocabulary = globalThis.NDS_VOCABULARY;
  const review = globalThis.NDS_REVIEW;
  const $ = (id) => document.getElementById(id);
  const TOAST_TIME = 10 * 1000;
  const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" });

  let items = [];

  // ---------- Menampilkan daftar ----------

  function element(tag, className, text, lang) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    if (lang) node.lang = lang;
    return node;
  }

  function row(item) {
    const node = element("li");

    const word = element("div");
    word.append(element("div", "word", item.word, "en"), element("div", "", item.meaning));

    const example = element("div", "example");
    example.append(element("div", "", item.sentence, "en"), element("div", "translation", item.translation));

    const side = element("div", "side");
    const saved = new Date(item.savedAt);
    if (!Number.isNaN(saved.getTime())) side.append(element("span", "muted", date.format(saved)));
    if (item.due) {
      const when = review.isReady(item) ? "siap" : date.format(new Date(`${item.due}T00:00`));
      side.append(element("span", "muted", `Latihan: ${when}`));
    }
    const remove = element("button", "danger", "Hapus");
    remove.type = "button";
    remove.setAttribute("aria-label", `Hapus ${item.word}`);
    remove.addEventListener("click", async () => {
      await vocabulary.remove([item]);
      showToast(`"${item.word}" dihapus.`, [item]);
    });
    side.append(remove);

    node.append(word, example, side);
    return node;
  }

  function show() {
    const query = $("search").value.trim();
    const found = vocabulary.search(items, query);
    if ($("order").value === "word") found.sort((a, b) => a.word.localeCompare(b.word, "en"));
    else found.reverse(); // yang terakhir disimpan ada di belakang

    $("count").textContent = query ? `${found.length} dari ${items.length}` : items.length || "";
    const waiting = review.ready(items).length;
    $("practice").textContent = waiting ? `Latihan (${waiting})` : "Latihan";
    $("practice").disabled = $("export").disabled = $("clear").disabled = $("search").disabled = !items.length;
    $("list").replaceChildren(...found.map(row));
    $("message").hidden = found.length > 0;
    $("message").textContent = items.length
      ? `Tidak ada yang cocok dengan "${query}".`
      : "Belum ada kata tersimpan. Nyalakan Mode belajar di popup ekstensi, klik kata di subtitle Netflix, lalu klik Simpan. Punya file hasil ekspor? Klik Impor CSV.";
  }

  async function refresh() {
    items = await vocabulary.load();
    if (!items.length) $("search").value = "";
    resetClear();
    show();
  }

  // ---------- Menghapus dan mengurungkan ----------

  let removed = null;
  let toastTimer;

  // list: kata yang baru dihapus, kosong bila tidak ada yang bisa diurungkan.
  function showToast(text, list = null) {
    removed = list;
    $("toastText").textContent = text;
    $("toast").hidden = false;
    $("undoButton").hidden = !list;
    if (list) $("undoButton").focus();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($("toast").hidden = true), TOAST_TIME);
  }

  $("undoButton").addEventListener("click", async () => {
    $("toast").hidden = true;
    await vocabulary.restore(removed);
  });

  // "Hapus semua" perlu dua klik supaya tidak terhapus karena salah pencet.
  let confirmTimer;
  function resetClear() {
    clearTimeout(confirmTimer);
    delete $("clear").dataset.sure;
    $("clear").textContent = "Hapus semua";
  }
  $("clear").addEventListener("click", async () => {
    if ($("clear").dataset.sure) {
      const all = items;
      await vocabulary.remove(all);
      showToast(`${all.length} kata dihapus.`, all);
      return;
    }
    $("clear").dataset.sure = "1";
    $("clear").textContent = `Yakin hapus ${items.length} kata?`;
    confirmTimer = setTimeout(resetClear, 4000);
  });

  // ---------- Impor ----------

  // Excel kadang menyimpan dengan pengodean Windows, bukan UTF-8.
  async function readText(file) {
    const bytes = await file.arrayBuffer();
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder("windows-1252").decode(bytes);
    }
  }

  async function importFile(file) {
    let list;
    try {
      list = vocabulary.fromCsv(await readText(file));
    } catch {
      return showToast("File ini bukan daftar kata. Pilih file kata-netflix.csv hasil Ekspor CSV.");
    }
    try {
      const { added, known } = await vocabulary.merge(list);
      const already = known ? ` ${known} sudah ada di daftar.` : "";
      showToast(added ? `${added} kata ditambahkan.${already}` : `Tidak ada kata baru.${already}`);
    } catch {
      showToast("Kata dari file ini gagal disimpan. Coba lagi.");
    }
  }

  $("import").addEventListener("click", () => $("file").click());
  $("file").addEventListener("change", async () => {
    const [file] = $("file").files;
    if (file) await importFile(file);
    $("file").value = ""; // supaya file yang sama bisa dipilih lagi
  });

  // ---------- Mulai ----------

  $("practice").addEventListener("click", () => (location.href = "practice.html"));
  $("export").addEventListener("click", vocabulary.download);
  $("search").addEventListener("input", show);
  $("order").addEventListener("change", show);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && vocabulary.KEY in changes) refresh();
  });
  refresh();
})();
