/* 羽毛球选球助手 v2 界面层：状态管理、渲染、持久化、分享链接 */
(function () {
var $ = function (id) { return document.getElementById(id);};
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) {
return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c];});}
function brandShort(b) { return b.brand.split(" ")[0];}
function recFor(ball) {
return DATA.recs.filter(function (r) {
return ball.brand.indexOf(r.brand) === 0 && ball.model === r.model;
})[0] || null;
}

var state = {
use: "duel", care: "durable", budget: 170, freq: 2.5,
players: 4, singles: false, hours: 2,
ballId: null, brandFilter: "全部",
cityName: "广州", alt: 10, temp: 18, hum: 60,
mode: "cn", pref: 0, sysOverride: "auto",
test: "none", tested: null, custom: null
};
state.ballId = (DATA.balls.filter(function (b) { return b.model === "AS-05";})[0] || DATA.balls[0]).id;
var customBall = null;
function ball() { return customBall || DATA.balls[state.ballId] || DATA.balls[0];}
function sysKey() { return state.sysOverride === "auto"? ball().sys: state.sysOverride;}

/* ---------- 持久化：localStorage + URL hash 分享 ---------- */
var LS_KEY = "shuttle-assistant-v2";
function save() {
try { localStorage.setItem(LS_KEY, JSON.stringify(state));} catch (e) {}
}
function validateState() {
var enums = { use: ["beginner","training","duel","match"], care: ["durable","flight","balanced","easy"],
mode: ["cn","brand"], sysOverride: ["auto","metric","yonex","nylon","smf","old"], test: ["none","short","ok","long"] };
var dft = { use: "duel", care: "durable", mode: "cn", sysOverride: "auto", test: "none" };
Object.keys(enums).forEach(function (k) { if (enums[k].indexOf(state[k]) < 0) state[k] = dft[k]; });
state.budget = [100,130,170,220,999].indexOf(+state.budget) >= 0 ? +state.budget : 170;
state.freq = [1,2.5,4.5].indexOf(+state.freq) >= 0 ? +state.freq : 2.5;
state.players = [2,4,6].indexOf(+state.players) >= 0 ? +state.players : 4;
state.singles = !!state.singles;
state.hours = Core.clamp(+state.hours || 2, 0.5, 6);
state.temp = Core.clamp(state.temp !== "" && isFinite(+state.temp) ? +state.temp : 18, -5, 40);
state.alt = Core.clamp(isFinite(+state.alt) ? +state.alt : 10, 0, 5000);
state.hum = Core.clamp(isFinite(+state.hum) ? +state.hum : 60, 20, 95);
state.pref = [-1,0,1].indexOf(+state.pref) >= 0 ? +state.pref : 0;
if (!DATA.balls[state.ballId]) state.ballId = 0;
if (state.custom && typeof state.custom === "object" && Core.SYSTEMS[state.custom.sys] && state.custom.model) {
customBall = { id: -1, brand: String(state.custom.brand || "自定义").slice(0,40),
model: String(state.custom.model).slice(0,40), mat: String(state.custom.mat || "羽毛"),
use: String(state.custom.use || "对抗"), sys: state.custom.sys, note: "你自己填的" };
} else { state.custom = null; customBall = null; }
if (state.tested != null && !isFinite(+state.tested)) state.tested = null;
}
function load() {
try {
var s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
if (s) Object.keys(state).forEach(function (k) { if (k in s) state[k] = s[k];});
} catch (e) {}
var m = location.hash.match(/s=([A-Za-z0-9+/=_-]+)/);
if (m) {
try {
var s2 = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")))));
Object.keys(state).forEach(function (k) { if (k in s2) state[k] = s2[k];});
} catch (e) {}
}
validateState();
}
function shareHash(view) {
var enc = btoa(unescape(encodeURIComponent(JSON.stringify(state))))
.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
return "#" + view + "?s=" + enc;
}
function go(view) {
var h = shareHash(view);
location.hash = h; showView();
}
function curView() {
var h = location.hash.replace(/^#/, "").split("?")[0];
return ["picks", "place", "result"].indexOf(h) >= 0? h: "home";
}

/* ---------- 通用选项组 ---------- */
function optGroup(id, key, parse) {
var el = $(id);
Array.prototype.forEach.call(el.children, function (btn) {
btn.setAttribute("aria-pressed", String(btn.getAttribute("data-v") === String(state[key])));
btn.classList.toggle("on", btn.getAttribute("data-v") === String(state[key]));
btn.onclick = function () {
state[key] = parse? parse(btn.getAttribute("data-v")): btn.getAttribute("data-v");
save(); syncOpts(); calculate();
};
});
}
function syncOpts() {
optGroup("useOpts", "use"); optGroup("prefOpts", "care");
optGroup("budgetOpts", "budget", Number); optGroup("freqOpts", "freq", Number);
optGroup("playerOpts", "players", Number); optGroup("modeSeg", "mode");
optGroup("prefSeg", "pref", Number);
var sg = $("singlesOpts");
Array.prototype.forEach.call(sg.children, function (btn) {
var on = (btn.getAttribute("data-v") === "1") === state.singles;
btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
btn.onclick = function () { state.singles = btn.getAttribute("data-v") === "1"; save(); syncOpts(); calculate();};
});
}

/* ---------- 推荐页 ---------- */
var CARES = { durable: "最看重耐打", flight: "最看重飞行手感", balanced: "均衡性价比", easy: "图省事"};
function bar(label, v) {
var word = ["", "弱", "偏弱", "中", "强", "很强"][v];
return '<div class="bar"><span>' + label + '</span><div class="track"><div class="fill" style="width:' +
(v * 20) + '%"></div></div><span>' + word + "</span></div>";
}
function renderPicks() {
var res = Core.pickList(DATA, state);
var budgetTxt = state.budget >= 999? "预算不限": "单筒 " + state.budget + " 以内";
$("picksTitle").textContent = res.noneIn? "这个预算有点紧": "这几款适合你";
$("picksSub").textContent = Core.USES[state.use].label + " · " + CARES[state.care] + " · " + budgetTxt +
(res.noneIn? "。单筒直购价在这个价位里没有真正合适的，下面是最接近的，都超了预算。"
: "。预算按单筒直购常见价算，不是多筒折算起价。点一款，接着选城市和温度。");
$("pickGrid").innerHTML = res.list.map(function (item, idx) {
var x = item.x, r = x.r, b = x.ball, top = idx === 0 && item.kind === "in";
var tag = item.kind === "stretch"? '<span class="tag over">加点预算</span>'
: item.kind === "over"? '<span class="tag over">超预算</span>'
: idx === 0? '<span class="tag first">首选</span>': '<span class="tag">备选</span>';
var cons = Core.consumption(b, r, state.use, { hours: state.hours, players: state.players, singles: state.singles});
var c = Core.costs(r, cons);
var costTxt = "单球约 ¥" + c.perBall.toFixed(1) + " · 整场约用 " + cons.perSession[0] + "–" + cons.perSession[1] +
" 只 · 人均每小时球费约 ¥" + c.perPersonHour[0].toFixed(1) + "–" + c.perPersonHour[1].toFixed(1) +
"（" + state.players + " 人分摊，经验区间）";
return '<article class="pick' + (top? " top": "") + '"><div>' + tag + "</div>" +
"<h3>" + esc(brandShort(b)) + " " + esc(b.model) + "</h3>" +
'<div class="meta">' + esc(b.mat) + " · " + esc(b.use) + " · " + r.pack + " 只装</div>" +
'<div class="price">¥' + r.single + ' <small>/ 筒单买常见价 · ' + esc(r.chan) + "</small></div>" +
'<div class="basis">直购起价 ¥' + r.lo + "（" + esc(r.ptype) + "）· " + esc(r.basis) +
" · " + r.checked + " 核查，可信度" + esc(r.conf) + "</div>" +
'<p class="why">' + esc(r.why) + "</p>" +
'<p class="caveat"><b>代价：</b>' + esc(r.caveat) + "</p>" +
bar("耐打", r.dur) + bar("飞行", r.fly) +
'<div class="cost">' + esc(costTxt) + "</div>" +
'<div class="spacer"></div><button type="button" class="btn' + (top? "": " outline") +
'" data-ball="' + b.id + '">就这款，算球速 →</button></article>';
}).join("");
Array.prototype.forEach.call($("pickGrid").querySelectorAll("button[data-ball]"), function (el) {
el.onclick = function () { selectBall(DATA.balls[+el.getAttribute("data-ball")]); go("place");};
});
$("priceNote").textContent = "价格 2026-12-14 核查：拼多多搜索需登录，公开价点来自中羽在线聚合的在售链接与识货监控，" +
"已剔除多人团、合并链接低配引流、二手与变体价；大字价为单筒直购常见价，起价的条件写在每张卡上。" +
"耐打/飞行是定位与口碑分档（主观），不是实验室测量。价格会变，下单前复核型号、球速与结算价。详见仓库 docs/DATA.md。";
}

/* ---------- 球库 ---------- */
function selectBall(b) {
customBall = null; state.custom = null; state.ballId = b.id;
state.sysOverride = "auto";
/* 换球必须清掉试球结果，防止把上一款的试球结论套到新球上 */
state.test = "none"; state.tested = null;
$("sysOverride").value = "auto"; $("test").value = "none";
save(); renderModels(); syncTested(); calculate();
}
function brands() {
var seen = [], out = ["全部"];
DATA.balls.forEach(function (b) { if (seen.indexOf(b.brand) < 0) { seen.push(b.brand); out.push(b.brand);}});
return out;
}
function renderBrands() {
$("brands").innerHTML = brands().map(function (b) {
return '<button type="button" class="chip' + (b === state.brandFilter? " on": "") +
'" data-brand="' + esc(b) + '">' + esc(b.split(" ")[0]) + "</button>";
}).join("");
Array.prototype.forEach.call($("brands").children, function (el) {
el.onclick = function () { state.brandFilter = el.getAttribute("data-brand"); renderBrands(); renderModels();};
});
}
function renderModels() {
var list = Core.searchBalls(DATA, $("q").value, state.brandFilter);
$("modelList").innerHTML = list.length? list.map(function (b) {
return '<button type="button" class="model' + (!customBall && state.ballId === b.id? " on": "") +
'" data-id="' + b.id + '"><span class="dot"></span><span><span class="nm">' + esc(b.model) +
'</span><br><span class="ds">' + esc(b.brand) + (b.note? " · " + esc(b.note): "") +
'</span></span><span class="rt">' + esc(b.mat) + "<br>" + esc(b.use) + "</span></button>";
}).join(""): '<div style="padding:24px;text-align:center" class="meta">没搜到这款。点下面「自己填一款」一样能算。</div>';
$("listFoot").textContent = "共 " + list.length + " 款 · 点一款选中";
Array.prototype.forEach.call($("modelList").querySelectorAll(".model"), function (el) {
el.onclick = function () { selectBall(DATA.balls[+el.getAttribute("data-id")]); closePicker(); go("place");};
});
}
function renderQuick() {
var picks = [["尤尼克斯", "AS-05"], ["亚狮龙", "3号"], ["亚狮龙", "5号"], ["超牌", "红超"],
["胜利", "大师6号"], ["李宁", "G200"], ["尤尼克斯", "Mavis 350"]];
$("quick").innerHTML = picks.map(function (p, i) {
return '<button type="button" class="chip" data-i="' + i + '">' + esc(p[0] + " " + p[1]) + "</button>";
}).join("");
Array.prototype.forEach.call($("quick").children, function (el) {
el.onclick = function () {
var p = picks[+el.getAttribute("data-i")];
var b = DATA.balls.filter(function (x) { return x.brand.indexOf(p[0]) === 0 && x.model === p[1];})[0];
if (b) { selectBall(b); closePicker(); go("place");}
};
});
}
function openPicker() { $("picker").hidden = false; $("pickerToggle").textContent = "收起球库";}
function closePicker() { $("picker").hidden = true; $("pickerToggle").textContent = "打开球库（" + DATA.balls.length + " 款）";}

/* ---------- 城市 ---------- */
function renderCities() {
var html = "";
DATA.cities.forEach(function (g) {
html += '<optgroup label="' + esc(g[0]) + '">';
g[1].forEach(function (c) {
html += '<option value="' + c[1] + '" data-name="' + esc(c[0]) + '"' +
(c[0] === state.cityName? " selected": "") + ">" + esc(c[0]) + " · 约 " + c[1] + " 米</option>";
});
html += "</optgroup>";
});
html += '<option value="custom" data-name="自定义">其他地方（自己填海拔）</option>';
$("city").innerHTML = html;
if (state.cityName === "自定义地点") $("city").value = "custom";
}

/* ---------- 结果计算 ---------- */
var lastSummary = "";
function syncTested() {
var sys = Core.SYSTEMS[sysKey()];
$("tested").innerHTML = sys.scale.map(function (n) {
return '<option value="' + n + '">' + esc(sys.label(n)) + "</option>";
}).join("");
var rec = Core.recommendSpeed(sysKey(), { t: state.temp, h: state.alt, hum: state.hum}, state.mode, state.pref);
$("tested").value = String(state.tested!= null? state.tested: rec.n);
}
function tipFor(b, i, sk, n) {
var tips = [];
if (b.mat === "鸭毛") tips.push(i.t <= 20
? "<b>鸭毛冬天偏脆</b>：打之前蒸汽熏 10–20 秒，或提前一晚筒里放拧干的湿纸巾，毛片润了耐打度差一截。"
: "鸭毛切削、劈吊最伤毛；热身先拉高远找手感。");
else if (b.mat === "鹅毛") tips.push("鹅毛毛杆粗、耐打些，但干冷天一样会脆，熏一下不亏。");
else if (b.mat === "尼龙") tips.push("尼龙不用熏，但冷天明显发沉，换快一档别硬扛。");
else if (b.mat === "人造") tips.push("人造球不用熏球，断了就是断了，别指望捋顺。");
else tips.push("打之前熏一下，毛片微微发润、不脆就行，宁可少熏别多熏。");
if (i.hum < 45 && /毛/.test(b.mat)) tips.push("湿度只有 " + i.hum + "%，很干——毛片开裂的头号原因，熏球比换品牌管用。");
if (i.hum >= 85 && /毛/.test(b.mat)) tips.push("湿度 " + i.hum + "% 很潮：羽毛吸水增重、射程变远（实验量级约 +5%，平衡态），" +
"若试球偏长优先考虑慢一档；球别长期放馆里。");
if (sk === "metric" && n <= 75) tips.push("这个号平原零售很少见，多半要走高原球渠道；先问当地球馆常用几速。");
if (sk === "metric" && n >= 78) tips.push("78 速以上国内零售不多，买不到可用 77 速并把球熏透。");
if (sk === "yonex" && n === 5) tips.push("5 号是冷馆号，国内现货少；买不到可用 4 号，落点略短。");
if (sk === "yonex" && n === 1) tips.push("1 号是极热或高原才用的号，现货很少，先确认温度没填错。");
return tips.join(" ");
}
function calculate() {
var b = ball(), sk = sysKey(), sys = Core.SYSTEMS[sk];
var i = Core.sanitize({ t: state.temp, h: state.alt, hum: state.hum});
$("selBallName").textContent = brandShort(b) + " " + b.model;
var r = recFor(b);
$("selBallMeta").textContent = b.mat + " · " + b.use +
(r? " · " + r.chan + " 单筒约 ¥" + r.single + "（" + r.pack + " 只）": (b.note? " · " + b.note: ""));
$("altWrap").hidden = $("city").value!== "custom";
$("tempOut").innerHTML = i.t + "<small> °C</small>";
$("humOut").innerHTML = i.hum + "<small> %</small>";
$("modeNote").textContent =
sk === "yonex"? "这款按尤尼克斯官方温度表算，口径开关对它不起作用；海拔仍修正。"
: (sk === "nylon" || sk === "smf")? "这款看档位，口径开关对它不起作用；温度和海拔决定。"
: state.mode === "cn"? "国内球馆实际开球口径：海平面 18°C 用 77 速，空调馆 25°C 上下换 76 速。"
: "品牌温度表口径：21.5–28.5°C 用 77 速，更冷 78 速。比国内球馆实际开的快一档左右，先试一筒。";

var rec = Core.recommendSpeed(sk, i, state.mode, state.pref);
var n = rec.n, byTest = state.test!== "none", testNote = "";
$("testedWrap").style.display = byTest? "block": "none";
if (byTest) {
var tv = state.tested!= null? state.tested: rec.n;
var applied = Core.applyTest(sk, tv, state.test);
n = applied.n;
testNote = state.test === "short"? "你试的 " + sys.label(tv) + " 落点太短，快一档"
: state.test === "long"? "你试的 " + sys.label(tv) + " 飞过合格区，慢一档"
: "你试的 " + sys.label(tv) + " 正好合格，就它";
if (applied.atLimit) testNote += "（已到这款量程尽头，先确认馆温与熏球）";
}

$("rBall").innerHTML = "<b>" + esc(brandShort(b)) + " " + esc(b.model) + "</b><br>" +
esc(b.mat) + " · " + esc(b.use) + (b.note? " · " + esc(b.note): "") +
"<br>" + esc(state.cityName) + " · 海拔约 " + i.h + " 米 · 馆内 " + i.t + "°C";
$("rBuy").textContent = byTest? "按你的试球结果，买这个号": "买这个号";
var big = sys.cn? sys.short(n): String(n);
$("rNum").textContent = big;
$("rNum").className = "bignum" + (sys.cn? " cn": "");
$("rUnit").textContent = sys.cn? (sk === "nylon"? "· " + ["慢", "中", "快"][n]: "速"): sys.unit;
$("rScale").innerHTML = sys.scale.map(function (v) {
var cls = v === n? "on": (!byTest && rec.other === v? "alt": "");
return '<div class="' + cls + '">' + esc(sys.cn? sys.short(v): String(v)) + "</div>";
}).join("");

var alt = $("rAlt"), altTxt = "";
if (byTest && n!== rec.n) altTxt = "和按温度海拔算的 " + sys.label(rec.n) + " 不一样——听试球的。批次、气流都会让公式失准，落点不会。";
else if (!byTest && rec.other!== null) altTxt = "正卡在两档之间：" + sys.label(n) + " 和 " + sys.label(rec.other) +
" 都说得通。偏冷、想省力选快的；偏热、怕出界选慢的。能试球就别猜。";
else if (rec.clamped &&!byTest) altTxt = (sk === "yonex" && rec.raw > 5)
? "馆里很冷，已到国内 1–5 号的头了（日本版有 6/7 号）。国内买 5 号，落点略短正常。"
: "条件超出常规球速范围。" + (i.h >= 2500? "这个海拔多半要用当地高原专用球，问球馆最准。": "先确认温度和海拔没填错，再问球馆常用几速。");
else if (rec.highAlt &&!byTest) altTxt = "海拔 " + i.h + " 米：海拔修正是经验估算、不确定性大，这个号只作起点，务必到场试球，本地球馆的常用速更可信。";
alt.hidden =!altTxt; alt.textContent = altTxt;

var rows = [];
if (byTest) rows.push(["试球结果", testNote]);
rows.push(["馆内温度", i.t + "°C · " + (i.t <= 14? "冷，空气密，球飞不远，要快球": i.t <= 21? "偏凉": i.t <= 27? "适中": "热，空气稀，易出界，要慢球")]);
rows.push(["海拔", i.h < 300? "约 " + i.h + " 米，基本不修正"
: "约 " + i.h + " 米，经验修正慢约 " + (Math.round(i.h / 700 * 10) / 10) + " 档（估算）"]);
rows.push(["标法", { metric: "74–79 速，号越大越快", yonex: "尤尼克斯 1–5 号，号越大越快",
old: "旧标 48–52，50 约等于 77 速", nylon: "尼龙球看盖子颜色", smf: "慢 / 中 / 快三档"}[sk]]);
if (state.pref!== 0) rows.push(["手感偏好", state.pref > 0? "偏快（标准号 " + sys.label(rec.n) + "，偏好会推半档不到）": "偏慢（标准号 " + sys.label(rec.n) + "，偏好会推半档不到）"]);
if (!byTest) rows.push(["公式落点", sys.cn? "落在「" + sys.label(n) + "」区": "连续值 " + rec.raw.toFixed(2) + "，取整 " + sys.label(n)]);
$("rWhy").innerHTML = rows.map(function (x) {
return '<div class="row"><span>' + esc(x[0]) + "</span><b>" + esc(x[1]) + "</b></div>";
}).join("");
$("rTip").innerHTML = tipFor(b, i, sk, n);

/* 买几筒 + 成本 */
var adv = Core.tubesAdvice(b, r, state.use, state.freq,
{ hours: state.hours, players: state.players, singles: state.singles});
var cons = adv.cons, c = Core.costs(r, cons);
var freqTxt = state.freq === 1? "每周 1 次": state.freq === 2.5? "每周 2–3 次": "每周 4 次以上";
var qtyHtml = '<p style="font-size:16px">先买 <b style="font-size:30px;color:var(--primary)">' + adv.first + " 筒</b>" +
(r? "，按单筒约 ¥" + r.single + " 算约 ¥" + (r.single * adv.first) + "（" + esc(r.chan) + "，" + esc(r.ptype) + "）": "") + "。</p>";
qtyHtml += '<p class="meta" style="margin-top:8px">下单核对：' + esc(brandShort(b)) + " " + esc(b.model) + "、" + esc(sys.label(n)) +
(/\d/.test(b.model)? "。「" + esc(b.model) + "」是型号，" + esc(sys.label(n)) + "才是球速，别混。": "。") + "</p>";
if (cons.kind === "nylon") {
qtyHtml += '<p style="margin-top:10px">尼龙球一筒够打很久，断了再补，不用囤。冷天发沉换快一档比多买一筒有用。</p>';
} else {
qtyHtml += '<p style="margin-top:10px">按' + Core.USES[state.use].label + (state.singles? "单打": "") +
"估，整场一次（" + state.hours + " 小时）约用 " + cons.perSession[0] + "–" + cons.perSession[1] +
" 只；" + freqTxt + "，整场一个月约 " + adv.monthly[0].toFixed(1) + "–" + adv.monthly[1].toFixed(1) +
" 筒，" + state.players + " 人分摊人均约 " + (adv.monthly[0] / state.players).toFixed(1) + "–" +
(adv.monthly[1] / state.players).toFixed(1) + " 筒/月（经验区间，打法越凶越多）。</p>";
if (c) qtyHtml += '<div class="cost">单球约 ¥' + c.perBall.toFixed(1) + " · 整场球费约 ¥" +
Math.round(c.session[0]) + "–" + Math.round(c.session[1]) + " · 人均每小时球费约 ¥" +
c.perPersonHour[0].toFixed(1) + "–" + c.perPersonHour[1].toFixed(1) + "</div>";
qtyHtml += '<p style="margin-top:10px">先试准球速再囤——换季温度变球速也变，毛片放久了干，一次囤十筒容易砸手里。</p>';
}
if (r) qtyHtml += '<p class="basis">' + esc(r.basis) + "。价格 " + r.checked + " 核查（可信度" + esc(r.conf) + "），以结算页为准。</p>";
$("qtyBox").innerHTML = qtyHtml;

var name = brandShort(b) + " " + b.model;
$("testSub").innerHTML = "拿你买的 <b>" + esc(name) + " " + esc(sys.label(n)) +
"</b> 按世界羽联规则第 3 条试：站在端线上，下手全力沿边线方向往上打，落在对方端线前 <b>53–99 厘米</b>之间合格。";
$("testNote").innerHTML = "<b>落得太短</b> → " +
esc(n < sys.max? "这款换 " + sys.label(n + 1): "已是最快一档，先确认馆温、熏透球") +
"。<b>飞过合格区</b> → " +
esc(n > sys.min? "这款换 " + sys.label(n - 1): "已是最慢一档，先确认馆温没填错") +
"。把结果填回「细节调整」，最上面的号会跟着改。";
$("resultFooter").innerHTML =
(sk === "yonex"? "这款 1–5 号按尤尼克斯官方温度表算，海拔另作经验修正。"
: sk === "nylon" || sk === "smf"? "档位按馆内温度与海拔估算。"
: state.mode === "brand"? "品牌温度表口径（胜利表整理）；海拔约每 700 米慢一档为经验估算。"
: "国内球馆常用口径为经验校准，不是厂家官方说法；海拔约每 700 米慢一档为经验估算。") +
" 湿度不改主号（实验显示高湿增重、射程略远，只作备选参考）。" +
(r? "价格 " + r.checked + " 核查的直购价，不含多人团。": "这款没标价格。") +
" 材质与定位按常见在售版本整理，以球筒标注为准，最后以到场试球为准。算法与数据依据见仓库 docs/。";
lastSummary = name + "，" + state.cityName + "（海拔约" + i.h + "米）馆内" + i.t + "°C，买 " + sys.label(n) +
"。先买 " + adv.first + " 筒。到场试落点：端线下手全力打，落在对方端线前53–99厘米合格。";
save();
try { history.replaceState(null, "", shareHash(curView())); } catch (e) {}
}

/* ---------- 导航 ---------- */
var wantLibrary = false;
function showView() {
var v = curView();
$("homeView").hidden = v!== "home";
$("picksView").hidden = v!== "picks";
$("placeView").hidden = v!== "place";
$("resultView").hidden = v!== "result";
var step = { home: 0, picks: 1, place: 2, result: 3}[v];
Array.prototype.forEach.call($("steps").children, function (el, idx) {
el.classList.toggle("on", idx === step);
});
if (v === "picks") renderPicks();
window.scrollTo(0, 0);
if (v === "picks" && wantLibrary) { wantLibrary = false; openPicker(); $("pickerToggle").scrollIntoView();}
}

/* ---------- 事件 ---------- */
function init() {
load();
renderQuick(); renderBrands(); renderModels(); renderCities();
$("temp").value = state.temp; $("hum").value = state.hum; $("alt").value = state.alt;
$("sysOverride").value = state.sysOverride; $("test").value = state.test;
syncOpts(); syncTested(); calculate(); showView();
window.addEventListener("hashchange", showView);

$("toPicksBtn").onclick = function () { calculate(); go("picks");};
$("skipBtn").onclick = function () { wantLibrary = true; go("picks");};
$("picksBackBtn").onclick = function () { go("home");};
$("placeBackBtn").onclick = function () { go("picks");};
$("goBtn").onclick = function () { calculate(); go("result");};
$("backBtn").onclick = function () { go("place");};
$("restartBtn").onclick = function () { go("home");};
$("pickerToggle").onclick = function () {
if ($("picker").hidden) { openPicker(); $("q").focus();} else closePicker();
};
$("q").addEventListener("input", renderModels);
$("temp").addEventListener("input", function () { state.temp = +$("temp").value; calculate();});
$("hum").addEventListener("input", function () { state.hum = +$("hum").value; calculate();});
Array.prototype.forEach.call($("tempPresets").children, function (el) {
el.onclick = function () { state.temp = +el.getAttribute("data-t"); $("temp").value = state.temp; calculate();};
});
$("city").addEventListener("change", function () {
var o = $("city").selectedOptions[0];
if ($("city").value === "custom") { state.cityName = "自定义地点";}
else { state.cityName = o.getAttribute("data-name"); state.alt = +$("city").value; $("alt").value = state.alt;}
calculate();
});
$("alt").addEventListener("input", function () {
var v = $("alt").value;
if (v === "" ||!isFinite(+v)) return; /* 空值不静默按 0 算 */
state.alt = Core.clamp(+v, 0, 5000);
if ($("city").value!== "custom" && +$("city").value!== state.alt) {
$("city").value = "custom"; state.cityName = "自定义地点";
}
calculate();
});
$("sysOverride").addEventListener("change", function () {
state.sysOverride = $("sysOverride").value; state.test = "none"; state.tested = null;
$("test").value = "none"; syncTested(); calculate();
});
$("test").addEventListener("change", function () {
state.test = $("test").value;
if (state.test!== "none" && state.tested == null) syncTested();
state.tested = +$("tested").value; calculate();
});
$("tested").addEventListener("change", function () { state.tested = +$("tested").value; calculate();});
$("customToggle").onclick = function () {
var p = $("customPanel"); p.hidden =!p.hidden;
if (!p.hidden) $("cBrand").focus();
};
$("customUse").onclick = function () {
var mat = $("cMat").value, sys = $("cSys").value;
if ((mat === "尼龙")!== (sys === "nylon") && sys!== "smf") {
$("customWarn").textContent = "材质和标法对不上：尼龙球看盖子颜色，羽毛/人造球用速号。改一下再用。";
return;
}
$("customWarn").textContent = "";
customBall = { id: -1, brand: $("cBrand").value.trim() || "自定义",
model: $("cModel").value.trim() || "未命名型号", mat: mat,
use: $("cUse").value, sys: sys, note: "你自己填的"};
state.custom = { brand: customBall.brand, model: customBall.model, mat: customBall.mat, use: customBall.use, sys: customBall.sys };
state.sysOverride = "auto"; state.test = "none"; state.tested = null;
$("sysOverride").value = "auto"; $("test").value = "none";
renderModels(); syncTested(); calculate(); closePicker(); go("place");
};
$("copyBtn").onclick = function () {
var btn = $("copyBtn");
function done() { btn.textContent = "已复制，去发给球友吧"; setTimeout(function () { btn.textContent = "复制结论，发给球友";}, 2200);}
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(lastSummary).then(done, function () { btn.textContent = lastSummary;});
} else {
var ta = document.createElement("textarea"); ta.value = lastSummary;
document.body.appendChild(ta); ta.select();
try { document.execCommand("copy"); done();} catch (e) { btn.textContent = lastSummary;}
document.body.removeChild(ta);
}
};
$("shareBtn").onclick = function () {
var btn = $("shareBtn"), url = location.origin + location.pathname + shareHash("result");
function done() { btn.textContent = "链接已复制"; setTimeout(function () { btn.textContent = "复制分享链接（带当前选择）";}, 2200);}
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { btn.textContent = url;});
else btn.textContent = url;
};
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
