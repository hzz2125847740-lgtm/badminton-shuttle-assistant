/* V3: evidence and calculations shared by the interface and tests. */
const Decision = (() => {
  const owns = (object, key) => Object.hasOwn(object, key);
  function number(value, min, max, integer = false) {
    if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n)) ? n : null;
  }

  function quote(raw) {
    if (!raw || typeof raw !== "object") return null;
    const total = number(raw.total, 0.01, 100000);
    const tubes = number(raw.tubes, 1, 100, true);
    const pack = number(raw.pack, 1, 100, true);
    const source = typeof raw.source === "string" ? raw.source.trim().slice(0, 80) : "";
    const variant = typeof raw.variant === "string" ? raw.variant.trim().slice(0, 50) : "";
    const date = typeof raw.date === "string" ? raw.date : "";
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + "T00:00:00Z") : null;
    if (total === null || tubes === null || pack === null || !source || !variant ||
        !day || !Number.isFinite(+day) || day.toISOString().slice(0, 10) !== date ||
        date > new Date().toISOString().slice(0, 10)) return null;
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

  // Explicit single-tube amounts supported by the inherited case notes.
  // These historical observations are not current quotes and do not imply stock.
  const referencePrices = {
    "尤尼克斯|Mavis 600": 75, "尤尼克斯|AS-30": 238,
    "威肯|黑威肯": 77, "威肯|红威肯": 125, "威肯|粉威肯": 87.49, "威肯|黄威肯": 82.7,
    "胜利|金黄3号 GD3": 102, "胜利|大师7号": 101, "胜利|大师6号": 142,
    "胜利|新碳音 NCS PRO": 95, "胜利|新碳音 NCS MAX": 139,
    "亚狮龙|7号": 125, "亚狮龙|5号": 129, "亚狮龙|3号": 161, "亚狮龙|Ultimate": 210,
    "翎美|F9": 100.9, "翎美|F7": 109.9, "翎美|F6": 117, "翎美|F8": 109.3,
    "超牌|黄超": 125.9, "超牌|红超": 196,
    "李宁|G200": 95, "李宁|G300": 136, "李宁|G600": 206, "李宁|C50": 118
  };
  function reference(product) {
    const rec = product?.rec;
    const total = rec && referencePrices[rec.brand + "|" + rec.model];
    if (!total) return null;
    return { total, tubes: 1, pack: rec.pack, date: rec.checked, source: rec.source, basis: rec.basis };
  }

  const publishedRanges = {
    "Mavis 350": { system: "nylon", ranges: [[0, 22, 33], [1, 12, 23], [2, 0, 13]] },
    "AS-10": { system: "yonex", ranges: [[1, 33, Infinity], [2, 27, 33], [3, 22, 28], [4, 17, 23], [5, -Infinity, 18]] }
  };
  function speed(system, temp, alt, model = "", core = Core) {
    if (!owns(core.SYSTEMS, system) || number(temp, -10, 45) === null || number(alt, 0, 5000) === null) return null;
    temp = Number(temp);
    alt = Number(alt);
    if (alt >= 2500) return { options: [], grade: "超出经验适用范围", warning: "海拔达到 2,500 米，请先询问球馆当地常用规格。" };
    const reference = owns(publishedRanges, model) ? publishedRanges[model] : null;
    if (reference?.system === system) {
      const options = reference.ranges.filter(([, low, high]) => temp >= low && temp <= high).map(([n]) => n);
      return { options, grade: "品牌温度表",
        warning: alt >= 1500 ? "品牌温度表未提供高海拔修正，先向球馆确认并试球。" :
          options.length ? "" : "馆温超出已公布温区，请先向球馆确认。" };
    }
    const result = core.recommendSpeed(system, { t: temp, h: alt }, "cn", 0);
    const options = result.clamped ? [] : [result.n, result.other].filter(n => n !== null);
    return {
      options, grade: "经验试球起点",
      warning: [result.clamped ? "估算超出档位范围，请核对当地可购规格。" : "",
        result.highAlt ? "高海拔修正缺少实测校准，请先问球馆并试球。" : ""].filter(Boolean).join(" ")
    };
  }

  function scenario(use, hours, people, sessions, singles, core = Core) {
    if (!owns(core.USES, use) || number(hours, 0.5, 6) === null ||
        number(people, 1, 12, true) === null || number(sessions, 0, 7) === null) return null;
    return { use, hours: Number(hours), people: Number(people), sessions: Number(sessions), singles: singles === true };
  }

  function estimate(ball, rec, play, core = Core) {
    if (!play || !rec || ball.mat === "尼龙") return null;
    return core.consumption(ball, rec, play.use, { hours: play.hours, players: play.people, singles: play.singles }).perSession;
  }

  function cost(offer, used, play) {
    if (!offer || !play || !Array.isArray(used) || used.length !== 2 ||
        used.some(value => number(value, 0, 1000) === null) || Number(used[0]) > Number(used[1])) return null;
    const perBall = offer.total / offer.tubes / offer.pack;
    const session = used.map(n => n * perBall);
    return {
      perBall, session, hourly: session.map(n => n / play.people / play.hours),
      monthlyTubes: used.map(n => n * play.sessions * 52 / 12 / offer.pack)
    };
  }

  function rank(products, play, care, budget, quotes, core = Core) {
    const useIndex = core.USES[play.use].i;
    const weights = {
      balanced: [3, 3, 1], durable: [5, 2, 0], flight: [2, 5, 0], easy: [2, 1, 5]
    };
    const [dur, fly, easy] = owns(weights, care) ? weights[care] : weights.balanced;
    const groups = { in: [], unknown: [], over: [] };
    for (const product of products) {
      const { ball, rec } = product;
      if (!rec || rec.uses[useIndex] < 3 || (care === "flight" && rec.fly < 3)) continue;
      const offer = quotes[ball.id];
      const parts = [rec.uses[useIndex] * 6, rec.dur * dur, rec.fly * fly, rec.easy * easy];
      const group = !offer ? "unknown" : budget !== null && offer.total > budget ? "over" : "in";
      groups[group].push({ ...product, parts, score: parts.reduce((a, b) => a + b, 0) });
    }
    for (const list of Object.values(groups)) list.sort((a, b) => b.score - a.score || a.ball.id - b.ball.id);
    return groups;
  }

  function readLegacy(hash) {
    const match = /^#(?:home|picks|place|result)\?s=([A-Za-z0-9_+/=-]{1,8192})$/.exec(hash);
    if (!match) return null;
    try {
      const bytes = Uint8Array.from(atob(match[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
      const raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
    } catch { return null; }
  }

  return { number, quote, catalogue, reference, speed, scenario, estimate, cost, rank, readLegacy };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Decision;
