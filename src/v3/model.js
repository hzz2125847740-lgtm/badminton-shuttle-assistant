/* V3: evidence and calculations shared by the interface and tests. */
const Decision = (() => {
  const owns = (object, key) => Object.hasOwn(object, key);
  function number(value, min, max, integer = false) {
    if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n)) ? n : null;
  }

  function todayBeijing(now = new Date()) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai",
      year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  }
  function daysBetween(from, to) {
    const a = Date.parse(from + "T00:00:00Z"), b = Date.parse(to + "T00:00:00Z");
    return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86400000) : null;
  }
  function quote(raw, today = todayBeijing()) {
    if (!raw || typeof raw !== "object") return null;
    const total = number(raw.total, 0.01, 100000);
    const tubes = number(raw.tubes, 1, 100, true);
    const pack = number(raw.pack, 1, 100, true);
    const source = typeof raw.source === "string" ? raw.source.trim().slice(0, 80) : "";
    const variant = typeof raw.variant === "string" ? raw.variant.trim().slice(0, 50) : "";
    const date = typeof raw.date === "string" && raw.date ? raw.date : today;
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + "T00:00:00Z") : null;
    if (total === null || tubes === null || pack === null ||
        !day || !Number.isFinite(+day) || day.toISOString().slice(0, 10) !== date ||
        date > today) return null;
    const url = typeof raw.url === "string" ? raw.url.trim() : "";
    if (url) {
      try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || url.length > 2048) return null;
      } catch { return null; }
    }
    return { total, tubes, pack, source, variant, date, url };
  }

  function catalogue(data) {
    const records = new Map(data.recs.map(rec => [rec.brand + "|" + rec.model, rec]));
    return data.balls.map(ball => ({ ball, rec: records.get(ball.brand.split(" ")[0] + "|" + ball.model) }));
  }

  /* 参考价统一口径：rec.single（单筒常见价），33 款有记录者全部纳入；
     类型/渠道/依据/可信度随卡展示，核查超 45 天标过期。预算为每筒口径。 */
  const REFERENCE_TTL_DAYS = 45;
  function heroes() { return typeof HEROES !== "undefined" && Array.isArray(HEROES) ? HEROES : []; }
  function heroFor(product) {
    if (!product?.rec) return null;
    return heroes().find(h => h.brand === product.rec.brand && h.model === product.rec.model) || null;
  }
  function reference(product, today = todayBeijing()) {
    const rec = product?.rec;
    if (!rec || !(rec.single > 0)) return null;
    const age = daysBetween(rec.checked, today);
    return { total: rec.single, tubes: 1, pack: rec.pack, date: rec.checked,
      source: rec.chan, basis: rec.basis, ptype: rec.ptype, conf: rec.conf,
      lo: rec.lo, hi: rec.hi, expired: age !== null && age > REFERENCE_TTL_DAYS, age };
  }
  const perTube = offer => offer ? offer.total / offer.tubes : null;

  const publishedRanges = {
    "Mavis 350": { system: "nylon", ranges: [[0, 22, 33], [1, 12, 23], [2, 0, 13]] },
    "AS-10": { system: "yonex", ranges: [[1, 33, Infinity], [2, 27, 33], [3, 22, 28], [4, 17, 23], [5, -Infinity, 18]] }
  };
  function speed(system, temp, alt, model = "", core = Core, opts = {}) {
    if (!owns(core.SYSTEMS, system) || number(temp, -10, 45) === null || number(alt, 0, 5000) === null) return null;
    temp = Number(temp);
    alt = Number(alt);
    const extreme = temp <= 0 || temp >= 35
      ? "馆温极端，推算档位在零售渠道可能买不到，先问球馆常用规格再下单。" : "";
    const humNote = number(opts.hum, 5, 100) !== null && Number(opts.hum) >= 80
      ? "湿度很高：羽毛吸湿增重、射程略远（实验约 +5%），试球偏长时优先慢一档。" : "";
    if (alt >= 2500) return { options: [], grade: "超出经验适用范围", warning: "海拔达到 2,500 米，请先询问球馆当地常用规格。" };
    const reference = owns(publishedRanges, model) ? publishedRanges[model] : null;
    if (reference?.system === system) {
      const options = reference.ranges.filter(([, low, high]) => temp >= low && temp <= high).map(([n]) => n);
      return { options, grade: "品牌温度表",
        warning: [extreme, humNote, alt >= 1500 ? "品牌温度表未提供高海拔修正，先向球馆确认并试球。" :
          options.length ? "" : "馆温超出已公布温区，请先向球馆确认。",
          options.length > 1 ? "两档都在官方温区内：怕出界选慢一档，怕落点短选快一档，试球定。" : ""]
          .filter(Boolean).join(" ") };
    }
    const mode = opts.mode === "brand" ? "brand" : "cn";
    const pref = [-1, 0, 1].includes(opts.pref) ? opts.pref : 0;
    const result = core.recommendSpeed(system, { t: temp, h: alt }, mode, pref);
    const options = result.clamped ? [] : [result.n, result.other].filter(n => n !== null);
    return {
      options, grade: mode === "brand" ? "品牌温度表口径（经验换算）" : "国内球馆口径（经验）",
      warning: [extreme, humNote, result.clamped ? "估算超出档位范围，请核对当地可购规格。" : "",
        result.highAlt ? "高海拔修正缺少实测校准，请先问球馆并试球。" : "",
        options.length > 1 ? "处在两档临界：怕出界选慢一档，怕落点短选快一档，试球定。" : ""]
        .filter(Boolean).join(" ")
    };
  }

  function scenario(use, hours, people, sessions, singles, core = Core) {
    if (!owns(core.USES, use) || number(hours, 0.5, 6) === null ||
        number(people, 1, 12, true) === null || number(sessions, 0, 7) === null) return null;
    return { use, hours: Number(hours), people: Number(people), sessions: Number(sessions), singles: singles === true };
  }

  function estimate(ball, rec, play, core = Core) {
    if (!play || !ball) return null;
    const cons = core.consumption(ball, rec || null, play.use,
      { hours: play.hours, players: play.people, singles: play.singles });
    return { used: cons.perSession, kind: cons.kind, graded: !!rec };
  }

  function cost(offer, used, play) {
    /* 异常输入一律拒绝，绝不产出负数球费：报价总额/筒数/装量、
       人数/时长/周场次、耗球区间都必须在合理范围内。 */
    if (!offer || !play || !Array.isArray(used) || used.length !== 2 ||
        number(offer.total, 0.01, 100000) === null ||
        number(offer.tubes, 1, 100, true) === null ||
        number(offer.pack, 1, 100, true) === null ||
        number(play.people, 1, 12, true) === null ||
        number(play.hours, 0.5, 6) === null ||
        number(play.sessions, 0, 7) === null ||
        used.some(value => number(value, 0, 1000) === null) ||
        Number(used[0]) > Number(used[1])) return null;
    const perBall = Math.max(0, Number(offer.total) / Number(offer.tubes) / Number(offer.pack));
    const session = used.map(n => Math.max(0, Number(n) * perBall));
    return {
      perBall, session,
      hourly: session.map(n => Math.max(0, n / Number(play.people) / Number(play.hours))),
      monthlyTubes: used.map(n => Math.max(0,
        Number(n) * Number(play.sessions) * 52 / 12 / Number(offer.pack)))
    };
  }

  function rank(products, play, care, budget, quotes, core = Core, today = todayBeijing()) {
    const useIndex = core.USES[play.use].i;
    /* care 的 easy 是旧版偏好的内部键（兼容旧偏好/链接），
       界面已改称「性价比」，权重第三项即性价比权重。 */
    const weights = {
      balanced: [3, 3, 2, 1.4], durable: [5, 2, 1, 1], flight: [2, 5, 1, 1], easy: [2, 1, 5, 1]
    };
    const [dur, fly, valueW, priceW] = owns(weights, care) ? weights[care] : weights.balanced;
    const anchor = heroAnchor(products, play, core, today);
    const groups = { in: [], unknown: [], over: [] };
    for (const product of products) {
      const { ball, rec } = product;
      if (!rec || rec.uses[useIndex] < 3 || (care === "flight" && rec.fly < 3)) continue;
      const quoteOffer = quotes[ball.id] || null;
      const offer = quoteOffer || reference(product, today);
      const est = estimate(ball, rec, play, core);
      const costs = offer && est ? cost(offer, est.used, play) : null;
      const hourMid = costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null;
      const pricePart = hourMid === null ? 0 : -Math.min(18, hourMid * 1.6) * priceW;
      const parts = [rec.uses[useIndex] * 6, rec.dur * dur, rec.fly * fly, Math.min(valueScore(hourMid, anchor) ?? 80, 120) / 24 * valueW, pricePart];
      const tube = perTube(offer);
      const group = !offer ? "unknown" : budget !== null && tube > budget ? "over" : "in";
      groups[group].push({ ...product, parts, score: parts.reduce((a, b) => a + b, 0),
        offer, isQuote: !!quoteOffer, perTube: tube, hourMid, hero: heroFor(product) });
    }
    for (const list of Object.values(groups)) {
      list.sort((a, b) => b.score - a.score ||
        (a.perTube ?? Infinity) - (b.perTube ?? Infinity) || a.ball.id - b.ball.id);
    }
    return groups;
  }

  function readLegacy(hash) {
    const match = /^#(?:home|picks|place|result|purchase)\?s=([A-Za-z0-9_+/=-]{1,8192})$/.exec(hash);
    if (!match) return null;
    try {
      const bytes = Uint8Array.from(atob(match[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
      const raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
    } catch { return null; }
  }

  function encodeState(state) {
    const bytes = new TextEncoder().encode(JSON.stringify(state));
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  /* 城市搜索：中文名 / 拼音全拼 / 首字母 / 省份均可，cities 条目为
     [名称, 海拔约值, 拼音, 首字母, 省份, 附加检索词]。 */
  /* 量化指标严谨性（V3.8 审计后）：
     耐打/打感是口碑分档 1–5，无逐款实测来源（数据里的 conf 是价格可信度，
     不是评分可信度），故只显示「x/5 档」、标低可信，不换算成百分制满分；
     尼龙/人造与羽毛球耐打跨材质不可直接比，界面明示。
     性价比是相对指数：以主力 15 款在同一场景的人均每小时球费中位数为锚点 100，
     指数 = 100 × 锚点 ÷ 本款球费，钳制 40–150。它含耗球估算（已按耐打分档修正），
     与耐打指标不独立，依据中明示，不冒充独立测量。
     均衡是主观权重合成，按用户「最看重什么」加权（均衡偏好时三项等权），
     与单项重复呈现仅作快速参考，标低可信。 */
  function valueScore(hourMid, anchor) {
    if (!Number.isFinite(hourMid) || hourMid <= 0 || !Number.isFinite(anchor) || anchor <= 0) return null;
    return Math.max(40, Math.min(150, Math.round(100 * anchor / hourMid)));
  }
  function heroAnchor(products, play, core = Core, today = todayBeijing()) {
    const vals = [];
    for (const product of products || []) {
      if (!heroFor(product)) continue;
      const est = estimate(product.ball, product.rec, play, core);
      const costs = est ? cost(reference(product, today), est.used, play) : null;
      if (costs) vals.push((costs.hourly[0] + costs.hourly[1]) / 2);
    }
    if (!vals.length) return null;
    vals.sort((a, b) => a - b);
    const mid = Math.floor(vals.length / 2);
    return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
  }
  function metrics(product, hourMid, opts = {}) {
    const rec = product?.rec;
    if (!rec) return null;
    const anchor = opts.anchor ?? null;
    const value = valueScore(hourMid, anchor);
    const durN = rec.dur / 5, feelN = rec.fly / 5;
    const valueN = value === null ? null : Math.min(value, 120) / 120;
    const weights = { balanced: [1, 1, 1], durable: [2, 1, 1], flight: [1, 2, 1], easy: [1, 1, 2] }[opts.care]
      || [1, 1, 1];
    const parts = [[durN, weights[0]], [feelN, weights[1]]];
    if (valueN !== null) parts.push([valueN, weights[2]]);
    const balanced = Math.round(100 * parts.reduce((a, [v, w]) => a + v * w, 0) /
      parts.reduce((a, [, w]) => a + w, 0));
    const crossMat = ["尼龙", "人造"].includes(product.ball?.mat);
    return [
      { label: "均衡", score: balanced, display: String(balanced), bar: balanced, conf: "低",
        basis: "综合参考：按你的偏好给耐打/打感/性价比加权合成（权重 " + weights.join(":") +
          (value === null ? "，性价比缺失时只算耐打与打感" : "") + "），主观权重，与单项重复，仅作快速参考" },
      { label: "耐打", score: rec.dur, display: rec.dur + "/5档", bar: rec.dur * 20, conf: "低",
        basis: "口碑分档 " + rec.dur + "/5，无逐款实测来源" +
          (crossMat ? "；" + product.ball.mat + "球与羽毛球耐打跨材质不可直接比" : "") },
      { label: "打感", score: rec.fly, display: rec.fly + "/5档", bar: rec.fly * 20, conf: "低",
        basis: "飞行+击球感口碑分档 " + rec.fly + "/5，无逐款实测来源" },
      { label: "性价比", score: value, display: value === null ? "—" : String(value),
        bar: value === null ? 0 : Math.round(value / 150 * 100), conf: value === null ? "—" : "中",
        basis: value === null ? "暂无球费估算" :
          "相对指数：主力款球费中位数为 100，本款人均每小时约 ¥" + hourMid.toFixed(2) +
          "；含耗球估算（已按耐打修正），与耐打不独立" }
    ];
  }

  function searchCities(cities, query, limit = 12) {
    const q = String(query ?? "").trim().toLowerCase().replace(/\s+/g, "");
    if (!q || !Array.isArray(cities)) return [];
    const scored = [];
    for (const city of cities) {
      if (!Array.isArray(city)) continue;
      const [name, , pinyin = "", initials = "", region = "", extra = ""] = city;
      const py = String(pinyin).toLowerCase().replace(/\s+/g, "");
      let score = -1;
      if (name === q) score = 0;
      else if (name.startsWith(q)) score = 1;
      else if (py.startsWith(q) || initials === q) score = 2;
      else if (initials.startsWith(q)) score = 3;
      else if (name.includes(q)) score = 4;
      else if (py.includes(q)) score = 5;
      else if (region.includes(q) || String(extra).toLowerCase().replace(/\s+/g, "").includes(q)) score = 6;
      if (score >= 0) scored.push([score, city]);
    }
    const popular = ["广州", "深圳", "北京", "上海", "成都", "杭州", "武汉", "西安", "重庆", "南京", "苏州", "天津", "长沙", "郑州", "东莞", "佛山", "中山", "顺德"];
    const rank = city => { const i = popular.indexOf(city[0]); return i < 0 ? popular.length : i; };
    return scored.sort((a, b) => a[0] - b[0] || rank(a[1]) - rank(b[1]) ||
      String(a[1][2]).localeCompare(String(b[1][2])))
      .slice(0, limit).map(([, city]) => city);
  }


  /* 预算滑杆：节点按主力15款单筒参考价分布定（¥75–196，见 docs/HEROES.md）。
     滑杆量程 60–215，215 为「不限」端；节点附近 ±3 元吸附。 */
  const BUDGET_NODES = [80, 100, 120, 150, 180, 200];
  const BUDGET_UNLIMITED = 215, BUDGET_SNAP = 3;
  /* 滑杆下限 = 球库最低单筒参考价，数据驱动，随价格数据更新自动变化。 */
  function lowestTubePrice(products) {
    let best = null;
    for (const product of products || []) {
      const price = product?.rec?.single;
      if (price > 0 && (!best || price < best.price)) best = { price, product };
    }
    return best;
  }
  function snapBudget(value, min = 60) {
    const n = number(value, min, BUDGET_UNLIMITED);
    if (n === null) return null;
    if (n <= min) return min;
    if (n >= BUDGET_UNLIMITED - BUDGET_SNAP) return null; // 不限
    const node = BUDGET_NODES.find(x => Math.abs(x - n) <= BUDGET_SNAP);
    return node ?? Math.round(n);
  }
  function budgetFromSlider(value, min) { return snapBudget(value, min); }
  function sliderFromBudget(budget, min = 60) {
    const n = number(budget, 0, 100000);
    if (n === null) return BUDGET_UNLIMITED;
    return Math.min(BUDGET_UNLIMITED, Math.max(min, n));
  }

  return { number, quote, BUDGET_NODES, BUDGET_UNLIMITED, lowestTubePrice, snapBudget, budgetFromSlider, sliderFromBudget, catalogue, reference, perTube, speed, scenario, estimate, cost, rank,
    readLegacy, encodeState, todayBeijing, daysBetween, heroFor, heroes, REFERENCE_TTL_DAYS, searchCities, metrics, heroAnchor, valueScore };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Decision;
