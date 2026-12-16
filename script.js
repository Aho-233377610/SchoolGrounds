let LIST = [];
const ALL = "すべて";
const FAV = "★お気に入り";
const SITE = "SchoolGround";
let GENRES = [];
let loadError = "";
const $ = id => document.getElementById(id);
let category = ALL;
let shown = [];
let homeScroll = 0;
let favs = new Set();
try { favs = new Set(JSON.parse(localStorage.getItem("favs") || "[]")); } catch (e) {}

// 画像のファイル名だけ書かれていたら images フォルダの中を見る
const IMAGE_DIR = "images/";
const imgSrc = v => /^([a-z][a-z0-9+.-]*:|\/|\.)/i.test(v) || v.includes("/") ? v : IMAGE_DIR + v;

const idOf = g => g.id || g.name.toLowerCase().replace(/\s+/g, "-");
const hrefOf = g => "#/" + encodeURIComponent(idOf(g));
const noOf = g => "SG-" + String(LIST.indexOf(g) + 1).padStart(3, "0");
// 「外部」ジャンルは専用デザイン(kx)。色の割り当て順には数えない
const EXT = "外部";
const kOf = g => g.genre === EXT ? "kx" : "k" + (GENRES.filter(x => x !== EXT).indexOf(g.genre) % 14);
const list = v => v == null ? [] : Array.isArray(v) ? v : [v];

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function toggleFav(name) {
  favs.has(name) ? favs.delete(name) : favs.add(name);
  try { localStorage.setItem("favs", JSON.stringify([...favs])); } catch (e) {}
}

// ジャケット（一覧では <a>、紹介ページでは <div>）
function jacket(g, tag) {
  const j = el(tag, "jacket");
  const art = el("i", "art");
  art.setAttribute("aria-hidden", "true");
  j.append(art);
  if (g.image) {
    const img = el("img", "photo");
    img.src = imgSrc(g.image);
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = () => { img.remove(); j.classList.remove("has-img"); };
    j.classList.add("has-img");
    j.append(img);
  }
  j.append(el("span", "cat", g.genre), el("span", "name", g.name), el("span", "no", noOf(g)));
  return j;
}

// ---------- 一覧 ----------
function render() {
  const q = $("q").value.trim().toLowerCase();
  shown = LIST.filter(g =>
    (category === ALL || (category === FAV ? favs.has(g.name) : g.genre === category)) &&
    (g.name + " " + g.genre + " " + g.desc).toLowerCase().includes(q));

  $("grid").replaceChildren(...shown.map(g => {
    const li = el("li", "rec " + kOf(g));
    const disc = el("div", "disc");
    disc.setAttribute("aria-hidden", "true");
    const j = jacket(g, "a");
    j.href = hrefOf(g);
    j.setAttribute("aria-label", g.name + "の紹介を見る");
    j.onclick = () => { homeScroll = window.scrollY; };
    const fav = el("button", "fav", favs.has(g.name) ? "★" : "☆");
    fav.type = "button";
    fav.setAttribute("aria-label", g.name + "をお気に入りに切り替え");
    fav.setAttribute("aria-pressed", favs.has(g.name));
    fav.onclick = () => { toggleFav(g.name); render(); };
    const cap = el("div", "cap");
    cap.append(el("p", "d", g.desc), fav);
    li.append(disc, j, cap);
    return li;
  }));

  $("title").textContent = category === ALL ? "ALL GENRES" : category;
  $("count").textContent = shown.length + (shown.length === 1 ? " RELEASE" : " RELEASES");
  $("empty").hidden = shown.length > 0;
  $("empty").textContent = loadError || (LIST.length ? "該当するゲームがありません。" : "ゲームがまだありません。games.json に追加してください。");
  $("random").disabled = shown.length === 0;
  [...$("cats").children].forEach(c => c.setAttribute("aria-pressed", c.textContent === category));
}

