// ═════════ 資料：預設 3 個頭前溪測站；public/data/stations.json 存在時改用全台資料 ═════════
export const STATIONS = {
  xinglong: { name:"興隆大橋", river:"頭前溪", county:"新竹縣", date:"2026-11", snapshot:true, DO:9.1, BOD:2.0, BODlt:true, SS:2.5,  NH3:0.03, coli:430 },
  jiushe:   { name:"舊社大橋", river:"頭前溪", county:"新竹縣", date:"2026-11", snapshot:true, DO:8.7, BOD:2.0, BODlt:true, SS:4.2,  NH3:0.16, coli:5000 },
  jiugang:  { name:"舊港大橋", river:"頭前溪", county:"新竹縣", date:"2026-11", snapshot:true, DO:8.3, BOD:2.0, BODlt:true, SS:24.2, NH3:0.17, coli:5100 },
};
// RPI：依環境部公告，DO、BOD、SS、氨氮四項點數(1/3/6/10)的算術平均；缺一項就不算
const rpiOf = s => { if([s.DO,s.BOD,s.SS,s.NH3].some(v=>v==null)) return null;
  const a=s.DO>=6.5?1:s.DO>=4.6?3:s.DO>=2?6:10, b=s.BOD<=3?1:s.BOD<=4.9?3:s.BOD<=15?6:10,
        c=s.SS<=20?1:s.SS<=49.9?3:s.SS<=100?6:10, d=s.NH3<.5?1:s.NH3<1?3:s.NH3<=3?6:10; return (a+b+c+d)/4; };
const norm = s => { s.rpi = rpiOf(s); return s; };
Object.values(STATIONS).forEach(norm);
export async function loadStations(){
  try{ const r=await fetch("data/stations.json",{cache:"no-cache"}); if(!r.ok) return false;
    const a=await r.json(); if(!Array.isArray(a)||!a.length) return false;
    let drop=0; a.forEach(x=>{ let la=+x.lat, ln=+x.lng; if(la>100&&ln<60)[la,ln]=[ln,la];
      if(!(la>=21&&la<=27&&ln>=118&&ln<=123)){ drop++; return; } x.lat=la; x.lng=ln; STATIONS[x.id]=norm(x); });
    if(drop) console.warn("座標異常而略過的測站：",drop); return true; }catch(e){ return false; } }

// ═════════ 魚類生物指標（簡報 p14–18，依文獻估算，非官方）═════════
// e[指標] = 從「適合」到「致死」的分界點；第 2 個數字(e[1])就是「適合生長」上/下限
export const FISHES = {
  sb:{ icon:"🐟", name:"台灣石賓", names:["適合","輕度","中度","嚴重","致死"], rn:["適合","輕度","中度","嚴重","致死"],
    e:{DO:[10,6.5,5,4,3,0], BOD:[0,3,5,8,12,20], NH3:[0,.5,1,2,3,5], SS:[0,20,50,100,200,400], RPI:[0,2,3,4.5,6,10]} },
  cr:{ icon:"🐠", name:"鯽魚", names:["適合","輕度","嚴重","致死"], rn:["適合","輕度","中度","嚴重"],
    e:{DO:[10,3,2,1,0], BOD:[0,4,8,15,25], NH3:[0,1,2,4,6], SS:[0,100,300,600,1000], RPI:[0,3,6,8,10]} },
  tl:{ icon:"🐡", name:"吳郭魚", names:["適合","中度","致死"], rn:["適合","輕度","中度"],
    e:{DO:[10,3,.5,0], BOD:[0,10,20,30], NH3:[0,3,10,15], SS:[0,200,1000,1500], RPI:[0,3,6,10]} },
};
const alive = (s,F) => [s.DO,s.BOD,s.NH3,s.SS].some(v=>v==null) ? null : (s.DO>=F.e.DO[1] && s.BOD<=F.e.BOD[1] && s.NH3<=F.e.NH3[1] && s.SS<=F.e.SS[1]);

// ═════════ 顏色、指標、各國門檻 ═════════
const g="#3fb8a0",y="#e8c547",o="#f0903f",r="#e0524b",d="#8e1b1b";
const ZC={適合:g,輕度:y,中度:o,嚴重:r,致死:d}, PAL={3:[g,y,r],4:[g,y,o,r],5:[g,y,o,r,d]};
const colsFor = n => n.map((x,i)=>ZC[x]||PAL[n.length][i]);
const IND = {
  RPI:{icon:"🧮",name:"RPI 綜合",unit:""}, DO:{icon:"💨",name:"溶氧",unit:"mg/L"}, BOD:{icon:"🍂",name:"有機物 BOD",unit:"mg/L"},
  NH3:{icon:"🧪",name:"氨氮",unit:"mg/L"}, SS:{icon:"🟤",name:"泥沙 SS",unit:"mg/L"}, coli:{icon:"🦠",name:"細菌",unit:"CFU/100mL"} };
const TW_RPI={edges:[0,2,3,6,10],names:["未稍","輕度","中度","嚴重"]};
const SWIM={edges:[0,126,410,1000,6000],names:["優","可","臨界","不宜"]};
const CBAND={ 美:{edges:[0,126,410,6000],names:["優","可","不建議"]}, 歐:{edges:[0,500,1000,6000],names:["優","良","差"]},
              日:{edges:[0,20,300,1000,6000],names:["AA","A","B","C"]} };
const CT={ DO:[["台",6.5,"RPI 1分"],["美",5.5,"水生生物"],["日",7.5,"A類水域"]], BOD:[["台",3,"RPI 1分"],["日",2,"A類水域"]],
  NH3:[["台",.5,"RPI 1分"],["美",1.9,"慢性基準"]], SS:[["台",20,"RPI 1分"],["日",25,"A類水域"]],
  coli:[["美",410,"游泳 STV"],["歐",500,"游泳 優"],["日",300,"A類可水浴"]], RPI:[["台",2,"未受污染"]] };
const CNAME={台:"台灣",美:"美國",歐:"歐盟",日:"日本"};
const val=(k,s)=>k==="RPI"?s.rpi:s[k];
function pos(v,e){ const n=e.length-1;
  for(let i=0;i<n;i++){ const a=e[i],b=e[i+1]; if((v-a)*(v-b)<=0) return (i+(v-a)/(b-a))/n; }
  return (v-e[0])*(e[n]-e[0])>0 ? 1 : 0; }

// 用途判斷（模擬各國邏輯，非官方判定）
const fishing = s => (s.DO==null||s.NH3==null) ? null : (s.DO>=5.5 && s.NH3<1.9);
export const swim = s => s.coli==null ? ["na","無資料"] : s.coli<=410 ? ["ok","可戲水"] : s.coli<=1000 ? ["warn","戲水臨界"] : ["bad","不建議戲水"];

