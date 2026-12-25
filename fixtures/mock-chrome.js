// Pengganti fitur ekstensi Chrome dan mesin terjemahan, khusus halaman tiruan.

(function () {
  const engine = new URLSearchParams(location.search).get("engine") || "ready";
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const pretend = (text) => `[terjemahan tiruan] ${text}`;

  // ---------- chrome.storage, disimpan di localStorage ----------

  const listeners = [];
  function area(name) {
    const read = () => JSON.parse(localStorage.getItem(`mock-${name}`) || "{}");
    return {
      async get(keys) {
        const all = read();
        if (typeof keys === "string") return keys in all ? { [keys]: all[keys] } : {};
        return { ...keys, ...all };
      },
      async set(values) {
        localStorage.setItem(`mock-${name}`, JSON.stringify({ ...read(), ...values }));
        const changes = Object.fromEntries(Object.entries(values).map(([key, newValue]) => [key, { newValue }]));
        listeners.forEach((listener) => listener(changes, name));
      },
    };
  }

  globalThis.chrome = globalThis.chrome || {};
  chrome.storage = {
    sync: area("sync"),
    local: area("local"),
    onChanged: { addListener: (listener) => listeners.push(listener) },
  };
  chrome.runtime = {
    id: "tiruan",
    onMessage: { addListener() {} },
    async sendMessage({ text }) {
      await wait(300);
      return { ok: true, text: `[online tiruan] ${text}` };
    },
  };

  // ---------- Translator API ----------

  if (engine === "none") globalThis.Translator = undefined;
  if (engine === "ready" || engine === "click") {
    let available = engine === "ready";
    globalThis.Translator = {
      availability: async () => (available ? "available" : "downloadable"),
      async create({ monitor }) {
        const target = new EventTarget();
        monitor(target);
        for (let step = 1; !available && step <= 10; step++) {
          await wait(200);
          target.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: step / 10 }));
        }
        available = true;
        return {
          async translate(text) {
            await wait(150);
            return pretend(text);
          },
        };
      },
    };
  }

  // ---------- Panel pengaturan uji ----------

  addEventListener("DOMContentLoaded", async () => {
    const settings = await globalThis.NDS_SETTINGS.load();
    for (const input of document.querySelectorAll("[data-key]")) {
      const { key } = input.dataset;
      if (input.type === "checkbox") input.checked = settings[key];
      else input.value = settings[key];
      input.addEventListener("input", () => {
        const value = input.type === "checkbox" ? input.checked : input.type === "range" ? Number(input.value) : input.value;
        chrome.storage.sync.set({ [key]: value });
      });
    }
    const select = document.getElementById("engine");
    select.value = engine;
    select.addEventListener("change", () => (location.search = `?engine=${select.value}`));
    document.getElementById("saved").addEventListener("click", async () => {
      alert(globalThis.NDS_VOCABULARY.toCsv(await globalThis.NDS_VOCABULARY.load()));
    });
  });
})();
