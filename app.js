/* Sổ Địa Điểm — tổng hợp mục đã lưu từ Google Maps theo Vùng › Quận › Khu, loại địa điểm và mức giá (tính từ thực đơn).
   Dữ liệu chỉ nằm trong trình duyệt (localStorage); có sao lưu / khôi phục ra tệp .json. */
(() => {
"use strict";
const LS = "sodiadiem.v1";
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v === "" || v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const cmpVi = (a, b) => a.localeCompare(b, "vi", { numeric: true, sensitivity: "base" });
const LEVELS = ["Vùng", "Quận", "Khu"];
const FIELDS = ["region", "district", "area"];
const NONE = ["Chưa phân vùng", "Chưa rõ quận", "Chưa rõ khu"];
const PALETTE = ["#bfc4ff", "#b2f9e7", "#f4adcf", "#fff3a3", "#f3c8ff", "#a9dcff", "#ffc9b5", "#cdf5b0", "#d7c7ff", "#ffb8d2"];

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
  tag: '<svg class="i" viewBox="0 0 24 24"><path d="M20 12l-8 8-9-9V3h8l9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
  menu: '<svg class="i" viewBox="0 0 24 24"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  cloud: '<svg class="i" viewBox="0 0 24 24"><path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/></svg>',
  sync: '<svg class="i" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.5L20 16M20 20v-4h-4"/></svg>',
  img: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  logo: '<svg class="i" viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z"/><path d="M12 15s-3-2.6-3-5a3 3 0 0 1 6 0c0 2.4-3 5-3 5z"/></svg>',
};

/* ---------- loại địa điểm ---------- */
const CATS = [
  { g: "food", name: "Đồ ăn", icon: "🍽️", items: [["viet", "🍜", "Quán Việt"], ["han", "🥘", "Hàn Quốc"], ["nhat", "🍣", "Nhật Bản"], ["trung", "🥟", "Trung Hoa"], ["thai", "🌶️", "Thái"], ["au", "🍝", "Âu – Mỹ"], ["haisan", "🦐", "Hải sản"], ["chay", "🥗", "Chay"], ["anvat", "🍢", "Ăn vặt"], ["an_khac", "🍽️", "Đồ ăn khác"]] },
  { g: "drink", name: "Đồ uống", icon: "🥤", items: [["cafe", "☕", "Cà phê"], ["tra", "🧋", "Trà – trà sữa"], ["kem", "🍨", "Kem – chè – bánh ngọt"], ["bar", "🍸", "Bar – pub"], ["uong_khac", "🥤", "Đồ uống khác"]] },
  { g: "fun", name: "Vui chơi", icon: "🎡", items: [["khuvuichoi", "🎡", "Khu vui chơi"], ["thamquan", "🏛️", "Tham quan – di tích"], ["thiennhien", "🌿", "Thiên nhiên – cảnh đẹp"], ["giaitri", "🎤", "Giải trí"], ["muasam", "🛍️", "Mua sắm"]] },
  { g: "misc", name: "Khác", icon: "📍", items: [["luutru", "🏨", "Lưu trú"], ["khac", "📍", "Khác"]] },
];
const CAT = {}, CAT_ORDER = [];
for (const G of CATS) for (const [id, icon, name] of G.items) { CAT[id] = { id, icon, name, g: G.g }; CAT_ORDER.push(id); }
const GROUP = Object.fromEntries(CATS.map(G => [G.g, G]));
const NOCAT = { icon: "❔", name: "Chưa phân loại" };
const catInfo = id => CAT[id] || NOCAT;
function catMatch(p, c) {
  if (!c) return true;
  if (c === "_none") return !CAT[p.cat];
  if (GROUP[c]) return !!CAT[p.cat] && CAT[p.cat].g === c;
  return p.cat === c;
}
/* Tự đoán loại từ tên + ghi chú (từ khóa; quy tắc trên được ưu tiên) */
const CAT_RULES = [
  ["kem", [" kem ", "gelato", "ice cream", " chè ", "bingsu", "bánh ngọt", "bakery", "dessert", "tiramisu", "bánh flan", "sữa chua", "yogurt", "tàu hũ", "donut", "cake"]],
  ["cafe", ["cà phê", "cafe", "café", "coffee", "caphe", "ca phe", "espresso", "highlands", "starbucks"]],
  ["tra", ["trà sữa", "tra sua", "milk tea", " tea ", "phúc long", "gong cha", "koi thé", "tocotoco", " trà "]],
  ["bar", [" bar ", " pub ", "beer", " bia ", "cocktail", "rooftop", "lounge", "wine", "brewing"]],
  ["han", ["hàn quốc", "han quoc", "korea", "kimchi", "tokbokki", "tteok", "bibimbap", "gogi", "seoul", "kimbap", "samgyeop", "busan", "k bbq"]],
  ["nhat", [" nhật ", "nhật bản", "japan", "sushi", "sashimi", "ramen", "udon", "izakaya", "takoyaki", "tokyo", "omakase", "yakiniku", "katsu", "osaka", "tempura"]],
  ["trung", ["dim sum", "dimsum", "trung hoa", "hồng kông", "hong kong", "há cảo", "sủi cảo", "vằn thắn", "tứ xuyên", "quảng đông", "haidilao", "mala"]],
  ["thai", [" thái ", " thai ", "tom yum", "tomyum", "bangkok"]],
  ["chay", [" chay ", "vegan", "vegetarian"]],
  ["haisan", ["hải sản", "hai san", "seafood", " ốc ", " cua ", " ghẹ ", "tôm hùm", " hàu "]],
  ["au", ["pizza", "pasta", "steak", "burger", "bistro", "italian", "french", " ý ", "brunch", "beefsteak", "bò bít tết"]],
  ["anvat", ["ăn vặt", "an vat", "bánh tráng", " xiên ", "snack", "bột chiên", "hột vịt lộn", "gỏi cuốn"]],
  ["viet", ["phở", " bún ", "cơm", "bánh mì", "bánh xèo", "hủ tiếu", "mì quảng", "bánh căn", "chả cá", "cao lầu", "bánh cuốn", "bánh canh", " lẩu ", "nướng", "cháo", " xôi ", " gỏi ", " nem ", "bò kho", "bánh bèo", "miến", "bún chả", "bún bò"]],
  ["khuvuichoi", ["khu vui chơi", "công viên", "cong vien", " park ", "đầm sen", "suối tiên", "vinpearl", "sun world", "vinwonders", "thảo cầm viên", " zoo ", "aquarium", "thủy cung", "bà nà", "hills"]],
  ["thamquan", ["bảo tàng", "museum", "di tích", " chùa ", "nhà thờ", " đền ", " lăng ", "pagoda", "temple", "church", "cathedral", " dinh ", "thành cổ", "văn miếu", "chợ bến thành", "phố cổ", "nhà hát"]],
  ["thiennhien", [" hồ ", " núi ", " thác ", " biển ", " bãi ", " đồi ", " rừng ", " đảo ", " vịnh ", "beach", " lake ", "mountain", "falls", " đèo ", "thung lũng", "vườn", "đồng cỏ"]],
  ["giaitri", ["karaoke", "cinema", " cgv ", " rạp ", "bowling", "escape", "board game", " bida ", "billiard", " game ", " spa ", "massage", "lotte cinema"]],
  ["muasam", [" mall ", "plaza", "trung tâm thương mại", "vincom", "aeon", " chợ ", "market", " shop ", " store ", "siêu thị", "outlet"]],
  ["luutru", ["hotel", "khách sạn", "homestay", "hostel", "resort", "villa", "motel", "nhà nghỉ"]],
  ["an_khac", ["nhà hàng", "quán ăn", "restaurant", " quán ", " bếp ", "kitchen", "eatery", " food "]],
];
function guessCat(p) {
  const t = " " + String((p.name || "") + " " + (p.note || "")).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  for (const [id, keys] of CAT_RULES) if (keys.some(k => t.includes(k))) return id;
  return "";
}
function catSelect(cur, name = "cat", auto = false) {
  return `<select name="${name}">${auto ? `<option value="">✨ Tự đoán theo tên</option>` : `<option value="" ${cur ? "" : "selected"}>${NOCAT.icon} ${NOCAT.name}</option>`}${CATS.map(G => `<optgroup label="${G.icon} ${G.name}">${G.items.map(([id, icon, n]) => `<option value="${id}" ${cur === id ? "selected" : ""}>${icon} ${n}</option>`).join("")}</optgroup>`).join("")}</select>`;
}

/* ---------- dữ liệu ---------- */
let db = { places: [], th: [50, 150, 300] };
function migrate(p) {
  if (!Array.isArray(p.menu)) p.menu = parseMenu(p.note);
  if (p.cat === undefined) p.cat = guessCat(p);
  if (!Array.isArray(p.lists)) p.lists = [];
  if (!Array.isArray(p.photos)) p.photos = [];
  delete p.price;
  return p;
}
function load() {
  try {
    const j = JSON.parse(localStorage.getItem(LS) || "null");
    if (j && Array.isArray(j.places)) db = Object.assign({ places: [], th: [50, 150, 300] }, j);
  } catch (e) { /* trình duyệt chặn bộ nhớ: chạy tạm trong phiên */ }
  db.places.forEach(migrate);
  if (!db.del) db.del = {};
  takeSnap();
}
/* Mỗi lần lưu: so với ảnh chụp trước để biết quán nào vừa sửa / vừa xóa (phục vụ đồng bộ nhiều máy). */
let snap = new Map(), snapTh = "";
const keyOf = p => { const { updatedAt, ...r } = p; return JSON.stringify(r); };
function takeSnap() { snap = new Map(db.places.map(p => [p.id, keyOf(p)])); snapTh = JSON.stringify(db.th); }
function save(fromSync = false) {
  if (!fromSync) {
    const now = Date.now(), seen = new Set(); let ch = false;
    db.del = db.del || {};
    for (const p of db.places) { seen.add(p.id); if (snap.get(p.id) !== keyOf(p)) { p.updatedAt = Math.max(now, (p.updatedAt || 0) + 1); ch = true; } }
    for (const id of snap.keys()) if (!seen.has(id)) { db.del[id] = now; ch = true; }
    if (JSON.stringify(db.th) !== snapTh) { db.thAt = now; ch = true; }
    if (ch) { db.dirty = true; scheduleSync(); }
  }
  takeSnap();
  try { localStorage.setItem(LS, JSON.stringify(db)); }
  catch (e) { toast("Không lưu được vào trình duyệt — hãy tải bản sao lưu (Cài đặt)."); }
}
const byId = id => db.places.find(p => p.id === id);

/* ---------- thực đơn & mức giá ---------- */
const fmtK = n => n >= 1000 ? String(+(n / 1000).toFixed(1)).replace(".", ",") + "tr" : String(+n.toFixed(0)) + "k";
function tiers() {
  const [a, b, c] = db.th;
  return [
    { id: 0, sym: "—", name: "Chưa có thực đơn" },
    { id: 1, sym: "₫", name: "Dưới " + fmtK(a) },
    { id: 2, sym: "₫₫", name: fmtK(a) + " – " + fmtK(b) },
    { id: 3, sym: "₫₫₫", name: fmtK(b) + " – " + fmtK(c) },
    { id: 4, sym: "₫₫₫₫", name: "Trên " + fmtK(c) },
  ];
}
const TIER_ORDER = [1, 2, 3, 4, 0];
const tierVar = t => `var(--t${t})`;
function tierOf(k) { const [a, b, c] = db.th; return k < a ? 1 : k < b ? 2 : k < c ? 3 : 4; }
/* Tìm số tiền đầu tiên trong một đoạn chữ: "50k", "120.000đ", "1tr2", "50-80k" → nghìn đồng */
function moneyIn(seg) {
  const s = String(seg).toLowerCase().replace(/(\d+)\s*tr\s*(\d)(?!\d)/g, "$1.$2tr");
  const re = /(\d+(?:[.,]\d+)*)\s*(?:(?:-|–|~|đến|tới)\s*(\d+(?:[.,]\d+)*))?\s*(đồng|nghìn|ngàn|triệu|vnđ|vnd|tr|k|đ)?(?![a-zà-ỹ])/g;
  const conv = x => /^\d{1,3}([.,]\d{3})+$/.test(x) ? +x.replace(/[.,]/g, "") : parseFloat(x.replace(",", "."));
  let m;
  while ((m = re.exec(s))) {
    const u = m[3] || "";
    const ks = [m[1], m[2]].filter(Boolean).map(conv).map(n => {
      if (u === "k" || u === "nghìn" || u === "ngàn") return n;
      if (u === "tr" || u === "triệu") return n * 1000;
      return n >= 1000 ? n / 1000 : null; // 120.000đ, 120000
    }).filter(k => k && k > 0 && k < 100000);
    if (ks.length) return { k: ks.reduce((a, b) => a + b, 0) / ks.length, start: m.index, end: m.index + m[0].length };
  }
  return null;
}
/* Ghi chú / thực đơn dán vào → các món có giá. "Phở bò 60k, trà đá 5k" → 2 món */
function parseMenu(text) {
  const items = [];
  for (let seg of String(text || "").split(/\n|;|,(?!\d{3})|\s[-–•|]\s|\.\s/)) {
    seg = seg.trim();
    if (!seg) continue;
    const m = moneyIn(seg);
    if (!m) continue;
    let name = (seg.slice(0, m.start) + " " + seg.slice(m.end))
      .replace(/(^|\s)\/\s*\S+/g, " ")
      .replace(/(^|\s)(khoảng|tầm|cỡ|chừng|tầm giá|giá chỉ|giá)(?=\s|$)/gi, " ")
      .replace(/\s+/g, " ").replace(/^[\s:~\-–=(),.*•]+|[\s:~\-–=(),.*•]+$/g, "").trim();
    if (!name || /^(người|1 người|suất)$/i.test(name)) name = "Giá tham khảo";
    items.push({ name: name[0].toUpperCase() + name.slice(1), price: Math.round(m.k * 10) / 10 });
  }
  return items;
}
function menuStats(p) {
  const v = (p.menu || []).map(i => +i.price).filter(x => x > 0);
  if (!v.length) return { n: 0, tier: 0 };
  const avg = v.reduce((a, b) => a + b, 0) / v.length;
  return { n: v.length, avg, min: Math.min(...v), max: Math.max(...v), tier: tierOf(avg) };
}
const ptier = p => menuStats(p).tier;
const rangeText = s => !s.n ? "" : s.min === s.max ? fmtK(s.min) : fmtK(s.min) + "–" + fmtK(s.max);
function priceInput(v) {
  v = String(v || "").trim();
  if (!v) return 0;
  const m = moneyIn(/[a-zđ]/i.test(v) ? v : v + (/^\d{1,3}([.,]\d{3})+$|^\d{4,}$/.test(v) ? "" : "k"));
  return m ? Math.round(m.k * 10) / 10 : 0;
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
    if (!ex.menu.length) ex.menu = raw.menu && raw.menu.length ? raw.menu : parseMenu(ex.note);
    if (!ex.cat) ex.cat = raw.cat || guessCat(ex);
    ex.updatedAt = Date.now();
    out.upd++;
    return ex;
  }
  const loc = raw.loc || parseAddress(raw.address, raw.cc);
  const p = {
    id: uid(), name: raw.name || "Địa điểm không tên", address: raw.address || "", note,
    url: raw.url || "", lat: raw.lat ?? null, lng: raw.lng ?? null,
    lists: list ? [list] : [], region: loc.region || "", district: loc.district || "", area: loc.area || "",
    menu: raw.menu && raw.menu.length ? raw.menu : parseMenu(note), cat: "",
    addedAt: Date.now(), updatedAt: Date.now(), src: raw.src || "import",
  };
  p.cat = raw.cat || guessCat(p);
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
      migrate(p);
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

/* ---------- định tuyến: #/v/<vùng>/<quận>/<khu>?p=<giá>&c=<loại>&l=<danh sách>&g=loai ---------- */
const st = { path: [], p: null, c: "", l: null, g: "gia", q: "", sel: null };
const encSeg = s => (s === "" ? "~" : encodeURIComponent(s));
const decSeg = s => (s === "~" ? "" : decodeURIComponent(s));
function readHash() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, qs] = h.split("?");
  const seg = path.split("/").filter(x => x !== "");
  st.path = seg[0] === "v" ? seg.slice(1, 4).map(decSeg) : [];
  const sp = new URLSearchParams(qs || "");
  st.p = sp.has("p") ? +sp.get("p") : null;
  st.c = sp.get("c") || "";
  st.l = sp.get("l");
  st.g = sp.get("g") === "loai" ? "loai" : "gia";
}
function hashFor(path, o = {}) {
  const v = Object.assign({ p: st.p, c: st.c, l: st.l, g: st.g }, o);
  const sp = new URLSearchParams();
  if (v.p != null) sp.set("p", v.p);
  if (v.c) sp.set("c", v.c);
  if (v.l) sp.set("l", v.l);
  if (v.g === "loai") sp.set("g", "loai");
  const q = sp.toString();
  return "#/" + (path.length ? "v/" + path.map(encSeg).join("/") : "") + (q ? "?" + q : "");
}
function go(path, o) {
  const h = hashFor(path, o);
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
function priceCounts(list) { const c = [0, 0, 0, 0, 0]; for (const p of list) c[ptier(p)]++; return c; }
function barHtml(c) {
  const tot = c.reduce((a, b) => a + b, 0) || 1;
  return `<div class="bar" aria-hidden="true">${TIER_ORDER.filter(t => c[t]).map(t => `<i style="width:${(c[t] / tot) * 100}%;background:${tierVar(t)}"></i>`).join("")}</div>`;
}
/* lọc theo các bộ lọc đang bật; skip = bộ lọc bỏ qua (để đếm số trên chính thanh lọc đó) */
function filt(list, skip = "") {
  return list.filter(p => (skip === "p" || st.p == null || ptier(p) === st.p)
    && (skip === "c" || catMatch(p, st.c))
    && (skip === "l" || !st.l || (p.lists || []).includes(st.l)));
}
function crumbs() {
  const nav = $("#crumbs");
  let h = `<button class="brand${st.path.length ? "" : " cur"}" data-go="0"><span class="logo">${I.logo}</span><span class="bt">Sổ Địa Điểm</span></button>`;
  st.path.forEach((v, i) => { h += `<span class="sep">›</span><button data-go="${i + 1}" class="${i === st.path.length - 1 ? "cur" : ""}">${esc(v || NONE[i])}</button>`; });
  nav.innerHTML = h;
  $("#back").hidden = !st.path.length && !st.q;
  nav.scrollLeft = nav.scrollWidth;
  document.body.classList.toggle("deep", st.path.length > 0);
  document.body.classList.toggle("has-q", !!st.q);
  const bb = $("#bbar");
  if (bb) {
    $("[data-bb=back]", bb).disabled = !st.path.length && !st.q;
    $("[data-bb=select]", bb).setAttribute("aria-pressed", !!st.sel);
  }
}
function tabsHtml(scope) {
  const T = tiers();
  // loại
  const sc = filt(scope, "c");
  const gCount = g => sc.filter(p => catMatch(p, g)).length;
  let h = `<div class="tabs" role="toolbar" aria-label="Lọc theo loại"><button class="tab" data-c="" aria-pressed="${!st.c}">Mọi loại <span class="n">${sc.length}</span></button>`;
  const curG = GROUP[st.c] ? st.c : CAT[st.c] ? CAT[st.c].g : "";
  for (const G of CATS) { const n = gCount(G.g); if (n || curG === G.g) h += `<button class="tab" data-c="${G.g}" aria-pressed="${curG === G.g}"><span>${G.icon}</span>${G.name} <span class="n">${n}</span></button>`; }
  const nNone = gCount("_none");
  if (nNone || st.c === "_none") h += `<button class="tab" data-c="_none" aria-pressed="${st.c === "_none"}"><span>${NOCAT.icon}</span>${NOCAT.name} <span class="n">${nNone}</span></button>`;
  h += "</div>";
  if (curG) {
    h += `<div class="tabs sm" role="toolbar" aria-label="Loại chi tiết"><button class="tab" data-c="${curG}" aria-pressed="${st.c === curG}">Tất cả ${GROUP[curG].name.toLowerCase()}</button>`;
    for (const [id, icon, name] of GROUP[curG].items) { const n = gCount(id); if (n || st.c === id) h += `<button class="tab" data-c="${id}" aria-pressed="${st.c === id}">${icon} ${name} <span class="n">${n}</span></button>`; }
    h += "</div>";
  }
  // giá
  const sp = filt(scope, "p"), c = priceCounts(sp);
  h += `<div class="tabs" role="toolbar" aria-label="Lọc theo giá"><button class="tab" data-p="" aria-pressed="${st.p == null}">Mọi mức giá <span class="n">${sp.length}</span></button>`;
  for (const t of TIER_ORDER) h += `<button class="tab" data-p="${t}" aria-pressed="${st.p === t}" style="--tc:${tierVar(t)}" ${c[t] || st.p === t ? "" : "disabled"}><span class="sym">${T[t].sym}</span>${esc(T[t].name)} <span class="n">${c[t]}</span></button>`;
  h += "</div>";
  // danh sách Google Maps
  const lists = [...new Set(db.places.flatMap(p => p.lists || []))].sort(cmpVi);
  if (lists.length > 1) {
    h += `<div class="tabs sm" role="toolbar" aria-label="Lọc theo danh sách"><button class="tab" data-l="" aria-pressed="${!st.l}">Mọi danh sách</button>`;
    for (const l of lists) h += `<button class="tab" data-l="${esc(l)}" aria-pressed="${st.l === l}">${esc(l)}</button>`;
    h += "</div>";
  }
  return `<div class="filters">${h}</div>`;
}
function rowHtml(p, level) {
  const T = tiers(), s = menuStats(p), ci = catInfo(p.cat);
  const parts = [];
  if (level < 3) for (let i = 2; i >= level; i--) if (p[FIELDS[i]]) parts.push(p[FIELDS[i]]);
  const sub = parts.length ? parts.join(" · ") : (p.address || "");
  const menuTxt = (p.menu || []).filter(i => i.price > 0).slice(0, 3).map(i => `${i.name} ${fmtK(+i.price)}`).join(" · ");
  const sel = st.sel && st.sel.has(p.id);
  return `<div class="row${sel ? " sel" : ""}" data-id="${p.id}">
    ${st.sel ? `<input type="checkbox" class="chk" data-chk="${p.id}" ${sel ? "checked" : ""} aria-label="Chọn ${esc(p.name)}">` : ""}
    ${coverPic(p) ? `<span class="thumb" title="${esc(ci.name)}"><img data-pic="${coverPic(p).id}" alt=""><i>${ci.icon}</i></span>` : `<span class="cat-ic" title="${esc(ci.name)}">${ci.icon}</span>`}
    <button class="main" data-open="${p.id}"><b>${esc(p.name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}${menuTxt ? `<small class="menu-l">${esc(menuTxt)}${s.n > 3 ? ` · +${s.n - 3} món` : ""}</small>` : p.note ? `<small class="note">${esc(p.note.split("\n")[0])}</small>` : ""}${p.lists && p.lists.length ? `<span class="lists">${p.lists.map(l => `<span>${esc(l)}</span>`).join("")}</span>` : ""}</button>
    <span class="price"><span class="tag" style="--tc:${tierVar(s.tier)}" title="${esc(T[s.tier].name)}">${T[s.tier].sym}</span>${s.n ? `<small>${esc(rangeText(s))}</small>` : ""}</span>
    <a class="ic" href="${esc(mapLink(p))}" target="_blank" rel="noopener" title="Mở trong Google Maps" aria-label="Mở ${esc(p.name)} trong Google Maps">${I.pin}</a>
  </div>`;
}
const byPriceThenName = (a, b) => { const ta = ptier(a) || 9, tb = ptier(b) || 9; return ta - tb || (menuStats(a).avg || 0) - (menuStats(b).avg || 0) || cmpVi(a.name, b.name); };
function tierSections(list, level) {
  const T = tiers();
  const groups = TIER_ORDER.map(t => ({ t, items: list.filter(p => ptier(p) === t).sort((a, b) => cmpVi(a.name, b.name)) })).filter(g => g.items.length);
  if (!groups.length) return `<div class="empty">Không có địa điểm nào khớp bộ lọc.</div>`;
  return groups.map(g => `<details class="tier${g.t ? "" : " nomenu"}" open style="--tc:${tierVar(g.t)}">
    <summary>${I.chev}<span class="tag">${T[g.t].sym}</span><h3>${esc(T[g.t].name)}</h3>${g.t ? "" : `<span class="hint">mở quán để thêm thực đơn</span>`}<span class="n">${g.items.length}</span></summary>
    ${g.items.map(p => rowHtml(p, level)).join("")}
  </details>`).join("");
}
function typeSections(list, level) {
  const ids = [...CAT_ORDER, ""];
  const groups = ids.map(id => ({ id, items: list.filter(p => (CAT[p.cat] ? p.cat : "") === id).sort(byPriceThenName) })).filter(g => g.items.length);
  if (!groups.length) return `<div class="empty">Không có địa điểm nào khớp bộ lọc.</div>`;
  let lastG = null, h = "";
  for (const g of groups) {
    const ci = catInfo(g.id), G = CAT[g.id] ? CAT[g.id].g : "_none";
    if (G !== lastG) { h += `<div class="grp-h">${G === "_none" ? NOCAT.icon + " " + NOCAT.name : GROUP[G].icon + " " + GROUP[G].name}</div>`; lastG = G; }
    const noMenu = g.items.filter(p => !ptier(p)).length;
    h += `<details class="tier" open><summary>${I.chev}<span class="cat-ic">${ci.icon}</span><h3>${esc(ci.name)}</h3>${noMenu ? `<span class="hint">${noMenu} chưa có thực đơn</span>` : ""}<span class="n">${g.items.length}</span></summary>
      ${g.items.map(p => rowHtml(p, level)).join("")}</details>`;
  }
  return h;
}
function catSummary(items) {
  const m = new Map();
  for (const p of items) { const k = CAT[p.cat] ? p.cat : ""; m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].filter(([k]) => k).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `<span title="${esc(CAT[k].name)}">${CAT[k].icon} ${n}</span>`).join("");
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
      <h3>${esc(name)}</h3><small>${esc(small)}</small><span class="cats">${catSummary(items)}</span>${barHtml(priceCounts(items))}
    </button>`;
  }).join("");
}
function render() { renderView(); hydratePics(main); }
function renderView() {
  updateDatalists();
  crumbs();
  if (st.q) return renderSearch();
  const level = st.path.length;
  const scopeAll = db.places.filter(p => inScope(p, st.path));
  const scope = filt(scopeAll);
  let h = "";
  if (level === 0) {
    if (!db.places.length) { main.innerHTML = welcomeHtml(); renderSelbar(); return; }
    const regions = new Set(db.places.map(p => p.region).filter(Boolean)).size;
    const unsorted = db.places.filter(p => !p.region).length, noMenu = db.places.filter(p => !ptier(p)).length, noCat = db.places.filter(p => !CAT[p.cat]).length;
    h += `<section class="head"><div class="t"><span class="kicker">Mục lục</span><h1>Các vùng đã lưu</h1><p><span class="only-desk">Bấm vào một vùng để mở; bấm ‹ hoặc Esc để quay ra.</span><span class="only-mob">Chạm để mở · vuốt từ mép trái để quay ra · giữ lâu một quán để chọn nhiều.</span></p></div>
      <div class="acts"><button class="pill" data-act="select">${I.check}${st.sel ? "Thôi chọn" : "Chọn nhiều"}</button></div></section>
      <div class="stats"><div class="stat"><b>${db.places.length}</b><small>địa điểm</small></div><div class="stat"><b>${regions}</b><small>vùng</small></div>
      ${unsorted ? `<button class="stat" data-child="~"><b>${unsorted}</b><small>chưa phân vùng ›</small></button>` : ""}
      ${noCat ? `<button class="stat" data-act="nocat"><b>${noCat}</b><small>chưa phân loại ›</small></button>` : ""}
      ${noMenu ? `<button class="stat" data-act="nomenu"><b>${noMenu}</b><small>chưa có thực đơn ›</small></button>` : ""}</div>`;
    if (db.places.some(p => p.src === "demo")) h += `<div class="demo-note"><span>Đang có <b>dữ liệu mẫu</b> để xem thử. Nhập dữ liệu thật từ Google Maps rồi xóa mẫu đi.</span><button class="pill" data-act="cleardemo">${I.trash}Xóa dữ liệu mẫu</button></div>`;
    h += tabsHtml(scopeAll);
    h += `<div class="grid">${childCards(scope, 0)}<button class="nbc add" data-act="import">${I.plus}<span>Thêm / nhập địa điểm</span></button></div>`;
    if (!scope.length) h += `<div class="empty">Không có địa điểm nào khớp bộ lọc.</div>`;
    else if (st.p != null || st.c || st.l) h += listHead(scope) + (st.g === "loai" ? typeSections(scope, 0) : tierSections(scope, 0));
  } else {
    const name = st.path[level - 1] || NONE[level - 1];
    const meta = [`${scope.length}${scope.length !== scopeAll.length ? "/" + scopeAll.length : ""} địa điểm`];
    if (level < 3) { const n = new Set(scopeAll.map(p => p[FIELDS[level]]).filter(Boolean)).size; if (n) meta.unshift(`${n} ${LEVELS[level].toLowerCase()}`); }
    h += `<section class="head"><div class="t"><span class="kicker">${LEVELS[level - 1]}</span><h1>${esc(name)}</h1><p>${esc(meta.join(" · "))}</p></div>
      <div class="acts"><button class="pill" data-act="up">${I.up}Quay ra</button><button class="pill" data-act="select">${I.check}${st.sel ? "Thôi chọn" : "Chọn nhiều"}</button><button class="pill" data-act="addhere">${I.plus}Thêm vào đây</button></div></section>`;
    h += tabsHtml(scopeAll);
    if (level < 3) {
      const keys = new Set(scope.map(p => p[FIELDS[level]] || ""));
      if (keys.size > 1 || (keys.size === 1 && !keys.has(""))) {
        h += `<div class="sec-h"><h2>${LEVELS[level]} trong ${esc(name)}</h2><span class="line"></span></div><div class="grid">${childCards(scope, level)}</div>`;
      }
    }
    h += listHead(scope);
    h += st.g === "loai" ? typeSections(scope, level) : tierSections(scope, level);
  }
  main.innerHTML = h;
  renderSelbar();
}
function listHead(scope) {
  return `<div class="sec-h"><h2>Địa điểm</h2><span class="line"></span>
    <div class="seg sm" role="group" aria-label="Xếp theo"><button data-g="gia" aria-pressed="${st.g === "gia"}">₫ Theo giá</button><button data-g="loai" aria-pressed="${st.g === "loai"}">${I.tag}Theo loại</button></div>
    ${st.sel ? `<button class="pill" data-act="selall">Chọn tất cả ${scope.length}</button>` : ""}</div>`;
}
function renderSearch() {
  const terms = fold(st.q).split(/\s+/).filter(Boolean);
  const hits = db.places.filter(p => { const hay = fold([p.name, p.address, p.note, p.region, p.district, p.area, (p.lists || []).join(" "), catInfo(p.cat).name, (p.menu || []).map(i => i.name).join(" ")].join(" ")); return terms.every(t => hay.includes(t)); });
  const byRegion = new Map();
  for (const p of hits.sort((a, b) => cmpVi(a.name, b.name))) { const k = p.region || ""; if (!byRegion.has(k)) byRegion.set(k, []); byRegion.get(k).push(p); }
  let h = `<section class="head"><div class="t"><span class="kicker">Tìm kiếm</span><h1>“${esc(st.q)}”</h1><p>${hits.length} kết quả</p></div><div class="acts"><button class="pill" data-act="clearq">${I.x}Xóa tìm kiếm</button></div></section>`;
  if (!hits.length) h += `<div class="empty">Không tìm thấy. Thử từ khóa khác (không cần gõ dấu) — tìm được cả theo tên món trong thực đơn.</div>`;
  else h += `<div class="tier">${[...byRegion.keys()].sort((a, b) => (a === "") - (b === "") || cmpVi(a, b)).map(k => `<div class="group-h">${esc(k || NONE[0])}</div>${byRegion.get(k).map(p => rowHtml(p, 1)).join("")}`).join("")}</div>`;
  main.innerHTML = h;
  renderSelbar();
}
function welcomeHtml() {
  return `<section class="hero"><span class="kicker">Sổ địa điểm</span><h1>Gom mọi chỗ đã lưu trên Google Maps vào một cuốn sổ</h1>
    <p>Địa điểm được xếp theo <b>Vùng › Quận › Khu</b>, chia theo <b>loại</b> (đồ ăn Việt / Hàn / Nhật…, cà phê, kem, vui chơi…) và <b>mức giá tính từ thực đơn</b>. Quán chưa có thực đơn nằm ở mục riêng. Bấm vào để mở, bấm ra để quay lại — như lật sổ.</p>
    <ol><li>Tải dữ liệu đã lưu từ <b>Google Takeout</b> (tệp .zip).</li><li>Thả tệp vào đây — trang tự tách vùng / quận / khu, đoán loại từ tên quán, lấy món + giá từ ghi chú.</li><li>Mở từng quán để thêm thực đơn còn thiếu.</li></ol>
    ${signedIn() ? "" : `<button class="gbtn" data-act="signin"><span class="g">G</span>Đăng nhập Gmail để đồng bộ mọi máy</button>`}
    <div class="acts"><button class="pill primary" data-act="import">${I.plus}Nhập từ Google Maps</button><button class="pill" data-act="manual">Thêm thủ công</button><button class="pill" data-act="demo">${I.map}Xem thử dữ liệu mẫu</button></div>
    <p class="hint">${signedIn() ? `Đang đồng bộ với ${esc(auth.email)}.` : "Chưa đăng nhập: dữ liệu chỉ nằm trên máy này. Đăng nhập Google để có cùng một sổ trên iPhone, máy tính…"}</p></section>`;
}

/* ---------- chọn nhiều ---------- */
function renderSelbar() {
  const bar = $("#selbar");
  const bs = $("#bbar [data-bb=select]"); if (bs) bs.setAttribute("aria-pressed", !!st.sel);
  if (!st.sel) { bar.hidden = true; return; }
  bar.hidden = false;
  const n = st.sel.size;
  bar.innerHTML = `<span class="n">${n} đã chọn</span>
    <button class="pill" data-act="bulkloc" ${n ? "" : "disabled"}>${I.map}Gán vùng</button>
    <button class="pill" data-act="bulkcat" ${n ? "" : "disabled"}>${I.tag}Gán loại</button>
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
function wireLocSuggest(root) {
  const r = $("[name$=region]", root), d = $("[name$=district]", root);
  const upd = () => updateDatalists(r.value.trim(), d.value.trim());
  r.addEventListener("focus", upd); d.addEventListener("focus", upd); $("[name$=area]", root).addEventListener("focus", upd);
}

/* ---------- bảng chi tiết ---------- */
const sheet = $("#sheet"), sheetBody = $("#sheetBody");
let sheetId = null;
function menuRowsHtml(menu, photos = []) {
  if (!menu.length) return `<p class="hint menu-empty">Chưa có món nào — quán sẽ nằm ở mục <b>Chưa có thực đơn</b>.</p>`;
  return menu.map((it, i) => { const ph = it.name && photos.find(x => x.item === it.name); return `<div class="mi" data-i="${i}">${ph ? `<button type="button" class="mi-th" data-pic-open="${ph.id}" aria-label="Ảnh ${esc(it.name)}"><img data-pic="${ph.id}" alt=""></button>` : `<button type="button" class="mi-th add" data-act="itemPic" aria-label="Thêm ảnh món ${esc(it.name)}">${I.cam}</button>`}<input name="mi-name" value="${esc(it.name)}" placeholder="Tên món / vé" aria-label="Tên món"><span class="mi-p"><input name="mi-price" value="${it.price ? esc(String(it.price).replace(".", ",")) : ""}" inputmode="decimal" placeholder="Giá" aria-label="Giá (nghìn đồng)"><span>k</span></span><button type="button" class="ic" data-act="delItem" aria-label="Xóa món">${I.x}</button></div>`; }).join("");
}
function menuSumHtml(p) {
  const s = menuStats(p), T = tiers();
  return s.n ? `<span class="tag" style="--tc:${tierVar(s.tier)}">${T[s.tier].sym}</span> trung bình ${fmtK(s.avg)} · ${s.n} món` : `<span class="tag" style="--tc:var(--t0)">—</span> chưa có thực đơn`;
}
function openPlace(id) {
  const p = byId(id); if (!p) return;
  sheetId = id; picTag = "";
  sheetBody.innerHTML = `${GRAB}
    <div class="panel-h"><span class="kicker k">Chi tiết địa điểm</span><a class="pill" href="${esc(mapLink(p))}" target="_blank" rel="noopener">${I.pin}Mở Google Maps</a><button class="ic" data-close title="Đóng (Esc)" aria-label="Đóng">${I.x}</button></div>
    <label class="fld">Tên<input class="big" name="name" value="${esc(p.name)}"></label>
    <label class="fld">Loại địa điểm${catSelect(p.cat)}</label>
    <div class="fld menu-box"><div class="menu-h"><span>${I.img}Hình ảnh của quán</span></div>
      <div id="picsBox">${picsHtml(p)}</div>
      <p class="hint">Chụp/chọn ảnh món ăn, không gian, tờ thực đơn. Ảnh được nén nhỏ và đồng bộ theo tài khoản Google.</p></div>
    <div class="fld menu-box"><div class="menu-h"><span>⭐ Ảnh & đánh giá trên Google Maps</span></div>
      <div id="gBox">${cfg("placesApiKey") ? `<button type="button" class="pill" data-act="gload">${I.img}Xem ảnh món, không gian & đánh giá</button>` : `<a class="gmap-card" href="${esc(mapLink(p))}" target="_blank" rel="noopener"><span>📸</span><span><b>Xem ảnh món, không gian & đánh giá</b><small>Mở quán này trong Google Maps → tab Ảnh, Thực đơn, Bài đánh giá</small></span>${I.chev}</a>`}</div></div>
    <div class="fld menu-box"><div class="menu-h"><span>${I.menu}Thực đơn / bảng giá</span><span id="menuSum">${menuSumHtml(p)}</span></div>
      <div id="menuRows">${menuRowsHtml(p.menu, p.photos)}</div>
      <div class="btns"><button type="button" class="pill" data-act="addItem">${I.plus}Thêm món</button><button type="button" class="pill" data-act="pasteMenu">Dán cả thực đơn</button></div>
      <div id="pasteBox" hidden style="display:grid;gap:8px"><textarea rows="4" id="pasteTxt" placeholder="Mỗi dòng một món, ví dụ:&#10;Phở bò tái 60k&#10;Trà đá 5.000đ&#10;Vé vào cổng 120k"></textarea><div class="btns"><button type="button" class="pill primary" data-act="pasteOk">Thêm vào thực đơn</button></div></div>
      <p class="hint">Mức giá của quán = trung bình giá các món (đơn vị: nghìn đồng).</p></div>
    ${locFields(p)}
    <div class="btns"><button class="pill" data-act="reparse">${I.wand}Tách lại từ địa chỉ</button><button class="pill" data-act="lookup">${I.map}Tìm vị trí tự động</button></div>
    <p class="hint" id="lkHint">“Tìm vị trí tự động” hỏi OpenStreetMap theo ${p.lat != null ? "tọa độ" : "tên"} của địa điểm — kiểm tra lại kết quả.</p>
    <label class="fld">Địa chỉ<textarea name="address" rows="2">${esc(p.address)}</textarea></label>
    <label class="fld">Ghi chú<textarea name="note" rows="3">${esc(p.note)}</textarea></label>
    <label class="fld">Danh sách (cách nhau bằng dấu phẩy)<input name="lists" list="dlList" value="${esc((p.lists || []).join(", "))}"></label>
    <label class="fld">Link Google Maps<input name="url" value="${esc(p.url)}" placeholder="https://maps.app.goo.gl/…"></label>
    <p class="hint">Mọi thay đổi được lưu ngay.</p>
    <div class="btns foot"><button class="pill primary" data-close>${I.check}Xong</button><button class="pill danger" data-act="del">${I.trash}Xóa</button></div>`;
  wireLocSuggest(sheetBody);
  sheet.classList.add("open");
  document.body.style.overflow = "hidden";
  hydratePics(sheetBody);
  if (cfg("placesApiKey") && p.gid && navigator.onLine) loadGoogle(p, $("#gBox", sheetBody));
}
const GRAB = `<div class="grab-zone" data-grab><div class="grab"></div></div>`;
function closeSheet() { if (sheet.contains(document.activeElement)) document.activeElement.blur(); sheet.classList.remove("open"); sheetId = null; document.body.style.overflow = ""; render(); }
function refreshMenu(p, rows = true) {
  if (rows) { $("#menuRows", sheetBody).innerHTML = menuRowsHtml(p.menu, p.photos); hydratePics($("#menuRows", sheetBody)); }
  $("#menuSum", sheetBody).innerHTML = menuSumHtml(p);
}
function readMenuRows(p) {
  p.menu = $$(".mi", sheetBody).map(r => ({ name: $("[name=mi-name]", r).value.trim(), price: priceInput($("[name=mi-price]", r).value) })).filter(i => i.name || i.price);
}
function setField(p, name, val) {
  if (name === "lists") p.lists = [...new Set(val.split(",").map(s => s.trim()).filter(Boolean))];
  else if (FIELDS.includes(name)) p[name] = name === "region" ? normProvince(val) : normUnit(val);
  else if (name === "name") p.name = val.trim() || p.name;
  else if (name === "cat") p.cat = val;
  else p[name] = val.trim();
  if (name === "url") { const c = coordsFromUrl(p.url); if (c) Object.assign(p, c); }
  if (name === "note" && !p.menu.length) { p.menu = parseMenu(p.note); if (p.menu.length) { refreshMenu(p); toast(`Đã lấy ${p.menu.length} món từ ghi chú`); } }
  if ((name === "note" || name === "name") && !p.cat) { p.cat = guessCat(p); $("[name=cat]", sheetBody).value = p.cat; }
  p.updatedAt = Date.now();
  save();
}
sheetBody.addEventListener("change", e => {
  const p = byId(sheetId); const n = e.target.name;
  if (!p || !n) return;
  if (n.startsWith("mi-")) {
    readMenuRows(p); p.updatedAt = Date.now(); save();
    if (n === "mi-price") { const v = priceInput(e.target.value); e.target.value = v ? String(v).replace(".", ",") : ""; }
    refreshMenu(p, false);
    return;
  }
  setField(p, n, e.target.value);
  if (FIELDS.includes(n)) e.target.value = p[n];
});
sheetBody.addEventListener("change", async e => {
  const p = byId(sheetId); const f = e.target.closest("[data-addpic]");
  if (!p || !f || !f.files.length) return;
  await addPhotos(p, [...f.files], f.dataset.addpic); f.value = ""; refreshPics(p);
});
sheetBody.addEventListener("click", async e => {
  const p = byId(sheetId); if (!p) return;
  const pt = e.target.closest("[data-ptag]");
  if (pt) { picTag = pt.dataset.ptag; refreshPics(p); return; }
  const po = e.target.closest("[data-pic-open]");
  if (po) { const list = p.photos.filter(x => !picTag || x.tag === picTag || po.closest(".mi")); const items = (po.closest(".mi") ? p.photos : list).map(ph => ({ ph })); openLightbox(p, items, Math.max(0, items.findIndex(x => x.ph.id === po.dataset.picOpen))); return; }
  const gp = e.target.closest("[data-gpic]");
  if (gp) { const g = gCache.get(p.id); if (g) openLightbox(p, (g.photos || []).slice(0, 10).map(x => ({ g: x })), +gp.dataset.gpic); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  const act = a.dataset.act;
  if (act === "addItem") {
    readMenuRows(p); p.menu.push({ name: "", price: 0 }); refreshMenu(p);
    const rows = $$(".mi [name=mi-name]", sheetBody); rows[rows.length - 1].focus();
    return;
  }
  if (act === "delItem") {
    readMenuRows(p); const i = +a.closest(".mi").dataset.i;
    p.menu = $$(".mi", sheetBody).map(r => ({ name: $("[name=mi-name]", r).value.trim(), price: priceInput($("[name=mi-price]", r).value) })).filter((_, j) => j !== i).filter(x => x.name || x.price);
    p.updatedAt = Date.now(); save(); refreshMenu(p); return;
  }
  if (act === "gload") { loadGoogle(p, $("#gBox", sheetBody)); return; }
  if (act === "itemPic") {
    readMenuRows(p); const it = p.menu[+a.closest(".mi").dataset.i]; if (!it) return;
    const fi = document.createElement("input"); fi.type = "file"; fi.accept = "image/*";
    fi.onchange = async () => { if (fi.files.length) { await addPhotos(p, [...fi.files], "mon", it.name); refreshPics(p); } };
    fi.click(); return;
  }
  if (act === "pasteMenu") { const b = $("#pasteBox", sheetBody); b.hidden = !b.hidden; if (!b.hidden) $("#pasteTxt", sheetBody).focus(); return; }
  if (act === "pasteOk") {
    const items = parseMenu($("#pasteTxt", sheetBody).value);
    if (!items.length) return toast("Không thấy món nào có giá (VD: “Phở bò 60k”)");
    readMenuRows(p); p.menu.push(...items); p.updatedAt = Date.now(); save(); refreshMenu(p);
    $("#pasteTxt", sheetBody).value = ""; $("#pasteBox", sheetBody).hidden = true;
    toast(`Đã thêm ${items.length} món`); return;
  }
  if (act === "del") {
    if (!(await askConfirm(`Xóa “${p.name}” khỏi sổ?`, "Xóa"))) return;
    db.places = db.places.filter(x => x.id !== p.id); save(); closeSheet(); toast("Đã xóa"); return;
  }
  if (act === "reparse") {
    const addr = $("[name=address]", sheetBody).value;
    if (!addr.trim()) return toast("Chưa có địa chỉ để tách");
    Object.assign(p, parseAddress(addr)); p.address = addr.trim(); save();
    FIELDS.forEach(f => $(`[name=${f}]`, sheetBody).value = p[f]);
    toast("Đã tách: " + ([p.area, p.district, p.region].filter(Boolean).join(", ") || "không nhận ra"));
    return;
  }
  if (act === "lookup") {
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
  modalBody.innerHTML = GRAB + html; modalBody.setAttribute("aria-label", label || "");
  modal.classList.add("open"); document.body.style.overflow = "hidden"; modalClose = onClose || null;
  const f = $("input,button:not([data-close])", modalBody); if (f && matchMedia("(pointer:fine)").matches) f.focus();
}
function closeModal() { modal.classList.remove("open"); document.body.style.overflow = ""; if (modalClose) modalClose(); modalClose = null; }
const dlgHead = t => `<div class="panel-h"><h2>${t}</h2><button class="ic" data-close aria-label="Đóng">${I.x}</button></div>`;
/* hộp xác nhận ngay trong trang (hộp thoại của trình duyệt bị chặn trong một số nơi nhúng) */
function askConfirm(msg, okLabel = "Đồng ý") {
  return new Promise(res => {
    let done = false;
    openModal(`${dlgHead("Xác nhận")}<p style="margin:0">${esc(msg)}</p><div class="btns"><button class="pill danger" data-s="yes">${I.check}${esc(okLabel)}</button><button class="pill" data-close>Hủy</button></div>`, "Xác nhận", () => { if (!done) res(false); });
    $("[data-s=yes]", modalBody).addEventListener("click", () => { done = true; closeModal(); res(true); });
  });
}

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
      <p class="hint">Google không xuất thực đơn: món + giá chỉ lấy được nếu bạn từng ghi trong phần ghi chú (VD “phở bò 60k, trà đá 5k”). Quán còn lại vào mục <b>Chưa có thực đơn</b> — mở quán để thêm. Danh sách .csv thường không có địa chỉ: các mục đó vào ô <b>Chưa phân vùng</b> → <b>Chọn nhiều</b> → <b>Gán vùng</b>.</p>
    </div>
    <form data-pane="manual" ${tab === "manual" ? "" : "hidden"} id="manForm" style="display:grid;gap:12px">
      <label class="fld">Link Google Maps (dán vào, có thể bỏ trống)<input name="url" placeholder="https://www.google.com/maps/place/…"></label>
      <label class="fld">Tên địa điểm *<input name="name" required></label>
      <label class="fld">Loại địa điểm${catSelect("", "cat", true)}</label>
      <label class="fld">Thực đơn / bảng giá (mỗi dòng một món)<textarea name="menu" rows="3" placeholder="Phở bò tái 60k&#10;Trà đá 5k"></textarea></label>
      <label class="fld">Địa chỉ (dán vào sẽ tự tách vùng / quận / khu)<input name="address" placeholder="12 Lý Tự Trọng, Bến Nghé, Quận 1, TP. Hồ Chí Minh"></label>
      ${locFields(preset)}
      <label class="fld">Ghi chú<textarea name="note" rows="2" placeholder="VD: mở tới 22h, nên đặt bàn"></textarea></label>
      <label class="fld">Danh sách<input name="lists" list="dlList" placeholder="VD: Muốn đến"></label>
      <div class="btns"><button class="pill primary" type="submit">${I.plus}Thêm vào sổ</button></div>
    </form>`, "Thêm địa điểm");
  modalBody.addEventListener("click", e => {
    const t = e.target.closest("[data-tab]");
    if (t) { $$("[data-tab]", modalBody).forEach(b => b.setAttribute("aria-pressed", b === t)); $$("[data-pane]", modalBody).forEach(p => p.hidden = p.dataset.pane !== t.dataset.tab); }
  });
  const drop = $("#drop", modalBody), file = $("#file", modalBody), res = $("#impResult", modalBody);
  const run = async files => {
    if (!files.length) return;
    res.hidden = false; res.innerHTML = `<span style="display:flex;gap:8px;align-items:center"><span class="spin"></span>Đang đọc ${files.length} tệp…</span>`;
    const o = await importFiles([...files]);
    const unsorted = db.places.filter(p => !p.region).length, noMenu = db.places.filter(p => !ptier(p)).length;
    res.innerHTML = `<b>Xong!</b> Thêm mới <b>${o.add}</b>, cập nhật <b>${o.upd}</b> địa điểm từ ${o.files} danh sách.${unsorted ? `<br>${unsorted} địa điểm chưa có vùng — <a href="${hashFor([""], { p: null, c: "" })}" data-close>mở ô Chưa phân vùng</a>.` : ""}${noMenu ? `<br>${noMenu} địa điểm chưa có thực đơn — <a href="${hashFor([], { p: 0, c: "" })}" data-close>xem danh sách</a>.` : ""}${o.err.length ? `<br><small style="color:var(--t4)">${o.err.map(esc).join("<br>")}</small>` : ""}`;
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
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = k => F(k).value.trim();
    const c = coordsFromUrl(v("url")) || {};
    const out = { add: 0, upd: 0 };
    const lists = v("lists").split(",").map(s => s.trim()).filter(Boolean);
    const p = upsert({ name: v("name"), url: v("url"), address: v("address"), note: v("note"), lat: c.lat ?? null, lng: c.lng ?? null,
      menu: parseMenu(v("menu")), cat: v("cat"),
      loc: { region: normProvince(v("region")), district: normUnit(v("district")), area: normUnit(v("area")) }, src: "manual" }, lists[0] || "", out);
    for (const l of lists.slice(1)) if (!p.lists.includes(l)) p.lists.push(l);
    save(); closeModal(); render();
    toast(out.add ? `Đã thêm “${p.name}” (${catInfo(p.cat).icon} ${catInfo(p.cat).name})` : `“${p.name}” đã có trong sổ — đã cập nhật`);
  });
}

function openSettings() {
  const [a, b, c] = db.th;
  const withCoords = db.places.filter(p => !p.region && p.lat != null).length;
  const theme = lsGet("sodiadiem.theme") || "pastel";
  openModal(`${dlgHead("Cài đặt & sao lưu")}
    <button class="acct-row" data-s="account"><span class="av">${signedIn() ? (auth.pic ? `<img src="${esc(auth.pic)}" alt="" referrerpolicy="no-referrer">` : esc((auth.name || auth.email)[0].toUpperCase())) : I.cloud}</span><span><b>${signedIn() ? esc(auth.email) : "Đăng nhập Google để đồng bộ"}</b><small>${signedIn() ? syncStatusText() : "Cùng một sổ trên iPhone, máy tính… chỉ cần Gmail"}</small></span>${I.chev}</button>
    <div class="fld">Giao diện<div class="seg" role="group" aria-label="Giao diện"><button data-theme="pastel" aria-pressed="${theme === "pastel"}">🌸 Pastel</button><button data-theme="dark" aria-pressed="${theme === "dark"}">🌙 Tối</button><button data-theme="auto" aria-pressed="${theme === "auto"}">Theo máy</button></div></div>
    <div class="fld">Mốc giá (nghìn đồng, so với giá trung bình các món trong thực đơn)
      <div class="g3"><input type="number" min="1" name="t0" value="${a}" aria-label="Mốc 1"><input type="number" min="1" name="t1" value="${b}" aria-label="Mốc 2"><input type="number" min="1" name="t2" value="${c}" aria-label="Mốc 3"></div></div>
    <p class="hint" id="thPrev"></p>
    <div class="btns"><button class="pill" data-s="remenu">${I.menu}Lấy thực đơn từ ghi chú (mục chưa có thực đơn)</button><button class="pill" data-s="recat">${I.tag}Tự phân loại (mục chưa phân loại)</button><button class="pill" data-s="reparse">${I.wand}Tách lại vùng từ địa chỉ (mục chưa phân vùng)</button></div>
    <div class="btns"><button class="pill" data-s="osm" ${withCoords ? "" : "disabled"}>${I.map}Tự tìm vùng qua OpenStreetMap (${withCoords} mục có tọa độ)</button></div>
    <div class="progress" id="osmProg" hidden><i></i></div><p class="hint" id="osmHint"></p>
    <hr style="border:0;border-top:1px solid var(--line);margin:0;width:100%">
    <div class="btns"><button class="pill primary" data-s="backup">Tải bản sao lưu (.json)</button><button class="pill" data-s="copy">Sao chép bản sao lưu</button>
      <label class="pill" style="cursor:pointer">Khôi phục từ tệp<input type="file" accept=".json" hidden id="restoreFile"></label>
      <button class="pill danger" data-s="wipe">${I.trash}Xóa toàn bộ</button></div>
    <p class="hint">${signedIn() ? "Sổ được đồng bộ qua Google Drive của bạn. Bản sao lưu .json không gồm ảnh." : "Chưa đăng nhập: dữ liệu chỉ nằm trên máy này — đăng nhập Google để đồng bộ, hoặc tải bản sao lưu."}</p>
    <details class="adv"><summary>Nâng cao: khóa Google</summary>
      <label class="fld">Google OAuth Client ID (đăng nhập & đồng bộ)<input name="cfg-googleClientId" value="${esc(cfg("googleClientId"))}" placeholder="…apps.googleusercontent.com" autocomplete="off"></label>
      <label class="fld">Google Places API key (tùy chọn: ảnh & đánh giá ngay trong sổ)<input name="cfg-placesApiKey" value="${esc(cfg("placesApiKey"))}" placeholder="AIza…" autocomplete="off"></label>
      <p class="hint">Để trống thì dùng giá trị trong tệp config.js. Xem README để biết cách tạo.</p></details>
    <hr style="border:0;border-top:1px solid var(--line);margin:0;width:100%">
    <div class="fld"><b style="color:var(--ink);font-size:15px">📱 Cài lên iPhone</b>
      ${isStandalone() ? `<p class="hint">Đang chạy như ứng dụng trên màn hình chính ✓</p>` : `<ol class="steps"><li>Mở trang này bằng <b>Safari</b>.</li><li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) ở thanh dưới.</li><li>Kéo xuống, chọn <b>Thêm vào MH chính</b> → <b>Thêm</b>.</li><li>Mở biểu tượng <b>Địa Điểm</b> trên màn hình chính — chạy toàn màn hình, dùng được khi không có mạng.</li></ol>
      <p class="hint">Ứng dụng trên màn hình chính có bộ nhớ riêng, tách khỏi Safari — mở ứng dụng rồi đăng nhập Google một lần là có lại toàn bộ sổ.</p>`}</div>`, "Cài đặt");
  let stop = false;
  modalClose = () => { stop = true; render(); };
  const prev = () => { const T = tiers(); $("#thPrev", modalBody).textContent = TIER_ORDER.slice(0, 4).map(t => T[t].sym + " " + T[t].name).join(" · "); };
  prev();
  modalBody.addEventListener("change", e => {
    const cm = /^cfg-(\w+)$/.exec(e.target.name || "");
    if (cm) { lsSet("sodiadiem.cfg." + cm[1], e.target.value.trim()); toast("Đã lưu"); return; }
    if (/^t\d$/.test(e.target.name)) {
      const v = [0, 1, 2].map(i => Math.max(1, +$(`[name=t${i}]`, modalBody).value || 1)).sort((x, y) => x - y);
      db.th = v; save(); prev();
    }
    if (e.target.id === "restoreFile" && e.target.files[0]) {
      e.target.files[0].text().then(async t => {
        const j = JSON.parse(t);
        if (j.app !== "sodiadiem" || !Array.isArray(j.places)) throw new Error("không phải bản sao lưu Sổ Địa Điểm");
        if (!(await askConfirm(`Thay toàn bộ sổ hiện tại (${db.places.length} mục) bằng bản sao lưu (${j.places.length} mục)?`, "Thay thế"))) return;
        db = { ...db, places: j.places.map(migrate), th: j.th || db.th }; save(); render(); toast("Đã khôi phục");
      }).catch(err => toast("Lỗi: " + err.message));
    }
  });
  modalBody.addEventListener("click", async e => {
    const th = e.target.closest("[data-theme]");
    if (th) { setTheme(th.dataset.theme); $$("[data-theme]", modalBody).forEach(b => b.setAttribute("aria-pressed", b === th)); return; }
    const s = e.target.closest("[data-s]"); if (!s) return;
    const k = s.dataset.s;
    if (k === "account") { stop = true; openAccount(); return; }
    if (k === "remenu") { let n = 0; for (const p of db.places) if (!p.menu.length) { p.menu = parseMenu(p.note); if (p.menu.length) n++; } save(); toast(`Đã lấy thực đơn cho ${n} mục`); }
    if (k === "recat") { let n = 0; for (const p of db.places) if (!CAT[p.cat]) { p.cat = guessCat(p); if (p.cat) n++; } save(); toast(`Đã phân loại ${n} mục`); }
    if (k === "reparse") { let n = 0; for (const p of db.places) if (!p.region && p.address) { Object.assign(p, parseAddress(p.address)); if (p.region) n++; } save(); toast(`Đã xếp vùng cho ${n} mục`); }
    if (k === "backup") download();
    if (k === "wipe") { if (await askConfirm(`Xóa toàn bộ ${db.places.length} địa điểm? Không hoàn tác được — nên sao lưu trước.`, "Xóa toàn bộ")) { db.places = []; save(); render(); toast("Đã xóa toàn bộ"); } }
    if (k === "copy") {
      try { await navigator.clipboard.writeText(backupText()); toast("Đã sao chép bản sao lưu — dán vào một tệp .json để giữ"); }
      catch (err) { toast("Trình duyệt chặn sao chép — dùng nút Tải bản sao lưu"); }
    }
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
const backupText = () => JSON.stringify({ app: "sodiadiem", version: 2, savedAt: new Date().toISOString(), th: db.th, places: db.places }, null, 1);
function download() {
  const blob = new Blob([backupText()], { type: "application/json" });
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
function openBulkCat() {
  const ids = [...st.sel];
  openModal(`${dlgHead(`Gán loại cho ${ids.length} địa điểm`)}
    ${CATS.map(G => `<div class="fld">${G.icon} ${G.name}<div class="chips">${G.items.map(([id, icon, n]) => `<button type="button" class="chip" data-cat="${id}">${icon} ${n}</button>`).join("")}</div></div>`).join("")}`, "Gán loại");
  modalBody.addEventListener("click", e => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    for (const id of ids) { const p = byId(id); if (p) { p.cat = b.dataset.cat; p.updatedAt = Date.now(); } }
    save(); st.sel = new Set(); closeModal(); render(); toast(`Đã gán ${catInfo(b.dataset.cat).icon} ${catInfo(b.dataset.cat).name} cho ${ids.length} địa điểm`);
  });
}

/* ---------- ảnh của quán (lưu trong máy bằng IndexedDB, đồng bộ lên Google Drive) ---------- */
const PTAG = { mon: ["🍜", "Món"], kg: ["🪑", "Không gian"], menu: ["📋", "Thực đơn"] };
const idb = (() => {
  let op;
  const open = () => op || (op = new Promise((res, rej) => {
    const r = indexedDB.open("sodiadiem", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("pics");
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = (mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction("pics", mode), q = fn(t.objectStore("pics"));
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  }));
  return { get: k => tx("readonly", s => s.get(k)), put: (k, v) => tx("readwrite", s => s.put(v, k)), del: k => tx("readwrite", s => s.delete(k)) };
})();
const picCache = new Map(); // id → object URL
async function picURL(id) {
  if (picCache.has(id)) return picCache.get(id);
  let blob = null;
  try { blob = await idb.get(id); } catch (e) { /* trình duyệt chặn IndexedDB */ }
  if (!blob && drive.fmap && drive.fmap.has(`pic-${id}.jpg`) && tokenOk()) {
    try { blob = await (await gfetch(`${DRV}/files/${drive.fmap.get(`pic-${id}.jpg`)}?alt=media`)).blob(); await idb.put(id, blob).catch(() => {}); } catch (e) { blob = null; }
  }
  if (!blob) return null;
  const u = URL.createObjectURL(blob); picCache.set(id, u); return u;
}
function hydratePics(root = document) {
  $$("img[data-pic]:not([src])", root).forEach(img => picURL(img.dataset.pic).then(u => { if (u) img.src = u; else img.closest(".pic,.thumb,.mi-th")?.classList.add("missing"); }));
}
function shrink(file, max = 1400) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(b => b ? res(b) : rej(new Error("không nén được ảnh")), "image/jpeg", .82);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("không đọc được ảnh")); };
    im.src = u;
  });
}
async function addPhotos(p, files, tag, item = "") {
  let n = 0;
  for (const f of files) {
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name)) continue;
    try {
      const blob = await shrink(f), id = uid();
      await idb.put(id, blob); picCache.set(id, URL.createObjectURL(blob));
      (p.photos = p.photos || []).push({ id, tag, item, at: Date.now() }); n++;
    } catch (e) { toast("Lỗi ảnh: " + e.message); }
  }
  if (n) { save(); toast(`Đã thêm ${n} ảnh${item ? " cho “" + item + "”" : ""}`); }
  return n;
}
const coverPic = p => (p.photos || []).find(x => x.tag === "mon") || (p.photos || [])[0];

/* ---------- Google: đăng nhập + đồng bộ qua Google Drive (thư mục ẩn của ứng dụng) ---------- */
const CFG = Object.assign({ googleClientId: "", placesApiKey: "" }, window.SDD_CONFIG || {});
const cfg = k => (lsGet("sodiadiem.cfg." + k) || CFG[k] || "").trim();
const REDIRECT = () => location.origin + location.pathname.replace(/index\.html$/, "");
const AUTH = "sodiadiem.auth", SCOPE = "openid email profile https://www.googleapis.com/auth/drive.appdata";
const DRV = "https://www.googleapis.com/drive/v3", UPL = "https://www.googleapis.com/upload/drive/v3";
let auth = null; try { auth = JSON.parse(lsGet(AUTH) || "null"); } catch (e) { auth = null; }
const drive = { fmap: null, state: "off", msg: "", last: +lsGet("sodiadiem.lastSync") || 0 };
const tokenOk = () => !!(auth && auth.token && auth.exp > Date.now());
const signedIn = () => !!(auth && auth.email);
const saveAuth = () => lsSet(AUTH, JSON.stringify(auth));
function authStart(silent = false) {
  const id = cfg("googleClientId");
  if (!id) return openAccount();
  if (!navigator.onLine) return toast("Đang mất mạng — kết nối lại rồi thử nhé");
  const s = uid();
  lsSet("sodiadiem.oauth", JSON.stringify({ s, hash: location.hash, silent, at: Date.now() }));
  const q = new URLSearchParams({ client_id: id, redirect_uri: REDIRECT(), response_type: "token", scope: SCOPE, include_granted_scopes: "true", state: s });
  if (silent) q.set("prompt", "none"); else if (!signedIn()) q.set("prompt", "select_account");
  if (auth && auth.email) q.set("login_hint", auth.email);
  location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + q);
}
let justSignedIn = false;
function authReturn() {
  const h = location.hash;
  if (!/(^#|&)(access_token|error)=/.test(h)) return;
  const q = new URLSearchParams(h.slice(1));
  let saved = {}; try { saved = JSON.parse(lsGet("sodiadiem.oauth") || "{}"); } catch (e) { saved = {}; }
  lsSet("sodiadiem.oauth", "");
  history.replaceState(null, "", location.pathname + location.search + (saved.hash || ""));
  if (!saved.s || q.get("state") !== saved.s) return;
  if (q.get("error")) {
    drive.state = signedIn() ? "expired" : "off";
    if (!saved.silent) setTimeout(() => toast(q.get("error") === "access_denied" ? "Bạn đã hủy đăng nhập" : "Chưa đăng nhập được: " + q.get("error")), 300);
    return;
  }
  auth = Object.assign(auth || {}, { token: q.get("access_token"), exp: Date.now() + ((+q.get("expires_in") || 3600) - 120) * 1000 });
  saveAuth(); justSignedIn = !saved.silent;
}
async function gfetch(url, opt = {}) {
  if (!tokenOk()) { const e = new Error("phiên đăng nhập đã hết hạn"); e.auth = true; throw e; }
  const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: "Bearer " + auth.token } });
  if (r.status === 401) { auth.token = null; saveAuth(); const e = new Error("phiên đăng nhập đã hết hạn"); e.auth = true; throw e; }
  if (!r.ok) { let m = r.status + ""; try { const j = await r.json(); m = (j.error && (j.error.message || j.error)) || m; } catch (e) { /* bỏ qua */ } throw new Error("Google báo lỗi: " + m); }
  return r;
}
async function loadProfile() {
  const j = await (await gfetch("https://www.googleapis.com/oauth2/v3/userinfo")).json();
  Object.assign(auth, { email: j.email, name: j.name || j.email, pic: j.picture || "" }); saveAuth();
}
async function dList() {
  const files = []; let tok = "";
  do {
    const j = await (await gfetch(`${DRV}/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name)${tok ? "&pageToken=" + encodeURIComponent(tok) : ""}`)).json();
    files.push(...(j.files || [])); tok = j.nextPageToken;
  } while (tok);
  return files;
}
async function dPut(name, blob, id) {
  if (id) return gfetch(`${UPL}/files/${id}?uploadType=media&fields=id`, { method: "PATCH", headers: { "Content-Type": blob.type }, body: blob }).then(r => r.json());
  const B = "sdd" + uid() + uid();
  const body = new Blob([`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: ["appDataFolder"] })}\r\n--${B}\r\nContent-Type: ${blob.type}\r\n\r\n`, blob, `\r\n--${B}--`]);
  return gfetch(`${UPL}/files?uploadType=multipart&fields=id`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${B}` }, body }).then(r => r.json());
}
const canon = places => JSON.stringify([...places].sort((a, b) => a.id < b.id ? -1 : 1));
function mergeRemote(r) {
  const del = Object.assign({}, r.del || {});
  for (const [k, v] of Object.entries(db.del || {})) if (!(del[k] >= v)) del[k] = v;
  const map = new Map();
  for (const p of db.places) map.set(p.id, p);
  for (const q of r.places || []) { const p = map.get(q.id); if (!p || (q.updatedAt || 0) > (p.updatedAt || 0)) map.set(q.id, q); }
  const places = [...map.values()].filter(p => !(del[p.id] >= (p.updatedAt || 0)));
  const remoteTh = (r.thAt || 0) > (db.thAt || 0);
  const th = remoteTh ? r.th : db.th, thAt = Math.max(r.thAt || 0, db.thAt || 0);
  const cut = Date.now() - 200 * 864e5; for (const k in del) if (del[k] < cut) delete del[k];
  const m = canon(places);
  return {
    places, th, thAt, del,
    localChanged: m !== canon(db.places) || remoteTh,
    remoteChanged: m !== canon(r.places || []) || JSON.stringify(th) !== JSON.stringify(r.th) || Object.keys(del).length !== Object.keys(r.del || {}).length,
  };
}
let syncing = null, syncAgain = false, syncT;
function scheduleSync(ms = 2500) { if (!signedIn()) return; clearTimeout(syncT); syncT = setTimeout(() => sync(), ms); }
function setSync(state, msg = "") {
  drive.state = state; drive.msg = msg;
  const b = $("#acct"); if (!b) return;
  b.dataset.state = state;
  b.title = { ok: "Đã đồng bộ với Google", busy: "Đang đồng bộ…", err: "Lỗi đồng bộ: " + msg, expired: "Chạm để kết nối lại Google", off: "Đăng nhập Google để đồng bộ" }[state] || "";
  const av = $(".av", b);
  if (av) av.innerHTML = signedIn() ? (auth.pic ? `<img src="${esc(auth.pic)}" alt="" referrerpolicy="no-referrer">` : esc((auth.name || auth.email || "?")[0].toUpperCase())) : I.cloud;
  const s = $("#acctStatus"); if (s) s.innerHTML = syncStatusText();
}
function syncStatusText() {
  const t = drive.last ? new Date(drive.last).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "";
  return { ok: `✓ Đã đồng bộ${t ? " lúc " + t : ""}`, busy: "Đang đồng bộ…", err: "⚠️ " + esc(drive.msg), expired: "Phiên đăng nhập đã hết hạn — bấm “Đồng bộ ngay” để kết nối lại.", off: "Chưa đăng nhập" }[drive.state] || "";
}
async function sync(manual = false) {
  if (!signedIn() || !cfg("googleClientId")) return;
  if (!tokenOk()) { setSync("expired"); if (manual) authStart(true); return; }
  if (!navigator.onLine) { setSync("err", "đang mất mạng"); return; }
  if (syncing) { syncAgain = true; return syncing; }
  syncing = (async () => {
    setSync("busy");
    try {
      const files = await dList();
      drive.fmap = new Map(files.map(f => [f.name, f.id]));
      const fid = drive.fmap.get("sodiadiem.json");
      let remote = { places: [], th: db.th, thAt: 0, del: {} };
      if (fid) remote = await (await gfetch(`${DRV}/files/${fid}?alt=media`)).json();
      const m = mergeRemote(remote);
      if (m.localChanged) {
        db.places = m.places.map(migrate); db.th = m.th; db.thAt = m.thAt; db.del = m.del;
        save(true);
        if (sheetId && !byId(sheetId)) closeSheet(); else render();
      } else { db.del = m.del; }
      if (m.remoteChanged || !fid) {
        const out = { app: "sodiadiem", version: 3, savedAt: new Date().toISOString(), th: db.th, thAt: db.thAt || 0, del: db.del, places: db.places };
        const j = await dPut("sodiadiem.json", new Blob([JSON.stringify(out)], { type: "application/json" }), fid);
        if (!fid && j.id) drive.fmap.set("sodiadiem.json", j.id);
      }
      db.dirty = false; save(true);
      await syncPics();
      drive.last = Date.now(); lsSet("sodiadiem.lastSync", String(drive.last));
      setSync("ok");
      hydratePics(document);
    } catch (e) {
      setSync(e.auth ? "expired" : "err", e.message);
      if (manual && !e.auth) toast("Chưa đồng bộ được: " + e.message);
    } finally {
      syncing = null;
      if (syncAgain) { syncAgain = false; scheduleSync(500); }
    }
  })();
  return syncing;
}
async function syncPics() {
  const ref = new Set(); for (const p of db.places) for (const ph of p.photos || []) ref.add(ph.id);
  for (const id of ref) {
    const name = `pic-${id}.jpg`; if (drive.fmap.has(name)) continue;
    let blob = null; try { blob = await idb.get(id); } catch (e) { blob = null; }
    if (!blob) continue; // ảnh nằm ở máy khác, máy đó sẽ tải lên
    const j = await dPut(name, blob); if (j.id) drive.fmap.set(name, j.id);
  }
  for (const [name, id] of [...drive.fmap]) {
    const m = /^pic-(.+)\.jpg$/.exec(name);
    if (m && !ref.has(m[1])) { await gfetch(`${DRV}/files/${id}`, { method: "DELETE" }).catch(() => {}); drive.fmap.delete(name); idb.del(m[1]).catch(() => {}); }
  }
}
function signOut() {
  if (auth && auth.token) fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(auth.token), { method: "POST" }).catch(() => {});
  auth = null; lsSet(AUTH, ""); drive.fmap = null; setSync("off"); toast("Đã đăng xuất — dữ liệu vẫn còn trên máy này");
}
function openAccount() {
  const id = cfg("googleClientId");
  let body;
  if (!id) {
    body = `<p>Để đăng nhập bằng Gmail và đồng bộ giữa iPhone, máy tính…, trang cần một <b>Google OAuth Client ID</b> (làm một lần, miễn phí).</p>
      <ol class="steps"><li>Vào <b>console.cloud.google.com</b> → tạo dự án → bật <b>Google Drive API</b>.</li>
      <li><b>OAuth consent screen</b>: chọn External, thêm Gmail của bạn vào <b>Test users</b>.</li>
      <li><b>Credentials → Create credentials → OAuth client ID</b> → loại <b>Web application</b>.</li>
      <li>Ở <b>Authorized JavaScript origins</b> thêm <code>${esc(location.origin)}</code>; ở <b>Authorized redirect URIs</b> thêm <code>${esc(REDIRECT())}</code>.</li>
      <li>Dán Client ID vào ô dưới (hoặc ghi vào tệp <code>config.js</code> để mọi máy tự có).</li></ol>
      <label class="fld">Client ID<input name="cid" placeholder="…apps.googleusercontent.com" autocomplete="off"></label>
      <div class="btns"><button class="pill primary" data-a="savecid">${I.check}Lưu & đăng nhập</button></div>`;
  } else if (!signedIn()) {
    body = `<p>Đăng nhập bằng tài khoản Google (Gmail). Sổ, thực đơn và ảnh của bạn được cất trong <b>thư mục ẩn của ứng dụng trên Google Drive</b> — chỉ ứng dụng này đọc được, không lẫn với tệp khác.</p>
      <ul class="steps"><li>Mở trên iPhone, máy tính, iPad… đăng nhập cùng Gmail là thấy cùng một sổ.</li><li>Sửa ở máy nào, máy khác tự cập nhật.</li><li>Mất mạng vẫn dùng được, có mạng lại sẽ tự đồng bộ.</li></ul>
      <button class="gbtn" data-a="signin"><span class="g">G</span>Đăng nhập bằng Google</button>
      ${db.places.length ? `<p class="hint">${db.places.length} địa điểm đang có trên máy này sẽ được gộp vào sổ trên Google.</p>` : ""}`;
  } else {
    body = `<div class="acct-card"><span class="av big">${auth.pic ? `<img src="${esc(auth.pic)}" alt="" referrerpolicy="no-referrer">` : esc((auth.name || auth.email)[0].toUpperCase())}</span>
      <div><b>${esc(auth.name || "")}</b><small>${esc(auth.email)}</small></div></div>
      <p class="hint" id="acctStatus">${syncStatusText()}</p>
      <div class="btns"><button class="pill primary" data-a="sync">${I.sync}Đồng bộ ngay</button><button class="pill" data-a="signout">Đăng xuất</button></div>
      <p class="hint">Tự đồng bộ vài giây sau mỗi thay đổi, khi mở ứng dụng và khi có mạng lại. Kéo trang xuống từ đầu danh sách cũng đồng bộ.</p>`;
  }
  openModal(`${dlgHead("Tài khoản Google & đồng bộ")}${body}`, "Tài khoản");
  modalBody.addEventListener("click", e => {
    const a = e.target.closest("[data-a]"); if (!a) return;
    const k = a.dataset.a;
    if (k === "savecid") {
      const v = $("[name=cid]", modalBody).value.trim();
      if (!/\.apps\.googleusercontent\.com$/.test(v)) return toast("Client ID phải kết thúc bằng .apps.googleusercontent.com");
      lsSet("sodiadiem.cfg.googleClientId", v); authStart();
    }
    if (k === "signin") authStart();
    if (k === "sync") sync(true);
    if (k === "signout") { signOut(); closeModal(); }
  });
}
async function afterAuth() {
  if (!tokenOk()) {
    if (signedIn()) {
      setSync("expired");
      const last = +lsGet("sodiadiem.silentAt") || 0;
      if (navigator.onLine && Date.now() - last > 10 * 60e3 && cfg("googleClientId")) { lsSet("sodiadiem.silentAt", String(Date.now())); authStart(true); }
    } else setSync("off");
    return;
  }
  try { if (!auth.email || justSignedIn) await loadProfile(); }
  catch (e) { setSync(e.auth ? "expired" : "err", e.message); return; }
  setSync("ok");
  if (justSignedIn) toast("Đã đăng nhập " + auth.email + " — đang đồng bộ…");
  await sync();
}

