/* Sổ Địa Điểm — tổng hợp mục đã lưu từ Google Maps theo Vùng › Quận › Khu và mức giá.
   Dữ liệu chỉ nằm trong trình duyệt (localStorage); có sao lưu / khôi phục ra tệp .json. */
(() => {
"use strict";
const LS = "sodiadiem.v1";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const cmpVi = (a, b) => a.localeCompare(b, "vi", { numeric: true, sensitivity: "base" });
const LEVELS = ["Vùng", "Quận", "Khu"];
const FIELDS = ["region", "district", "area"];
const NONE = ["Chưa phân vùng", "Chưa rõ quận", "Chưa rõ khu"];
const PALETTE = ["#e38a4e", "#4cc3ca", "#58ba76", "#d9b55c", "#b48ef0", "#ef6b5d", "#5aa2f0", "#e07bb0", "#8fbf4f", "#f0a35a"];

const I = {
  pin: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  chev: '<svg class="i chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  trash: '<svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  up: '<svg class="i" viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  map: '<svg class="i" viewBox="0 0 24 24"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
  wand: '<svg class="i" viewBox="0 0 24 24"><path d="M15 4V2M15 10V8M11 6h2M17 6h2M4 20L14 10"/></svg>',
  logo: '<svg class="i" viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z"/><path d="M12 15s-3-2.6-3-5a3 3 0 0 1 6 0c0 2.4-3 5-3 5z"/></svg>',
};

/* ---------- dữ liệu ---------- */
let db = { places: [], th: [50, 150, 300] };
function load() {
  try {
    const j = JSON.parse(localStorage.getItem(LS) || "null");
    if (j && Array.isArray(j.places)) db = Object.assign({ places: [], th: [50, 150, 300] }, j);
  } catch (e) { /* trình duyệt chặn bộ nhớ: chạy tạm trong phiên */ }
}
function save() {
  try { localStorage.setItem(LS, JSON.stringify(db)); }
  catch (e) { toast("Không lưu được vào trình duyệt — hãy tải bản sao lưu (Cài đặt)."); }
}
const byId = id => db.places.find(p => p.id === id);

/* ---------- mức giá ---------- */
const fmtK = n => n >= 1000 ? String(+(n / 1000).toFixed(1)).replace(".", ",") + "tr" : n + "k";
function tiers() {
  const [a, b, c] = db.th;
  return [
    { id: 0, sym: "?", name: "Chưa rõ giá" },
    { id: 1, sym: "₫", name: "Dưới " + fmtK(a) },
    { id: 2, sym: "₫₫", name: fmtK(a) + " – " + fmtK(b) },
    { id: 3, sym: "₫₫₫", name: fmtK(b) + " – " + fmtK(c) },
    { id: 4, sym: "₫₫₫₫", name: "Trên " + fmtK(c) },
  ];
}
const TIER_ORDER = [1, 2, 3, 4, 0];
const tierVar = t => `var(--t${t})`;
function tierOf(k) { const [a, b, c] = db.th; return k < a ? 1 : k < b ? 2 : k < c ? 3 : 4; }
/* Đoán mức giá từ ghi chú: "50k", "120.000đ", "1tr2", "50-80k", "$$" … (đơn vị: nghìn đồng) */
function guessPrice(text) {
  if (!text) return 0;
  const t = String(text).toLowerCase();
  const sym = t.match(/(?:^|[\s(])(\${1,4}|₫{1,4})(?=[\s).,;]|$)/);
  if (sym) return sym[1].length;
  const re = /(\d+(?:[.,]\d+)*)\s*(?:(?:-|–|~|đến|tới)\s*(\d+(?:[.,]\d+)*))?\s*(đồng|nghìn|ngàn|triệu|vnđ|vnd|tr|k|đ)?(?![a-zà-ỹ])/g;
  const conv = s => /^\d{1,3}([.,]\d{3})+$/.test(s) ? +s.replace(/[.,]/g, "") : parseFloat(s.replace(",", "."));
  const vals = [];
  let m;
  while ((m = re.exec(t))) {
    const u = m[3] || "";
    const nums = [conv(m[1])];
    if (m[2]) nums.push(conv(m[2]));
    for (const n of nums) {
      let k = null;
      if (u === "k" || u === "nghìn" || u === "ngàn") k = n;
      else if (u === "tr" || u === "triệu") k = n * 1000;
      else if (n >= 1000) k = n / 1000; // 120.000đ, 120000
      if (k && k > 0 && k < 100000) vals.push(k);
    }
  }
  if (!vals.length) return 0;
  return tierOf(vals.reduce((s, v) => s + v, 0) / vals.length);
}

/* ---------- tách địa chỉ ---------- */
const COUNTRY = /^(vi[eệ]t\s?nam|vn|japan|nhật bản|korea|south korea|hàn quốc|thailand|thái lan|singapore|malaysia|indonesia|cambodia|campuchia|laos|lào|china|trung quốc|taiwan|đài loan|hong kong|hồng kông|united states|usa|france|pháp|australia|úc|philippines)$/i;
const WARD = /^(phường|xã|thị trấn|ward|commune|khu phố|ấp|thôn|p\.|tt\.|kp\.?)(?=[\s\d]|$)/i;
const DIST = /^(quận|huyện|thị xã|thành phố|tp\.?|district|q\.)(?=[\s\d]|$)/i;
const STREET = /^\d|^(số|lô|tầng|toà|tòa|hẻm|ngõ|ngách|kiệt|đường|đ\.)(?=[\s\d]|$)|\b(street|st\.?|road|rd\.?|avenue|lane|alley)$/i;
function normProvince(s) {
  s = String(s || "").replace(/\s*\d{4,6}(-\d+)?\s*$/, "").trim();
  if (!s) return "";
  if (/h[oồ]\s*ch[ií]\s*minh|hcm|s[aà]i\s*g[oò]n/i.test(s)) return "TP. Hồ Chí Minh";
  if (/^(tp\.?\s*|thành phố\s*)?h[aà]\s*n[oộ]i$|^hanoi$/i.test(s)) return "Hà Nội";
  if (/đà nẵng|^da nang/i.test(s)) return "Đà Nẵng";
  if (/hải phòng|^hai phong/i.test(s)) return "Hải Phòng";
  if (/cần thơ|^can tho/i.test(s)) return "Cần Thơ";
  return s.replace(/^(thành phố|tỉnh|tp\.?)\s+/i, "").replace(/\s+(province|city)$/i, "").trim();
}
function normUnit(s) {
  s = String(s || "").trim().replace(/\s*\d{5,6}$/, "");
  let m;
  if ((m = s.match(/^district\s+(.+)$/i)) || (m = s.match(/^q\.?\s*(\d+)$/i))) return "Quận " + m[1];
  if ((m = s.match(/^(.+?)\s+district$/i))) return "Quận " + m[1];
  if ((m = s.match(/^ward\s+(.+)$/i)) || (m = s.match(/^p\.?\s*(\d+)$/i))) return "Phường " + m[1];
  if ((m = s.match(/^(.+?)\s+ward$/i))) return "Phường " + m[1];
  if ((m = s.match(/^tp\.?\s*(.+)$/i)) || (m = s.match(/^(.+?)\s+city$/i))) return "TP. " + m[1];
  return s;
}
function parseAddress(addr, cc) {
  const r = { region: "", district: "", area: "" };
  if (!addr) return r;
  let p = String(addr).split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);
  const last = p[p.length - 1] || "";
  if (COUNTRY.test(last) || (cc && cc.toUpperCase() !== "VN" && p.length >= 2 && !/\d/.test(last))) p.pop();
  p = p.filter(x => !/^[\d\s-]{4,}$/.test(x));
  if (!p.length) return r;
  r.region = normProvince(p.pop());
  if (!p.length) return r;
  const d = p.pop();
  if (WARD.test(d)) { r.district = normUnit(d); return r; } // địa chỉ 2 cấp (Phường …, Tỉnh/TP …)
  if (STREET.test(d) && !DIST.test(d)) return r;
  r.district = normUnit(d);
  if (!p.length) return r;
  const a = p.pop();
  if (WARD.test(a) || !STREET.test(a)) r.area = normUnit(a);
  return r;
}
function coordsFromUrl(u) {
  if (!u) return null;
  const m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || u.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  return m ? { lat: +m[1], lng: +m[2] } : null;
}
function nameFromUrl(u) {
  const m = String(u || "").match(/\/maps\/place\/([^/@?]+)/);
  if (!m) return "";
  try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1].replace(/\+/g, " "); }
}
function mapLink(p) {
  if (p.url) return p.url;
  if (p.lat != null) return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([p.name, p.address].filter(Boolean).join(" "));
}