// ═════════ 通用「流動的河尺」圖：band=分級、tracks=各魚/各國可接受範圍、水滴=目前值 ═════════
const X0=18, XW=324;
function chart({icon,name,unit,v,vl,edges,names,tracks}){
  const n=edges.length-1, cols=colsFor(names), p0=pos(v,edges), p=Math.min(.97,Math.max(.03,p0)), mx=X0+p*XW, zi=Math.min(n-1,Math.floor(p*n));
  let T="",B="";
  for(let x=X0;x<=X0+XW;x+=6) T+=`${x==X0?"M":"L"}${x} ${(42+2.5*Math.sin(x/20)).toFixed(1)} `;
  for(let x=X0+XW;x>=X0;x-=6) B+=`L${x} ${(80+2.5*Math.sin(x/20+1)).toFixed(1)} `;
  const wave=(yy,ph)=>{let t="";for(let x=X0;x<=X0+XW;x+=6)t+=`${x==X0?"M":"L"}${x} ${(yy+2*Math.sin(x/16+ph)).toFixed(1)} `;return t;};
  const id="g"+Math.random().toString(36).slice(2,8);
  const stops=cols.map((c,i)=>`<stop offset="${((i+.5)/n*100).toFixed(0)}%" stop-color="${c}"/>`).join("");
  const flows=[52,61,70].map((yy,i)=>`<path class="flow" d="${wave(yy,i*2)}" style="animation-delay:${-i*.9}s"/>`).join("");
  const ticks=edges.slice(1,n).map((t,i)=>{const x=X0+(i+1)/n*XW;
    return `<line x1="${x}" y1="40" x2="${x}" y2="82" stroke="#fff" stroke-opacity=".75" stroke-dasharray="2 3"/><text x="${x}" y="95" class="tk">${t}</text>`;}).join("");
  const zn=names.map((t,i)=>`<text x="${X0+(i+.5)/n*XW}" y="110" class="zn">${t}</text>`).join("");
  let bars=""; const y0=120;
  tracks.forEach((t,i)=>{ const yy=y0+i*26, ep=Math.min(1,pos(t.lim,edges)), ex=X0+ep*XW, ok=p0<=ep+1e-9;
    bars+=`<rect x="${X0}" y="${yy}" width="${XW}" height="19" rx="9.5" fill="#eef3f6"/>`
      +`<rect x="${X0}" y="${yy}" width="${Math.max(19,ex-X0)}" height="19" rx="9.5" fill="${ok?g:"#b9c6cf"}" opacity=".85"/>`
      +`<text x="${X0+9}" y="${yy+14}" class="tl">${t.label}</text>`
      +`<rect x="${X0+XW-52}" y="${yy+1}" width="52" height="17" rx="8.5" fill="${ok?"#1c9a85":"#d9534f"}"/>`
      +`<text x="${X0+XW-26}" y="${yy+13.5}" class="tg">${ok?"✓ "+t.yes:"✗ "+t.no}</text>`; });
  const H=y0+tracks.length*26+6, lx=Math.min(318,Math.max(26,mx));
  return `<div class="river"><div class="ih"><span class="ic">${icon}</span>${name}
    <span class="val">${vl}<small> ${unit}</small></span><i class="dot" style="background:${cols[zi]}"></i></div>
  <svg viewBox="0 0 360 ${H}" role="img" aria-label="${name}">
    <defs><linearGradient id="${id}">${stops}</linearGradient></defs>
    <path d="${T+B}Z" fill="url(#${id})"/>${flows}${ticks}${zn}${bars}
    <line x1="${mx}" y1="40" x2="${mx}" y2="${H-4}" stroke="#143a5e" stroke-width="1.8" stroke-dasharray="3 3"/>
    <path d="M${mx} 40 L${mx-6} 30 A7 7 0 1 1 ${mx+6} 30 Z" fill="#143a5e"/><circle cx="${mx}" cy="26" r="2.4" fill="#fff"/>
    <text x="${lx}" y="16" class="mv">${vl}</text></svg></div>`;
}
// 某個指標的圖：fish=放入三種魚；cs=放入哪些國家（null=全部，[]=不放）；bf=用哪種魚當分級；cb=細菌用哪國分級
function indChart(k,s,{fish=true,cs=null,bf=null,cb=null,title=null}={}){
  const I=IND[k]; let band;
  if(k==="coli") band=cb?CBAND[cb]:SWIM;
  else if(k==="RPI"&&!bf) band=TW_RPI;
  else { const F=FISHES[bf||"sb"]; band={edges:F.e[k],names:k==="RPI"?F.rn:F.names}; }
  const op=k==="DO"?"≥":"≤", tr=[];
  if(fish&&k!=="coli") Object.values(FISHES).forEach(F=>tr.push({label:`${F.icon} ${F.name} ${op}${F.e[k][1]}`,lim:F.e[k][1],yes:"能活",no:"吃力"}));
  (CT[k]||[]).filter(([c])=>!cs||cs.includes(c)).forEach(([c,l,dsc])=>tr.push({label:`${CNAME[c]} ${dsc} ${op}${l}`,lim:l,yes:k==="coli"?"可游":"達標",no:k==="coli"?"不宜":"未達"}));
  const v=val(k,s);
  if(v==null) return `<div class="river"><div class="ih"><span class="ic">${I.icon}</span>${title||I.name}<span class="val">無資料</span></div><p class="note">這個測站最近一次沒有這項檢測。</p></div>`;
  const vl=k==="BOD"&&s.BODlt?"<"+v.toFixed(1):k==="RPI"?v.toFixed(2):v.toLocaleString();
  return chart({icon:I.icon,name:title||I.name,unit:I.unit,v,vl,tracks:tr,...band});
}

const tile=(chip,cls,ico,txt,q="")=>`<div class="tile ${cls}"><span class="badge">${chip}</span><div class="ico">${ico}</div>${q?`<small class="q">${q}</small>`:""}<b>${txt}</b></div>`;
const yn=(chip,v,ico,yes,no,bad="bad",q="")=>v==null?tile(chip,"na","❔","無資料",q):tile(chip,v?"ok":bad,ico,v?yes:no,q);
const LEG=`<p class="note">📖 怎麼看：彩色河＝分級（左乾淨→右髒）；💧水滴＝目前值；灰底橫條＝該魚／該國認為「可以」的範圍；水滴在綠色範圍內＝<b>✓</b>，超出＝<b>✗</b>。</p>`;

// ═════════ 頁 1：即時雷達 ═════════
export function renderRadar(s){
  const [sc,st]=swim(s);
  return `<div class="radar">
  <h2>📍 ${s.name}<small class="note"> ${s.river||""}${s.county?"・"+s.county:""}｜環境部 ${s.date||""} 單次樣本</small></h2>
  <div class="tiles">
    ${yn("美",fishing(s),"🎣","可釣魚","不宜釣魚","bad","能釣魚嗎？")}
    ${sc==="na"?tile("美","na","❔","無資料"):tile("美",sc,"🏊",st,"能戲水嗎？")}
    ${yn("歐",alive(s,FISHES.sb),"🐟","石賓能活","石賓吃力","warn","魚能活嗎？")}
    ${tile("日","ok","🛡️","毒物未檢出*","毒物安全嗎？")}
  </div>
  <p class="note">單次樣本僅供示意。台灣「大腸桿菌群」與歐美、日本的細菌指標，檢驗方法與統計方式不盡相同；*毒物為示意。</p>
${s.snapshot?`<p class="note">📌 這是報告取樣測站（環境部 2026/11），地圖上未標示位置。</p>`:""}
  <h3>《水滴雷達》三張生活卡</h3>
  ${lifeCards(s)}
  ${mapBlock(false)}
  ${LEG}
  <div class="rivers">${["DO","BOD","NH3","SS"].map(k=>indChart(k,s,{cs:[]})).join("")}${indChart("coli",s)}</div>
  <h3>同一條河，四國怎麼看（各國自己的尺）</h3>
  <div class="rivers">
    ${indChart("RPI",s,{cs:["台"],title:"台灣 RPI"})}
    ${indChart("coli",s,{fish:false,cs:["美"],cb:"美",title:"美國 游泳"})}
    ${indChart("coli",s,{fish:false,cs:["歐"],cb:"歐",title:"歐盟 游泳水質"})}
    ${indChart("coli",s,{fish:false,cs:["日"],cb:"日",title:"日本 河川類型"})}
  </div>
  <p class="note">* 毒物為示意（偵測極限高於日本基準）。魚類區間依文獻估算；各國判斷為模擬情境，非官方判定；單次樣本。</p></div>`;
}

