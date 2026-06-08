(() => {
  if (window.__udemyViLoaded) return;
  window.__udemyViLoaded = true;

  const LOG = (...a) => console.log("[Udemy-VI]", ...a);

  // Selector ổn định nhất của Udemy (không dùng class có hash)
  const CUE_SELECTOR =
    '[data-purpose="captions-cue-text"], [class*="captions-cue-text"]';

  const state = {
    enabled: true,
    target: "vi",
    fontSize: 22,
    showEnglish: true,
  };

  chrome.storage.sync.get(state, (v) => {
    Object.assign(state, v);
    apply();
  });

  chrome.storage.onChanged.addListener((ch) => {
    let changed = false;
    for (const k in ch) {
      if (k in state) {
        state[k] = ch[k].newValue;
        changed = true;
      }
    }
    if (changed) apply();
  });

  function apply() {
    if (box) box.style.fontSize = state.fontSize + "px";
    if (!state.enabled) {
      clearBox();
      showNativeAgain();
    } else {
      lastText = "\0"; // ép render lại
      tick();
    }
  }

  // ---------- Dịch (qua background, có cache) ----------
  const cache = new Map();
  function tr(text) {
    text = (text || "").trim();
    if (!text) return Promise.resolve("");
    if (cache.has(text)) return Promise.resolve(cache.get(text));
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(
          { type: "translate", text, target: state.target },
          (r) => {
            if (chrome.runtime.lastError) {
              LOG("lỗi sendMessage:", chrome.runtime.lastError.message);
              return resolve("");
            }
            if (r && r.ok) {
              cache.set(text, r.text);
              resolve(r.text);
            } else {
              LOG("dịch thất bại:", r && r.error);
              resolve("");
            }
          }
        );
      } catch (e) {
        resolve("");
      }
    });
  }

  // ---------- Khung phụ đề song ngữ ----------
  let box = null,
    enLine = null,
    viLine = null,
    tooltip = null;

  function buildBox(host) {
    if (box && document.contains(box)) {
      // host đổi (sang bài khác) -> chuyển khung sang host mới
      if (host && box.parentElement !== host) host.appendChild(box);
      return box;
    }
    box = document.createElement("div");
    box.className = "udemy-vi-box";
    enLine = document.createElement("div");
    enLine.className = "udemy-vi-en";
    viLine = document.createElement("div");
    viLine.className = "udemy-vi-vi";
    box.appendChild(enLine);
    box.appendChild(viLine);
    box.style.fontSize = state.fontSize + "px";
    (host || document.body).appendChild(box);
    return box;
  }

  function clearBox() {
    if (enLine) enLine.innerHTML = "";
    if (viLine) viLine.textContent = "";
  }

  let lastText = "";
  let reqId = 0;

  async function render(text, cueEl) {
    if (!state.enabled) return;
    text = (text || "").trim();

    // Ẩn phụ đề gốc và đặt khung dịch ngay vùng phụ đề
    let host = null;
    if (cueEl) {
      cueEl.style.setProperty("display", "none", "important");
      hiddenEls.add(cueEl);
      host = cueEl.parentElement;
    }
    buildBox(host);

    if (state.showEnglish) {
      enLine.style.display = "";
      renderEnglish(text);
    } else {
      enLine.style.display = "none";
    }

    if (!text) {
      if (viLine) viLine.textContent = "";
      return;
    }

    const myReq = ++reqId;
    const vi = await tr(text);
    if (myReq !== reqId) return;
    if (viLine) viLine.textContent = vi;
  }

  function renderEnglish(text) {
    enLine.innerHTML = "";
    const parts = text.split(/(\s+)/);
    for (const p of parts) {
      if (p === "") continue;
      if (/^\s+$/.test(p)) {
        enLine.appendChild(document.createTextNode(p));
        continue;
      }
      const w = document.createElement("span");
      w.className = "udemy-vi-word";
      w.textContent = p;
      w.addEventListener("click", (e) => {
        e.stopPropagation();
        lookupWord(p, w);
      });
      enLine.appendChild(w);
    }
  }

  const hiddenEls = new Set();
  function showNativeAgain() {
    for (const n of hiddenEls) {
      try {
        n.style.removeProperty("display");
      } catch (e) {}
    }
    hiddenEls.clear();
  }

  // ---------- Tra từ ----------
  async function lookupWord(word, el) {
    const clean = word.replace(/[^A-Za-z'’-]/g, "");
    if (!clean) return;
    showTooltip(el, clean, "đang dịch…");
    const vi = await tr(clean);
    showTooltip(el, clean, vi || "(không dịch được)");
  }

  function showTooltip(el, word, meaning) {
    hideTooltip();
    tooltip = document.createElement("div");
    tooltip.className = "udemy-vi-tooltip";

    const wEl = document.createElement("div");
    wEl.className = "udemy-vi-tt-word";
    wEl.textContent = word;
    const mEl = document.createElement("div");
    mEl.className = "udemy-vi-tt-mean";
    mEl.textContent = meaning;
    const row = document.createElement("div");
    row.className = "udemy-vi-tt-row";

    const speak = document.createElement("button");
    speak.className = "udemy-vi-tt-btn";
    speak.textContent = "🔊 Đọc";
    speak.addEventListener("click", (e) => {
      e.stopPropagation();
      speakWord(word);
    });
    const save = document.createElement("button");
    save.className = "udemy-vi-tt-btn";
    save.textContent = "💾 Lưu từ";
    save.addEventListener("click", (e) => {
      e.stopPropagation();
      saveWord(word, meaning);
      save.textContent = "✓ Đã lưu";
    });

    row.appendChild(speak);
    row.appendChild(save);
    tooltip.appendChild(wEl);
    tooltip.appendChild(mEl);
    tooltip.appendChild(row);
    document.body.appendChild(tooltip);

    const r = el.getBoundingClientRect();
    let left = r.left + r.width / 2 - tooltip.offsetWidth / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tooltip.offsetWidth - 8));
    let top = r.top - tooltip.offsetHeight - 10;
    if (top < 8) top = r.bottom + 10;
    tooltip.style.left = left + "px";
    tooltip.style.top = top + "px";

    setTimeout(
      () => document.addEventListener("click", hideTooltip, { once: true }),
      0
    );
  }

  function hideTooltip() {
    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }
  }

  function speakWord(word) {
    try {
      const u = new SpeechSynthesisUtterance(word);
      u.lang = "en-US";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  function saveWord(word, meaning) {
    chrome.storage.sync.get({ words: [] }, (d) => {
      const words = d.words || [];
      if (!words.find((x) => x.word.toLowerCase() === word.toLowerCase())) {
        words.push({ word, meaning, t: Date.now() });
        chrome.storage.sync.set({ words });
      }
    });
  }

  // ---------- Vòng lặp đọc phụ đề ----------
  let loggedFound = false;
  function tick() {
    if (!state.enabled) return;
    const cueEl = document.querySelector(CUE_SELECTOR);
    const text = cueEl ? cueEl.textContent.trim() : "";
    if (!loggedFound && cueEl) {
      loggedFound = true;
      LOG("đã tìm thấy phần tử phụ đề:", cueEl.className || cueEl.dataset.purpose);
    }
    if (text !== lastText) {
      lastText = text;
      render(text, cueEl);
    }
  }

  // MutationObserver bắt thay đổi tức thời + interval dự phòng
  const observer = new MutationObserver(tick);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  setInterval(tick, 500);

  LOG("content script đã chạy. Đang chờ phụ đề (nhớ bật nút CC).");
})();