/* ---------- nhập dữ liệu ---------- */
const LIST_VI = { "want to go": "Muốn đến", "favorites": "Yêu thích", "favourites": "Yêu thích", "favorite places": "Yêu thích", "favourite places": "Yêu thích", "starred places": "Đã gắn sao", "saved places": "Đã gắn sao", "travel plans": "Kế hoạch du lịch", "labeled places": "Có nhãn", "labelled places": "Có nhãn" };
const listName = fname => { const b = fname.split("/").pop().replace(/\.(csv|json|geojson)$/i, "").trim(); return LIST_VI[b.toLowerCase()] || b; };
const dist2 = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180));
function findExisting(raw) {
  const nu = (raw.url || "").replace(/^https?:\/\/(www\.)?/, "");
  if (nu && !/\/maps\/search\//.test(nu)) {
    const hit = db.places.find(p => p.url && p.url.replace(/^https?:\/\/(www\.)?/, "") === nu);
    if (hit) return hit;
  }
  const fn = fold(raw.name).trim();
  if (!fn) return null;
  return db.places.find(p => fold(p.name).trim() === fn && (p.lat == null || raw.lat == null || dist2(p, raw) < 0.002)) || null;
}
function upsert(raw, list, out) {
  const note = [raw.note, raw.comment].filter(Boolean).join(" — ");
  const ex = findExisting(raw);
  if (ex) {
    if (list && !ex.lists.includes(list)) ex.lists.push(list);
    if (!ex.address && raw.address) ex.address = raw.address;
    if (ex.lat == null && raw.lat != null) { ex.lat = raw.lat; ex.lng = raw.lng; }
    if (!ex.url && raw.url) ex.url = raw.url;
    if (note && !(ex.note || "").includes(note)) ex.note = [ex.note, note].filter(Boolean).join("\n");
    if (!ex.region && ex.address) Object.assign(ex, parseAddress(ex.address, raw.cc));
    if (!ex.price) ex.price = guessPrice(ex.note);
    ex.updatedAt = Date.now();
    out.upd++;
    return ex;
  }
  const loc = raw.loc || parseAddress(raw.address, raw.cc);
  const p = {
    id: uid(), name: raw.name || "Địa điểm không tên", address: raw.address || "", note,
    url: raw.url || "", lat: raw.lat ?? null, lng: raw.lng ?? null,
    lists: list ? [list] : [], region: loc.region || "", district: loc.district || "", area: loc.area || "",
    price: raw.price ?? guessPrice(note), addedAt: Date.now(), updatedAt: Date.now(), src: raw.src || "import",
  };
  db.places.push(p);
  out.add++;
  return p;
}
function parseCSV(t) {
  t = t.replace(/^﻿/, "");
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function ingestCSV(text, fname, out) {
  const rows = parseCSV(text);
  if (!rows.length) return;
  const h = rows[0].map(x => fold(x).trim());
  const col = re => h.findIndex(x => re.test(x));
  const ci = { title: col(/^(title|tieu de|ten)$/), note: col(/^(note|ghi chu)$/), url: col(/^(url|link|duong lien ket)$/), comment: col(/^(comment|binh luan|nhan xet)$/), addr: col(/^(address|dia chi)$/) };
  if (ci.title < 0 && ci.url < 0) throw new Error("không thấy cột Title/URL — có phải danh sách Google Maps?");
  const list = listName(fname);
  out.files++;
  for (const r of rows.slice(1)) {
    const g = i => (i >= 0 ? (r[i] || "").trim() : "");
    const url = g(ci.url), title = g(ci.title);
    if (!url && !title) continue;
    const c = coordsFromUrl(url) || {};
    upsert({ name: title || nameFromUrl(url), url, note: g(ci.note), comment: g(ci.comment), address: g(ci.addr), lat: c.lat ?? null, lng: c.lng ?? null }, list, out);
  }
}
function ingestJSON(text, fname, out) {
  const j = JSON.parse(text);
  if (j && j.app === "sodiadiem" && Array.isArray(j.places)) { // bản sao lưu của chính trang này
    out.files++;
    for (const p of j.places) {
      const i = db.places.findIndex(x => x.id === p.id);
      if (i >= 0) { db.places[i] = p; out.upd++; } else { db.places.push(p); out.add++; }
    }
    if (Array.isArray(j.th) && j.th.length === 3) db.th = j.th;
    return;
  }
  const feats = j && (j.features || (j.type === "Feature" ? [j] : null));
  if (!Array.isArray(feats)) throw new Error("không phải tệp địa điểm của Google Maps");
  out.files++;
  const list = /label|nhãn|nhan/i.test(fname) ? "Có nhãn" : "Đã gắn sao";
  for (const f of feats) {
    const pr = f.properties || {};
    const loc = pr.location || pr.Location || {};
    const c = f.geometry && f.geometry.coordinates;
    let lat = null, lng = null;
    if (Array.isArray(c) && (+c[0] || +c[1])) { lng = +c[0]; lat = +c[1]; }
    const geo = loc["Geo Coordinates"];
    if (lat == null && geo && +geo.Latitude) { lat = +geo.Latitude; lng = +geo.Longitude; }
    const url = pr.google_maps_url || pr["Google Maps URL"] || "";
    const address = loc.address || loc.Address || pr.address || "";
    let name = loc.name || loc["Business Name"] || pr.Title || pr.name || "";
    if (!name) name = nameFromUrl(url) || address.split(",")[0] || "";
    if (!name && !address && lat == null) continue;
    upsert({ name, address, url, lat, lng, cc: loc.country_code || loc["Country Code"] || "", comment: pr.Comment || pr.comment || "" }, list, out);
  }
}
function loadScript(src) {
  return new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => bad(new Error("không tải được thư viện giải nén (cần mạng)")); document.head.appendChild(s); });
}
async function importZip(file, out) {
  if (!window.JSZip) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");
  const zip = await window.JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter(e => !e.dir && /\.(csv|json|geojson)$/i.test(e.name));
  for (const e of entries) {
    try {
      const text = await e.async("string");
      if (/\.csv$/i.test(e.name)) ingestCSV(text, e.name, out);
      else {
        const t = text.trimStart();
        if (t.startsWith("{") && /"features"|"app"\s*:\s*"sodiadiem"/.test(t.slice(0, 4000))) ingestJSON(text, e.name, out);
      }
    } catch (err) { out.err.push(e.name.split("/").pop() + ": " + err.message); }
  }
}
async function importFiles(files) {
  const out = { add: 0, upd: 0, files: 0, err: [] };
  for (const f of files) {
    const n = f.name.toLowerCase();
    try {
      if (n.endsWith(".zip")) await importZip(f, out);
      else if (n.endsWith(".json") || n.endsWith(".geojson")) ingestJSON(await f.text(), f.name, out);
      else if (n.endsWith(".csv")) ingestCSV(await f.text(), f.name, out);
      else out.err.push(f.name + ": chỉ nhận .zip, .csv, .json");
    } catch (e) { out.err.push(f.name + ": " + e.message); }
  }
  save(); render();
  return out;
}

