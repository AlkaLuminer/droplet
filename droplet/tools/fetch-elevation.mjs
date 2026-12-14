// 用法（在 droplet 資料夾）：node tools/fetch-elevation.mjs      需要 Node 18+，已先產生 public/data/stations.json
// 向 Open-Meteo 查每個測站的海拔（公尺，約 90m 解析度的 DEM），存成 public/data/elevation.json。
// 網頁用它判斷河的流向（水往低處流）。沒有這個檔案時，網頁會在瀏覽器裡即時查詢。
import { readFileSync, writeFileSync } from "node:fs";
const st = JSON.parse(readFileSync("public/data/stations.json", "utf8")).filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng));
const out = {};
for (let i = 0; i < st.length; i += 100) {
  const b = st.slice(i, i + 100);
  const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${b.map(s => s.lat).join(",")}&longitude=${b.map(s => s.lng).join(",")}`);
  if (!r.ok) throw new Error("HTTP " + r.status + "：" + (await r.text()).slice(0, 120));
  const j = await r.json(); (j.elevation || []).forEach((v, n) => { if (Number.isFinite(v)) out[b[n].id] = v; });
  console.log("已查", Math.min(i + 100, st.length), "/", st.length);
  await new Promise(r => setTimeout(r, 500));
}
writeFileSync("public/data/elevation.json", JSON.stringify(out));
console.log("完成：", Object.keys(out).length, "個測站 → public/data/elevation.json");