const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// ── 《水滴雷達》三張生活卡（組員設計稿）──
const BACKUP_PDF={5:"雲林清水南送、臺南清水北送",6:"嘉義清水南送、高雄清水北送",7:"曾文水庫、南化水庫（備援使用）、臺南清水南送"};   // 水利署「自來水水源供需圖」114/03，僅嘉義、臺南、高雄
const coreName=r=>String(r||"").replace(/[(（].*$/,"");
const srcTokens=t=>[...new Set(String(t).match(/[\u4e00-\u9fa5]{1,6}(?:水庫|溪|河|堰|圳|湧泉|伏流水|地下水|深井|坑)/g)||[])];
const roc=m=>/^\d{5}$/.test(m)?`民國${+m.slice(0,3)}年${+m.slice(3)}月`:String(m||"");
// 這條河是哪些台水淨水場的原水來源；測站所在鄉鎮由哪些淨水場供水
const kmBetween=(a,b)=>Math.hypot((a.lat-b.lat)*111,(a.lng-b.lng)*111*Math.cos(a.lat*Math.PI/180));
function plantsOf(river,township,s){ const P=GEO.plants||[], c=coreName(river), ll=s&&Number.isFinite(s.lat)&&Number.isFinite(s.lng);
  let byRiver=c?P.filter(p=>p.source.includes(c)):[]; if(ll) byRiver=[...byRiver].sort((a,b)=>kmBetween(a,s)-kmBetween(b,s));   // 離測站近的排前面
  // 鄉鎮名稱會重複（各縣都有「北區」「東區」），所以只採用 30 公里內的淨水場；沒有座標的測站不做鄉鎮比對
  const byTown=(township&&ll)?P.filter(p=>p.area.includes(township)&&kmBetween(p,s)<30).sort((a,b)=>kmBetween(a,s)-kmBetween(b,s)):[];
  return {byRiver,byTown}; }
const quality=s=>{ if(s.rpi==null&&s.coli==null) return ["na","無資料"];
  const bad=(s.rpi!=null&&s.rpi>3)||(s.coli!=null&&s.coli>1000), warn=(s.rpi!=null&&s.rpi>2)||(s.coli!=null&&s.coli>410);
  return bad?["bad","不佳"]:warn?["warn","注意"]:["ok","良好"]; };
function sourceCard(s){
  const r=s.river||"", ks=riverCourse(r), sts=ks.map(k=>STATIONS[k]), up=ks.length>1?sts[0]:null;
  const intake=sts.find(x=>/取水/.test(x.name))||sts.find(x=>/堰/.test(x.name.replace(/[(（].*$/,"")));
  const {byRiver,byTown}=plantsOf(r,s.township,s), tpe=GEO.taipei?Object.entries(GEO.taipei.sources||{}).filter(([,x])=>x.river===r).map(([n])=>n):[];
  const where=[s.county,s.township].filter(Boolean).join(" "), [qc,ql]=quality(s);
  const plantTxt=byRiver.length?byRiver.slice(0,3).map(p=>p.name).join("、")+(byRiver.length>3?` 等 ${byRiver.length} 座`:""):(tpe.length?`臺北自來水事業處（${tpe.join("、")}）`:"");
  const sv=byRiver.find(p=>!/未供水/.test(p.area))||byRiver[0], area=sv?sv.area.slice(0,30)+(sv.area.length>30?"…":""):(tpe.length?"臺北市、新北市部分地區":where);
  const node=(ico,t,sub,none)=>`<div class="node"><span class="ni">${ico}</span><b>${t}</b><small>${sub?esc(sub):none||"尚無資料"}</small></div>`;
  // 同供水區的其他水源（台水原水來源欄位）＋ 水利署供需圖的備援（僅嘉義、臺南、高雄）
  const reg=(byRiver[0]||byTown[0]||{}).region, core=coreName(r);
  const others=reg?[...new Set((GEO.plants||[]).filter(p=>p.region===reg).flatMap(p=>srcTokens(p.source)))].filter(t=>!t.includes(core)&&!core.includes(t)).slice(0,5):[];
  const backup=[others.length?"同供水區的其他水源："+others.join("、"):"",BACKUP_PDF[reg]?"備援（水利署）："+BACKUP_PDF[reg]:""].filter(Boolean).join("；");
  const home=byTown.length?`🏠 ${esc(s.township)} 的自來水來源：${esc([...new Set(byTown.flatMap(p=>srcTokens(p.source)))].slice(0,4).join("、")||byTown[0].source)}（${esc(byTown.slice(0,2).map(p=>p.name).join("、"))}）`:"";
  return `<div class="lcard"><small class="cap">畫面 1／水源溯源卡</small><h3>你的水從哪裡來</h3>
    <div class="where">📍 ${esc(where||"（尚無資料）")}</div>
    <div class="main"><small>主要水源</small><div class="rname">${esc(r||"—")}</div>
      <div class="chain">${node("🏔️","上游山區",up&&up.name)}<i class="lnk"></i>${node("🏗️","取水堰／取水口",intake&&intake.name,"此河無取水口測站")}<i class="lnk"></i>${node("🏭","淨水場",plantTxt,"無對應淨水場")}<i class="lnk"></i>${node("🚰","你家水龍頭",area)}</div></div>
    ${home?`<div class="where">${home}</div>`:""}
    <div class="two"><div class="mini2"><small>備援／其他水源</small><b>${esc(backup||"尚無資料")}</b></div>
      <div class="mini2"><small>最近一次水質（${esc(s.date||"")}）</small><b class="q ${qc}">${ql}</b></div></div>
    <p class="note">淨水場、供水轄區、原水來源：台灣自來水公司「供水轄區資訊」（用河名比對原水來源）；上游與取水口取自環境部測站；備援僅嘉義、臺南、高雄有水利署供需圖。台水以外的供水單位（如臺北自來水事業處）與地下水源未涵蓋。</p></div>`; }
function ecoCard(s){
  const [sc]=swim(s), f=fishing(s), notes=["最挑水質的魚","中等耐受","最耐污的魚"];
  const rows=["sb","cr","tl"].map((k,i)=>{ const F=FISHES[k], a=alive(s,F);
    return `<div class="frow"><span>${F.icon} ${F.name}<br><small>${notes[i]}</small></span><span class="pill ${a==null?"na":a?"":"warn"}">${a==null?"無資料":a?"能生存":"吃力"}</span></div>`; }).join("");
  return `<div class="lcard"><small class="cap">畫面 2／生態與用途圖示</small><h3>${esc(s.name)}河段，魚說了算</h3>${rows}
    <div class="tags">${f==null?`<div class="tag na">🎣 無資料</div>`:`<div class="tag ${f?"ok":"bad"}">${f?"🎣 可釣魚":"🚫 不宜釣魚"}</div>`}<div class="tag ${sc}">${sc==="na"?"🏊 無資料":"🏊 "+swim(s)[1]}</div></div>
    <p class="note">依 DO、氨氮、SS 換算${s.coli!=null?`；大腸桿菌群 ${s.coli.toLocaleString()}，故${swim(s)[1]}`:""}。魚類區間依文獻估算。</p></div>`; }
// 出廠水重金屬：台水「近幾年水質歷史資料」最近一個月；標準值為飲用水水質標準（mg/L，請核對最新公告）
const TAP_STD={As:0.01,Pb:0.01,Hg:0.002,Cd:0.005}, MN={As:"砷",Pb:"鉛",Hg:"汞",Cd:"鎘"};
function judge(v,std){ v=String(v==null?"":v).trim(); if(!v||v==="--") return ["na","無資料"]; if(/^ND$/i.test(v)) return ["ok","未檢出"];
  const lt=/^[<＜]/.test(v), n=parseFloat(v.replace(/^[<＜]/,"")); if(!Number.isFinite(n)) return ["na","無資料"];
  return lt?(n<=std?["ok",`未檢出（<${n}）`]:["na",`無法判定（偵測極限 ${n} 高於標準 ${std}）`]):(n<=std?["ok",`${n}（符合）`]:["bad",`${n}（超標）`]); }
function judgeRaw(x){ const n=parseFloat(x.v), dl=parseFloat(x.dl), lim=parseFloat(x.limit);   // 北水處原水：數值 0＝低於偵測極限
  if(!Number.isFinite(n)) return ["na","無資料"]; if(n===0) return Number.isFinite(dl)&&Number.isFinite(lim)&&dl>lim?["na",`無法判定（偵測極限 ${dl} 高於標準 ${lim}）`]:["ok",`未檢出（偵測極限 ${Number.isFinite(dl)?dl:"—"}）`];
  return n<=lim?["ok",`${n}（符合）`]:["bad",`${n}（超標）`]; }
function healthCard(s){
  const {byRiver,byTown}=plantsOf(s.river,s.township,s), withTap=[...byTown.filter(p=>p.tap&&byRiver.includes(p)),...byRiver.filter(p=>p.tap)].filter((p,i,a)=>a.indexOf(p)===i).slice(0,2);
  const tpe=GEO.taipei?Object.entries(GEO.taipei.sources||{}).filter(([,x])=>x.river===s.river):[];
  const blocks=[], all=[];
  withTap.forEach(p=>{ const cells=Object.keys(MN).map(k=>{ const j=judge(p.tap[k],TAP_STD[k]); all.push(j[0]); return `<div class="mini2"><small>${MN[k]}</small><b class="q ${j[0]}">${j[0]==="ok"?"✔ ":j[0]==="bad"?"✖ ":"？ "}${esc(j[1])}</b></div>`; }).join("");
    blocks.push(`<small class="cap">台水 ${esc(p.tap.plant||p.name)}｜出廠水｜${roc(p.tap.month)}</small><div class="four">${cells}</div>`); });
  if(!blocks.length) tpe.slice(0,2).forEach(([n,x])=>{ const cells=Object.keys(MN).map(k=>{ const v=x.values[k]; const j=v?judgeRaw(v):["na","無資料"]; all.push(j[0]); return `<div class="mini2"><small>${MN[k]}</small><b class="q ${j[0]}">${j[0]==="ok"?"✔ ":j[0]==="bad"?"✖ ":"？ "}${esc(j[1])}</b></div>`; }).join("");
    blocks.push(`<small class="cap">臺北自來水事業處 ${esc(n)}水源｜原水｜${esc(GEO.taipei.month)}</small><div class="four">${cells}</div>`); });
  const cls=!all.length?"na":all.includes("bad")?"bad":all.includes("na")?"warn":"ok", head={ok:"✅ <b>檢測項目均未超標</b>",warn:"❔ <b>部分項目無法判定</b>",bad:"⚠️ <b>有項目超標</b>",na:"❔ <b>尚無對應的檢測資料</b>"}[cls];
  return `<div class="lcard"><small class="cap">畫面 3／健康紅線警示</small><h3>有毒物質零檢出嗎</h3>
    <div class="allok ${cls}">${head}<br><small>${blocks.length?"砷、鉛、汞、鎘（mg/L）":"這條河沒有對應的淨水場水質資料"}</small></div>${blocks.join("")}
    <p class="note">資料：台灣自來水公司「近幾年水質歷史資料」（出廠水）；標準值取飲用水水質標準（砷、鉛 0.01、汞 0.002、鎘 0.005 mg/L，請核對最新公告）。這是淨水場水質，不含魚體，也不代表河水本身；偵測極限高於標準時只能寫「無法判定」。</p></div>`; }
const lifeCards=s=>`<div class="life">${sourceCard(s)}${ecoCard(s)}${healthCard(s)}</div>`;
const mapBlock=cmp=>`<div id="map" class="map tall"></div><div class="legend"><span>👆 ${cmp?"點河流或測站加入／移除比較（最多 4 條）":"點地圖上的河流或測站來選取"}</span><span>📍 測站（內部顏色＝戲水風險；選到的河，外圈顏色＝所屬縣市）</span><span id="rv-leg">〰️ 河道（載入中…）</span><span>⬡ 流域範圍（示意）</span><span>🟢 使用範圍（示意：選到的河流才顯示）</span></div>`;
const COLORS=["#1e88e5","#d81b60","#6a1b9a","#6d4c41"]; export const CMP_COLORS=COLORS;
const CC=["#e67e22","#8e44ad","#16a085","#c0392b","#2980b9","#7f8c8d"];     // 縣市（管轄）顏色
const hasLL=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lng);
// 一條河的全部測站（不分縣市），依上游→下游串聯；沒有座標的排在最後
export function riverCourse(river){
  const all=Object.entries(STATIONS).filter(([,s])=>(s.river||"其他")===river), pts=all.filter(([,s])=>hasLL(s)).map(([k,s])=>[s.lat,s.lng,k]);
  const ord=pts.length>1?orientPath(order(pts)):pts;
  return [...ord.map(p=>p[2]),...all.filter(([,s])=>!hasLL(s)).map(([k])=>k)]; }
// 這條河跨哪些縣市（依上游→下游首次出現的順序），每個縣市一筆：{county,n,firstKey,color}
export function courseCounties(river){ const segs=[];
  riverCourse(river).forEach(k=>{ const c=STATIONS[k].county||"其他"; let g=segs.find(x=>x.county===c); if(!g){ g={county:c,n:0,firstKey:k}; segs.push(g); } g.n++; });
  segs.forEach((g,i)=>g.color=CC[i%CC.length]); return segs; }
// 每條河的代表測站：資料項目最完整、有座標者優先
export function repOf(river){ let best=null,bs=-1;
  for(const [k,s] of Object.entries(STATIONS)){ if((s.river||"其他")!==river) continue;
    const sc=["DO","BOD","SS","NH3","coli"].filter(x=>s[x]!=null).length*100+(Number.isFinite(s.lat)?10:0)-(s.snapshot?1000:0); if(sc>bs){bs=sc;best=k;} }
  return best; }
// 多條河放在「同一把尺」上比較
function multiChart(k,items){
  const I=IND[k], band=k==="coli"?SWIM:k==="RPI"?TW_RPI:{edges:FISHES.sb.e[k],names:FISHES.sb.names};
  const {edges,names}=band, n=edges.length-1, cols=colsFor(names), id="m"+Math.random().toString(36).slice(2,8);
  let T="",B="";
  for(let x=X0;x<=X0+XW;x+=6) T+=`${x==X0?"M":"L"}${x} ${(52+2.5*Math.sin(x/20)).toFixed(1)} `;
  for(let x=X0+XW;x>=X0;x-=6) B+=`L${x} ${(82+2.5*Math.sin(x/20+1)).toFixed(1)} `;
  const stops=cols.map((c,i)=>`<stop offset="${((i+.5)/n*100).toFixed(0)}%" stop-color="${c}"/>`).join("");
  const ticks=edges.slice(1,n).map((t,i)=>{const x=X0+(i+1)/n*XW; return `<line x1="${x}" y1="50" x2="${x}" y2="84" stroke="#fff" stroke-opacity=".75" stroke-dasharray="2 3"/><text x="${x}" y="95" class="tk">${t}</text>`;}).join("");
  const zn=names.map((t,i)=>`<text x="${X0+(i+.5)/n*XW}" y="108" class="zn">${t}</text>`).join("");
  let rows="",pins="";
  items.forEach((it,i)=>{ const s=STATIONS[it.key], v=s?val(k,s):null, yy=116+i*24;
    rows+=`<rect x="${X0}" y="${yy}" width="${XW}" height="19" rx="9.5" fill="#eef3f6"/>`;
    if(v==null){ rows+=`<text x="${X0+9}" y="${yy+14}" class="tl">${i+1} ${esc(it.river)}　無資料</text>`; return; }
    const x=X0+Math.min(.97,Math.max(.03,pos(v,edges)))*XW, vl=k==="BOD"&&s.BODlt?"<"+v.toFixed(1):k==="RPI"?v.toFixed(2):v.toLocaleString();
    pins+=`<line x1="${x}" y1="50" x2="${x}" y2="${yy}" stroke="${it.color}" stroke-width="1.5" stroke-dasharray="3 3" opacity=".55"/><circle cx="${x}" cy="46" r="7" fill="${it.color}" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="49.5" class="tg">${i+1}</text>`;
    const lf=x>X0+XW/2; rows+=`<text x="${lf?X0+9:X0+XW-9}" y="${yy+14}" text-anchor="${lf?"start":"end"}" class="tl">${i+1} ${esc(it.river)}　${vl}</text><circle cx="${x}" cy="${yy+9.5}" r="8" fill="${it.color}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${yy+13}" class="tg">${i+1}</text>`; });
  const H=116+items.length*24+6;
  return `<div class="river"><div class="ih"><span class="ic">${I.icon}</span>${I.name}<span class="val"><small>${I.unit}</small></span></div>
  <svg viewBox="0 0 360 ${H}" role="img" aria-label="${I.name} 比較"><defs><linearGradient id="${id}">${stops}</linearGradient></defs>
  <path d="${T+B}Z" fill="url(#${id})"/>${ticks}${zn}${rows}${pins}</svg></div>`;
}
// 河流比較頁（items＝[{river,key}]，key 是該河用來比較的測站）
export function renderCompare(items){
  const its=items.map((o,i)=>({...o,color:COLORS[i]}));
  const chips=its.map((o,i)=>`<span class="cchip" style="border-color:${o.color};color:${o.color}"><b>${i+1}</b> ${esc(o.river)} <button data-rm="${esc(o.river)}" aria-label="移除">✕</button></span>`).join("");
  let body=`<p class="note">請選 2～4 條河流：點地圖上的河流或測站，或用上方的縣市、河川選單。</p>`;
  if(its.length>=2){
    const cards=its.map((o,i)=>{ const s=STATIONS[o.key]||{}, [sc,st]=swim(s);
      const grp=new Map(); riverCourse(o.river).forEach(k=>{ const c=STATIONS[k].county||"其他"; if(!grp.has(c)) grp.set(c,[]); grp.get(c).push(k); });
      const opts=[...grp].map(([c,l])=>`<optgroup label="${esc(c)}">${l.map(k=>`<option value="${k}"${k===o.key?" selected":""}>${esc(STATIONS[k].name)}${STATIONS[k].snapshot?"（報告取樣）":""}</option>`).join("")}</optgroup>`).join("");
      return `<div class="cmpcard" style="border-color:${o.color}"><b style="color:${o.color}">${i+1}　${esc(o.river)}</b><small>${esc(s.county||"")}・${esc(s.date||"")}</small>
      <select class="rep" data-river="${esc(o.river)}" aria-label="比較用測站">${opts}</select>
      <div class="tiles mini">${yn("美",fishing(s),"🎣","可釣魚","不宜釣魚","bad","")}${sc==="na"?tile("美","na","❔","無資料"):tile("美",sc,"🏊",st)}${yn("歐",alive(s,FISHES.sb),"🐟","石賓能活","石賓吃力","warn","")}</div></div>`; }).join("");
    body=`<div class="cmpcards">${cards}</div><p class="note">每條河以下拉選的測站作比較；數字為該站最近一次單次樣本。台灣大腸桿菌群與歐美日細菌指標的檢驗方法可能不同，僅供示意。</p>
    <div class="rivers">${["RPI","DO","BOD","NH3","SS","coli"].map(k=>multiChart(k,its)).join("")}</div>`; }
  return `<div class="radar"><h2>⚖️ 河流比較</h2><div class="cmpchips">${chips||'<span class="note">尚未選擇河流</span>'}</div>${mapBlock(true)}${body}</div>`;
}

// ═════════ 頁 2：指標查找 ═════════
export const FIND=[
  {g:"依指標",items:["RPI","DO","BOD","NH3","SS","coli"].map(k=>({t:"ind",id:k,l:IND[k].icon+" "+IND[k].name}))},
  {g:"依國家",items:Object.keys(CNAME).map(c=>({t:"country",id:c,l:CNAME[c]}))},
  {g:"依魚類",items:Object.entries(FISHES).map(([k,F])=>({t:"fish",id:k,l:F.icon+" "+F.name}))},
];
const CI={台:["RPI","DO","BOD","SS","NH3"],美:["coli","DO","NH3"],歐:["coli"],日:["BOD","DO","SS","coli"]};
const CN={台:"台灣 RPI 不計細菌與重金屬，所以看不到細菌風險。",美:"BOD、SS 美國沒有全國統一數值基準。",
  歐:"歐盟生態判斷需魚類、底棲調查，單次數據無法判定。",日:"另有鎘、鉛等健康項目（台灣偵測極限高於日本基準，無法判定）。"};
const EX={
 ind:{
  RPI:[["定義","取溶氧、BOD、懸浮固體、氨氮四項，各依級距給 1／3／6／10 分，再平均。≤2 未（稍）受污染、2–3 輕度、3.1–6 中度、>6 嚴重。"],["我們省略的","細菌、重金屬與生態都不在算式裡，而且平均會掩蓋單項惡化。"],["誰在用","台灣。"]],
  DO:[["定義","水中溶解的氧氣（mg/L），魚用鰓呼吸的來源。"],["生活意義","愈低愈缺氧：低於約 3–5 mg/L 敏感魚類開始吃力，接近 0 會窒息。"],["各國","台灣 ≥6.5 為 1 分；美國水生生物 30 天均值 5.5（溫水）／6.5（冷水）；日本 A 類水域 ≥7.5。"]],
  BOD:[["定義","微生物 5 天內分解水中有機物所消耗的氧（BOD₅）。"],["生活意義","BOD 高＝有機污染多，水中的氧被耗掉；它不直接毒魚，而是間接讓魚缺氧。"],["各國","台灣 ≤3 為 1 分；日本 AA ≤1、A ≤2、B ≤3、C ≤5；美國沒有全國統一數值。"]],
  NH3:[["定義","氨氮：水中的氨與銨，來自生活污水、畜牧與肥料。"],["生活意義","濃度高時對魚有毒，毒性還受 pH 與水溫影響（愈鹼、愈熱愈毒）。"],["各國","台灣 <0.5 為 1 分；美國淡水氨慢性基準 1.9 mg TAN/L（pH 7、20°C）；日本河川標準不含氨氮。"]],
  SS:[["定義","懸浮固體：水中不溶的顆粒，主要是泥沙。"],["生活意義","愈多水愈濁，會遮光並傷害魚鰓；暴雨後會短暫飆高，不一定代表長期污染。"],["各國","台灣 ≤20 為 1 分；日本 A、B 類 ≤25；美國沒有全國統一數值。"]],
  coli:[["定義","大腸桿菌群：糞便污染的指標，代表水中可能有病原菌。"],["生活意義","與人直接接觸水（戲水）的風險最相關；魚類不以它當指標。"],["各國","美國游泳 STV 410；歐盟內陸 優 500／良 1000；日本 A 類 ≤300、B ≤1000。台灣 RPI 不計細菌；台灣「大腸桿菌群」與歐美「E. coli」檢驗方法可能不同。"]] },
 country:{
  台:[["標準","河川污染指數 RPI：DO、BOD、SS、氨氮四項計分後平均，分成未稍受污染／輕度／中度／嚴重。"],["盲點","平均會掩蓋單項惡化；SS 受雨後泥沙影響大；不含細菌、重金屬與生態；門檻有「懸崖」（SS 20 與 20.1 差一級）。"],["特色","簡單、可每月更新。"]],
  美:[["標準","依「用途」分別訂基準：遊憩（游泳 E. coli）、水生生物（DO、氨等），各用途分別判定。"],["盲點","各州標準不一；BOD、SS 無全國統一數值；多為過／不過。"],["特色","「可游泳／可釣魚」很直覺。"]],
  歐:[["標準","水框架指令 WFD：以魚、底棲動物、藻類等生物為主，分高、良好、中等、差、劣五級，並以最差的要素為準；另有游泳水質指令（內陸 E. coli）。"],["盲點","需要生物調查，成本高、無法每月更新；DO、BOD、氨的數值由各會員國自訂。"],["特色","魚與水棲昆蟲很具象。"]],
  日:[["標準","兩軌：健康項目（如鎘 0.003、鉛 0.01 mg/L）所有水域一律適用；生活環境項目依河川類型 AA～E 由行政指定。"],["盲點","類型由行政指定、各水域門檻不同；河川標準不含氨氮；C 類以下沒有細菌基準。"],["特色","毒物單項嚴格、不被平均。"]] },
 fish:{
  sb:[["耐受度","最挑水質：棲息在清澈、溶氧高的溪流（中上游）。"],["指標意義","石賓能活，代表水質通常相當乾淨；它「吃力」是早期警訊。"],["提醒","耐受區間依文獻估算，非官方標準。"]],
  cr:[["耐受度","中等：能忍受較低溶氧與較濁的水。"],["指標意義","鯽魚還能活，只能說水質沒有惡化到最糟。"],["提醒","耐受區間依文獻估算，非官方標準。"]],
  tl:[["耐受度","很耐污：耐低溶氧、高氨與混濁（外來種）。"],["指標意義","吳郭魚存活不代表水質好；它是「最後才消失」的魚。"],["提醒","耐受區間依文獻估算，非官方標準。"]] } };
const explain=(t,id)=>{ const rows=(EX[t]||{})[id]; if(!rows) return "";
  const ttl=t==="ind"?IND[id].name:t==="country"?CNAME[id]:FISHES[id].name;
  return `<details class="explain" open><summary>📘 小百科：${ttl}</summary><dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></details>`; };
export function renderExplore(t,id,s){
  const ex=explain(t,id);
  const head=`<h3 class="note">📍 ${s.name}（${s.river||""}）</h3>`;
  if(t==="ind"){ const us=[...new Set((CT[id]||[]).map(x=>x[0]))];
    return `<div class="radar"><h2>${IND[id].icon} ${IND[id].name} <span class="chs">${us.map(c=>`<span class="badge st">${c}</span>`).join("")}</span></h2>
    ${head}${ex}<p class="note">圓章＝使用這個指標的國家。</p>${LEG}<div class="rivers one">${indChart(id,s)}</div></div>`; }
  if(t==="country")
    return `<div class="radar"><h2>${CNAME[id]} 使用的指標</h2>${head}${ex}${LEG}
    <div class="rivers">${CI[id].map(k=>indChart(k,s,{cs:[id],cb:k==="coli"?id:null,title:CNAME[id]+" "+IND[k].name})).join("")}</div>
    <p class="note">${CN[id]}</p></div>`;
  const F=FISHES[id], ok=alive(s,F);
  return `<div class="radar"><div class="tiles one">${yn("魚",ok,F.icon,`${F.name}能生存`,`${F.name}吃力`,"warn")}</div>${head}${ex}${LEG}
  <div class="rivers">${["DO","BOD","NH3","SS","RPI"].map(k=>indChart(k,s,{fish:false,bf:id})).join("")}</div>
  <p class="note">河的顏色＝${F.name}在該數值下的生活情形；橫條＝各國認定「可接受」的上限。區間依文獻估算。</p></div>`;
}

// ═════════ 地圖（Leaflet）：河道、流域、使用範圍皆由測站推估，僅供示意 ═════════
const RIVER=[[24.78,121.13],[24.80,121.08],[24.82,121.04],[24.835,121.0],[24.845,120.96],[24.853,120.93],[24.856,120.91]];
const HOME=[24.8394,121.0040];
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hull(P){ const p=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]); if(p.length<3) return p; const lo=[],up=[];
  for(const q of p){ while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],q)<=0) lo.pop(); lo.push(q); }
  for(const q of [...p].reverse()){ while(up.length>=2&&cross(up[up.length-2],up[up.length-1],q)<=0) up.pop(); up.push(q); }
  return lo.slice(0,-1).concat(up.slice(0,-1)); }
