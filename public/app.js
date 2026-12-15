const $ = (selector) => document.querySelector(selector);
const icons = {
  wall: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  stats: "M4 20v-7h3v7zM11 20V4h3v16zM18 20V9h3v11z",
  share: "M8 9H4v12h16V9h-4M12 15V2M7 7l5-5 5 5",
  edit: "M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5M4 15l5 5",
  sort: "M6 3v18m-4-4 4 4 4-4M12 5h10M12 10h7M12 15h4",
  heart: "M2 6h3V3h5v3h4V3h5v3h3v7h-3v3h-3v3h-3v2h-2v-2H8v-3H5v-3H2Z",
  link: "M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
};
function icon(name) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const cats = [
  "全部",
  "😤 最討厭",
  "👂 最常聽",
  "🥰 最療癒",
  "🤡 最荒謬",
  "💬 最想說",
  "✨ 自由發揮",
];
const form = $("form"),
  dialog = $("dialog"),
  cat = form.elements.cat;
let words = [],
  filter = 0,
  timer,
  sequence = 0;
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function notify(message) {
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").hidden = true), 2600);
}
async function api(path, data) {
  const res = await fetch(
    "." + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  if (!res.ok) throw Error();
  return res.json();
}
function age(created) {
  const m = Math.floor((Date.now() - created) / 60000);
  return m < 1
    ? "剛剛"
    : m < 60
      ? m + " 分鐘前"
      : m < 1440
        ? Math.floor(m / 60) + " 小時前"
        : Math.floor(m / 1440) + " 天前";
}
function card(w) {
  return `<article class="c${w.cat}" id="word-${w.id}">
 <div class="row"><span class="tag c${w.cat}">${cats[w.cat].split(" ")[0]} ${esc(w.label)}</span><time data-created="${w.created}">${age(w.created)}</time></div>
 <h2>${esc(w.word)}</h2><p>${esc(w.reason)}</p>
 <div class="row bottom"><button class="like" data-id="${w.id}" aria-label="有同感 ${w.total} 票" aria-pressed="${w.mine}">${icon("heart")}${w.total}</button>
 <button class="copy" data-copy="${w.id}" aria-label="分享這則投稿" title="複製投稿連結">${icon("link")}</button></div></article>`;
}
function stats(ranked) {
  const sum = words.reduce((s, w) => s + w.total, 0);
  const groups = cats
    .slice(1)
    .map((name, i) => ({
      name,
      count: words.filter((w) => w.cat === i + 1).length,
    }))
    .sort((a, b) => b.count - a.count);
  const top = ranked[0]?.total
    ? ranked.filter((w) => w.total === ranked[0].total)
    : [];
  $("#stats").innerHTML =
    `<div class="metrics"><div class="panel">📝 投稿總數<strong>${words.length}</strong></div>
 <div class="panel">❤️ 同感總票數<strong>${sum}</strong></div>
 <div class="panel">🏆 年度最有感<strong>${top.length ? esc(top[0].word) + (top.length > 1 ? " 等 " + top.length + " 則並列" : "") : "等待第一票"}</strong></div></div>
 <div class="panels"><div class="panel"><h2>同感排行榜</h2>${
   sum
     ? ranked
         .filter((w) => w.total)
         .slice(0, 10)
         .map(
           (w, i) =>
             `<a class="row" href="#word-${w.id}"><span>${i + 1}. ${esc(w.word)}</span><b>♥ ${w.total}</b></a>`,
         )
         .join("")
     : "還沒有人投票"
 }</div>
 <div class="panel"><h2>大家都投哪一類？</h2>${groups.map((g) => `<div class="row">${g.name}<b>${g.count} 則 · ${Math.round((100 * g.count) / (words.length || 1))}%</b></div><meter aria-label="${g.name}" value="${g.count}" max="${words.length || 1}"></meter>`).join("")}</div></div>`;
}
function render() {
  const dashboard = location.hash === "#stats";
  $("#wall").hidden = dashboard;
  $("#stats").hidden = !dashboard;
  $("#wallLink").classList.toggle("active", !dashboard);
  $("#statsLink").classList.toggle("active", dashboard);
  const ranked = [...words].sort((a, b) => b.total - a.total);
  if (dashboard) return stats(ranked);
  $("#filters").innerHTML = cats
    .map(
      (c, i) =>
        `<button data-cat="${i}" class="${filter === i ? "active" : ""}">${c}</button>`,
    )
    .join("");
  const results = ($("#sort").value === "hot" ? ranked : words).filter(
    (w) => !filter || w.cat === filter,
  );
  $("#cards").innerHTML =
    results.map(card).join("") ||
    '<p class="empty">還沒有投稿，來寫下第一個詞吧！</p>';
}
function reveal() {
  if (!/^#word-\d+$/.test(location.hash)) return;
  const el = $(location.hash);
  if (!el) return notify("找不到這則投稿");
  el.scrollIntoView({ block: "center" });
  el.animate([{ background: "#673388" }, { background: "#21143c" }], 1800);
}
async function refresh(initial = false) {
  const seq = ++sequence;
  const response = await api("/words");
  if (seq !== sequence) return;
  $("#footer").textContent = response.demo
    ? "示範模式 · 含範例投稿與票數"
    : "THE MOST · 2026";
  if (!initial && JSON.stringify(words) === JSON.stringify(response.words)) {
    document
      .querySelectorAll("article time")
      .forEach((el) => (el.textContent = age(Number(el.dataset.created))));
    return;
  }
  words = response.words;
  render();
  if (initial) reveal();
}
window.onhashchange = () => {
  filter = 0;
  render();
  if (location.hash.startsWith("#word-"))
    refresh(true).catch(() => notify("無法讀取投稿"));
  else window.scrollTo(0, 0);
};
$("#filters").onclick = (e) => {
  if (e.target.dataset.cat === undefined) return;
  filter = Number(e.target.dataset.cat);
  history.replaceState(null, "", "#wall");
  render();
};
$("#sort").onchange = render;
async function share(hash) {
  const url = location.origin + location.pathname + hash;
  try {
    await navigator.clipboard.writeText(url);
    notify("連結已複製！");
  } catch {
    prompt("複製連結分享給同事", url);
  }
}
$("#share").onclick = () => share("");
$("#cards").onclick = async (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  if (button.dataset.copy) return share("#word-" + button.dataset.copy);
  button.disabled = true;
  try {
    await api("/vote", {
      id: Number(button.dataset.id),
      like: button.getAttribute("aria-pressed") === "false",
    });
    await refresh();
  } catch {
    notify("無法更新票數，請再試一次");
  } finally {
    button.disabled = false;
  }
};
cat.innerHTML = cats
  .slice(1)
  .map((c, i) => `<option value="${i + 1}">${c}</option>`)
  .join("");
cat.onchange = () => {
  $("#custom").hidden = cat.value !== "6";
  form.elements.label.required = !$("#custom").hidden;
};
$("#post").onclick = () => {
  if (filter) cat.value = filter;
  cat.onchange();
  dialog.showModal();
  form.elements.word.focus();
};
$("#close").onclick = () => dialog.close();
form.onsubmit = async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.cat = Number(data.cat);
  for (const field of [form.elements.word, form.elements.label]) {
    if (field.required && !field.value.trim()) {
      field.value = "";
      field.reportValidity();
      return;
    }
  }
  const btn = form.querySelector(".primary");
  btn.disabled = true;
  try {
    const { id } = await api("/words", data);
    dialog.close();
    form.reset();
    filter = 0;
    $("#sort").value = "new";
    history.replaceState(null, "", "#word-" + id);
    await refresh(true);
    notify("投稿成功！");
  } catch {
    if (dialog.open) alert("投稿失敗，請再試一次");
    else notify("投稿已送出，請重新整理");
  } finally {
    btn.disabled = false;
  }
};
refresh(true).catch(() => notify("讀取失敗，請重新整理"));
setInterval(() => {
  if (!document.hidden) refresh().catch(() => notify("暫時無法同步"));
}, 15000);
async function presence() {
  if (document.hidden) return;
  try {
    const { count } = await api("/online");
    $("#online").textContent = count;
    $("#live b").textContent = "LIVE";
  } catch {
    $("#online").textContent = "–";
    $("#live b").textContent = "OFF";
  }
}
presence();
setInterval(presence, 10000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    presence();
    refresh().catch(() => notify("暫時無法同步"));
  }
});
