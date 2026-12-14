/* 羽毛球选球助手 v2 算法层：纯函数，无 DOM 依赖，可在 Node 中测试。
依据分级见 docs/ALGORITHM.md：品牌温度表/世界羽联规则
国内球馆口径、海拔系数 耐打/飞行分档与推荐权重。 */
var Core = (function () {
function clamp(v, a, b) { return Math.max(a, Math.min(b, v));}
function num(v, dft) { var n = +v; return isFinite(n)? n: dft;}

/* 输入钳制：温度 -10~45°C，海拔 0~5000m，湿度 5~100% */
function sanitize(i) {
i = i || {};
return {
t: clamp(num(i.t, 18), -10, 45),
h: clamp(num(i.h, 0), 0, 5000),
hum: clamp(num(i.hum, 60), 5, 100)
};
}

/* 76 系连续分。
国内常用口径：海平面 18°C=77 速，每 10°C 一档（广东冬77/夏76）；
品牌温度表口径：25°C=77 速，每 7°C 一档
（76速>28.5°C，77速21.5-28.5°C，78速10-18°C，79速<10°C）。
海拔每 700m 慢一档：与昆明/贵阳本地经验吻合，但与空气密度
物理折算差 2-3 倍，是最大不确定性，高海拔只给区间+警告。 */
function metricScore(t, h, mode, pref) {
var base = mode === "brand"? 77 + (25 - t) / 7: 77 + (18 - t) / 10;
return base - h / 700 + (pref || 0) * 0.35;
}
/* 尤尼克斯官方温度表：3号22-28°C，4号17-23°C，5号12-18°C，
2号27-33°C，1号>33°C；国内零售 1-5 号（日本版另有 6/7 号）。 */
function yonexScore(t, h, pref) { return 3 + (25 - t) / 5 - h / 700 + (pref || 0) * 0.35;}
/* 尼龙三档 */
function nylonScore(t, h, pref) { var te = t + h / 80; return 1 + (17.5 - te) / 10 + (pref || 0) * 0.25;}

var SYSTEMS = {
metric: { min: 73, max: 80, unit: "速", scale: [73, 74, 75, 76, 77, 78, 79, 80],
label: function (n) { return n + " 速";},
score: function (i, mode, pref) { return metricScore(i.t, i.h, mode, pref);}},
yonex: { min: 1, max: 5, unit: "号", scale: [1, 2, 3, 4, 5],
label: function (n) { return n + " 号";},
score: function (i, mode, pref) { return yonexScore(i.t, i.h, pref);}},
old: { min: 47, max: 53, unit: "", scale: [47, 48, 49, 50, 51, 52, 53],
label: function (n) { return String(n);},
score: function (i, mode, pref) { return metricScore(i.t, i.h, mode, pref) - 27;}},
nylon: { min: 0, max: 2, unit: "", cn: true, scale: [0, 1, 2],
label: function (n) { return ["绿盖 · 慢", "蓝盖 · 中", "红盖 · 快"][n];},
short: function (n) { return ["绿盖", "蓝盖", "红盖"][n];},
score: function (i, mode, pref) { return nylonScore(i.t, i.h, pref);}},
smf: { min: 0, max: 2, unit: "", cn: true, scale: [0, 1, 2],
label: function (n) { return ["慢速", "中速", "快速"][n];},
short: function (n) { return ["慢", "中", "快"][n];},
score: function (i, mode, pref) { return nylonScore(i.t, i.h, pref);}}
};

/* 推荐球速：主号 + 临界备选号（连续值距.5 分界 <0.18 时给出，
避免假精确）+ 是否超出量程 + 高海拔不确定性标记 */
function recommendSpeed(sysKey, input, mode, pref) {
var s = SYSTEMS[sysKey] || SYSTEMS.metric;
var i = sanitize(input);
var raw = s.score(i, mode || "cn", pref || 0);
var n = clamp(Math.round(raw), s.min, s.max);
var frac = raw - Math.floor(raw);
var border = Math.abs(frac - 0.5) < 0.18 && raw > s.min && raw < s.max;
var other = border? clamp(frac < 0.5? Math.floor(raw) + 1: Math.floor(raw), s.min, s.max): null;
if (other === n) other = null;
return { raw: raw, n: n, other: other, clamped: Math.round(raw)!== n,
highAlt: i.h >= 1500, input: i};
}

/* 试球校准：落点 53-99cm 合格 */
function applyTest(sysKey, testedN, result) {
var s = SYSTEMS[sysKey] || SYSTEMS.metric;
var tv = clamp(Math.round(num(testedN, s.min)), s.min, s.max);
if (result === "short") return { n: clamp(tv + 1, s.min, s.max), atLimit: tv >= s.max};
if (result === "long") return { n: clamp(tv - 1, s.min, s.max), atLimit: tv <= s.min};
return { n: tv, atLimit: false};
}

var USES = {
beginner: { i: 0, label: "新手 / 随便打", per2h: [2, 4]},
training: { i: 1, label: "日常训练", per2h: [3, 6]},
duel: { i: 2, label: "业余对抗", per2h: [5, 9]},
match: { i: 3, label: "正式比赛", per2h: [6, 12]}
};

/* 耗球模型：整场每 2 小时耗球只数，按耐打分档修正；
单打对抗耗球约为双打 1.5 倍。返回区间不给假精确。 */
function consumption(ball, rec, use, opts) {
opts = opts || {};
var hours = clamp(num(opts.hours, 2), 0.5, 6);
var players = clamp(Math.round(num(opts.players, 4)), 1, 12);
var singles =!!opts.singles;
if (ball.mat === "尼龙") return { perSession: [0.2, 0.5], hours: hours, players: players, kind: "nylon"};
var dur = rec? rec.dur: (ball.mat === "鹅毛"? 4: ball.mat === "鸭毛"? 2: ball.mat === "人造"? 5: 3);
var factor = { 1: 1.4, 2: 1.25, 3: 1, 4: 0.85, 5: 0.7}[dur] || 1;
var base = (USES[use] || USES.duel).per2h;
var mul = factor * (hours / 2) * (singles? 1.5: 1);
var lo = Math.max(1, Math.round(base[0] * mul));
var hi = Math.max(lo + 1, Math.round(base[1] * mul));
return { perSession: [lo, hi], hours: hours, players: players, kind: ball.mat === "人造"? "synthetic": "feather"};
}

/* 成本：单球价、整场球费、人均每小时球费（区间）。
价格用单筒直购常见价 single，避免多筒折算价冒充。 */
function costs(rec, cons) {
if (!rec) return null;
var perBall = rec.single / rec.pack;
var lo = perBall * cons.perSession[0], hi = perBall * cons.perSession[1];
return {
perBall: perBall,
session: [lo, hi],
perPersonHour: [lo / cons.players / cons.hours, hi / cons.players / cons.hours]
};
}

/* 买几筒：按月耗球（整场口径）与覆盖期，尼龙/人造单独处理 */
function tubesAdvice(ball, rec, use, freqPerWeek, opts) {
var cons = consumption(ball, rec, use, opts);
if (cons.kind === "nylon") return { first: 1, cons: cons, monthly: [0.1, 0.3]};
var freq = clamp(num(freqPerWeek, 2.5), 0.25, 7);
var pack = rec? rec.pack: 12;
var mLo = cons.perSession[0] * freq * 4.3 / pack;
var mHi = cons.perSession[1] * freq * 4.3 / pack;
var first = cons.kind === "synthetic"? (freq >= 4? 3: 2): (mHi < 1.6? 1: 2);
return { first: first, cons: cons, monthly: [mLo, mHi]};
}

/* 推荐打分 v2：用途适配为门槛+权重，偏好权重显式，
价格惩罚按单筒直购价与每小时成本（而非起价），
返回分项以便解释。权重为，见 docs/ALGORITHM.md。 */
function recScore(rec, ball, prefs) {
var ui = (USES[prefs.use] || USES.duel).i;
var useFit = rec.uses[ui];
var cons = consumption(ball, rec, prefs.use, { hours: 2, players: prefs.players || 4, singles: prefs.singles});
var c = costs(rec, cons);
var hourMid = c? (c.perPersonHour[0] + c.perPersonHour[1]) / 2: 10;
var parts = { use: useFit * 6, dur: 0, fly: 0, easy: 0, price: -Math.min(18, hourMid * 1.6)};
if (prefs.care === "durable") { parts.dur = rec.dur * 5; parts.fly = rec.fly * 1.5;}
else if (prefs.care === "flight") { parts.fly = rec.fly * 5; parts.dur = rec.dur * 1.5;}
else if (prefs.care === "easy") { parts.easy = rec.easy * 6; parts.dur = rec.dur * 2; parts.fly = rec.fly;}
else { parts.dur = rec.dur * 3; parts.fly = rec.fly * 3; parts.price *= 1.4;}
var total = parts.use + parts.dur + parts.fly + parts.easy + parts.price;
return { total: total, parts: parts, hourMid: hourMid, useFit: useFit};
}

/* 推荐列表：预算按单筒直购价 single 筛选；
用途适配 >=3 为候选；偏好为飞行时飞行分<3 的不进首选区；
超预算只在预算内不足 3 款时补齐并明确标记。 */
function pickList(data, prefs) {
var ui = (USES[prefs.use] || USES.duel).i;
var scored = data.recs.map(function (r) {
var ball = data.balls.filter(function (b) {
return b.brand.indexOf(r.brand) === 0 && b.model === r.model;
})[0];
return ball? { r: r, ball: ball, s: recScore(r, ball, prefs)}: null;
}).filter(Boolean);
var cand = scored.filter(function (x) { return x.r.uses[ui] >= 3;});
if (prefs.care === "flight") {
var f = cand.filter(function (x) { return x.r.fly >= 3;});
if (f.length >= 3) cand = f;
}
cand.sort(function (a, b) { return b.s.total - a.s.total;});
var inB = cand.filter(function (x) { return x.r.single <= prefs.budget;});
var over = cand.filter(function (x) { return x.r.single > prefs.budget;});
var list = inB.slice(0, 4).map(function (x) { return { x: x, kind: "in"};});
if (list.length < 3) {
over.slice().sort(function (a, b) { return a.r.single - b.r.single;})
.slice(0, 5 - list.length)
.forEach(function (x) { list.push({ x: x, kind: "over"});});
} else if (prefs.budget < 999) {
var st = over.filter(function (x) { return x.r.single <= prefs.budget + 40;})[0];
if (st) list.push({ x: st, kind: "stretch"});
}
return { list: list, noneIn: inB.length === 0, candCount: cand.length};
}

/* 搜索归一化：去空格/连字符/大小写，支持 as05、亚狮龙5、胜利 大师 */
function norm(s) {
return String(s || "").toLowerCase().replace(/[\s\-_/·]/g, "");
}
function searchBalls(data, q, brandFilter) {
var nq = norm(q);
return data.balls.filter(function (b) {
if (brandFilter && brandFilter!== "全部" && b.brand!== brandFilter) return false;
if (!nq) return true;
var hay = norm(b.brand + b.model + b.mat + b.use + b.note) + "|" + norm(b.brand.split(" ")[0] + b.model);
      return hay.indexOf(nq) >= 0;
});
}

return { clamp: clamp, sanitize: sanitize, SYSTEMS: SYSTEMS, USES: USES,
metricScore: metricScore, yonexScore: yonexScore, nylonScore: nylonScore,
recommendSpeed: recommendSpeed, applyTest: applyTest,
consumption: consumption, costs: costs, tubesAdvice: tubesAdvice,
recScore: recScore, pickList: pickList, searchBalls: searchBalls, norm: norm};
})();
if (typeof module!== "undefined" && module.exports) module.exports = Core;