function orderNN(ps){ if(ps.length<3) return ps;
  const d=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos(a[0]*Math.PI/180));
  const cy=ps.reduce((s,p)=>s+p[0],0)/ps.length, cx=ps.reduce((s,p)=>s+p[1],0)/ps.length;
  let start=ps[0]; ps.forEach(p=>{ if(d(p,[cy,cx])>d(start,[cy,cx])) start=p; });          // 從離中心最遠的一端開始
  const path=[start], rest=ps.filter(p=>p!==start);
  while(rest.length){ const last=path[path.length-1]; let bi=0; rest.forEach((p,i)=>{ if(d(p,last)<d(rest[bi],last)) bi=i; }); path.push(rest.splice(bi,1)[0]); }
  for(let guard=0,imp=true; imp&&guard<60; guard++){ imp=false;                           // 2-opt：把交叉、繞路的連線拉直
    for(let i=0;i<path.length-1;i++) for(let j=i+1;j<path.length;j++){
      const A=path[i-1], B=path[i], C=path[j], E=path[j+1];
      if((A?d(A,C):0)+(E?d(B,E):0) < (A?d(A,B):0)+(E?d(C,E):0)-1e-9){ path.splice(i,j-i+1,...path.slice(i,j+1).reverse()); imp=true; } } }
  return path; }