// ---------- 紹介ページ ----------
function renderDetail(g) {
  const i = LIST.indexOf(g);

  const back = el("a", "back", "← 棚に戻る");
  back.href = "#/";

  const cover = el("div", "dcover " + kOf(g));
  const disc = el("div", "disc");
  disc.setAttribute("aria-hidden", "true");
  cover.append(disc, jacket(g, "div"));

  const body = el("div", "dbody");
  const name = el("h2", "dname", g.name);
  name.tabIndex = -1;
  name.id = "dname";
  body.append(el("p", "kicker", "LINER NOTES ― " + noOf(g) + " ― " + g.genre), name, el("p", "dlead", g.desc));
  list(g.intro).forEach(t => body.append(el("p", "dtext", t)));

  const shots = list(g.screenshots).map(x => typeof x === "string" ? { src: x } : x);
  if (shots.length) {
    const box = el("div", "shots");
    shots.forEach(sh => {
      const label = sh.caption || g.name + "の画像";
      const fig = el("figure", "shot");
      const btn = el("button", "shotbtn");
      btn.type = "button";
      btn.setAttribute("aria-label", label + "を拡大");
      const img = el("img");
      img.src = imgSrc(sh.src); img.alt = label; img.loading = "lazy";
      img.onerror = () => fig.remove();
      btn.append(img);
      btn.onclick = () => openLightbox(imgSrc(sh.src), label, sh.caption);
      fig.append(btn);
      if (sh.caption) fig.append(el("figcaption", "", sh.caption));
      box.append(fig);
    });
    body.append(el("h3", "dh", "SCREENSHOTS ― 画像"), box);
  }

  if (g.info && Object.keys(g.info).length) {
    const dl = el("dl", "dl");
    Object.entries(g.info).forEach(([k, v]) => {
      const row = el("div");
      row.append(el("dt", "", k), el("dd", "", v));
      dl.append(row);
    });
    body.append(dl);
  }

  if (list(g.points).length) {
    const ol = el("ol", "tracks");
    list(g.points).forEach(t => ol.append(el("li", "", t)));
    body.append(el("h3", "dh", "HIGHLIGHTS ― 見どころ"), ol);
  }

  const play = el("a", "playbtn", "このゲームで遊ぶ ↗");
  play.href = g.url; play.target = "_blank"; play.rel = "noopener noreferrer";
  // 押すと画面の中央に小さなジャケットが現れ、レコードが取り出されてから外部サイトを開く
  play.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; // 新しいタブで開く操作はそのまま
    e.preventDefault();
    if (document.querySelector(".ov")) return;
    const ov = el("div", "ov");
    ov.setAttribute("role", "status");
    const box = el("div", "ovbox " + kOf(g));
    const d = el("div", "disc");
    d.setAttribute("aria-hidden", "true");
    box.append(d, jacket(g, "div"));
    ov.append(box, el("p", "ovtxt", g.name + " を開いています…"));
    document.body.append(ov);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("in")));
    setTimeout(() => ov.classList.add("out"), 300);
    setTimeout(() => {
      const w = window.open(g.url, "_blank");
      if (w) { try { w.opener = null; } catch (err) {} } else location.href = g.url; // ブロックされたらこのタブで開く
      ov.classList.remove("in");
      setTimeout(() => ov.remove(), 400);
    }, 1200);
  };
  const fav = el("button", "favbtn", favs.has(g.name) ? "★ お気に入り済み" : "☆ お気に入りに追加");
  fav.type = "button";
  fav.setAttribute("aria-pressed", favs.has(g.name));
  fav.onclick = () => { toggleFav(g.name); render(); renderDetail(g); };
  const actions = el("div", "actions");
  actions.append(play, fav);
  body.append(actions, el("p", "note", "外部サイトが新しいタブで開きます。"));

  const grid = el("div", "dgrid");
  grid.append(cover, body);

  const nodes = [back, grid];
  if (LIST.length > 1) {
    const prev = LIST[(i - 1 + LIST.length) % LIST.length];
    const next = LIST[(i + 1) % LIST.length];
    const nav = el("nav", "dnav");
    nav.setAttribute("aria-label", "ほかのゲーム");
    const a1 = el("a"); a1.href = hrefOf(prev);
    a1.append(el("small", "", "← PREV"), document.createTextNode(prev.name));
    const a2 = el("a"); a2.href = hrefOf(next);
    a2.append(el("small", "", "NEXT →"), document.createTextNode(next.name));
    nav.append(a1, a2);
    nodes.push(nav);
  }
  $("detail").replaceChildren(...nodes);
}

// ---------- 画像の拡大表示 ----------
function openLightbox(src, alt, caption) {
  const lb = $("lb");
  $("lbimg").src = src;
  $("lbimg").alt = alt;
  $("lbcap").textContent = caption || "";
  lb.showModal();
}
$("lbx").onclick = () => $("lb").close();
$("lb").addEventListener("click", e => { if (e.target === $("lb")) $("lb").close(); });

// ---------- 画面の切り替え（アドレスの # で判定） ----------
function route() {
  if ($("lb").open) $("lb").close();
  const m = location.hash.match(/^#\/(.+)$/);
  const g = m && LIST.find(x => idOf(x) === decodeURIComponent(m[1]));
  $("home").hidden = !!g;
  $("detail").hidden = !g;
  document.title = g ? g.name + " | " + SITE : SITE + " | ブラウザゲームまとめ";
  if (g) {
    renderDetail(g);
    window.scrollTo(0, 0);
    $("dname").focus({ preventScroll: true });
  } else {
    window.scrollTo(0, homeScroll);
  }
}

$("q").oninput = render;
$("random").onclick = () => {
  const g = shown[Math.floor(Math.random() * shown.length)];
  if (g) location.hash = hrefOf(g);
};
window.addEventListener("hashchange", route);

// games.json を読み込んでから画面を作る
function setup() {
  [ALL, ...GENRES, FAV].forEach(name => {
    const b = el("button", "", name);
    b.type = "button";
    b.onclick = () => { category = name; render(); };
    $("cats").append(b);
  });
  LIST.slice(0, 4).forEach((g, i) => {
    const li = el("li");
    li.append(el("i", "", "A" + (i + 1)), document.createTextNode(g.name));
    $("mini").append(li);
  });
}

async function init() {
  try {
    const res = await fetch("games.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    LIST = await res.json();
    if (!Array.isArray(LIST)) throw new SyntaxError("not array");
  } catch (e) {
    LIST = [];
    loadError = e instanceof SyntaxError
      ? "games.json の書き方に誤りがあります。カンマ「,」や引用符「\"」を確認してください。"
      : "games.json を読み込めませんでした。ファイルを直接開かず、Webサーバー経由で開いてください。";
  }
  GENRES = [...new Set(LIST.map(g => g.genre))];
  setup();
  render();
  route();
}
init();
