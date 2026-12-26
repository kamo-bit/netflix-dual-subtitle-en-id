// Halaman daftar kata tersimpan: cari, urutkan, hapus, dan ekspor.

(function () {
  const vocabulary = globalThis.NDS_VOCABULARY;
  const $ = (id) => document.getElementById(id);
  const UNDO_TIME = 10 * 1000;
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
    const remove = element("button", "danger", "Hapus");
    remove.type = "button";
    remove.setAttribute("aria-label", `Hapus ${item.word}`);
    remove.addEventListener("click", async () => {
      await vocabulary.remove([item]);
      offerUndo(`"${item.word}" dihapus.`, [item]);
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
    $("export").disabled = $("clear").disabled = $("search").disabled = !items.length;
    $("list").replaceChildren(...found.map(row));
    $("message").hidden = found.length > 0;
    $("message").textContent = items.length
      ? `Tidak ada yang cocok dengan "${query}".`
      : "Belum ada kata tersimpan. Nyalakan Mode belajar di popup ekstensi, klik kata di subtitle Netflix, lalu klik Simpan.";
  }

  async function refresh() {
    items = await vocabulary.load();
    if (!items.length) $("search").value = "";
    resetClear();
    show();
  }

  // ---------- Menghapus dan mengurungkan ----------

  let removed = [];
  let undoTimer;

  function offerUndo(text, list) {
    removed = list;
    $("undoText").textContent = text;
    $("undo").hidden = false;
    $("undoButton").focus();
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => ($("undo").hidden = true), UNDO_TIME);
  }

  $("undoButton").addEventListener("click", async () => {
    $("undo").hidden = true;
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
      offerUndo(`${all.length} kata dihapus.`, all);
      return;
    }
    $("clear").dataset.sure = "1";
    $("clear").textContent = `Yakin hapus ${items.length} kata?`;
    confirmTimer = setTimeout(resetClear, 4000);
  });

  // ---------- Mulai ----------

  $("export").addEventListener("click", vocabulary.download);
  $("search").addEventListener("input", show);
  $("order").addEventListener("change", show);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && vocabulary.KEY in changes) refresh();
  });
  refresh();
})();
