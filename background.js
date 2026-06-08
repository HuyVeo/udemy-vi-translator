// Service worker: gọi Google Translate (endpoint miễn phí, không cần API key)
// và trả kết quả về cho content script. Đặt fetch ở đây để tránh lỗi CORS.

async function translate(text, target) {
  const tl = target || "vi";
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" +
    encodeURIComponent(tl) +
    "&dt=t&q=" +
    encodeURIComponent(text);

  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();

  // data[0] = [ [chunkDich, chunkGoc, ...], ... ]
  const translated = (data[0] || [])
    .map((seg) => (seg && seg[0]) || "")
    .join("");
  return translated;
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "translate") {
    translate(msg.text, msg.target)
      .then((t) => sendResponse({ ok: true, text: t }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true; // giữ kênh mở để trả lời bất đồng bộ
  }
});
