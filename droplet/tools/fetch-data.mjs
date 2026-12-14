// 用法（在 droplet 資料夾）：  MOENV_API_KEY=你的金鑰 node tools/fetch-data.mjs
// 需要 Node 18+。金鑰到 https://data.moenv.gov.tw 免費申請。
// 河川水質監測資料的資料集代碼是 WQX_P_01（wqx_p_02 是別的資料集，不要用）。
import { writeFileSync, mkdirSync } from "node:fs";
const KEY = process.env.MOENV_API_KEY, ID = process.env.MOENV_DATASET || "wqx_p_01";
if (!KEY) { console.error("請先設定 MOENV_API_KEY"); process.exit(1); }

const rows = []; const LIMIT = 1000;
for (let off = 0; off < 500000; off += LIMIT) {
  const r = await fetch(`https://data.moenv.gov.tw/api/v2/${ID}?api_key=${KEY}&limit=${LIMIT}&offset=${off}&format=json`);
  if (!r.ok) throw new Error(`HTTP ${r.status}（檢查金鑰或資料集代碼）`);
  const j = await r.json(), a = Array.isArray(j) ? j : (j.records || []);
  rows.push(...a); console.log("已取得", rows.length, "筆");
  if (a.length < LIMIT) break;
}
if (!rows.length || !rows[0].river) throw new Error("取回的資料沒有 river 欄位，資料集代碼可能不是河川水質（應為 wqx_p_01）");
// 各測項的辨識（中文名稱或英文縮寫皆可）；溶氧排除「飽和度」
const ITEMS = [
  ["DO",   x => x.itemengabbreviation === "DO" || (/溶氧/.test(x.itemname) && !/飽和/.test(x.itemname))],
  ["BOD",  x => /BOD/i.test(x.itemengabbreviation || "") || /生化需氧/.test(x.itemname)],
  ["SS",   x => x.itemengabbreviation === "SS" || /^懸浮固體/.test(x.itemname)],
  ["NH3",  x => /^NH3/i.test(x.itemengabbreviation || "") || /^氨氮/.test(x.itemname)],
  ["coli", x => /大腸桿菌群/.test(x.itemname)],
];
const parse = v => { const t = String(v ?? "").trim(); const m = t.match(/^(<|＜)?\s*(-?\d+(?:\.\d+)?)/); return m ? { v:+m[2], lt:!!m[1] } : null; };

// 檢查用：列出含「氧」「氮」「懸浮」「大腸」的測項名稱
const names = new Map();
for (const x of rows) if (/氧|氮|懸浮|大腸/.test(x.itemname)) names.set(x.itemname, (names.get(x.itemname) || 0) + 1);
console.log("相關測項名稱：", [...names].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, c]) => `${n}(${c})`).join("、"));

const bySite = new Map();
for (const x of rows) { const k = x.siteid || x.sitename; if (!bySite.has(k)) bySite.set(k, []); bySite.get(k).push(x); }
const out = [];
for (const [id, list] of bySite) {
  const core = list.filter(x => ITEMS.slice(0, 4).some(([, f]) => f(x)));
  const month = String((core.length ? core : list).map(x => x.sampledate).sort().pop()).slice(0, 7);   // 該站最近一次採樣的月份
  const f = list[0], s = { id, name:f.sitename, river:f.river, basin:f.basin, county:f.county, township:f.township,
    lat:+f.twd97lat, lng:+f.twd97lon, date:month, BODlt:false };
  for (const [key, test] of ITEMS) {
    const it = list.filter(x => String(x.sampledate).slice(0, 7) === month && test(x)).sort((a, b) => String(a.sampledate).localeCompare(b.sampledate)).pop();
    const p = it && parse(it.itemvalue);
    s[key] = p ? p.v : null; if (key === "BOD" && p) s.BODlt = p.lt;
  }
  if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) out.push(s);
}
mkdirSync("public/data", { recursive:true });
writeFileSync("public/data/stations.json", JSON.stringify(out));
for (const [key] of ITEMS) console.log(key, "有資料的測站：", out.filter(s => s[key] != null).length);
console.log("完成：", out.length, "個測站，", new Set(out.map(s => s.river)).size, "條河川 → public/data/stations.json");