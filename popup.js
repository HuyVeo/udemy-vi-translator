const DEFAULTS = { enabled: true, target: "vi", fontSize: 22, showEnglish: true };

const $ = (id) => document.getElementById(id);

function load() {
  chrome.storage.sync.get(DEFAULTS, (s) => {
    $("enabled").checked = s.enabled;
    $("showEnglish").checked = s.showEnglish;
    $("target").value = s.target;
    $("fontSize").value = s.fontSize;
    $("fsv").textContent = s.fontSize;
  });
  renderWords();
}

function bind(id, key, prop, transform) {
  $(id).addEventListener(prop === "checked" ? "change" : "input", (e) => {
    let val = e.target[prop];
    if (transform) val = transform(val);
    chrome.storage.sync.set({ [key]: val });
    if (key === "fontSize") $("fsv").textContent = val;
  });
}

bind("enabled", "enabled", "checked");
bind("showEnglish", "showEnglish", "checked");
bind("target", "target", "value");
bind("fontSize", "fontSize", "value", (v) => parseInt(v, 10));

function renderWords() {
  chrome.storage.sync.get({ words: [] }, (d) => {
    const words = (d.words || []).slice().sort((a, b) => b.t - a.t);
    $("count").textContent = words.length;
    const box = $("words");
    box.innerHTML = "";
    if (!words.length) {
      box.innerHTML = '<div class="empty">Chưa lưu từ nào. Click vào từ trên phụ đề để lưu.</div>';
      return;
    }
    for (const w of words) {
      const item = document.createElement("div");
      item.className = "word-item";

      const left = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = w.word;
      left.appendChild(b);

      const mean = document.createElement("div");
      mean.className = "mean";
      mean.textContent = w.meaning || "";

      const del = document.createElement("button");
      del.className = "del";
      del.textContent = "✕";
      del.title = "Xóa";
      del.addEventListener("click", () => removeWord(w.word));

      item.appendChild(left);
      item.appendChild(mean);
      item.appendChild(del);
      box.appendChild(item);
    }
  });
}

function removeWord(word) {
  chrome.storage.sync.get({ words: [] }, (d) => {
    const words = (d.words || []).filter(
      (x) => x.word.toLowerCase() !== word.toLowerCase()
    );
    chrome.storage.sync.set({ words }, renderWords);
  });
}

$("clear").addEventListener("click", () => {
  if (confirm("Xóa toàn bộ sổ từ vựng?")) {
    chrome.storage.sync.set({ words: [] }, renderWords);
  }
});

$("export").addEventListener("click", () => {
  chrome.storage.sync.get({ words: [] }, (d) => {
    const words = d.words || [];
    if (!words.length) return;
    const rows = [["word", "meaning"]].concat(
      words.map((w) => [w.word, w.meaning || ""])
    );
    const csv = rows
      .map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(","))
      .join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "udemy-vocabulary.csv";
    a.click();
    URL.revokeObjectURL(url);
  });
});

load();
