// 用法（在 droplet 資料夾）：node tools/fetch-rivers.mjs      需要 Node 18+，已先產生 public/data/stations.json
// 從 OpenStreetMap 抓每條河的「真實河道」存成 public/data/rivers.json。
// 先試 Overpass（測站附近 3 公里內有名字的水道，再用河名比對）；沒有結果再改用 Nominatim 搜尋河名。
// 查不到時會印出每個伺服器的回應，方便找原因。全部約需 10～20 分鐘；可隨時中斷，重跑會從還沒抓到的河繼續。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const OVP = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const UA = { "User-Agent": "droplet-radar-student-project/1.0 (class project)" };
const OUT = "public/data/rivers.json", sleep = ms => new Promise(r => setTimeout(r, ms));
const st = JSON.parse(readFileSync("public/data/stations.json", "utf8")), by = {};
st.forEach(s => { if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) (by[s.river] ??= []).push(s); });
const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};

async function ask(q, log) {
  let empty = null;
  for (const u of OVP) { const h = new URL(u).host; try {
    const r = await fetch(u + "?data=" + encodeURIComponent(q), { headers: UA, signal: AbortSignal.timeout(90000) });
    if (!r.ok) { log.push(`${h}: HTTP ${r.status}`); continue; }
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { log.push(`${h}: 不是 JSON（${t.slice(0, 80).replace(/\s+/g, " ")}）`); continue; }
    log.push(`${h}: elements=${(j.elements || []).length}${j.remark ? " remark=" + j.remark.slice(0, 60) : ""}`);
    if ((j.elements || []).length) return j;
    empty = j;   // 沒資料（可能是伺服器忙碌或空結果）：換下一台再試
  } catch (e) { log.push(`${h}: ${e.name === "TimeoutError" ? "逾時" : e.message}`); } }
  return empty;
}
const simplify = pts => pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1).map(p => [+p.lat.toFixed(5), +p.lon.toFixed(5)]);   // 取一半的點、小數 5 位
const names = e => [e.tags?.name, e.tags?.["name:zh"], e.tags?.["name:zh-Hant"]].filter(Boolean);

// 備援：Nominatim 以河名搜尋（限制在測站周邊範圍內），取水道（waterway）的線形
async function nominatim(core, [s, w, n, e], log) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&polygon_geojson=1&limit=10&bounded=1&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(core)}`, { headers: UA, signal: AbortSignal.timeout(30000) });
    if (!r.ok) { log.push(`nominatim: HTTP ${r.status}`); return null; }
    const a = await r.json(), lines = [];
    for (const x of a) {
      if (x.category !== "waterway" || !(x.name || x.display_name || "").includes(core) || !x.geojson) continue;
      const g = x.geojson, ls = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
      ls.forEach(l => lines.push(simplify(l.map(([lon, lat]) => ({ lat, lon })))));
    }
    log.push(`nominatim: 結果 ${a.length} 筆，水道線 ${lines.length} 段`); return lines;
  } catch (e) { log.push(`nominatim: ${e.message}`); return null; }
}

let n = 0;
for (const [name, list] of Object.entries(by)) {
  n++; if (out[name]?.length) continue;
  const core = name.replace(/[(（].*$/, ""), log = [];                         // 「茄苳溪(竹)」→「茄苳溪」
  const pts = list.map(s => `${s.lat.toFixed(5)},${s.lng.toFixed(5)}`).join(",");
  const la = list.map(s => s.lat), lo = list.map(s => s.lng), pd = .15;
  const bb = [Math.min(...la) - pd, Math.min(...lo) - pd, Math.max(...la) + pd, Math.max(...lo) + pd];
  let lines = [], nb = [];
  const j = await ask(`[out:json][timeout:90];way["waterway"~"^(river|stream|canal)$"]["name"](around:3000,${pts});out geom;`, log);
  if (j) {
    const els = (j.elements || []).filter(e => e.geometry && e.geometry.length > 1);
    const hit = els.filter(e => names(e).some(t => t.includes(core) || core.includes(t)));
    lines = hit.map(e => simplify(e.geometry)); nb = [...new Set(els.flatMap(names))].slice(0, 6);
    if ((j.elements || []).length && !els.length) log.push("Overpass 有回傳資料但沒有 geometry 欄位");
  }
  let src = "Overpass";
  if (!lines.length) { await sleep(1200); const nl = await nominatim(core, bb, log); if (nl?.length) { lines = nl; src = "Nominatim"; } }
  if (lines.length) { out[name] = lines; writeFileSync(OUT, JSON.stringify(out)); }
  console.log(`[${n}/${Object.keys(by).length}] ${name}：`, lines.length ? `${lines.length} 段（${src}）` : `沒抓到${nb.length ? "；附近水道：" + nb.join("、") : ""}\n      ↳ ${log.join(" ｜ ")}`);
  await sleep(2500);
}
console.log("完成：", Object.keys(out).length, "條河 →", OUT);