/* ---------- tìm vị trí qua OpenStreetMap (tùy chọn) ---------- */
async function lookup(p) {
  const base = "https://nominatim.openstreetmap.org/";
  const url = p.lat != null
    ? `${base}reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=vi&lat=${p.lat}&lon=${p.lng}`
    : `${base}search?format=jsonv2&addressdetails=1&limit=1&accept-language=vi&countrycodes=vn&q=` + encodeURIComponent([p.name, p.district, p.region].filter(Boolean).join(", "));
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error("OpenStreetMap trả lỗi " + r.status);
  let j = await r.json();
  if (Array.isArray(j)) j = j[0];
  if (!j || !j.address) return null;
  const a = j.address;
  const dRaw = a.city_district || a.county || a.district || a.suburb || a.town || "";
  const aRaw = a.quarter || a.neighbourhood || (dRaw !== a.suburb ? a.suburb : "") || a.village || "";
  return { lat: +j.lat, lng: +j.lon, address: j.display_name || "", region: normProvince(a.state || a.province || a.city || ""), district: normUnit(dRaw), area: normUnit(aRaw) };
}

/* ---------- định tuyến: #/v/<vùng>/<quận>/<khu>?p=<giá>&l=<danh sách> ---------- */
const st = { path: [], p: null, l: null, q: "", sel: null };
const encSeg = s => (s === "" ? "~" : encodeURIComponent(s));
const decSeg = s => (s === "~" ? "" : decodeURIComponent(s));
function readHash() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, qs] = h.split("?");
  const seg = path.split("/").filter(x => x !== "");
  st.path = seg[0] === "v" ? seg.slice(1, 4).map(decSeg) : [];
  const sp = new URLSearchParams(qs || "");
  st.p = sp.has("p") ? +sp.get("p") : null;
  st.l = sp.get("l");
}
function hashFor(path, p = st.p, l = st.l) {
  const sp = new URLSearchParams();
  if (p != null) sp.set("p", p);
  if (l) sp.set("l", l);
  const q = sp.toString();
  return "#/" + (path.length ? "v/" + path.map(encSeg).join("/") : "") + (q ? "?" + q : "");
}
function go(path, p = st.p, l = st.l) {
  const h = hashFor(path, p, l);
  if (location.hash === h) render(); else location.hash = h;
}
const up = () => go(st.path.slice(0, -1));

