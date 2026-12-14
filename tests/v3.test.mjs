import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import Core from "../src/core.js";
import Decision from "../src/v3/model.js";

const sandbox = {};
vm.runInNewContext(readFileSync(new URL("../src/data.js", import.meta.url), "utf8"), sandbox);
vm.runInNewContext(readFileSync(new URL("../src/v3/heroes.js", import.meta.url), "utf8"), sandbox);
globalThis.HEROES = sandbox.HEROES;
const products = Decision.catalogue(sandbox.DATA);
const play = Decision.scenario("duel", 2, 4, 3, false, Core);
const offer = { total: 144, pack: 6, tubes: 2, date: "2025-02-28", variant: "蓝盖", source: "测试店", url: "https://example.test/sku" };

test("35 条价格记录均连接到唯一商品，保留 97 个既有型号", () => {
  const priced = products.filter(p => p.rec);
  assert.equal(products.length, 97);
  assert.equal(priced.length, 35);
  assert.equal(new Set(priced.map(p => p.rec)).size, 35);
  assert.equal(priced.find(p => p.ball.model === "红超").rec.single, 196);
});

test("输入验证拒绝空值、伪日期、危险链接与原型属性", () => {
  assert.equal(Decision.number("", 0, 10), null);
  assert.equal(Decision.number(false, 0, 10), null);
  assert.equal(Decision.number(Infinity, 0, Infinity), null);
  assert.equal(Decision.number("0", 0, 10), 0);
  assert.deepEqual(Decision.quote(offer), offer);
  for (const invalid of [
    { total: "" }, { pack: 0 }, { tubes: 1.5 }, { date: "2025-02-29" }, { date: "9999-01-01" },
    { url: "javascript:alert(1)" }, { url: "https://user:pw@example.test" }, { date: "2026-12-15" }
  ]) assert.equal(Decision.quote({ ...offer, ...invalid }, "2026-12-14"), null);
  assert.equal(Decision.scenario("__proto__", 2, 4, 3, false, Core), null);
  assert.equal(Decision.speed("constructor", 18, 0, "", Core), null);
});

test("球速分别处理经验起点、品牌温区重叠与超范围", () => {
  assert.deepEqual(Decision.speed("metric", 18, 0, "", Core).options, [77]);
  assert.equal(Decision.speed("metric", "", 0, "", Core), null);
  assert.equal(Decision.speed("metric", 18, "", "", Core), null);
  assert.deepEqual(Decision.speed("nylon", 22, 0, "Mavis 350", Core).options, [0, 1]);
  assert.deepEqual(Decision.speed("nylon", 12, 0, "Mavis 350", Core).options, [1, 2]);
  assert.deepEqual(Decision.speed("nylon", 34, 0, "Mavis 350", Core).options, []);
  assert.deepEqual(Decision.speed("yonex", 18, 0, "AS-10", Core).options, [4, 5]);
  assert.deepEqual(Decision.speed("metric", 18, 2500, "", Core).options, []);
  assert.match(Decision.speed("metric", 18, 1500, "", Core).warning, /高海拔/);
});

test("预算为每筒口径：参考价与实付折算统一比较", () => {
  const product = products.find(({ ball }) => ball.model === "大师6号");
  const id = product.ball.id;
  // 无自录报价时用参考价（单筒常见价 142）进预算池，不再单列 unknown
  assert.equal(Decision.rank([product], play, "durable", 150, {}, Core, "2026-12-14").in.length, 1);
  assert.equal(Decision.rank([product], play, "durable", 100, {}, Core, "2026-12-14").over.length, 1);
  // 实付 144 元 / 2 筒 = 72 元/筒，每筒预算 100 应在预算内（旧版按整单误判超预算）
  const withQuote = Decision.rank([product], play, "durable", 100, { [id]: offer }, Core, "2026-12-14");
  assert.equal(withQuote.in.length, 1);
  assert.equal(withQuote.in[0].perTube, 72);
  assert.equal(withQuote.in[0].parts.reduce((a, b) => a + b), withQuote.in[0].score);
  assert.equal(withQuote.in[0].parts.length, 5);
});

test("实测球费支持多筒、六只装、半只平均值和零消耗", () => {
  assert.deepEqual(Decision.cost(offer, [0.5, 2], play), {
    perBall: 12, session: [6, 24], hourly: [0.75, 3], monthlyTubes: [13 / 12, 13 / 3]
  });
  assert.deepEqual(Decision.cost(offer, [0, 0], play).hourly, [0, 0]);
  assert.equal(Decision.cost(offer, [4, 1], play), null);
  assert.equal(Decision.cost(null, [2, 3], play), null);
  assert.deepEqual(Decision.estimate({ mat: "尼龙" }, { dur: 5 }, play, Core).used, [0.2, 0.5]);
  assert.ok(Decision.estimate({ mat: "鹅毛" }, null, play, Core).used[1] > 0);
});