// 投影到主軸排序（直的河很準）；兩種方法都算，取「總長較短」的那條
function orderProj(ps){ if(ps.length<3) return ps; let A=ps[0],B=ps[1],best=-1;
  for(const a of ps) for(const b of ps){ const d=(a[0]-b[0])**2+(a[1]-b[1])**2; if(d>best){best=d;A=a;B=b;} }
  const dx=B[0]-A[0], dy=B[1]-A[1], t=p=>(p[0]-A[0])*dx+(p[1]-A[1])*dy; return [...ps].sort((p,q)=>t(p)-t(q)); }
function order(ps){ if(ps.length<3) return ps;
  const len=o=>o.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-o[i][0],(p[1]-o[i][1])*Math.cos(p[0]*Math.PI/180)),0), a=orderNN(ps), b=orderProj(ps);
  return len(a)<=len(b)?a:b; }
// 流向：河一定往海流。把線的方向調整成「終點離海岸較近」（海岸線為粗略折線，僅示意）
const COAST=[[25.29,121.54],[25.18,121.40],[25.12,121.27],[25.04,121.07],[24.85,120.92],[24.65,120.78],[24.50,120.66],[24.40,120.58],[24.30,120.50],[24.07,120.42],[23.70,120.14],[23.45,120.13],[23.20,120.07],[22.62,120.26],[22.35,120.58],[21.90,120.85],[22.75,121.17],[23.10,121.40],[23.98,121.63],[24.60,121.87],[24.87,121.83],[25.00,121.93],[25.15,121.75],[25.29,121.54]];
function coastDist(p){ const k=Math.cos(p[0]*Math.PI/180); let best=1e9;
  for(let i=0;i<COAST.length-1;i++){ const [y1,x1]=COAST[i], [y2,x2]=COAST[i+1], X1=x1*k, X2=x2*k, px=p[1]*k, dx=X2-X1, dy=y2-y1, L=dx*dx+dy*dy;
    const t=L?Math.max(0,Math.min(1,((px-X1)*dx+(p[0]-y1)*dy)/L)):0; best=Math.min(best,Math.hypot(px-(X1+t*dx),p[0]-(y1+t*dy))); }
  return best; }
