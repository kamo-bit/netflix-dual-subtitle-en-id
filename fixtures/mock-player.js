// Pemutar video tiruan: susunan elemen, kontrol, dan subtitle yang berganti.

(function () {
  const LINES = [
    "She gave up smoking last year.",
    "Please turn it off\nand pick the book up.",
    "- He turned the lights off.\n- Who did?",
    "I ran into an old friend yesterday.",
    "Things got out of hand quickly.",
    "You're driving me crazy,\nstop pulling my leg.",
    "",
    "She said, \"Figure it out,\" and left.",
    "♪ ♪",
    "I put the book on the table.",
    "That doesn't add up, so call it a day.",
  ];
  const app = document.getElementById("app");
  const node = (tag, className, parent) => {
    const created = document.createElement(tag);
    if (className) created.className = className;
    if (parent) parent.append(created);
    return created;
  };

  // Gambar bergerak sebagai pengganti film, supaya play dan pause sungguhan.
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const paint = canvas.getContext("2d");
  setInterval(() => {
    const time = performance.now() / 4000;
    paint.fillStyle = `hsl(${(time * 40) % 360} 35% ${40 + 25 * Math.sin(time)}%)`;
    paint.fillRect(0, 0, 640, 360);
  }, 50);

  let area;
  let video;
  let index = 0;

  function build() {
    app.replaceChildren();
    const watch = node("div", "watch-video", app);
    const view = node("div", "watch-video--player-view", watch);
    const player = node("div", "", view);
    player.dataset.uia = "player";
    video = node("video", "", player);
    video.muted = true;
    video.srcObject = canvas.captureStream(20);
    video.play().catch(() => {});
    area = node("div", "player-timedtext", player);

    // Seperti Netflix: klik di mana saja pada pemutar = putar atau berhenti.
    watch.addEventListener("click", () => (video.paused ? video.play() : video.pause()));

    let hide;
    let controls;
    watch.addEventListener("mousemove", () => {
      clearTimeout(hide);
      hide = setTimeout(() => {
        controls.remove();
        controls = null;
      }, 3000);
      if (controls) return;
      controls = node("div", "mock-controls", player);
      controls.dataset.uia = "controls-standard";
      const timeline = node("div", "mock-timeline", controls);
      timeline.dataset.uia = "timeline";
      node("button", "", timeline).setAttribute("role", "slider");
      const add = (text, run) => {
        const button = node("button", "", controls);
        button.textContent = text;
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          run();
        });
      };
      add("Putar / berhenti", () => (video.paused ? video.play() : video.pause()));
      add("Layar penuh", () => (document.fullscreenElement ? document.exitFullscreen() : watch.requestFullscreen()));
      add("Episode berikutnya", build);
      add("Menu", () => {
        const menu = watch.querySelector(".mock-menu");
        if (menu) menu.remove();
        else node("div", "mock-menu", watch);
      });
    });
  }

  // Setiap baris dibuat ulang seperti di Netflix, dengan <br> di antara baris.
  function show(text) {
    area.replaceChildren();
    if (!text) return;
    const container = node("div", "player-timedtext-text-container", area);
    const outer = node("span", "", container);
    text.split("\n").forEach((part, i) => {
      if (i) node("br", "", outer);
      node("span", "", outer).textContent = part;
    });
  }

  build();
  // Seperti Netflix: Spasi memutar atau menghentikan video.
  document.addEventListener("keydown", (event) => {
    if (event.key !== " " || event.target.closest("button, input, select, summary")) return;
    event.preventDefault();
    if (video.paused) video.play();
    else video.pause();
  });
  globalThis.mockPlayer = { show, build, get video() { return video; }, auto: true };
  setInterval(() => {
    if (globalThis.mockPlayer.auto && !video.paused) show(LINES[index++ % LINES.length]);
  }, 4000);
  show(LINES[index++]);
})();