/* ---------- hiển thị ---------- */
const main = $("#main");
function colorFor(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return PALETTE[Math.abs(h) % PALETTE.length]; }
function initials(name) {
  const core = name.replace(/^(TP\.|Thành phố|Tỉnh|Quận|Huyện|Phường|Xã|Thị xã|Thị trấn)\s*/i, "").trim() || name;
  if (/^\d+\w?$/.test(core)) return core;
  const w = core.split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w.slice(0, 3).map(x => x[0]).join("") : core.slice(0, 2)).toUpperCase();
}
function inScope(p, path) { return path.every((v, i) => (p[FIELDS[i]] || "") === v); }
function priceCounts(list) { const c = [0, 0, 0, 0, 0]; for (const p of list) c[p.price || 0]++; return c; }
function barHtml(c) {
  const tot = c.reduce((a, b) => a + b, 0) || 1;
  return `<div class="bar" aria-hidden="true">${TIER_ORDER.filter(t => c[t]).map(t => `<i style="width:${(c[t] / tot) * 100}%;background:${tierVar(t)}"></i>`).join("")}</div>`;
}
function crumbs() {
  const nav = $("#crumbs");
  let h = `<button class="brand${st.path.length ? "" : " cur"}" data-go="0"><span class="logo">${I.logo}</span>Sổ Địa Điểm</button>`;
  st.path.forEach((v, i) => { h += `<span class="sep">›</span><button data-go="${i + 1}" class="${i === st.path.length - 1 ? "cur" : ""}">${esc(v || NONE[i])}</button>`; });
  nav.innerHTML = h;
  $("#back").hidden = !st.path.length && !st.q;
  nav.scrollLeft = nav.scrollWidth;
}
function tabsHtml(scope) {
  const T = tiers(), c = priceCounts(scope);
  let h = `<div class="tabs" role="toolbar" aria-label="Lọc theo giá"><button class="tab" data-p="" aria-pressed="${st.p == null}">Mọi mức giá <span class="n">${scope.length}</span></button>`;
  for (const t of TIER_ORDER) h += `<button class="tab" data-p="${t}" aria-pressed="${st.p === t}" style="--tc:${tierVar(t)}" ${c[t] || st.p === t ? "" : "disabled"}><span class="sym">${T[t].sym}</span>${esc(T[t].name)} <span class="n">${c[t]}</span></button>`;
  h += "</div>";
  const lists = [...new Set(db.places.flatMap(p => p.lists || []))].sort(cmpVi);
  if (lists.length > 1) {
    h += `<div class="tabs sm" role="toolbar" aria-label="Lọc theo danh sách"><button class="tab" data-l="" aria-pressed="${!st.l}">Mọi danh sách</button>`;
    for (const l of lists) h += `<button class="tab" data-l="${esc(l)}" aria-pressed="${st.l === l}">${esc(l)}</button>`;
    h += "</div>";
  }
  return `<div class="filters">${h}</div>`;
}
function rowHtml(p, level) {
  const T = tiers();
  const parts = [];
  if (level < 3) for (let i = 2; i >= level; i--) if (p[FIELDS[i]]) parts.push(p[FIELDS[i]]);
  const sub = parts.length ? parts.join(" · ") : (p.address || "");
  const sel = st.sel && st.sel.has(p.id);
  return `<div class="row${sel ? " sel" : ""}" data-id="${p.id}">
    ${st.sel ? `<input type="checkbox" class="chk" data-chk="${p.id}" ${sel ? "checked" : ""} aria-label="Chọn ${esc(p.name)}">` : ""}
    <button class="main" data-open="${p.id}"><b>${esc(p.name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}${p.note ? `<small class="note">${esc(p.note.split("\n")[0])}</small>` : ""}${p.lists && p.lists.length ? `<span class="lists">${p.lists.map(l => `<span>${esc(l)}</span>`).join("")}</span>` : ""}</button>
    <span class="tag" style="--tc:${tierVar(p.price || 0)}" title="${esc(T[p.price || 0].name)}">${T[p.price || 0].sym}</span>
    <a class="ic" href="${esc(mapLink(p))}" target="_blank" rel="noopener" title="Mở trong Google Maps" aria-label="Mở ${esc(p.name)} trong Google Maps">${I.pin}</a>
  </div>`;
}
function tierSections(list, level) {
  const T = tiers();
  const groups = TIER_ORDER.map(t => ({ t, items: list.filter(p => (p.price || 0) === t).sort((a, b) => cmpVi(a.name, b.name)) })).filter(g => g.items.length);
  if (!groups.length) return `<div class="empty">Không có địa điểm nào khớp bộ lọc.</div>`;
  return groups.map(g => `<details class="tier" open style="--tc:${tierVar(g.t)}">
    <summary>${I.chev}<span class="tag">${T[g.t].sym}</span><h3>${esc(T[g.t].name)}</h3><span class="n">${g.items.length}</span></summary>
    ${g.items.map(p => rowHtml(p, level)).join("")}
  </details>`).join("");
}
function childCards(scope, level) {
  const f = FIELDS[level];
  const map = new Map();
  for (const p of scope) { const k = p[f] || ""; if (!map.has(k)) map.set(k, []); map.get(k).push(p); }
  let keys = [...map.keys()];
  if (level === 0) keys.sort((a, b) => (a === "") - (b === "") || map.get(b).length - map.get(a).length || cmpVi(a, b));
  else keys.sort((a, b) => (a === "") - (b === "") || cmpVi(a, b));
  return keys.map(k => {
    const items = map.get(k);
    const subs = level < 2 ? new Set(items.map(p => p[FIELDS[level + 1]]).filter(Boolean)).size : 0;
    const name = k || NONE[level];
    const c = colorFor(name);
    const small = k ? (subs ? `${subs} ${LEVELS[level + 1].toLowerCase()} · ` : "") + `${items.length} địa điểm` : (level === 0 ? "Cần gán vùng / quận / khu" : `${items.length} địa điểm`);
    return `<button class="nbc${k ? "" : " ghost"}" style="--c:${c}" data-child="${esc(encSeg(k))}">
      <span class="glyph">${k ? esc(initials(name)) : "?"}</span>
      <span class="cnt">${items.length}</span>
      <h3>${esc(name)}</h3><small>${esc(small)}</small>${barHtml(priceCounts(items))}
    </button>`;
  }).join("");
}
function filtered(list) {
  return list.filter(p => (st.p == null || (p.price || 0) === st.p) && (!st.l || (p.lists || []).includes(st.l)));
}
function render() {
  updateDatalists();
  crumbs();
  if (st.q) return renderSearch();
  const level = st.path.length;
  const scopeAll = db.places.filter(p => inScope(p, st.path));
  const scopeList = db.places.filter(p => inScope(p, st.path) && (!st.l || (p.lists || []).includes(st.l)));
  const scope = filtered(scopeAll);
  let h = "";
  if (level === 0) {
    if (!db.places.length) { main.innerHTML = welcomeHtml(); renderSelbar(); return; }
    const regions = new Set(db.places.map(p => p.region).filter(Boolean)).size;
    const unsorted = db.places.filter(p => !p.region).length, noPrice = db.places.filter(p => !p.price).length;
    h += `<section class="head"><div class="t"><span class="kicker">Mục lục</span><h1>Các vùng đã lưu</h1><p>Bấm vào một vùng để mở; bấm ‹ hoặc Esc để quay ra.</p></div>
      <div class="acts"><button class="pill" data-act="select">${I.check}Chọn nhiều</button></div></section>
      <div class="stats"><div class="stat"><b>${db.places.length}</b><small>địa điểm</small></div><div class="stat"><b>${regions}</b><small>vùng</small></div>
      ${unsorted ? `<button class="stat" data-child="~"><b>${unsorted}</b><small>chưa phân vùng ›</small></button>` : ""}
      ${noPrice ? `<button class="stat" data-act="noprice"><b>${noPrice}</b><small>chưa rõ giá ›</small></button>` : ""}</div>`;
    if (db.places.some(p => p.src === "demo")) h += `<div class="demo-note"><span>Đang có <b>dữ liệu mẫu</b> để xem thử. Nhập dữ liệu thật từ Google Maps rồi xóa mẫu đi.</span><button class="pill" data-act="cleardemo">${I.trash}Xóa dữ liệu mẫu</button></div>`;
    h += tabsHtml(scopeList);
    h += `<div class="grid">${childCards(scope, 0)}<button class="nbc add" data-act="import">${I.plus}<span>Thêm / nhập địa điểm</span></button></div>`;
    if (!scope.length) h += `<div class="empty">Không có địa điểm nào khớp bộ lọc.</div>`;
  } else {
    const name = st.path[level - 1] || NONE[level - 1];
    const meta = [`${scope.length}${scope.length !== scopeAll.length ? "/" + scopeAll.length : ""} địa điểm`];
    if (level < 3) { const n = new Set(scopeAll.map(p => p[FIELDS[level]]).filter(Boolean)).size; if (n) meta.unshift(`${n} ${LEVELS[level].toLowerCase()}`); }
    h += `<section class="head"><div class="t"><span class="kicker">${LEVELS[level - 1]}</span><h1>${esc(name)}</h1><p>${esc(meta.join(" · "))}</p></div>
      <div class="acts"><button class="pill" data-act="up">${I.up}Quay ra</button><button class="pill" data-act="select">${I.check}${st.sel ? "Thôi chọn" : "Chọn nhiều"}</button><button class="pill" data-act="addhere">${I.plus}Thêm vào đây</button></div></section>`;
    h += tabsHtml(scopeList);
    if (level < 3) {
      const keys = new Set(scope.map(p => p[FIELDS[level]] || ""));
      if (keys.size > 1 || (keys.size === 1 && !keys.has(""))) {
        h += `<div class="sec-h"><h2>${LEVELS[level]} trong ${esc(name)}</h2><span class="line"></span></div><div class="grid">${childCards(scope, level)}</div>`;
      }
    }
    h += `<div class="sec-h"><h2>Theo mức giá</h2><span class="line"></span>${st.sel ? `<button class="pill" data-act="selall">Chọn tất cả ${scope.length}</button>` : ""}</div>`;
    h += tierSections(scope, level);
  }
  main.innerHTML = h;
  renderSelbar();
}
function renderSearch() {
  const terms = fold(st.q).split(/\s+/).filter(Boolean);
  const hits = db.places.filter(p => { const hay = fold([p.name, p.address, p.note, p.region, p.district, p.area, (p.lists || []).join(" ")].join(" ")); return terms.every(t => hay.includes(t)); });
  const byRegion = new Map();
  for (const p of hits.sort((a, b) => cmpVi(a.name, b.name))) { const k = p.region || ""; if (!byRegion.has(k)) byRegion.set(k, []); byRegion.get(k).push(p); }
  let h = `<section class="head"><div class="t"><span class="kicker">Tìm kiếm</span><h1>“${esc(st.q)}”</h1><p>${hits.length} kết quả</p></div><div class="acts"><button class="pill" data-act="clearq">${I.x}Xóa tìm kiếm</button></div></section>`;
  if (!hits.length) h += `<div class="empty">Không tìm thấy. Thử từ khóa khác (không cần gõ dấu).</div>`;
  else h += `<div class="tier">${[...byRegion.keys()].sort((a, b) => (a === "") - (b === "") || cmpVi(a, b)).map(k => `<div class="group-h">${esc(k || NONE[0])}</div>${byRegion.get(k).map(p => rowHtml(p, 1)).join("")}`).join("")}</div>`;
  main.innerHTML = h;
  renderSelbar();
}
function welcomeHtml() {
  return `<section class="hero"><span class="kicker">Sổ địa điểm</span><h1>Gom mọi chỗ đã lưu trên Google Maps vào một cuốn sổ</h1>
    <p>Địa điểm được xếp theo <b>Vùng › Quận › Khu</b>; trong mỗi vùng chia theo <b>mức giá</b>. Bấm vào để mở, bấm ra để quay lại — như lật sổ.</p>
    <ol><li>Tải dữ liệu đã lưu từ <b>Google Takeout</b> (tệp .zip).</li><li>Thả tệp vào đây — trang tự tách vùng / quận / khu từ địa chỉ và đoán giá từ ghi chú.</li><li>Bổ sung chỗ còn thiếu bằng vài cú bấm.</li></ol>
    <div class="acts"><button class="pill primary" data-act="import">${I.plus}Nhập từ Google Maps</button><button class="pill" data-act="manual">Thêm thủ công</button><button class="pill" data-act="demo">${I.map}Xem thử dữ liệu mẫu</button></div>
    <p class="hint">Dữ liệu chỉ lưu trong trình duyệt của bạn. Nhớ tải bản sao lưu ở mục Cài đặt.</p></section>`;
}