// ── 地勢高低：水往低處流 ──
// 高程（公尺）優先取 data/elevation.json，其次瀏覽器暫存，最後即時向 Open-Meteo 查詢（每次最多 100 點）
const ELEV={};
export async function loadElevation(){
  try{ const r=await fetch("data/elevation.json",{cache:"no-cache"}); if(r.ok) Object.assign(ELEV,await r.json()); }catch(e){}
  try{ const c=JSON.parse(localStorage.getItem("elev1")||"{}"); Object.keys(c).forEach(k=>{ if(ELEV[k]==null) ELEV[k]=c[k]; }); }catch(e){}
  const need=Object.entries(STATIONS).filter(([k,s])=>hasLL(s)&&ELEV[k]==null);
  for(let i=0;i<need.length;i+=100){ const b=need.slice(i,i+100);
    try{ const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),8000);
      const r=await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${b.map(([,s])=>s.lat).join(",")}&longitude=${b.map(([,s])=>s.lng).join(",")}`,{signal:ctl.signal}); clearTimeout(t);
      if(!r.ok) break; const j=await r.json(); (j.elevation||[]).forEach((v,n)=>{ if(Number.isFinite(v)) ELEV[b[n][0]]=v; });
    }catch(e){ console.warn("高程查詢失敗：",e); break; } }
  try{ localStorage.setItem("elev1",JSON.stringify(ELEV)); }catch(e){}
  return Object.keys(ELEV).length; }
// o＝依序串好的測站 [[緯,經,key],...]；回傳「上游→下游」方向（高→低）。
// 用高程對順序做直線迴歸，避免支流尾端交會時被「離海近」誤導；高程不足或落差太小才退回「往海」的判斷
function orientPath(o){
  const idx=[], val=[]; o.forEach((p,i)=>{ const e=ELEV[p[2]]; if(Number.isFinite(e)){ idx.push(i); val.push(e); } });
  if(idx.length>=2&&Math.max(...val)-Math.min(...val)>=8){
    const n=idx.length, mi=idx.reduce((a,b)=>a+b)/n, mv=val.reduce((a,b)=>a+b)/n; let num=0, den=0;
    idx.forEach((x,k)=>{ num+=(x-mi)*(val[k]-mv); den+=(x-mi)**2; });
    if(num!==0) return num<0?o:[...o].reverse(); }
  return towardSea(o); }
// 真實河道（OSM／自備）每一段的方向，統一調成與「測站上游→下游」同向
function orientLines(ls,D){ if(!D||!ls||!ls.length) return ls;
  const multi=Array.isArray(ls[0][0]);
  const fix=l=>{ const a=l[0], b=l[l.length-1], k=Math.cos(a[0]*Math.PI/180); return ((b[0]-a[0])*D[0]+(b[1]-a[1])*k*D[1])<0?[...l].reverse():l; };
  return multi?ls.map(fix):fix(ls); }
function towardSea(o){ return coastDist(o[o.length-1])<=coastDist(o[0])?o:[...o].reverse(); }
// 選用資料：放進 public/data/ 就會自動採用（沒有就用上面的「由測站推估」）
//  rivers.json  {"頭前溪":[[緯度,經度],...]}（多段可用 [[[緯,經],...],[[緯,經],...]]）
//  basins.json  {"頭前溪":[[緯度,經度],...]}（流域邊界，多邊形）
//  intakes.json [{"name":"某取水口","river":"頭前溪","lat":24.8,"lng":121.0,"km":3}]
const GEO={rivers:{},basins:{},intakes:[],src:{},plants:[],taipei:null};
//  water-source.json  {"頭前溪":{"where":"新竹縣 竹北市","backup":"寶山水庫","plant":"某淨水場"}}（水源溯源卡用，沒有的欄位會顯示「尚無資料」）
export async function loadGeo(){
  try{ const r=await fetch("data/plants.json",{cache:"no-cache"}); if(r.ok){ const j=await r.json(); GEO.plants=j.plants||[]; GEO.taipei=j.taipei||null; } }catch(e){}   // 台水淨水場＋出廠水水質
  for(const [k,f] of [["rivers","rivers.json"],["basins","basins.json"],["intakes","intakes.json"],["src","water-source.json"]]){
    try{ const r=await fetch("data/"+f,{cache:"no-cache"}); if(r.ok) GEO[k]=await r.json(); }catch(e){} } }

// 河道：從 OpenStreetMap（Overpass）依河川名稱抓真實線形；失敗才退回「測站連線」
const OVP=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter"];
async function osmRiver(name,P){
  const ck="osm3:"+name;
  try{ const c=JSON.parse(localStorage.getItem(ck)||"null"); if(c&&c.length) return c; }catch(e){}
  const core=String(name).replace(/[(（].*$/,""), O=order(P), pts=O.map(p=>p[0].toFixed(5)+","+p[1].toFixed(5)).join(",");
  const nm=e=>[e.tags&&e.tags.name,e.tags&&e.tags["name:zh"],e.tags&&e.tags["name:zh-Hant"]].filter(Boolean);
  const save=lines=>{ try{ localStorage.setItem(ck,JSON.stringify(lines)); }catch(e){} return lines; };
  let answered=false;
  // 1) Overpass：測站附近 3 公里內有名字的水道，再用河名比對
  const q=`[out:json][timeout:25];way["waterway"~"^(river|stream|canal)$"]["name"](around:3000,${pts});out geom;`;
  for(const u of OVP){
    try{ const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),28000);
      const r=await fetch(u+"?data="+encodeURIComponent(q),{signal:ctl.signal}); clearTimeout(t); if(!r.ok) continue;
      const j=await r.json(); if(j.remark&&!(j.elements||[]).length) continue;
      answered=true;
      const els=(j.elements||[]).filter(e=>e.geometry&&e.geometry.length>1), hit=els.filter(e=>nm(e).some(t=>t.includes(core)||core.includes(t)));
      if(hit.length) return save(hit.map(e=>e.geometry.map(p=>[p.lat,p.lon])));
      console.info("Overpass 查無同名水道：",name,"；附近的水道有：",[...new Set(els.flatMap(nm))].slice(0,8));
    }catch(e){ console.warn("Overpass 失敗：",u,e); } }
  // 2) 備援：Nominatim 用河名搜尋（限制在測站周邊範圍）
  try{ const la=P.map(p=>p[0]), lo=P.map(p=>p[1]), pd=.15, s=Math.min(...la)-pd, w=Math.min(...lo)-pd, n=Math.max(...la)+pd, e=Math.max(...lo)+pd;
    const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&polygon_geojson=1&limit=10&bounded=1&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(core)}`);
    if(r.ok){ answered=true; const a=await r.json(), lines=[];
      a.forEach(x=>{ if(x.category!=="waterway"||!(x.name||x.display_name||"").includes(core)||!x.geojson) return;
        const g=x.geojson, ls=g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[]; ls.forEach(l=>lines.push(l.map(([lon,lat])=>[lat,lon]))); });
      if(lines.length) return save(lines); console.info("Nominatim 也查無：",name,a.length,"筆結果"); }
  }catch(e){ console.warn("Nominatim 失敗：",e); }
  return answered?[]:null; }   // null＝連線失敗；[]＝連得上但查無
