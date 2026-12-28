// Service worker. Tugasnya hanya satu: menerjemahkan lewat MyMemory saat
// terjemahan di komputer belum siap dan pengguna mengizinkannya.

if (typeof importScripts === "function") importScripts("settings.js");

const ENDPOINT = "https://api.mymemory.translated.net/get";
const MAX_BYTES = 500;
const TIMEOUT = 8000;

// Batas MyMemory dihitung dalam byte, bukan huruf. Dipotong di batas kata.
function limitBytes(text, max = MAX_BYTES) {
  const size = (value) => new TextEncoder().encode(value).length;
  let result = text;
  while (size(result) > max) {
    const cut = result.lastIndexOf(" ");
    result = cut > 0 ? result.slice(0, cut) : result.slice(0, -1);
  }
  return result;
}

const ENTITIES = { "&#39;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">", "&amp;": "&" };
const decodeEntities = (text) => text.replace(/&(?:#39|quot|lt|gt|amp);/g, (entity) => ENTITIES[entity]);

// MyMemory bisa menjawab "berhasil" padahal isinya pesan error, jadi isinya diperiksa.
function readAnswer(httpStatus, body) {
  const text = body && body.responseData && body.responseData.translatedText;
  const message = `${text || ""} ${(body && body.responseDetails) || ""}`;
  if (httpStatus === 429 || (body && body.quotaFinished) || /MYMEMORY WARNING|ALL AVAILABLE FREE/i.test(message)) {
    return { ok: false, reason: "quota" };
  }
  const failed = !body || Number(body.responseStatus) !== 200;
  if (failed || !text || /^(QUERY LENGTH LIMIT|INVALID |PLEASE SELECT|NO QUERY)/i.test(text)) {
    return { ok: false, reason: "network" };
  }
  return { ok: true, text: decodeEntities(text) };
}

function buildUrl(text, email) {
  const url = new URL(ENDPOINT);
  url.searchParams.set("q", limitBytes(text));
  url.searchParams.set("langpair", "en|id");
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "")) url.searchParams.set("de", email);
  return url.href;
}

async function translateOnline(text) {
  const { onlineFallback, enabled } = await NDS_SETTINGS.load();
  if (!enabled || !onlineFallback) return { ok: false, reason: "network" };
  const stored = await chrome.storage.local.get(NDS_SETTINGS.EMAIL_KEY);
  try {
    const response = await fetch(buildUrl(text, stored[NDS_SETTINGS.EMAIL_KEY]), {
      signal: AbortSignal.timeout(TIMEOUT),
      credentials: "omit",
    });
    return readAnswer(response.status, await response.json().catch(() => null));
  } catch {
    return { ok: false, reason: "network" };
  }
}

if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "nds-translate-online" || typeof message.text !== "string") return false;
    translateOnline(message.text).then(sendResponse);
    return true; // jawaban dikirim belakangan
  });
}

if (typeof module !== "undefined") module.exports = { limitBytes, readAnswer, buildUrl, translateOnline };
