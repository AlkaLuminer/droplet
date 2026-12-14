// 用法（在 droplet 資料夾）：
//   node tools/build-water-source.mjs 供水轄區.csv 水質歷史.csv 北水處原水.csv
//   例：node tools/build-water-source.mjs supp7.csv qual9.csv 臺北自來水事業處各淨水場原水水質_115年10月_1.csv
// 產生 public/data/plants.json：台水淨水場（座標、供水轄區、原水來源）＋ 最近一個月出廠水重金屬 ＋ 北水處原水（直潭、青潭）。
// 資料來源：台灣自來水公司「供水轄區資訊」、「近幾年水質歷史資料」，臺北自來水事業處「各淨水場原水水質」（政府資料開放平臺）。
import { readFileSync, writeFileSync } from "node:fs";
const [F_SUPP, F_QUAL, F_TPE] = process.argv.slice(2);
if (!F_SUPP || !F_QUAL) { console.error("用法：node tools/build-water-source.mjs supp7.csv qual9.csv [北水處原水.csv]"); process.exit(1); }

// 簡易 CSV 解析（支援引號、欄位內換行、BOM）
function csv(path) {
  const t = readFileSync(path, "utf8").replace(/^\uFEFF/, ""), rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; if (row.some(x => x !== "")) rows.push(row); row = []; }
    else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); } return rows; }

// TWD97 TM2（EPSG:3826）→ WGS84 經緯度
function tm2(E, N) { const a = 6378137, f = 1 / 298.257222101, k0 = .9999, lon0 = 121 * Math.PI / 180, FE = 250000, e2 = 2 * f - f * f, ep2 = e2 / (1 - e2);
  const mu = (N / k0) / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const sp = Math.sin(p), cp = Math.cos(p), tp = Math.tan(p), N1 = a / Math.sqrt(1 - e2 * sp * sp), T1 = tp * tp, C1 = ep2 * cp * cp, R1 = a * (1 - e2) / Math.pow(1 - e2 * sp * sp, 1.5), D = (E - FE) / (N1 * k0);
  const lat = p - (N1 * tp / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = lon0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / cp;
  return [+(lat * 180 / Math.PI).toFixed(5), +(lon * 180 / Math.PI).toFixed(5)]; }

// 1) 供水轄區：淨水場
const S = csv(F_SUPP), sh = S[0], si = n => sh.findIndex(h => h.includes(n));
const [iR, iN, iX, iY, iA, iS] = ["區處別", "淨水場名稱", "X座標", "Y座標", "主要供水轄區", "原水來源"].map(si);
if ([iR, iN, iX, iY, iA, iS].some(i => i < 0)) throw new Error("供水轄區檔欄位不符：" + sh.join("｜"));
const plants = S.slice(1).map(r => { const [lat, lng] = tm2(+r[iX], +r[iY]);
  return { id: `${+r[iR]}|${r[iN].trim()}`, region: +r[iR], name: r[iN].trim(), lat, lng, area: r[iA].replace(/\s+/g, " ").trim(), source: r[iS].replace(/\s+/g, " ").trim() }; })
  .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));

// 2) 出廠水水質歷史：每座淨水場取最新一個月（年月為民國 yyymm）
const Q = csv(F_QUAL), qh = Q[0], qi = n => qh.findIndex(h => h.startsWith(n));
const cols = { As: qi("砷"), Pb: qi("鉛"), Hg: qi("汞"), Cd: qi("鎘"), coli: qi("大腸桿菌群") };
const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
const regNo = t => { const m = /^(.+)區$/.exec(t); return m ? CN[m[1]] : null; };      // 「屏東」另外處理
const latest = new Map();
for (const r of Q.slice(1)) { const name = r[2].split(/[(（]/)[0].trim(), reg = regNo(r[1]), k = reg + "|" + name; if (!latest.has(k) || r[0] > latest.get(k).r[0]) latest.set(k, { r, reg, name }); }
let matched = 0;
for (const p of plants) {
  const cand = [...latest.values()].filter(q => (q.reg === p.region || (q.reg == null && p.region === 13)) && (q.name === p.name || q.name.endsWith(p.name) || p.name.endsWith(q.name)))
    .sort((a, b) => (a.name === p.name ? 0 : 1) - (b.name === p.name ? 0 : 1) || b.r[0].localeCompare(a.r[0]))[0];
  if (cand) { matched++; p.tap = { month: cand.r[0], plant: cand.name }; for (const [k, i] of Object.entries(cols)) if (i >= 0) p.tap[k] = cand.r[i]; } }

// 3) 臺北自來水事業處：原水（直潭、青潭取自新店溪）
let taipei = null;
if (F_TPE) { const T = csv(F_TPE), th = T[0], row = n => T.find(r => r[1] === n), srcI = n => th.findIndex(h => h.startsWith(n));
  const items = { Pb: "鉛", As: "砷", Hg: "汞", Cd: "鎘", NH3: "氨氮", coli: "大腸桿菌群" }, src = {};
  for (const [name, river] of [["直潭", "新店溪"], ["青潭", "新店溪"]]) { const i = srcI(name); if (i < 0) continue; src[name] = { river, values: {} };
    for (const [k, cn] of Object.entries(items)) { const r = row(cn); if (r) src[name].values[k] = { v: r[i], limit: r[3], dl: r[4], unit: r[2] }; } }
  taipei = { month: "115年10月", note: "臺北自來水事業處各淨水場原水水質（原水，非出廠水）", sources: src }; }

writeFileSync("public/data/plants.json", JSON.stringify({ built: new Date().toISOString().slice(0, 10), plants, taipei }));
console.log(`淨水場 ${plants.length} 座，其中 ${matched} 座對上出廠水水質；北水處原水：${taipei ? Object.keys(taipei.sources).join("、") : "未提供"} → public/data/plants.json`);