let MAPTOK=0, FLOWRAF=0;
const TW=[[21.8,119.9],[25.4,122.1]];
// 水流動畫（JS 驅動，不受系統「減少動態效果」影響）：每 2.4 秒前進一個虛線週期（28px），循環不跳動
function startFlow(tok){ cancelAnimationFrame(FLOWRAF);
  const loop=t=>{ if(tok!==MAPTOK) return; const off=(-((t/2400)*28)%28).toFixed(2);
    document.querySelectorAll(".riverline").forEach(p=>{ p.style.animation="none"; p.style.strokeDashoffset=off; });
    FLOWRAF=requestAnimationFrame(loop); };
  FLOWRAF=requestAnimationFrame(loop); }
// 全台地圖：所有河流的測站、河道（含流向）、流域；選到的河流（或比較中的河流）加重顯示
// cb={cmpMode, cmp:[河名...], pick(測站key), toggle(河名)}
export function initMap(id,key,cb={}){
  const L=window.L, el=document.getElementById(id); if(!L||!el) return;
  const cur=STATIONS[key]||{}, tok=++MAPTOK, m=L.map(el);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"© OpenStreetMap"}).addTo(m);
  const ok=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lng), by={};
  Object.entries(STATIONS).forEach(([k,s])=>{ if(ok(s)) (by[s.river||"其他"]??=[]).push([k,s]); });
  const cmp=cb.cmp||[], colorOf=r=>COLORS[cmp.indexOf(r)]||"#2a7fb8", isFocus=r=>cb.cmpMode?cmp.includes(r):r===cur.river;
  const cty={}; if(!cb.cmpMode&&cur.river) courseCounties(cur.river).forEach(g=>cty[g.county]=g.color);
  const focus=Object.keys(by).filter(isFocus), fpts=focus.flatMap(r=>by[r].map(([,s])=>[s.lat,s.lng]));
  try{ fpts.length>1?m.fitBounds(L.latLngBounds(fpts).pad(.4)):fpts.length?m.setView(fpts[0],12):m.fitBounds(TW); }
  catch(e){ console.error("地圖視野設定失敗",e); m.setView([23.7,121],7); }
  const safe=(name,fn)=>{ try{ fn(); }catch(e){ console.error("地圖圖層失敗："+name,e); } };
  const clickRiver=r=>cb.cmpMode?(cb.toggle&&cb.toggle(r)):(cb.pick&&cb.pick(repOf(r)));
  const leg=t=>{ const e=document.getElementById("rv-leg"); if(e) e.textContent=t; };
  // 流域（全部淡淡顯示，選取的加重）
  safe("流域",()=>{ const g={};
    Object.entries(by).forEach(([r,list])=>list.forEach(([,s])=>{ const b=s.basin||r; g[b]??={rivers:new Set(),pad:[]}; g[b].rivers.add(r);
      for(let a=0;a<8;a++) g[b].pad.push([s.lat+.03*Math.sin(a*Math.PI/4), s.lng+.03*Math.cos(a*Math.PI/4)]); }));
    Object.entries(g).forEach(([b,o])=>{ const rs=[...o.rivers], fr=rs.find(isFocus), c=fr&&cb.cmpMode?colorOf(fr):"#2a7fb8", real=GEO.basins[b]||rs.map(r=>GEO.basins[r]).find(Boolean);
      L.polygon(real||hull(o.pad),{color:fr?c:"#7aa6bd",weight:fr?2.5:1,dashArray:"6 6",fillColor:c,fillOpacity:fr?.12:.03,interactive:false}).addTo(m); }); });
  // 河道：全部用測站連線（示意）＋流向；選取的河流再去抓 OpenStreetMap 真實線形
  const lines={}, dirVec={}, flowDir=orientPath;
  const drawRiver=(r,pts,real)=>{ if(!real) pts=pts.map(p=>[p[0],p[1]]); const f=isFocus(r), c=cb.cmpMode&&f?colorOf(r):"#4aa3d8";
    const b=L.polyline(pts,{color:c,weight:f?(real?8:6):3,opacity:f?.95:.5}).addTo(m);
    const w=L.polyline(pts,{color:"#fff",weight:f?3:1.6,opacity:f?.9:.55,className:"riverline",dashArray:"12 16",lineCap:"round"}).addTo(m);
    [b,w].forEach(l=>l.on("click",()=>clickRiver(r))); try{ w.bringToBack(); b.bringToBack(); }catch(e){} return [b,w]; };
  safe("河道",()=>{ Object.entries(by).forEach(([r,list])=>{ const pts=list.map(([k,s])=>[s.lat,s.lng,k]); if(pts.length<2&&!GEO.rivers[r]) return;
      const ord=pts.length>1?flowDir(order(pts)):pts;                                   // 依高程調成上游→下游
      if(ord.length>1) dirVec[r]=[ord[ord.length-1][0]-ord[0][0], ord[ord.length-1][1]-ord[0][1]];
      lines[r]=drawRiver(r,GEO.rivers[r]?orientLines(GEO.rivers[r],dirVec[r]):ord,!!GEO.rivers[r]); }); });
  let realN=0, fin=0;
  const status=bad=>leg(`〰️ 河道：選取的 ${focus.length} 條中 ${realN} 條為 OpenStreetMap 實際線形，其餘與非選取河流為測站連線（示意）${bad?"；部分連線失敗":""}`);
  leg("〰️ 河道（載入中…）");
  if(!focus.length) leg("〰️ 河道：測站連線（示意），選取河流後會載入實際線形");
  focus.forEach(r=>{ if(GEO.rivers[r]){ realN++; fin++; return; }
    osmRiver(r,by[r].map(([,s])=>[s.lat,s.lng])).then(ls=>{ if(tok!==MAPTOK) return; fin++;
      try{ if(ls&&ls.length){ (lines[r]||[]).forEach(l=>m.removeLayer(l)); lines[r]=drawRiver(r,orientLines(ls,dirVec[r]),true); realN++; } }catch(e){ console.error("河道繪製失敗",e); }
      status(ls===null); }); });
  if(focus.length&&fin===focus.length) status(false);   // 全部來自自備圖資時，不必等網路
  // 使用範圍：只畫選取的河流（有取水口資料用取水口，否則測站周邊 3 公里，示意）
  safe("使用範圍",()=>focus.forEach(r=>{ const c=cb.cmpMode?colorOf(r):"#2a9d8f", ins=GEO.intakes.filter(i=>i.river===r);
    if(ins.length) ins.forEach(i=>L.circle([i.lat,i.lng],{radius:(i.km||3)*1000,color:c,weight:2,fillColor:c,fillOpacity:.15}).bindTooltip("🚰 "+i.name+" 使用範圍",{sticky:true}).addTo(m));
    else by[r].forEach(([,s])=>L.circle([s.lat,s.lng],{radius:3000,color:c,weight:1,fillColor:c,fillOpacity:.12,interactive:false}).addTo(m));
    if(r==="頭前溪"&&!ins.length) L.circle(HOME,{radius:4500,color:"#e0524b",fillColor:"#e0524b",fillOpacity:.06,weight:2,dashArray:"2 6"}).bindTooltip("竹北市民使用範圍（示意）",{sticky:true}).addTo(m); }));
  // 測站：全部顯示，選取的放大
  const C={ok:g,warn:y,bad:r,na:"#b9c6cf"};
  safe("測站",()=>Object.entries(by).forEach(([r,list])=>list.forEach(([k,s])=>{ const w=swim(s), f=isFocus(r), sel=k===key&&!cb.cmpMode;
    const mk=L.circleMarker([s.lat,s.lng],{radius:sel?12:f?8:5,color:cb.cmpMode&&f?colorOf(r):(f&&cty[s.county])||"#143a5e",weight:sel?5:f?(cb.cmpMode||cty[s.county]?4:2):1,fillColor:C[w[0]],fillOpacity:f?1:.85}).addTo(m);
    mk.bindTooltip(`${s.name}（${r}）・${w[1]}`,{permanent:sel,direction:"top",sticky:!sel});
    mk.on("click",()=>cb.cmpMode?(cb.toggle&&cb.toggle(r)):(cb.pick&&cb.pick(k))); })));
  startFlow(tok);
}