/* ---------- chọn nhiều ---------- */
function renderSelbar() {
  const bar = $("#selbar");
  if (!st.sel) { bar.hidden = true; return; }
  bar.hidden = false;
  const n = st.sel.size;
  bar.innerHTML = `<span class="n">${n} đã chọn</span>
    <button class="pill" data-act="bulkloc" ${n ? "" : "disabled"}>${I.map}Gán vùng</button>
    <button class="pill" data-act="bulkprice" ${n ? "" : "disabled"}>₫ Gán giá</button>
    <button class="pill danger" data-act="bulkdel" ${n ? "" : "disabled"}>${I.trash}Xóa</button>
    <button class="ic" data-act="select" title="Thôi chọn" aria-label="Thôi chọn">${I.x}</button>`;
}

/* ---------- gợi ý nhập ---------- */
function updateDatalists(r, d) {
  const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort(cmpVi).map(v => `<option value="${esc(v)}">`).join("");
  $("#dlRegion").innerHTML = uniq(db.places.map(p => p.region));
  $("#dlDistrict").innerHTML = uniq(db.places.filter(p => !r || p.region === r).map(p => p.district));
  $("#dlArea").innerHTML = uniq(db.places.filter(p => (!r || p.region === r) && (!d || p.district === d)).map(p => p.area));
  $("#dlList").innerHTML = uniq(db.places.flatMap(p => p.lists || []));
}
function locFields(v, prefix = "") {
  return `<div class="g3">
    <label class="fld">Vùng (tỉnh/TP)<input name="${prefix}region" list="dlRegion" value="${esc(v.region || "")}" placeholder="VD: TP. Hồ Chí Minh"></label>
    <label class="fld">Quận / huyện<input name="${prefix}district" list="dlDistrict" value="${esc(v.district || "")}" placeholder="VD: Quận 1"></label>
    <label class="fld">Khu / phường<input name="${prefix}area" list="dlArea" value="${esc(v.area || "")}" placeholder="VD: Bến Nghé"></label></div>`;
}
function priceChips(cur, attr = "data-price") {
  const T = tiers();
  return `<div class="chips" role="radiogroup" aria-label="Mức giá">${TIER_ORDER.map(t => `<button type="button" class="chip" ${attr}="${t}" role="radio" aria-pressed="${(cur || 0) === t}" aria-checked="${(cur || 0) === t}" style="--tc:${tierVar(t)}"><b>${T[t].sym}</b>${esc(T[t].name)}</button>`).join("")}</div>`;
}
function wireLocSuggest(root) {
  const r = $("[name$=region]", root), d = $("[name$=district]", root);
  const upd = () => updateDatalists(r.value.trim(), d.value.trim());
  r.addEventListener("focus", upd); d.addEventListener("focus", upd); $("[name$=area]", root).addEventListener("focus", upd);
}