test("V2 分享状态的 UTF-8 解码与畸形输入", () => {
  const state = { ballId: 6, temp: 17, custom: { brand: "自定义" } };
  const hash = "#result?s=" + Buffer.from(JSON.stringify(state)).toString("base64url");
  assert.deepEqual(Decision.readLegacy(hash), state);
  assert.equal(Decision.readLegacy("#result?s=__"), null);
  assert.equal(Decision.readLegacy("#result?s=" + "A".repeat(8193)), null);
});

test("参考价统一口径：单筒常见价全纳入，AS-05 不再被排除", () => {
  const ref = m => Decision.reference(products.find(p => p.ball.model === m), "2026-12-14");
  assert.equal(ref("大师7号").total, 91);
  assert.match(ref("大师7号").basis, /直购101/);
  assert.equal(ref("AS-05").total, 189);
  assert.equal(ref("G100S").total, 85);
  assert.equal(ref("AS-9").total, 153);
  assert.equal(ref("4号").total, 147);
  assert.equal(ref("Mavis 350"), null);
  assert.equal(ref("AS-05").expired, false);
  assert.equal(Decision.reference(products.find(p => p.ball.model === "AS-05"), "2027-02-01").expired, true);
});

test("报价日期按北京时间：凌晨当天日期不被拒绝", () => {
  assert.equal(Decision.todayBeijing(new Date("2026-12-14T16:30:00Z")), "2026-12-15");
  assert.equal(Decision.todayBeijing(new Date("2026-12-14T15:59:00Z")), "2026-12-14");
  const q = Decision.quote({ total: 200, tubes: 2, pack: 12, date: "2026-12-15" }, "2026-12-15");
  assert.equal(q.total, 200);
  assert.equal(Decision.quote({ total: 200, tubes: 2, pack: 12, date: "2026-12-16" }, "2026-12-15"), null);
  // 只填总额+筒数+装量即可，规格/店铺可选
  assert.ok(Decision.quote({ total: 200, tubes: 2, pack: 12 }, "2026-12-15"));
});

test("排序含价格项：同分时便宜者靠前，改报价影响名次", () => {
  const pool = Decision.rank(products, play, "balanced", null, {}, Core, "2026-12-14");
  assert.ok(pool.in.length >= 3);
  assert.ok(pool.in.every(x => x.parts[4] <= 0));
  const cheap = pool.in[pool.in.length - 1];
  const boosted = Decision.rank(products, play, "balanced", null,
    { [cheap.ball.id]: { total: 60, tubes: 1, pack: 12, source: "", variant: "", date: "2026-12-14", url: "" } },
    Core, "2026-12-14");
  const before = pool.in.findIndex(x => x.ball.id === cheap.ball.id);
  const after = boosted.in.findIndex(x => x.ball.id === cheap.ball.id);
  assert.ok(after < before, "降价后名次应提前");
});

test("极端温度与临界指导、湿度提示", () => {
  assert.match(Decision.speed("metric", -10, 0, "", Core).warning, /极端/);
  assert.match(Decision.speed("metric", 40, 0, "", Core).warning, /极端/);
  assert.match(Decision.speed("yonex", 18, 0, "", Core, { hum: 90 }).warning, /湿度/);
});

test("主力款名单 15 款且全部有价格记录", async () => {
  const vm2 = await import("node:vm");
  const box = {};
  vm2.runInNewContext(readFileSync(new URL("../src/v3/heroes.js", import.meta.url), "utf8"), box);
  assert.equal(box.HEROES.length, 15);
  for (const h of box.HEROES) {
    const p = products.find(x => x.rec?.brand === h.brand && x.rec?.model === h.model);
    assert.ok(p, h.brand + h.model + " 应有价格记录");
    assert.ok(h.signal && h.checked && h.conf);
  }
});