// ═════════ 頭前溪案例（報告取樣：環境部 2026/11，固定不隨即時資料變動）═════════
const CASE=[["興隆大橋",9.1,2.5,.03,430],["舊社大橋",8.7,4.2,.16,5000],["舊港大橋",8.3,24.2,.17,5100]]
  .map(([name,DO,SS,NH3,coli])=>norm({name,DO,BOD:2.0,BODlt:true,SS,NH3,coli}));
export function renderCase(){
  const C={ok:g,warn:y,bad:r};
  const cards=CASE.map(s=>{ const [sc,st]=swim(s), rc=s.rpi<=2?"ok":"warn";
    return `<div class="case"><b class="cn">📍 ${s.name}</b>
    <div class="cm"><small><span class="badge st">台</span> 台灣 RPI 說</small><div class="num ${rc}">${s.rpi.toFixed(2)}</div><span class="pill">未（稍）受污染</span><small>🙈 沒算細菌</small></div>
    <div class="cm"><small>🦠 大腸桿菌群 <b>${s.coli.toLocaleString()}</b> CFU/100mL</small>
      <div class="track"><i style="width:${(s.coli/60).toFixed(1)}%;background:${C[sc]}"></i><u style="left:${(410/60).toFixed(1)}%"></u></div>
      <small>黑線＝美國游泳門檻 410；目前是它的 <b>${(s.coli/410).toFixed(1)}</b> 倍</small></div>
    ${tile("美",sc,"🏊",st,"能戲水嗎？")}
    <button class="chip" data-go="${s.name}">看完整雷達 ➜</button></div>`; }).join("");
  return `<div class="radar"><div class="hero"><h2>💧 3 秒看懂這條河</h2>
    <p>我們把 RPI、溶氧、細菌這些化學數字，翻成大家問得出口的三個問題：</p>
    <div class="asks"><button class="chip" data-go="舊社大橋">🎣 能釣魚嗎？</button><button class="chip" data-go="舊社大橋">🏊 能戲水嗎？</button><button class="chip" data-go="舊社大橋">🛡️ 毒物安全嗎？</button></div></div>
  <div class="three">
    <div class="card"><span class="badge st">美</span><div class="ico">🎣🏊</div><b>用途建議</b><small>把數字翻成「可釣魚／不建議戲水」</small></div>
    <div class="card"><span class="badge st">歐</span><div class="ico">🐟</div><b>魚類生存</b><small>看最挑剔的石賓能不能活</small></div>
    <div class="card"><span class="badge st">日</span><div class="ico">🛡️</div><b>健康紅線</b><small>毒物單項把關，不被平均稀釋</small></div></div>
  <h3>《水滴雷達》三張生活卡（以舊社大橋為例）</h3>${STATIONS.jiushe?lifeCards(STATIONS.jiushe):""}
  <h2>頭前溪案例：同樣 RPI 低分，細菌差很多</h2>
  <div class="cases">${cards}</div>
  <p class="note">報告取樣：環境部 2026/11 單次樣本。台灣「大腸桿菌群」與歐美、日本的細菌指標，檢驗方法與統計方式不盡相同；毒物為示意；魚類生存區間依文獻估算，非官方水質標準。</p></div>`;
}