/* ---------- bảng chi tiết ---------- */
const sheet = $("#sheet"), sheetBody = $("#sheetBody");
let sheetId = null;
function openPlace(id) {
  const p = byId(id); if (!p) return;
  sheetId = id;
  sheetBody.innerHTML = `
    <div class="panel-h"><span class="kicker k">Chi tiết địa điểm</span><a class="pill" href="${esc(mapLink(p))}" target="_blank" rel="noopener">${I.pin}Mở Google Maps</a><button class="ic" data-close title="Đóng (Esc)" aria-label="Đóng">${I.x}</button></div>
    <label class="fld">Tên<input class="big" name="name" value="${esc(p.name)}"></label>
    <div class="fld">Mức giá${priceChips(p.price)}</div>
    ${locFields(p)}
    <div class="btns"><button class="pill" data-act="reparse">${I.wand}Tách lại từ địa chỉ</button><button class="pill" data-act="lookup">${I.map}Tìm vị trí tự động</button></div>
    <p class="hint" id="lkHint">“Tìm vị trí tự động” hỏi OpenStreetMap theo ${p.lat != null ? "tọa độ" : "tên"} của địa điểm — kiểm tra lại kết quả.</p>
    <label class="fld">Địa chỉ<textarea name="address" rows="2">${esc(p.address)}</textarea></label>
    <label class="fld">Ghi chú (giá, món ngon, giờ mở cửa…)<textarea name="note" rows="3">${esc(p.note)}</textarea></label>
    <label class="fld">Danh sách (cách nhau bằng dấu phẩy)<input name="lists" list="dlList" value="${esc((p.lists || []).join(", "))}"></label>
    <label class="fld">Link Google Maps<input name="url" value="${esc(p.url)}" placeholder="https://maps.app.goo.gl/…"></label>
    <div class="btns"><button class="pill primary" data-close>${I.check}Xong</button><button class="pill danger" data-act="del">${I.trash}Xóa địa điểm</button></div>
    <p class="hint">Mọi thay đổi được lưu ngay.</p>`;
  wireLocSuggest(sheetBody);
  sheet.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeSheet() { if (sheet.contains(document.activeElement)) document.activeElement.blur(); sheet.classList.remove("open"); sheetId = null; document.body.style.overflow = ""; render(); }
function setField(p, name, val) {
  if (name === "lists") p.lists = [...new Set(val.split(",").map(s => s.trim()).filter(Boolean))];
  else if (FIELDS.includes(name)) p[name] = name === "region" ? normProvince(val) : normUnit(val);
  else if (name === "name") p.name = val.trim() || p.name;
  else p[name] = val.trim();
  if (name === "url") { const c = coordsFromUrl(p.url); if (c) Object.assign(p, c); }
  if (name === "note" && !p.price) { p.price = guessPrice(p.note); syncChips(sheetBody, p.price); }
  p.updatedAt = Date.now();
  save();
}
function syncChips(root, v) { $$("[data-price]", root).forEach(b => { const on = +b.dataset.price === v; b.setAttribute("aria-pressed", on); b.setAttribute("aria-checked", on); }); }
sheetBody.addEventListener("change", e => {
  const p = byId(sheetId); const n = e.target.name;
  if (!p || !n) return;
  setField(p, n, e.target.value);
  if (FIELDS.includes(n)) e.target.value = p[n];
});
sheetBody.addEventListener("click", async e => {
  const p = byId(sheetId); if (!p) return;
  const pb = e.target.closest("[data-price]");
  if (pb) { p.price = +pb.dataset.price; p.updatedAt = Date.now(); save(); syncChips(sheetBody, p.price); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  if (a.dataset.act === "del") {
    if (!confirm(`Xóa “${p.name}” khỏi sổ?`)) return;
    db.places = db.places.filter(x => x.id !== p.id); save(); closeSheet(); toast("Đã xóa"); return;
  }
  if (a.dataset.act === "reparse") {
    const addr = $("[name=address]", sheetBody).value;
    if (!addr.trim()) return toast("Chưa có địa chỉ để tách");
    Object.assign(p, parseAddress(addr)); p.address = addr.trim(); save();
    FIELDS.forEach(f => $(`[name=${f}]`, sheetBody).value = p[f]);
    toast("Đã tách: " + ([p.area, p.district, p.region].filter(Boolean).join(", ") || "không nhận ra"));
    return;
  }
  if (a.dataset.act === "lookup") {
    const hint = $("#lkHint", sheetBody); a.disabled = true; hint.textContent = "Đang hỏi OpenStreetMap…";
    try {
      const r = await lookup(p);
      if (!r) { hint.textContent = "Không tìm thấy. Hãy nhập tay vùng / quận / khu."; return; }
      if (p.lat == null) { p.lat = r.lat; p.lng = r.lng; }
      if (!p.address) p.address = r.address;
      for (const f of FIELDS) if (r[f]) p[f] = r[f];
      p.updatedAt = Date.now(); save();
      FIELDS.forEach(f => $(`[name=${f}]`, sheetBody).value = p[f]);
      $("[name=address]", sheetBody).value = p.address;
      hint.textContent = "Đã điền theo OpenStreetMap: " + (r.address || "") + " — sửa lại nếu chưa đúng.";
    } catch (err) { hint.textContent = "Không tìm được: " + err.message; }
    finally { a.disabled = false; }
  }
});

/* ---------- hộp thoại ---------- */
const modal = $("#modal");
let modalBody = $("#modalBody");
let modalClose = null;
function openModal(html, label, onClose) {
  const fresh = modalBody.cloneNode(false); modalBody.replaceWith(fresh); modalBody = fresh; // bỏ các trình nghe cũ
  modalBody.innerHTML = html; modalBody.setAttribute("aria-label", label || "");
  modal.classList.add("open"); document.body.style.overflow = "hidden"; modalClose = onClose || null;
  const f = $("input,button:not([data-close])", modalBody); if (f && matchMedia("(pointer:fine)").matches) f.focus();
}
function closeModal() { modal.classList.remove("open"); document.body.style.overflow = ""; if (modalClose) modalClose(); modalClose = null; }
const dlgHead = t => `<div class="panel-h"><h2>${t}</h2><button class="ic" data-close aria-label="Đóng">${I.x}</button></div>`;

function openImport(tab = "takeout", preset = {}) {
  openModal(`${dlgHead("Thêm địa điểm")}
    <div class="seg" role="tablist"><button data-tab="takeout" aria-pressed="${tab === "takeout"}">Nhập từ Google Maps</button><button data-tab="manual" aria-pressed="${tab === "manual"}">Thêm thủ công</button></div>
    <div data-pane="takeout" ${tab === "takeout" ? "" : "hidden"} style="display:grid;gap:14px">
      <ol class="steps">
        <li>Mở <a href="https://takeout.google.com/" target="_blank" rel="noopener"><b>takeout.google.com</b></a> → bấm <b>Bỏ chọn tất cả</b>.</li>
        <li>Tích <b>Đã lưu</b> (các danh sách: Muốn đến, Yêu thích, danh sách tự tạo) và <b>Maps (địa điểm của bạn)</b> (địa điểm gắn sao).</li>
        <li><b>Bước tiếp theo</b> → <b>Tạo bản xuất</b> → tải tệp <b>.zip</b> từ email Google gửi.</li>
        <li>Thả cả tệp .zip (hoặc các tệp .csv / <i>Saved Places.json</i> bên trong) vào ô dưới.</li>
      </ol>
      <label class="drop" id="drop"><svg class="i" viewBox="0 0 24 24" style="width:30px;height:30px"><path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
        <span><b>Kéo thả tệp vào đây</b> hoặc bấm để chọn</span><small>.zip · .csv · .json — đọc ngay trên máy bạn</small>
        <input type="file" id="file" multiple accept=".zip,.csv,.json,.geojson" hidden></label>
      <div id="impResult" hidden class="result"></div>
      <p class="hint">Danh sách .csv của Google thường không có địa chỉ: những mục đó vào ô <b>Chưa phân vùng</b>. Mở ô đó, bấm <b>Chọn nhiều</b> → <b>Gán vùng</b> để xếp cả loạt, hoặc dùng “Tìm vị trí tự động”.</p>
    </div>
    <form data-pane="manual" ${tab === "manual" ? "" : "hidden"} id="manForm" style="display:grid;gap:12px">
      <label class="fld">Link Google Maps (dán vào, có thể bỏ trống)<input name="url" placeholder="https://www.google.com/maps/place/…"></label>
      <label class="fld">Tên địa điểm *<input name="name" required></label>
      <label class="fld">Địa chỉ (dán vào sẽ tự tách vùng / quận / khu)<input name="address" placeholder="12 Lý Tự Trọng, Bến Nghé, Quận 1, TP. Hồ Chí Minh"></label>
      ${locFields(preset)}
      <div class="fld">Mức giá${priceChips(0, "data-mprice")}</div>
      <label class="fld">Ghi chú<textarea name="note" rows="2" placeholder="VD: phở bò 60k, mở tới 22h"></textarea></label>
      <label class="fld">Danh sách<input name="lists" list="dlList" placeholder="VD: Muốn đến"></label>
      <div class="btns"><button class="pill primary" type="submit">${I.plus}Thêm vào sổ</button></div>
    </form>`, "Thêm địa điểm");
  let mprice = 0, priceTouched = false;
  modalBody.addEventListener("click", e => {
    const t = e.target.closest("[data-tab]");
    if (t) { $$("[data-tab]", modalBody).forEach(b => b.setAttribute("aria-pressed", b === t)); $$("[data-pane]", modalBody).forEach(p => p.hidden = p.dataset.pane !== t.dataset.tab); }
    const pb = e.target.closest("[data-mprice]");
    if (pb) { mprice = +pb.dataset.mprice; priceTouched = true; $$("[data-mprice]", modalBody).forEach(b => b.setAttribute("aria-pressed", +b.dataset.mprice === mprice)); }
  });
  const drop = $("#drop", modalBody), file = $("#file", modalBody), res = $("#impResult", modalBody);
  const run = async files => {
    if (!files.length) return;
    res.hidden = false; res.innerHTML = `<span style="display:flex;gap:8px;align-items:center"><span class="spin"></span>Đang đọc ${files.length} tệp…</span>`;
    const o = await importFiles([...files]);
    const unsorted = db.places.filter(p => !p.region).length;
    res.innerHTML = `<b>Xong!</b> Thêm mới <b>${o.add}</b>, cập nhật <b>${o.upd}</b> địa điểm từ ${o.files} danh sách.${unsorted ? `<br>${unsorted} địa điểm chưa có vùng — <a href="${hashFor(["" ])}" data-close>mở ô Chưa phân vùng</a>.` : ""}${o.err.length ? `<br><small style="color:var(--t4)">${o.err.map(esc).join("<br>")}</small>` : ""}`;
  };
  file.addEventListener("change", () => run(file.files));
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => run(e.dataTransfer.files));
  const form = $("#manForm", modalBody);
  const F = k => form.elements[k];
  wireLocSuggest(form);
  F("url").addEventListener("change", () => { const n = nameFromUrl(F("url").value); if (n && !F("name").value) F("name").value = n; });
  F("address").addEventListener("change", () => {
    const r = parseAddress(F("address").value);
    for (const f of FIELDS) if (r[f] && !F(f).value) F(f).value = r[f];
  });
  F("note").addEventListener("change", () => {
    if (priceTouched) return;
    mprice = guessPrice(F("note").value);
    $$("[data-mprice]", modalBody).forEach(b => b.setAttribute("aria-pressed", +b.dataset.mprice === mprice));
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = k => F(k).value.trim();
    const c = coordsFromUrl(v("url")) || {};
    const out = { add: 0, upd: 0 };
    const lists = v("lists").split(",").map(s => s.trim()).filter(Boolean);
    const p = upsert({ name: v("name"), url: v("url"), address: v("address"), note: v("note"), lat: c.lat ?? null, lng: c.lng ?? null, price: mprice,
      loc: { region: normProvince(v("region")), district: normUnit(v("district")), area: normUnit(v("area")) }, src: "manual" }, lists[0] || "", out);
    for (const l of lists.slice(1)) if (!p.lists.includes(l)) p.lists.push(l);
    save(); closeModal(); render();
    toast(out.add ? `Đã thêm “${p.name}”` : `“${p.name}” đã có trong sổ — đã cập nhật`);
  });
}

function openSettings() {
  const [a, b, c] = db.th;
  const withCoords = db.places.filter(p => !p.region && p.lat != null).length;
  openModal(`${dlgHead("Cài đặt & sao lưu")}
    <div class="fld">Mốc giá (nghìn đồng / người)
      <div class="g3"><input type="number" min="1" name="t0" value="${a}" aria-label="Mốc 1"><input type="number" min="1" name="t1" value="${b}" aria-label="Mốc 2"><input type="number" min="1" name="t2" value="${c}" aria-label="Mốc 3"></div></div>
    <p class="hint" id="thPrev"></p>
    <div class="btns"><button class="pill" data-s="regprice">${I.wand}Đoán lại giá từ ghi chú (mục chưa rõ giá)</button><button class="pill" data-s="reparse">${I.wand}Tách lại vùng từ địa chỉ (mục chưa phân vùng)</button></div>
    <div class="btns"><button class="pill" data-s="osm" ${withCoords ? "" : "disabled"}>${I.map}Tự tìm vùng qua OpenStreetMap (${withCoords} mục có tọa độ)</button></div>
    <div class="progress" id="osmProg" hidden><i></i></div><p class="hint" id="osmHint"></p>
    <hr style="border:0;border-top:1px solid var(--line);margin:0;width:100%">
    <div class="btns"><button class="pill primary" data-s="backup">Tải bản sao lưu (.json)</button>
      <label class="pill" style="cursor:pointer">Khôi phục từ tệp<input type="file" accept=".json" hidden id="restoreFile"></label>
      <button class="pill danger" data-s="wipe">${I.trash}Xóa toàn bộ</button></div>
    <p class="hint">Dữ liệu nằm trong trình duyệt của máy này. Đổi máy: tải bản sao lưu rồi khôi phục trên máy mới (hoặc thả tệp .json vào ô Nhập).</p>`, "Cài đặt", () => render());
  let stop = false;
  modalClose = () => { stop = true; render(); };
  const prev = () => { const T = tiers(); $("#thPrev", modalBody).textContent = TIER_ORDER.slice(0, 4).map(t => T[t].sym + " " + T[t].name).join(" · "); };
  prev();
  modalBody.addEventListener("change", e => {
    if (/^t\d$/.test(e.target.name)) {
      const v = [0, 1, 2].map(i => Math.max(1, +$(`[name=t${i}]`, modalBody).value || 1)).sort((x, y) => x - y);
      db.th = v; save(); prev();
    }
    if (e.target.id === "restoreFile" && e.target.files[0]) {
      e.target.files[0].text().then(t => {
        const j = JSON.parse(t);
        if (j.app !== "sodiadiem" || !Array.isArray(j.places)) throw new Error("không phải bản sao lưu Sổ Địa Điểm");
        if (!confirm(`Thay toàn bộ sổ hiện tại (${db.places.length} mục) bằng bản sao lưu (${j.places.length} mục)?`)) return;
        db = { places: j.places, th: j.th || db.th }; save(); closeModal(); toast("Đã khôi phục");
      }).catch(err => toast("Lỗi: " + err.message));
    }
  });
  modalBody.addEventListener("click", async e => {
    const s = e.target.closest("[data-s]"); if (!s) return;
    const k = s.dataset.s;
    if (k === "regprice") { let n = 0; for (const p of db.places) if (!p.price) { p.price = guessPrice(p.note); if (p.price) n++; } save(); toast(`Đã đoán giá cho ${n} mục`); }
    if (k === "reparse") { let n = 0; for (const p of db.places) if (!p.region && p.address) { Object.assign(p, parseAddress(p.address)); if (p.region) n++; } save(); toast(`Đã xếp vùng cho ${n} mục`); }
    if (k === "backup") download();
    if (k === "wipe") { if (confirm(`Xóa toàn bộ ${db.places.length} địa điểm? Không hoàn tác được — nên tải sao lưu trước.`)) { db.places = []; save(); closeModal(); toast("Đã xóa toàn bộ"); } }
    if (k === "osm") {
      const todo = db.places.filter(p => !p.region && p.lat != null);
      const bar = $("#osmProg", modalBody), hint = $("#osmHint", modalBody);
      bar.hidden = false; s.disabled = true; let ok = 0;
      for (let i = 0; i < todo.length && !stop; i++) {
        hint.textContent = `Đang tìm ${i + 1}/${todo.length}: ${todo[i].name}`;
        try { const r = await lookup(todo[i]); if (r && r.region) { for (const f of FIELDS) todo[i][f] = r[f]; if (!todo[i].address) todo[i].address = r.address; ok++; save(); } } catch (err) { hint.textContent = err.message; }
        bar.firstChild.style.width = ((i + 1) / todo.length) * 100 + "%";
        await new Promise(r => setTimeout(r, 1100)); // giới hạn 1 yêu cầu/giây của OpenStreetMap
      }
      hint.textContent = `Xong: xếp được ${ok}/${todo.length} mục.`;
    }
  });
}
function download() {
  const blob = new Blob([JSON.stringify({ app: "sodiadiem", version: 1, savedAt: new Date().toISOString(), th: db.th, places: db.places }, null, 1)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `so-dia-diem-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function openBulkLoc() {
  const ids = [...st.sel];
  const pre = {}; FIELDS.forEach((f, i) => pre[f] = st.path[i] || "");
  openModal(`${dlgHead(`Gán vị trí cho ${ids.length} địa điểm`)}${locFields(pre)}
    <p class="hint">Ô nào để trống thì giữ nguyên giá trị cũ của ô đó.</p>
    <div class="btns"><button class="pill primary" data-s="ok">${I.check}Gán</button></div>`, "Gán vị trí");
  wireLocSuggest(modalBody);
  $("[data-s=ok]", modalBody).addEventListener("click", () => {
    const v = { region: normProvince($("[name=region]", modalBody).value), district: normUnit($("[name=district]", modalBody).value), area: normUnit($("[name=area]", modalBody).value) };
    for (const id of ids) { const p = byId(id); if (p) { for (const f of FIELDS) if (v[f]) p[f] = v[f]; p.updatedAt = Date.now(); } }
    save(); st.sel = new Set(); closeModal();
    const left = db.places.filter(p => inScope(p, st.path)).length;
    const dest = []; for (const f of FIELDS) { if (!v[f]) break; dest.push(v[f]); }
    if (!left && dest.length) { st.sel = null; go(dest); } else render();
    toast(`Đã gán cho ${ids.length} địa điểm`);
  });
}
function openBulkPrice() {
  const ids = [...st.sel];
  openModal(`${dlgHead(`Gán mức giá cho ${ids.length} địa điểm`)}${priceChips(-1)}`, "Gán mức giá");
  modalBody.addEventListener("click", e => {
    const b = e.target.closest("[data-price]"); if (!b) return;
    for (const id of ids) { const p = byId(id); if (p) { p.price = +b.dataset.price; p.updatedAt = Date.now(); } }
    save(); st.sel = new Set(); closeModal(); render(); toast(`Đã gán giá cho ${ids.length} địa điểm`);
  });
}

/* ---------- dữ liệu mẫu ---------- */
function loadDemo() {
  const D = [
    ["Phở Hòa Pasteur", "260C Pasteur, Phường 8, Quận 3, Thành phố Hồ Chí Minh, Việt Nam", "Phở bò 85k, đông buổi sáng", "Muốn đến"],
    ["Bánh mì Huỳnh Hoa", "26 Lê Thị Riêng, Phường Phạm Ngũ Lão, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "68k ổ đặc biệt", "Yêu thích"],
    ["Cơm tấm Ba Ghiền", "84 Đặng Văn Ngữ, Phường 10, Quận Phú Nhuận, Thành phố Hồ Chí Minh, Việt Nam", "Sườn khổng lồ ~75k", "Muốn đến"],
    ["The Workshop Coffee", "27 Ngô Đức Kế, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Cà phê pour-over 70-90k", "Yêu thích"],
    ["Ốc Đào", "212B Nguyễn Trãi, Phường Nguyễn Cư Trinh, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Ốc len xào dừa 60k/đĩa", "Muốn đến"],
    ["Anan Saigon", "89 Tôn Thất Đạm, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Tasting menu tầm 2tr", "Muốn đến"],
    ["Bún bò Gánh", "110 Lý Chính Thắng, Phường 8, Quận 3, Thành phố Hồ Chí Minh, Việt Nam", "", "Muốn đến"],
    ["Chè Hà Ký", "138 Châu Văn Liêm, Phường 11, Quận 5, Thành phố Hồ Chí Minh, Việt Nam", "Chè 30k", "Yêu thích"],
    ["Bún chả Hương Liên", "24 Lê Văn Hưu, Phan Chu Trinh, Hai Bà Trưng, Hà Nội, Việt Nam", "Combo Obama 90k", "Muốn đến"],
    ["Phở Thìn Lò Đúc", "13 Lò Đúc, Phạm Đình Hổ, Hai Bà Trưng, Hà Nội, Việt Nam", "Phở tái lăn 70k", "Yêu thích"],
    ["Cà phê Giảng", "39 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội, Việt Nam", "Cà phê trứng 35k", "Yêu thích"],
    ["Chả cá Thăng Long", "21 Đường Thành, Cửa Đông, Hoàn Kiếm, Hà Nội, Việt Nam", "khoảng 200k/người", "Muốn đến"],
    ["Bánh căn Nhà Chung", "1 Nhà Chung, Phường 3, Đà Lạt, Lâm Đồng, Việt Nam", "Bánh căn 40k", "Kế hoạch du lịch"],
    ["Là Việt Coffee", "200 Nguyễn Công Trứ, Phường 8, Đà Lạt, Lâm Đồng, Việt Nam", "", "Kế hoạch du lịch"],
    ["Mì Quảng Bà Mua", "19 Trần Bình Trọng, Hải Châu, Đà Nẵng, Việt Nam", "45k tô đặc biệt", "Kế hoạch du lịch"],
    ["Hải sản Bé Mặn", "Lô 11 Võ Nguyên Giáp, Phước Mỹ, Sơn Trà, Đà Nẵng, Việt Nam", "ăn hải sản ~350k/người", "Kế hoạch du lịch"],
  ];
  const out = { add: 0, upd: 0 };
  for (const [name, address, note, list] of D) upsert({ name, address, note, src: "demo" }, list, out);
  upsert({ name: "Quán lẩu dê (bạn giới thiệu)", note: "chưa rõ ở đâu", src: "demo" }, "Muốn đến", out);
  save(); render(); toast(`Đã thêm ${out.add} địa điểm mẫu`);
}

/* ---------- sự kiện chung ---------- */
let toastT;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); }
document.addEventListener("click", e => {
  if (e.target.closest("[data-close]")) {
    if (e.target.closest("#sheet")) return closeSheet();
    if (e.target.closest("#modal")) return closeModal();
  }
  const g = e.target.closest("[data-go]");
  if (g) { if (st.q) clearSearch(); return go(st.path.slice(0, +g.dataset.go)); }
  const ch = e.target.closest("[data-child]");
  if (ch) return go([...st.path, decSeg(ch.dataset.child)]);
  const tp = e.target.closest("[data-p]");
  if (tp && !tp.disabled) return go(st.path, tp.dataset.p === "" ? null : +tp.dataset.p);
  const tl = e.target.closest("[data-l]");
  if (tl) return go(st.path, st.p, tl.dataset.l || null);
  const chk = e.target.closest("[data-chk]");
  if (chk) { chk.checked ? st.sel.add(chk.dataset.chk) : st.sel.delete(chk.dataset.chk); chk.closest(".row").classList.toggle("sel", chk.checked); renderSelbar(); return; }
  const op = e.target.closest("[data-open]");
  if (op) {
    if (st.sel) { const id = op.dataset.open; st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); render(); return; }
    return openPlace(op.dataset.open);
  }
  const a = e.target.closest("[data-act]");
  if (!a || a.closest("#sheet")) return;
  const act = a.dataset.act;
  if (act === "import") openImport("takeout");
  else if (act === "manual") openImport("manual");
  else if (act === "addhere") { const pre = {}; FIELDS.forEach((f, i) => pre[f] = st.path[i] || ""); openImport("manual", pre); }
  else if (act === "demo") loadDemo();
  else if (act === "cleardemo") { db.places = db.places.filter(p => p.src !== "demo"); save(); go([]); toast("Đã xóa dữ liệu mẫu"); }
  else if (act === "up") up();
  else if (act === "select") { st.sel = st.sel ? null : new Set(); render(); }
  else if (act === "selall") { db.places.filter(p => inScope(p, st.path)).filter(p => filtered([p]).length).forEach(p => st.sel.add(p.id)); render(); }
  else if (act === "bulkloc") openBulkLoc();
  else if (act === "bulkprice") openBulkPrice();
  else if (act === "bulkdel") { if (confirm(`Xóa ${st.sel.size} địa điểm đã chọn?`)) { db.places = db.places.filter(p => !st.sel.has(p.id)); st.sel = new Set(); save(); render(); toast("Đã xóa"); } }
  else if (act === "noprice") go([], 0);
  else if (act === "clearq") clearSearch();
});
$("#back").addEventListener("click", () => { if (st.q) return clearSearch(); up(); });
$("#btnImport").addEventListener("click", () => { const pre = {}; FIELDS.forEach((f, i) => pre[f] = st.path[i] || ""); openImport("takeout", pre); });
$("#btnSettings").addEventListener("click", openSettings);
const qIn = $("#q");
let qT;
qIn.addEventListener("input", () => { clearTimeout(qT); qT = setTimeout(() => { st.q = qIn.value.trim(); render(); }, 150); });
function clearSearch() { qIn.value = ""; st.q = ""; render(); }
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (modal.classList.contains("open")) return closeModal();
    if (sheet.classList.contains("open")) return closeSheet();
    if (st.sel) { st.sel = null; return render(); }
    if (document.activeElement === qIn || st.q) { qIn.blur(); return clearSearch(); }
    if (st.path.length) up();
  } else if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); qIn.focus(); }
});
window.addEventListener("hashchange", () => { readHash(); if (sheet.classList.contains("open")) { sheet.classList.remove("open"); document.body.style.overflow = ""; sheetId = null; } render(); window.scrollTo(0, 0); });

load(); readHash(); render();
window.__sodiadiem = { parseAddress, guessPrice, db: () => db }; // để kiểm thử
})();