test("构建不重写归档、主产物零外部依赖", () => {
  const build = readFileSync(new URL("../build.mjs", import.meta.url), "utf8");
  assert.ok(!build.includes('writeFileSync(join(root, "archive/'));
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(!/<(script|link|img)[^>]+(src|href)="https?:\/\//.test(html));
});

test("城市搜索：中文/拼音/首字母/省份/无结果", () => {
  const cities = sandbox.DATA.cities.flatMap(([, entries]) => entries);
  assert.ok(cities.length >= 300);
  assert.equal(Decision.searchCities(cities, "广州")[0][0], "广州");
  assert.equal(Decision.searchCities(cities, "guangzhou")[0][0], "广州");
  assert.equal(Decision.searchCities(cities, "gz")[0][0], "广州");
  assert.equal(Decision.searchCities(cities, "shunde")[0][0], "顺德");
  assert.equal(Decision.searchCities(cities, "中山")[0][0], "中山");
  assert.ok(Decision.searchCities(cities, "广东").length > 0);
  assert.ok(Decision.searchCities(cities, "guangdong").length > 0);
  assert.deepEqual(Decision.searchCities(cities, "不存在的城市xyz"), []);
  assert.deepEqual(Decision.searchCities(cities, ""), []);
  for (const [, alt] of cities) assert.ok(Number.isFinite(alt) && alt >= 0 && alt <= 5000);
  const names = cities.map(c => c[0]);
  assert.equal(new Set(names).size, names.length);
});

test("旧分享状态无 city 字段仍可恢复海拔，新状态含 city", () => {
  const old = Decision.encodeState({ v: 32, selected: "1", fields: { temp: "18", alt: "1895" } });
  const read = Decision.readLegacy("#purchase?s=" + old);
  assert.equal(read.fields.alt, "1895");
  assert.equal(read.fields.city, undefined);
  const fresh = Decision.encodeState({ v: 32, selected: "1", fields: { city: "昆明", alt: "1895" } });
  assert.equal(Decision.readLegacy("#purchase?s=" + fresh).fields.city, "昆明");
});

test("经验评分严谨性：分档文字、相对指数锚点、偏好加权、无记录不编造", () => {
  const priced = products.filter(p => p.rec);
  const anchor = Decision.heroAnchor(products, play, Core, "2026-12-14");
  assert.ok(anchor > 0);
  for (const p of priced) {
    const list = Decision.metrics(p, 8, { anchor, care: "balanced" });
    assert.deepEqual(list.map(i => i.label), ["均衡", "耐打", "打感", "性价比"]);
    // 耐打/打感只显示 x/5 档，不换算百分制满分
    assert.equal(list[1].display, p.rec.dur + "/5档");
    assert.equal(list[2].display, p.rec.fly + "/5档");
    assert.equal(list[1].conf, "低");
    assert.ok(list.every(i => i.basis && i.conf));
    assert.ok(!/省心|球费友好/.test(list.map(i => i.label).join()));
  }
  // 性价比相对指数：锚点处为 100，球费越低指数越高，钳制 40–150
  assert.equal(Decision.valueScore(anchor, anchor), 100);
  assert.ok(Decision.valueScore(4, anchor) > Decision.valueScore(18, anchor));
  assert.equal(Decision.valueScore(0.1, anchor), 150);
  assert.equal(Decision.valueScore(null, anchor), null);
  assert.equal(Decision.metrics(priced[0], null, { anchor })[3].score, null);
  // 均衡按偏好加权：看重耐打时耐打权重更高
  const durHeavy = priced.find(p => p.rec.dur === 5 && p.rec.fly <= 2);
  if (durHeavy) assert.ok(
    Decision.metrics(durHeavy, 8, { anchor, care: "durable" })[0].score >=
    Decision.metrics(durHeavy, 8, { anchor, care: "flight" })[0].score);
  // 尼龙跨材质提示
  const nylon = priced.find(p => p.ball.mat === "尼龙");
  assert.match(Decision.metrics(nylon, 1, { anchor })[1].basis, /跨材质不可直接比/);
  assert.equal(Decision.metrics(products.find(p => !p.rec), 8, { anchor }), null);
});

test("全部源码脚本语法合法（防文案替换破坏引号）", async () => {
  const { Script } = await import("node:vm");
  for (const f of ["src/data.js", "src/core.js", "src/v3/heroes.js", "src/v3/model.js", "src/v3/ui.js"])
    new Script(readFileSync(new URL("../" + f, import.meta.url), "utf8"), { filename: f });
});

test("预算滑杆：节点吸附、不限端、旧值恢复不丢失", () => {
  assert.deepEqual(Decision.BUDGET_NODES, [80, 100, 120, 150, 180, 200]);
  // 节点附近 ±3 元吸附到节点
  for (const node of Decision.BUDGET_NODES) {
    assert.equal(Decision.budgetFromSlider(node), node);
    assert.equal(Decision.budgetFromSlider(node - 3), node);
    assert.equal(Decision.budgetFromSlider(node + 3), node);
  }
  // 节点之间保留整数值
  assert.equal(Decision.budgetFromSlider(135), 135);
  assert.equal(Decision.budgetFromSlider(60), 60);
  // 滑杆下限 = 球库最低单筒参考价（数据驱动，不写死）
  const lowest = Decision.lowestTubePrice(products);
  const pricedSingles = products.map(p => p.rec?.single).filter(x => x > 0);
  assert.equal(lowest.price, Math.min(...pricedSingles));
  assert.equal(lowest.product.rec.single, lowest.price);
  assert.equal(Decision.budgetFromSlider(lowest.price, lowest.price), lowest.price);
  assert.equal(Decision.sliderFromBudget(lowest.price, lowest.price), lowest.price);
  assert.equal(Decision.sliderFromBudget(10, lowest.price), lowest.price);
  // 最右端为不限，靠近右端也吸附为不限
  assert.equal(Decision.budgetFromSlider(215), null);
  assert.equal(Decision.budgetFromSlider(212), null);
  assert.equal(Decision.budgetFromSlider(205), 205);
  // 旧偏好/分享链接的非节点值原样定位，不被吸附改掉
  assert.equal(Decision.sliderFromBudget(137), 137);
  assert.equal(Decision.sliderFromBudget(120), 120);
  assert.equal(Decision.sliderFromBudget(""), 215);
  assert.equal(Decision.sliderFromBudget(null), 215);
  assert.equal(Decision.sliderFromBudget(238), 215); // 超量程旧值滑杆靠右，数值本身仍保存在输入框
  assert.equal(Decision.sliderFromBudget(50), 60);
  // 筛选一致性：滑杆节点预算与手填同值筛选结果一致
  const viaSlider = Decision.rank(products, play, "balanced", Decision.budgetFromSlider(121), {}, Core, "2026-12-14");
  const viaInput = Decision.rank(products, play, "balanced", 120, {}, Core, "2026-12-14");
  assert.deepEqual(viaSlider.in.map(x => x.ball.id), viaInput.in.map(x => x.ball.id));
  const unlimited = Decision.rank(products, play, "balanced", Decision.budgetFromSlider(215), {}, Core, "2026-12-14");
  assert.equal(unlimited.over.length, 0);
});

test("对比页无宽表格横滑，球费永不为负（截图回归）", () => {
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  assert.ok(!ui.includes("table-scroll") && !ui.includes("<table"));
  assert.ok(ui.includes("compare-grid") && ui.includes("compare-card"));
  assert.ok(!/省心|飞行稳定/.test(ui));
  assert.ok(css.includes(".compare-grid"));
  // 截图场景：Mavis 600 参考价 ¥75/6只装，尼龙耗球 0.2–0.5 只，4人2小时
  const mavis = products.find(({ ball }) => ball.model === "Mavis 600");
  const est = Decision.estimate(mavis.ball, mavis.rec, play, Core);
  const costs = Decision.cost(Decision.reference(mavis, "2026-12-14"), est.used, play);
  assert.deepEqual(costs.hourly.map(n => Math.round(n * 100) / 100), [0.31, 0.78]);
  // 异常输入拒绝，绝不产出负数
  for (const bad of [
    [{ total: -75, tubes: 1, pack: 6 }, [0.2, 0.5], play],
    [{ total: 75, tubes: 0, pack: 6 }, [0.2, 0.5], play],
    [{ total: 75, tubes: 1, pack: 0 }, [0.2, 0.5], play],
    [{ total: 75, tubes: 1, pack: 6 }, [-1, 0.5], play],
    [{ total: 75, tubes: 1, pack: 6 }, [0.2, 0.5], { ...play, people: 0 }],
    [{ total: 75, tubes: 1, pack: 6 }, [0.2, 0.5], { ...play, hours: -2 }],
    [{ total: 75, tubes: 1, pack: 6 }, [0.2, 0.5], { ...play, sessions: -1 }]
  ]) assert.equal(Decision.cost(...bad), null);
});

test("决策卡版式与数据完整性（V3.9 理想版式）", () => {
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  for (const text of ["你的推荐球款", "建议球速", "单筒参考价", "预计人均每小时球费",
    "首次购买建议", "试打后再补货", "为什么推荐它？", "查看推荐依据及价格来源",
    "查看购买渠道", "更换推荐", "分享方案", "复制搜索词", "还没接电商直达链接"])
    assert.ok(ui.includes(text), text);
  for (const cls of [".decision-card", ".dc-grid", ".dc-speed", ".dc-price", ".dc-buy-btn", ".dc-art"])
    assert.ok(css.includes(cls), cls);
  // 决策卡数据真实接入：场景/城市温度/装量/理由/不足/价格证据
  for (const expr of ["uses[$(\"use\").value]", "$(\"city\").value", "rec.why", "rec.caveat",
    "rec.chan", "rec.checked", "tubes.first", "costs.hourly", "productArt(ball)"])
    assert.ok(ui.includes(expr), expr);
  // 无授权真图时不显示任何占位图形，型号区纯文字；保留 PRODUCT_IMAGES 映射供将来真图接入
  assert.ok(ui.includes("PRODUCT_IMAGES"));
  assert.ok(!ui.includes("暂无产品图") && !ui.includes("dc-art-ph") && !css.includes("dc-art-ph"));
  assert.ok(ui.includes('if (!img) return "";'));
});