/* ---------- ảnh & đánh giá từ Google Maps (tùy chọn, cần Places API key) ---------- */
const gCache = new Map();
async function gPlace(p) {
  const key = cfg("placesApiKey");
  if (gCache.has(p.id)) return gCache.get(p.id);
  const H = { "X-Goog-Api-Key": key, "Content-Type": "application/json" };
  if (!p.gid) {
    const body = { textQuery: [p.name, p.address || [p.area, p.district, p.region].filter(Boolean).join(", ")].filter(Boolean).join(", "), languageCode: "vi", pageSize: 1 };
    if (p.lat != null) body.locationBias = { circle: { center: { latitude: p.lat, longitude: p.lng }, radius: 800 } };
    const r = await fetch("https://places.googleapis.com/v1/places:searchText", { method: "POST", headers: { ...H, "X-Goog-FieldMask": "places.id" }, body: JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || r.status);
    if (!j.places || !j.places.length) return null;
    p.gid = j.places[0].id; save();
  }
  const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(p.gid)}?languageCode=vi`, { headers: { ...H, "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,googleMapsUri,photos,reviews" } });
  const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || r.status);
  gCache.set(p.id, j); return j;
}
const gPhotoSrc = (ph, w = 900) => `https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=${w}&key=${encodeURIComponent(cfg("placesApiKey"))}`;
const stars = r => "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r));
function gBoxHtml(p, g) {
  if (!g) return `<p class="hint">Không tìm thấy quán này trên Google Maps — thử sửa tên/địa chỉ cho khớp.</p>`;
  const ph = (g.photos || []).slice(0, 10), rv = (g.reviews || []).slice(0, 5);
  return `<div class="g-h">${g.rating ? `<span class="rate"><b>${String(g.rating).replace(".", ",")}</b> <span class="st">${stars(g.rating)}</span> <small>(${(g.userRatingCount || 0).toLocaleString("vi-VN")} đánh giá)</small></span>` : ""}</div>
    ${ph.length ? `<div class="pics g">${ph.map((x, i) => `<button class="pic" data-gpic="${i}"><img loading="lazy" src="${esc(gPhotoSrc(x, 400))}" alt="Ảnh của ${esc(g.displayName ? g.displayName.text : p.name)}"></button>`).join("")}</div>` : ""}
    ${rv.length ? `<div class="reviews">${rv.map(r => `<div class="rv"><div class="rv-h"><b>${esc(r.authorAttribution ? r.authorAttribution.displayName : "")}</b><span class="st">${stars(r.rating || 0)}</span><small>${esc(r.relativePublishTimeDescription || "")}</small></div><p>${esc((r.text && r.text.text) || (r.originalText && r.originalText.text) || "")}</p></div>`).join("")}</div>` : ""}
    <p class="hint gattr">Ảnh & đánh giá từ Google Maps · <a href="${esc(g.googleMapsUri || mapLink(p))}" target="_blank" rel="noopener">xem tất cả trên Google Maps ›</a></p>`;
}
async function loadGoogle(p, box) {
  box.innerHTML = `<p class="hint"><span class="spin"></span> Đang lấy ảnh & đánh giá từ Google Maps…</p>`;
  try { const g = await gPlace(p); if (sheetId === p.id) { box.innerHTML = gBoxHtml(p, g); box.dataset.loaded = "1"; } }
  catch (e) { box.innerHTML = `<p class="hint">Không lấy được từ Google: ${esc(e.message)}</p><button class="pill" data-act="gload">Thử lại</button>`; }
}

/* ---------- xem ảnh toàn màn hình: vuốt trái/phải để chuyển, vuốt xuống để đóng ---------- */
const lb = { items: [], i: 0, p: null };
function openLightbox(p, items, i) {
  lb.items = items; lb.i = i; lb.p = p;
  $("#lb").classList.add("open"); document.body.classList.add("lb-open");
  drawLightbox();
}
function closeLightbox() { $("#lb").classList.remove("open"); document.body.classList.remove("lb-open"); lb.items = []; }
async function drawLightbox() {
  const it = lb.items[lb.i]; if (!it) return closeLightbox();
  const img = $("#lbImg"), info = $("#lbInfo");
  $("#lbCount").textContent = `${lb.i + 1}/${lb.items.length}`;
  img.removeAttribute("src");
  if (it.g) {
    img.src = gPhotoSrc(it.g, 1600);
    const a = (it.g.authorAttributions || [])[0];
    info.innerHTML = `<p class="lb-attr">Ảnh từ Google Maps${a ? ` · <a href="${esc(a.uri || "#")}" target="_blank" rel="noopener">${esc(a.displayName)}</a>` : ""}</p>`;
    return;
  }
  const ph = it.ph, p = lb.p;
  const items = [...new Set((p.menu || []).map(m => m.name).filter(Boolean))];
  info.innerHTML = `<div class="chips lb-tags">${Object.entries(PTAG).map(([k, [ic, n]]) => `<button class="chip" data-lbtag="${k}" aria-pressed="${ph.tag === k}">${ic} ${n}</button>`).join("")}</div>
    ${items.length && ph.tag === "mon" ? `<label class="lb-item">Món:<select data-lbitem><option value="">— chưa gắn món —</option>${items.map(n => `<option ${n === ph.item ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}
    <button class="pill danger" data-lbdel>${I.trash}Xóa ảnh</button>`;
  const u = await picURL(ph.id); if (lb.items[lb.i] === it && u) img.src = u;
}
function lbStep(d) { if (lb.items.length < 2) return; lb.i = (lb.i + d + lb.items.length) % lb.items.length; drawLightbox(); }
function setupLightbox() {
  const box = $("#lb");
  box.addEventListener("click", async e => {
    if (e.target.closest("[data-lbclose]") || e.target === box || e.target.id === "lbStage") return closeLightbox();
    if (e.target.closest("[data-lbprev]")) return lbStep(-1);
    if (e.target.closest("[data-lbnext]")) return lbStep(1);
    const it = lb.items[lb.i]; if (!it || !it.ph) return;
    const t = e.target.closest("[data-lbtag]");
    if (t) { it.ph.tag = t.dataset.lbtag; if (it.ph.tag !== "mon") it.ph.item = ""; save(); drawLightbox(); refreshPics(lb.p); return; }
    if (e.target.closest("[data-lbdel]")) {
      if (!(await askConfirm("Xóa ảnh này?", "Xóa"))) return;
      lb.p.photos = lb.p.photos.filter(x => x.id !== it.ph.id); idb.del(it.ph.id).catch(() => {}); save();
      lb.items.splice(lb.i, 1); if (lb.i >= lb.items.length) lb.i = lb.items.length - 1;
      refreshPics(lb.p); if (!lb.items.length) closeLightbox(); else drawLightbox();
    }
  });
  box.addEventListener("change", e => {
    const it = lb.items[lb.i];
    if (it && it.ph && e.target.matches("[data-lbitem]")) { it.ph.item = e.target.value; save(); refreshPics(lb.p); }
  });
  let x0 = null, y0 = 0, dx = 0, dy = 0;
  const img = $("#lbImg");
  box.addEventListener("touchstart", e => { if (e.target.closest("#lbInfo,button,select")) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = dy = 0; img.style.transition = "none"; }, { passive: true });
  box.addEventListener("touchmove", e => {
    if (x0 == null || e.touches.length > 1) return;
    dx = e.touches[0].clientX - x0; dy = e.touches[0].clientY - y0;
    if (Math.abs(dy) > Math.abs(dx) && dy > 0) { img.style.transform = `translateY(${dy}px) scale(${1 - Math.min(dy, 300) / 1200})`; box.style.setProperty("--lbo", String(1 - Math.min(dy, 300) / 400)); }
    else img.style.transform = `translateX(${dx}px)`;
    e.preventDefault();
  }, { passive: false });
  const end = () => {
    if (x0 == null) return; x0 = null; img.style.transition = ""; img.style.transform = ""; box.style.removeProperty("--lbo");
    if (dy > 110 && Math.abs(dy) > Math.abs(dx)) closeLightbox();
    else if (Math.abs(dx) > 60) lbStep(dx < 0 ? 1 : -1);
  };
  box.addEventListener("touchend", end); box.addEventListener("touchcancel", end);
  document.addEventListener("keydown", e => {
    if (!box.classList.contains("open")) return;
    if (e.key === "ArrowRight") lbStep(1); else if (e.key === "ArrowLeft") lbStep(-1);
  });
}

/* ---------- mục “Hình ảnh” trong bảng chi tiết ---------- */
let picTag = "";
function picsHtml(p) {
  const all = p.photos || [];
  const list = all.filter(x => !picTag || x.tag === picTag);
  const cnt = k => all.filter(x => x.tag === k).length;
  const addTag = picTag || "mon";
  return `<div class="seg sm pic-tabs" role="group" aria-label="Lọc ảnh"><button data-ptag="" aria-pressed="${!picTag}">Tất cả ${all.length || ""}</button>${Object.entries(PTAG).map(([k, [ic, n]]) => `<button data-ptag="${k}" aria-pressed="${picTag === k}">${ic} ${n}${cnt(k) ? " " + cnt(k) : ""}</button>`).join("")}</div>
    <div class="pics">
      <label class="pic add"><input type="file" accept="image/*" multiple hidden data-addpic="${addTag}">${I.cam}<small>Thêm ảnh ${PTAG[addTag][1].toLowerCase()}</small></label>
      ${list.map(x => `<button class="pic" data-pic-open="${x.id}"><img data-pic="${x.id}" alt="${esc(PTAG[x.tag] ? PTAG[x.tag][1] : "Ảnh")}${x.item ? ": " + esc(x.item) : ""}"><span class="pt">${PTAG[x.tag] ? PTAG[x.tag][0] : ""}</span>${x.item ? `<span class="pn">${esc(x.item)}</span>` : ""}</button>`).join("")}
    </div>`;
}
function refreshPics(p) {
  if (!p || sheetId !== p.id) return;
  const b = $("#picsBox", sheetBody); if (b) { b.innerHTML = picsHtml(p); hydratePics(b); }
  const r = $("#menuRows", sheetBody); if (r && !r.contains(document.activeElement)) { r.innerHTML = menuRowsHtml(p.menu, p.photos); hydratePics(r); }
}

function setTheme(t) {
  lsSet("sodiadiem.theme", t); document.documentElement.dataset.theme = t;
  const dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? "#25233d" : "#d9dcff";
}

/* ---------- dữ liệu mẫu ---------- */
function loadDemo() {
  const D = [
    ["Phở Hòa Pasteur", "260C Pasteur, Phường 8, Quận 3, Thành phố Hồ Chí Minh, Việt Nam", "Phở bò tái 85k, phở đặc biệt 110k, quẩy 5k", "Muốn đến"],
    ["Bánh mì Huỳnh Hoa", "26 Lê Thị Riêng, Phường Phạm Ngũ Lão, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Bánh mì đặc biệt 68k", "Yêu thích"],
    ["Cơm tấm Ba Ghiền", "84 Đặng Văn Ngữ, Phường 10, Quận Phú Nhuận, Thành phố Hồ Chí Minh, Việt Nam", "Cơm sườn 75k, sườn bì chả 95k", "Muốn đến"],
    ["The Workshop Coffee", "27 Ngô Đức Kế, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Pour-over 90k; latte 75k", "Yêu thích"],
    ["Ốc Đào", "212B Nguyễn Trãi, Phường Nguyễn Cư Trinh, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Ốc len xào dừa 60k, sò điệp nướng mỡ hành 80k", "Muốn đến"],
    ["Gogi House Lê Thánh Tôn", "Lê Thánh Tôn, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Ba chỉ bò Mỹ 189k, kimchi hầm 119k, cơm trộn 99k", "Muốn đến"],
    ["Sushi Hokkaido Sachi", "Lê Lợi, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Sushi set 320k, ramen 145k", "Muốn đến"],
    ["Bún bò Gánh", "110 Lý Chính Thắng, Phường 8, Quận 3, Thành phố Hồ Chí Minh, Việt Nam", "", "Muốn đến"],
    ["Chè Hà Ký", "138 Châu Văn Liêm, Phường 11, Quận 5, Thành phố Hồ Chí Minh, Việt Nam", "Chè mè đen 30k, tàu hũ hạnh nhân 35k", "Yêu thích"],
    ["Kem Bạch Đằng", "26 Lê Lợi, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Kem dừa 55k", "Yêu thích"],
    ["Phúc Long Mạc Thị Bưởi", "Mạc Thị Bưởi, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Việt Nam", "Trà đào 55k, trà sữa 50k", ""],
    ["Công viên Văn hóa Đầm Sen", "3 Hòa Bình, Phường 3, Quận 11, Thành phố Hồ Chí Minh, Việt Nam", "Vé vào cổng 120k, vé trọn gói 250k", "Kế hoạch du lịch"],
    ["Bảo tàng Chứng tích Chiến tranh", "28 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, Thành phố Hồ Chí Minh, Việt Nam", "Vé 40k", "Kế hoạch du lịch"],
    ["Bún chả Hương Liên", "24 Lê Văn Hưu, Phan Chu Trinh, Hai Bà Trưng, Hà Nội, Việt Nam", "Combo Obama 90k, bún chả 50k", "Muốn đến"],
    ["Phở Thìn Lò Đúc", "13 Lò Đúc, Phạm Đình Hổ, Hai Bà Trưng, Hà Nội, Việt Nam", "Phở tái lăn 70k", "Yêu thích"],
    ["Cà phê Giảng", "39 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội, Việt Nam", "Cà phê trứng 35k", "Yêu thích"],
    ["Kem Tràng Tiền", "35 Tràng Tiền, Tràng Tiền, Hoàn Kiếm, Hà Nội, Việt Nam", "Kem que 15k, kem ốc quế 25k", "Yêu thích"],
    ["Hồ Hoàn Kiếm", "Hàng Trống, Hoàn Kiếm, Hà Nội, Việt Nam", "", "Kế hoạch du lịch"],
    ["Bánh căn Nhà Chung", "1 Nhà Chung, Phường 3, Đà Lạt, Lâm Đồng, Việt Nam", "Bánh căn trứng 40k", "Kế hoạch du lịch"],
    ["Là Việt Coffee", "200 Nguyễn Công Trứ, Phường 8, Đà Lạt, Lâm Đồng, Việt Nam", "", "Kế hoạch du lịch"],
    ["Thung lũng Tình Yêu", "Mai Anh Đào, Phường 8, Đà Lạt, Lâm Đồng, Việt Nam", "Vé 250k", "Kế hoạch du lịch"],
    ["Mì Quảng Bà Mua", "19 Trần Bình Trọng, Hải Châu, Đà Nẵng, Việt Nam", "Mì Quảng đặc biệt 45k", "Kế hoạch du lịch"],
    ["Hải sản Bé Mặn", "Lô 11 Võ Nguyên Giáp, Phước Mỹ, Sơn Trà, Đà Nẵng, Việt Nam", "Tôm hùm 1tr2, mực nướng 250k, ốc hương 180k", "Kế hoạch du lịch"],
    ["Sun World Bà Nà Hills", "Hòa Ninh, Hòa Vang, Đà Nẵng, Việt Nam", "Vé cáp treo 900k", "Kế hoạch du lịch"],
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
  if (e.target.closest("#sheet") || e.target.closest("#modal")) return;
  const g = e.target.closest("[data-go]");
  if (g) { if (st.q) clearSearch(); return go(st.path.slice(0, +g.dataset.go)); }
  const ch = e.target.closest("[data-child]");
  if (ch) return go([...st.path, decSeg(ch.dataset.child)]);
  const tp = e.target.closest("[data-p]");
  if (tp && !tp.disabled) return go(st.path, { p: tp.dataset.p === "" ? null : +tp.dataset.p });
  const tc = e.target.closest("[data-c]");
  if (tc) return go(st.path, { c: tc.dataset.c });
  const tl = e.target.closest("[data-l]");
  if (tl) return go(st.path, { l: tl.dataset.l || null });
  const tg = e.target.closest("[data-g]");
  if (tg) return go(st.path, { g: tg.dataset.g });
  const chk = e.target.closest("[data-chk]");
  if (chk) { chk.checked ? st.sel.add(chk.dataset.chk) : st.sel.delete(chk.dataset.chk); chk.closest(".row").classList.toggle("sel", chk.checked); renderSelbar(); return; }
  const op = e.target.closest("[data-open]");
  if (op) {
    if (st.sel) { const id = op.dataset.open; st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); render(); return; }
    return openPlace(op.dataset.open);
  }
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act;
  if (act === "import") openImport("takeout");
  else if (act === "manual") openImport("manual");
  else if (act === "addhere") { const pre = {}; FIELDS.forEach((f, i) => pre[f] = st.path[i] || ""); openImport("manual", pre); }
  else if (act === "demo") loadDemo();
  else if (act === "cleardemo") { db.places = db.places.filter(p => p.src !== "demo"); save(); go([]); toast("Đã xóa dữ liệu mẫu"); }
  else if (act === "up") up();
  else if (act === "select") { st.sel = st.sel ? null : new Set(); render(); }
  else if (act === "selall") { filt(db.places.filter(p => inScope(p, st.path))).forEach(p => st.sel.add(p.id)); render(); }
  else if (act === "bulkloc") openBulkLoc();
  else if (act === "bulkcat") openBulkCat();
  else if (act === "bulkdel") askConfirm(`Xóa ${st.sel.size} địa điểm đã chọn?`, "Xóa").then(ok => { if (ok) { db.places = db.places.filter(p => !st.sel.has(p.id)); st.sel = new Set(); save(); render(); toast("Đã xóa"); } });
  else if (act === "nomenu") go([], { p: 0, c: "" });
  else if (act === "nocat") go([], { c: "_none", p: null });
  else if (act === "clearq") clearSearch();
  else if (act === "account") openAccount();
  else if (act === "signin") { if (cfg("googleClientId")) authStart(); else openAccount(); }
});
$("#acct").addEventListener("click", () => { if (signedIn() && drive.state === "expired") return sync(true); openAccount(); });
$("#back").addEventListener("click", () => { if (st.q) return clearSearch(); up(); });
$("#btnImport").addEventListener("click", () => { const pre = {}; FIELDS.forEach((f, i) => pre[f] = st.path[i] || ""); openImport("takeout", pre); });
$("#btnSettings").addEventListener("click", openSettings);
const qIn = $("#q");
let qT;
qIn.addEventListener("input", () => { clearTimeout(qT); qT = setTimeout(() => { st.q = qIn.value.trim(); render(); }, 150); });
function clearSearch() { qIn.value = ""; st.q = ""; render(); }
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if ($("#lb").classList.contains("open")) return closeLightbox();
    if (modal.classList.contains("open")) return closeModal();
    if (sheet.classList.contains("open")) return closeSheet();
    if (st.sel) { st.sel = null; return render(); }
    if (document.activeElement === qIn || st.q) { qIn.blur(); return clearSearch(); }
    if (st.path.length) up();
  } else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); qIn.focus(); }
});
window.addEventListener("hashchange", () => { readHash(); if (sheet.classList.contains("open")) { sheet.classList.remove("open"); document.body.style.overflow = ""; sheetId = null; } render(); window.scrollTo(0, 0); });

/* ---------- điện thoại: thanh dưới + cử chỉ ---------- */
const presetHere = () => { const pre = {}; FIELDS.forEach((f, i) => pre[f] = st.path[i] || ""); return pre; };
$("#bbar").addEventListener("click", e => {
  const b = e.target.closest("[data-bb]"); if (!b || b.disabled) return;
  const k = b.dataset.bb;
  if (k === "back") { if (st.q) clearSearch(); else up(); }
  else if (k === "search") {
    if (document.body.classList.contains("searching") && !st.q) { document.body.classList.remove("searching"); qIn.blur(); return; }
    document.body.classList.add("searching"); window.scrollTo(0, 0); qIn.focus();
  }
  else if (k === "add") openImport(st.path.length ? "manual" : "takeout", presetHere());
  else if (k === "select") { st.sel = st.sel ? null : new Set(); render(); if (st.sel) toast("Chạm vào các quán để chọn"); }
  else if (k === "settings") openSettings();
});
qIn.addEventListener("blur", () => { if (!qIn.value.trim()) setTimeout(() => document.body.classList.remove("searching"), 150); });

/* vuốt tay kéo xuống để đóng bảng chi tiết / hộp thoại */
function dragToClose(layer, getPanel, close) {
  let y0 = null, dy = 0, panel = null;
  layer.addEventListener("touchstart", e => {
    if (innerWidth > 720) return;
    panel = getPanel(); if (!panel || !panel.contains(e.target)) return;
    const onGrab = e.target.closest("[data-grab]") || e.target.closest(".panel-h");
    if (!onGrab && panel.scrollTop > 0) return;
    if (e.target.closest("input,textarea,select")) return;
    y0 = e.touches[0].clientY; dy = 0; panel.classList.add("dragging");
  }, { passive: true });
  layer.addEventListener("touchmove", e => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy > 0 && panel.scrollTop <= 0) {
      e.preventDefault(); // không để trang phía sau cuộn theo (tránh cuộn quán tính sau khi đóng)
      panel.style.transform = `translateY(${dy}px)`;
    }
  }, { passive: false });
  const end = () => {
    if (y0 == null) return;
    panel.classList.remove("dragging");
    if (dy > 110) { panel.style.transform = "translateY(100%)"; setTimeout(() => { panel.style.transform = ""; close(); }, 180); }
    else panel.style.transform = "";
    y0 = null;
  };
  layer.addEventListener("touchend", end); layer.addEventListener("touchcancel", end);
}
dragToClose(sheet, () => sheetBody, closeSheet);
dragToClose(modal, () => modalBody, closeModal);

/* vuốt từ mép trái để quay ra một cấp (trong Safari, iOS tự lo việc này) */
(() => {
  let x0 = null, y0 = 0, dx = 0;
  document.addEventListener("touchstart", e => {
    const t = e.touches[0];
    if (t.clientX > 28 || sheet.classList.contains("open") || modal.classList.contains("open")) return;
    if (isIOS && !isStandalone()) return;
    if (!st.path.length && !st.q) return;
    x0 = t.clientX; y0 = t.clientY; dx = 0; main.classList.add("dragging");
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (x0 == null) return;
    const t = e.touches[0]; dx = t.clientX - x0;
    if (Math.abs(t.clientY - y0) > 60) { x0 = null; main.classList.remove("dragging"); main.style.transform = ""; return; }
    main.style.transform = `translateX(${Math.max(0, Math.min(dx, 120)) * .6}px)`;
  }, { passive: true });
  const end = () => {
    if (x0 == null) return;
    main.classList.remove("dragging"); main.style.transform = "";
    if (dx > 80) { if (st.q) clearSearch(); else up(); }
    x0 = null;
  };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();

/* giữ lâu một quán để bắt đầu chọn nhiều */
let lpTimer = null, lpStart = null, lpFired = false;
main.addEventListener("pointerdown", e => {
  const row = e.target.closest(".row"); if (!row || st.sel || e.target.closest("a,.chk")) return;
  lpStart = [e.clientX, e.clientY]; lpFired = false;
  lpTimer = setTimeout(() => {
    lpFired = true; st.sel = new Set([row.dataset.id]); render();
    if (navigator.vibrate) navigator.vibrate(15);
    toast("Đã vào chế độ chọn — chạm thêm các quán khác");
  }, 480);
});
const lpCancel = () => { clearTimeout(lpTimer); lpTimer = null; };
main.addEventListener("pointermove", e => { if (lpTimer && lpStart && Math.hypot(e.clientX - lpStart[0], e.clientY - lpStart[1]) > 10) lpCancel(); });
["pointerup", "pointercancel", "pointerleave"].forEach(ev => main.addEventListener(ev, lpCancel));
main.addEventListener("contextmenu", e => { if (e.target.closest(".row")) e.preventDefault(); });
main.addEventListener("click", e => { if (lpFired) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true);

/* kéo trang xuống từ đầu để đồng bộ */
(() => {
  const ind = $("#ptr"); let y0 = null, dy = 0;
  document.addEventListener("touchstart", e => {
    if (!signedIn() || window.scrollY > 0 || sheet.classList.contains("open") || modal.classList.contains("open") || $("#lb").classList.contains("open")) return;
    y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy < 0 || window.scrollY > 0) { y0 = null; ind.className = "ptr"; return; }
    ind.className = "ptr show" + (dy > 90 ? " ready" : ""); ind.style.setProperty("--d", Math.min(dy, 120) + "px");
  }, { passive: true });
  const end = () => { if (y0 == null) return; y0 = null; const go = dy > 90; ind.className = go ? "ptr show spin-on" : "ptr"; if (go) Promise.resolve(sync(true)).finally(() => { ind.className = "ptr"; }); };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && tokenOk() && Date.now() - drive.last > 30e3) sync(); });
window.addEventListener("online", () => { if (signedIn()) sync(); });

/* ---------- ứng dụng trên điện thoại (PWA) ---------- */
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
function setupApp() {
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // xin không tự xóa dữ liệu
  const box = $("#install");
  if (box && isIOS && !isStandalone() && location.protocol === "https:" && !lsGet("sodiadiem.noInstall")) {
    setTimeout(() => { box.hidden = false; }, 1500);
    $("#installX").addEventListener("click", () => { box.hidden = true; lsSet("sodiadiem.noInstall", "1"); });
  }
}

authReturn(); setTheme(lsGet("sodiadiem.theme") || "pastel"); load(); readHash(); render(); setupApp(); setupLightbox(); setSync(signedIn() ? "busy" : "off"); afterAuth();
window.__sodiadiem = { parseAddress, parseMenu, guessCat, menuStats, mergeRemote, db: () => db, sync }; // để kiểm thử
})();
