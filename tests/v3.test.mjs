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
  assert.equal(Object.values(withQuote.in[0].parts).reduce((a, b) => a + b), withQuote.in[0].score);
  assert.deepEqual(Object.keys(withQuote.in[0].parts), ["scene", "dur", "fly", "value", "position"]);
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

test("预算不限不奖励便宜：降价不改名次，性价比优先才按球费排", () => {
  const pool = Decision.rank(products, play, "balanced", null, {}, Core, "2026-12-14");
  assert.ok(pool.in.length >= 3);
  // 预算不限时性价比项权重为 0，没有价格惩罚也没有便宜奖励
  assert.ok(pool.in.every(x => x.parts.value === 0));
  const last = pool.in[pool.in.length - 1];
  const boosted = Decision.rank(products, play, "balanced", null,
    { [last.ball.id]: { total: 60, tubes: 1, pack: 12, source: "", variant: "", date: "2026-12-14", url: "" } },
    Core, "2026-12-14");
  assert.equal(boosted.in.findIndex(x => x.ball.id === last.ball.id),
    pool.in.findIndex(x => x.ball.id === last.ball.id), "预算不限时单纯降价不应提前名次");
  // 性价比优先时降价应提前
  const easyPool = Decision.rank(products, play, "easy", null, {}, Core, "2026-12-14");
  const easyLast = easyPool.in[easyPool.in.length - 1];
  const easyBoosted = Decision.rank(products, play, "easy", null,
    { [easyLast.ball.id]: { total: 60, tubes: 1, pack: 12, source: "", variant: "", date: "2026-12-14", url: "" } },
    Core, "2026-12-14");
  assert.ok(easyBoosted.in.findIndex(x => x.ball.id === easyLast.ball.id) <
    easyPool.in.findIndex(x => x.ball.id === easyLast.ball.id), "性价比优先时降价应提前");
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
    "第一次试打", "预计月用量", "先买 1 筒试打", "先确认支持单筒购买", "为什么推荐它？", "查看推荐依据及价格来源",
    "去拼多多核对规格", "成交后本站可能获佣，佣金不影响推荐排序", "PRO 价格待核实，进店选新碳音 PRO 后看价", "更换推荐", "分享方案", "复制搜索词", "暂无核实过的拼多多直达链接"])
    assert.ok(ui.includes(text), text);
  for (const cls of [".decision-card", ".dc-grid", ".dc-speed", ".dc-price", ".dc-buy-btn", ".dc-art"])
    assert.ok(css.includes(cls), cls);
  // 决策卡数据真实接入：场景/城市温度/装量/理由/不足/价格证据
  for (const expr of ["uses[$(\"use\").value]", "$(\"city\").value", "rec.why", "rec.caveat",
    "rec.chan", "rec.checked", "tubes.monthly", "costs.hourly", "productArt(ball)"])
    assert.ok(ui.includes(expr), expr);
  // 无授权真图时不显示任何占位图形，型号区纯文字；保留 PRODUCT_IMAGES 映射供将来真图接入
  assert.ok(ui.includes("PRODUCT_IMAGES"));
  assert.ok(!ui.includes("暂无产品图") && !ui.includes("dc-art-ph") && !css.includes("dc-art-ph"));
  assert.ok(ui.includes('if (!img) return "";'));
});

test("偏好优先排序回归（V3.11）：打感/耐打先比档位，性价比才推低球费", () => {
  const top3 = (use, care, budget) => Decision.rank(products,
    Decision.scenario(use, 2, 4, 3, false, Core), care, budget, {}, Core, "2026-12-14")
    .in.slice(0, 3).map(x => x.ball.model);
  // 用户实测场景：日常训练 + 打感优先 + 预算不限，旧版首选训练球大师7号、备选 F9；
  // 新版首选必须是打感最高档的主力/对抗款，训练定位低档球不得靠便宜反超
  assert.deepEqual(top3("training", "flight", null), ["大师6号", "AS-9", "F6"]);
  assert.deepEqual(top3("training", "durable", null), ["新碳音 NCS PRO", "黄超", "新碳音 NCS MAX"]);
  assert.deepEqual(top3("training", "easy", null), ["新碳音 NCS PRO", "66号", "大师7号"]);
  assert.deepEqual(top3("training", "balanced", null), ["F9", "新碳音 NCS PRO", "大师6号"]);
  assert.deepEqual(top3("training", "flight", 120), ["F6", "C50", "新碳音 NCS PRO"]);
  assert.deepEqual(top3("training", "durable", 100), ["新碳音 NCS PRO", "大师7号", "66号"]);
  // 默认场景业余对抗六组合
  assert.deepEqual(top3("duel", "flight", null), ["3号", "AS-05", "大师3号"]);
  assert.deepEqual(top3("duel", "durable", null), ["红超", "新碳音 NCS PRO", "黄超"]);
  assert.deepEqual(top3("duel", "easy", null), ["新碳音 NCS PRO", "F6", "大师6号"]);
  assert.deepEqual(top3("duel", "balanced", null), ["红超", "大师6号", "AS-9"]);
  assert.deepEqual(top3("duel", "flight", 120), ["F6", "C50", "新碳音 NCS PRO"]);
  assert.deepEqual(top3("duel", "durable", 100), ["新碳音 NCS PRO", "66号", "G200"]);
  // 字典序不变量：打感优先时档位严格不增，耐打优先同理（两场景全表）
  for (const use of ["training", "duel", "match", "beginner"]) {
    const scene = Decision.scenario(use, 2, 4, 3, false, Core);
    const fly = Decision.rank(products, scene, "flight", null, {}, Core, "2026-12-14").in;
    for (let i = 1; i < fly.length; i++) assert.ok(fly[i - 1].rec.fly >= fly[i].rec.fly);
    const dur = Decision.rank(products, scene, "durable", null, {}, Core, "2026-12-14").in;
    for (let i = 1; i < dur.length; i++) assert.ok(dur[i - 1].rec.dur >= dur[i].rec.dur);
    // 预算不限时打感/耐打/均衡的性价比项恒为 0
    for (const care of ["flight", "durable", "balanced"])
      assert.ok(Decision.rank(products, scene, care, null, {}, Core, "2026-12-14")
        .in.every(x => x.parts.value === 0));
  }
  // 首选打感为候选最高档且非训练定位（训练/对抗两场景）
  for (const use of ["training", "duel"]) {
    const first = Decision.rank(products, Decision.scenario(use, 2, 4, 3, false, Core),
      "flight", null, {}, Core, "2026-12-14").in[0];
    assert.ok(first.rec.fly >= 4 && first.ball.use !== "训练" && first.hero);
  }
});

test("排序权重公开口径：预算权重、对数压缩、定位与主力信号幅度、理由对应偏好", () => {
  assert.equal(Decision.budgetValueWeight(null), 0);
  assert.equal(Decision.budgetValueWeight(200), 0);
  assert.equal(Decision.budgetValueWeight(160), 1);
  assert.equal(Decision.budgetValueWeight(120), 2);
  assert.equal(Decision.budgetValueWeight(80), 3);
  assert.equal(Decision.budgetValueWeight(75), 3);
  // 对数压缩钳制 ±1.5，极端便宜不无限加分
  assert.equal(Decision.logValue(0.01, 10), 1.5);
  assert.equal(Decision.logValue(1000, 10), -1.5);
  assert.equal(Decision.logValue(null, 10), 0);
  assert.ok(Math.abs(Decision.logValue(5, 10) - 1) < 1e-9);
  // 定位调整：打感/对抗场景训练降权、比赛升权；主力信号固定有限幅度
  assert.equal(Decision.positionScore({ use: "训练" }, "flight", "training"), -2);
  assert.equal(Decision.positionScore({ use: "比赛" }, "flight", "training"), 2);
  assert.equal(Decision.positionScore({ use: "训练" }, "balanced", "duel"), -2);
  assert.equal(Decision.positionScore({ use: "多球耐打" }, "durable", "training"), 1.5);
  assert.equal(Decision.HERO_BONUS, 1.5);
  assert.equal(Decision.RANK_WEIGHTS.easy.value, 10);
  // 理由按偏好生成：打感优先先讲档位与定位，不以划算为首选理由
  const scene = Decision.scenario("training", 2, 4, 3, false, Core);
  const flightFirst = Decision.rank(products, scene, "flight", null, {}, Core, "2026-12-14").in[0];
  assert.match(flightFirst.reason, /^打感 4\/5 档/);
  assert.match(flightFirst.reason, /预算不限，不按便宜排序/);
  assert.ok(!/划算|便宜/.test(flightFirst.reason.replace("不按便宜排序", "")));
  const easyFirst = Decision.rank(products, scene, "easy", null, {}, Core, "2026-12-14").in[0];
  assert.match(easyFirst.reason, /性价比指数/);
  const durFirst = Decision.rank(products, scene, "durable", null, {}, Core, "2026-12-14").in[0];
  assert.match(durFirst.reason, /^耐打 5\/5 档/);
  assert.match(durFirst.reason, /跨材质不可直接比/); // 人造球耐打明示不可直接比
  // 旧偏好键 easy 仍兼容，未知 care 回退均衡
  assert.deepEqual(
    Decision.rank(products, scene, "unknown-care", null, {}, Core, "2026-12-14").in.map(x => x.ball.id),
    Decision.rank(products, scene, "balanced", null, {}, Core, "2026-12-14").in.map(x => x.ball.id));
});

test("全站视觉系统 C+ 羽毛工坊（V4.0）：页面齐全、统一语言、无旧绿残留", () => {
  const tpl = readFileSync(new URL("../src/v3/template.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // 全站页面/状态齐全：首页/流程四步/查球速/对比/依据/菜单
  for (const id of ["home", "preferences", "picks", "place", "purchase", "speed", "compare", "sources", "menu"])
    assert.ok(tpl.includes('id="' + id + '"'), id);
  for (const text of ["羽毛工坊", "下一筒买什么", "快速查球速", "大家都在打",
    "数据与依据", "对比这几款", "1 / 4", "2 / 4", "3 / 4", "4 / 4"])
    assert.ok(tpl.includes(text), text);
  // C+ 设计语言：纸色/墨蓝/印章红/宋体/印章徽标/分享卡/进度条/选项勾选
  for (const token of ["#f6f0e2", "#243447", "#b3402a", "Songti SC", ".badge.hero",
    ".sharecard", ".progress", ".choice-grid button .tick", ".dc-grid", ".empty", ".menu nav"])
    assert.ok(css.includes(token), token);
  // 旧墨绿体系清零，不割裂
  assert.ok(!/#155c43|#103c30|#57b877/.test(css));
  // 首页真实数据接入、分享卡预览、空状态、菜单收起
  for (const expr of ["renderHome", "home-heroes", "sharecard", "分享方案预览",
    "还没有要对比的球", "这个预算内暂时没有匹配款", '$("menu").open = false'])
    assert.ok(ui.includes(expr), expr);
  // 零外部依赖、无占位球筒图
  assert.ok(!/<(script|link|img)[^>]+(src|href)="https?:\/\//.test(html));
  assert.ok(!ui.includes("暂无产品图") && !css.includes("dc-art-ph"));
  // 移动端：无宽表格、对比纵向卡片、窄屏断点
  assert.ok(!ui.includes("<table") && css.includes("@media (max-width: 370px)"));
});

test("移动端大数字布局防护（V4.0.1）：双档球速不挤压信息区、不溢出", () => {
  const tpl = readFileSync(new URL("../src/v3/template.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  // V4.0.2 起首页去掉球速卡（见下一测试），旧挤压结构不得回归
  assert.ok(!tpl.includes("speedcard") && !css.includes(".speedrow"));
  assert.ok(!css.includes("clamp(4rem, 20vw, 5.5rem)"), "旧超大字号不得回归");
  // 大数字一律 clamp 屏宽适配 + max-width，不溢出卡片
  for (const token of ["clamp(3.2rem, 16vw, 4.8rem)", "clamp(2.1rem, 10.5vw, 3.6rem)",
    "clamp(1.5rem, 7vw, 2.4rem)", "clamp(2.7rem, 13vw, 4.2rem)",
    "overflow-x: clip", "min-width: 0", "overflow-wrap: break-word"])
    assert.ok(css.includes(token), token);
  // 分享卡同样上下布局，且双档标签保留斜杠（不得变成 7677）
  assert.ok(css.includes(".sharecard .row { display: grid; grid-template-columns: minmax(0, 1fr)"));
  assert.ok(!ui.includes('replace(/[^0-9]/g, "")'), "分享卡不得剥掉球速斜杠");
  assert.ok(ui.includes('replace(/\\s*\\/\\s*/g, "/")'));
});

test("首页入口一眼找到（V4.0.2）：唯一主入口、去掉快速查球速卡、次要入口降级", () => {
  const tpl = readFileSync(new URL("../src/v3/template.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const home = tpl.slice(tpl.indexOf('id="home"'), tpl.indexOf('id="speed"'));
  // 首页不再展示快速查球速大卡；主按钮下只加一行小字入口，不抢视觉
  assert.ok(!home.includes("speedcard"));
  assert.ok(home.includes('class="home-speed-link"><a href="#speed">已知型号？只查球速'));
  assert.equal((home.match(/href="#speed"/g) || []).length, 1);
  assert.ok(home.indexOf("home-cta") < home.indexOf("home-speed-link"), "球速小入口在主按钮之下");
  assert.ok(!ui.includes("home-where"));
  // 唯一主入口：大卡直达选球流程，文案说明 30 秒出建议
  assert.equal((home.match(/class="home-cta"/g) || []).length, 1);
  assert.ok(home.includes('<a class="home-cta" href="#preferences">'));
  assert.ok(home.includes("下一筒买什么") && home.includes("30 秒出购买建议"));
  assert.ok(home.indexOf("home-cta") < home.indexOf("home-heroes"), "主入口在主力款列表之前");
  // 主入口够大够醒目：深色底、高 min-height、大标题字号
  assert.ok(css.includes(".home-cta {") && css.includes("min-height: 104px"));
  assert.ok(css.includes("background: var(--navy)") && css.includes("clamp(1.55rem, 7vw, 2rem)"));
  // 次要入口降级为小字链接；快速查球速功能保留在菜单里
  assert.ok(home.includes('class="home-secondary"') && home.includes('href="#compare"') && home.includes('href="#sources"'));
  assert.ok(tpl.includes('<a href="#speed">快速查球速'), "菜单保留查球速功能");
  assert.ok(tpl.includes('id="speed"'), "查球速页保留");
});

test("全面自查自改（V4.0.3）：假入口、异常输入、假精度、内部术语与状态一致性", () => {
  const tpl = readFileSync(new URL("../src/v3/template.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const model = readFileSync(new URL("../src/v3/model.js", import.meta.url), "utf8");
  // 首页热门款直达该型号，不再统一跳选球第 1 步；对比入口文案不承诺空对比
  assert.ok(ui.includes('class="listitem" data-open="') && !ui.includes('<a class="listitem" href="#preferences">'));
  assert.ok(tpl.includes('id="home-compare-link">我的对比') && !tpl.includes("对比这几款</a>"));
  // 首页文案与四步一致，球费是估算不是真实
  assert.ok(!tpl.includes("回答三个问题") && !tpl.includes("真实球费"));
  // 异常输入明说并保留：预算填错不当不限，球局/耗球/湿度填错有提示
  for (const token of ["budgetInvalid", "预算填错了", "低于球库最低价", "球局设置有填错的",
    "一场打坏几只球」填错了", "湿度填错了", "cost-msg"]) assert.ok(ui.includes(token), token);
  // 估算取整不假精度；双档球速紧凑显示不折行
  assert.ok(ui.includes("moneyRound") && ui.includes("moneyHour"));
  assert.ok(ui.includes('result.options.join("/")'));
  assert.ok(css.includes(".dc-speed") && css.includes("white-space: nowrap"));
  // 内部术语转译
  for (const bad of ["自录渠道", "同档内分项", "主力款销量信号", "docs/METRICS.md",
    "docs/HEROES.md", "V2 经验模型", "销量信号"]) {
    assert.ok(!tpl.includes(bad) && !ui.includes(bad) && !model.includes(bad), bad);
  }
  // 不限预算时候选标题不写预算内；均衡分与名次关系明说
  assert.ok(ui.includes('limit === null ? "更多候选" : "更多预算内候选"'));
  assert.ok(ui.includes("均衡」分只作参考"));
  // 对比反馈 toast + 一眼结论；搜索计数是总数
  assert.ok(tpl.includes('id="toast"') && ui.includes("showToast") && ui.includes("一眼结论"));
  assert.ok(ui.includes("共 \" + found.length + \" 款"));
  // 分享链接带实付价与试球，打开分享不覆盖本机偏好；旧路由可恢复
  assert.ok(ui.includes("quote: quotes[selected]") && ui.includes("trial: { tested:"));
  assert.ok(ui.includes("suppressPersist"));
  for (const route of ["preferences", "compare", "sources", "speed"]) {
    const hash = "#" + route + "?s=" + Buffer.from(JSON.stringify({ v: 32 })).toString("base64url");
    assert.deepEqual(Decision.readLegacy(hash), { v: 32 }, route);
  }
  // 第 1 步吸底 CTA；温度钮等宽不拉满；滑杆刻度含最低价
  assert.ok(css.includes("#preferences-form .bottom { position: sticky"));
  assert.ok(css.includes("#temp-presets { display: grid; grid-template-columns: repeat(5,"));
  assert.ok(ui.includes("[budgetMin, ...Decision.BUDGET_NODES.filter"));
  // 试球记录不被改温度误清，保存到本机
  assert.ok(ui.includes("function updateSpeed(clear = false)") && ui.includes("trial: { tested:"));
});

test("过期报价不参与决策（固定时钟验收）：第45天可用、第46天价格待核实", () => {
  const training = Decision.scenario("training", 2, 4, 2, false, Core);
  // 报价核查日 2026-12-14；2027-01-28 为第 45 天，仍按有效报价分组
  const day45 = Decision.rank(products, training, "easy", 120, {}, Core, "2027-01-28");
  assert.equal(day45.in.length, 14);
  assert.equal(day45.unknown.length, 0);
  assert.ok(day45.in.every(x => x.hourMid !== null && x.parts.value !== 0 || x.hourMid !== null));
  assert.ok(Decision.heroAnchor(products, training, Core, "2027-01-28") > 0);
  // 2027-01-29 第 46 天：全部转价格待核实，不判定预算、不算性价比/球费/锚点
  const day46 = Decision.rank(products, training, "easy", 120, {}, Core, "2027-01-29");
  assert.equal(day46.in.length, 0);
  assert.equal(day46.over.length, 0);
  assert.ok(day46.unknown.length > 0);
  assert.ok(day46.unknown.every(x => x.offer === null && x.perTube === null &&
    x.hourMid === null && x.parts.value === 0 && x.historical?.expired === true));
  assert.equal(Decision.heroAnchor(products, training, Core, "2027-01-29"), null);
  assert.equal(Decision.lowestTubePrice(products, "2027-01-29"), null);
  assert.ok(Decision.lowestTubePrice(products, "2027-01-28").price > 0);
  // 型号不因缺价被删，耐打/打感推荐照常（主列表靠非价格维度排）
  for (const care of ["durable", "flight"]) {
    const g = Decision.rank(products, training, care, 120, {}, Core, "2027-01-29");
    assert.ok(g.unknown.length > 0, care);
    assert.ok(g.unknown[0].primary >= g.unknown.at(-1).primary, care);
  }
  // 三态区分
  const master6 = products.find(x => x.ball.model === "大师6号");
  assert.equal(Decision.priceState(master6, null, "2027-01-28").kind, "reference");
  const hist = Decision.priceState(master6, null, "2027-01-29");
  assert.equal(hist.kind, "historical");
  assert.equal(hist.offer, null);
  assert.equal(hist.historical.total, 142);
  // 录入实付后个人球费恢复（142 元/筒超 ¥120 预算进 over 组，但球费可算）
  const paid = Decision.quote({ total: 142, tubes: 1, pack: 12, date: "2027-01-29", source: "测试录入" }, "2027-01-29");
  const withPaid = Decision.rank(products, training, "easy", 120,
    { [master6.ball.id]: paid }, Core, "2027-01-29");
  const mine = [...withPaid.in, ...withPaid.over].find(x => x.ball.id === master6.ball.id);
  assert.ok(mine && mine.hourMid > 0 && mine.priceState.kind === "paid");
  assert.equal(withPaid.in.length, 0, "只有实付款按个人价判定，其余仍待核实");
  // 性价比指标无可用价时为 —，不拿历史价算
  const metrics = Decision.metrics(master6, null, { anchor: null, care: "easy" });
  assert.equal(metrics.find(m => m.label === "性价比").display, "—");
  // 界面文案：待核实不说符合预算/最省，分享与对比走同一价格状态
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  for (const token of ["价格待核实，不判定是否符合预算", "不拿历史价算球费",
    "历史参考价", "不是分享者自己的价格", "不作当前报价", "priceStateFor"])
    assert.ok(ui.includes(token) || ui.includes(token.replace("不是分享者", "这是分享者")), token);
  assert.ok(!ui.includes("参考价已过期</span>"), "过期不再以参考价徽标冒充可用价");
  // 购买建议代码块必须在 renderPurchase 内（quote/offer/tubes 作用域），不得落在 renderCompare
  const compareAt = ui.indexOf("function renderCompare()");
  const purchaseAt = ui.indexOf("function renderPurchase()");
  const adviceAt = ui.indexOf("const advice = tried");
  assert.ok(compareAt < purchaseAt && adviceAt > purchaseAt, "advice 作用域在决策卡函数内");
});

test("国标双档球速与窄屏数字防护：24°C、海拔20米出 76/77", () => {
  assert.deepEqual(Decision.speed("metric", 24, 20, "", Core, {}).options, [76, 77]);
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  // 结果大字与分享卡大字均用 vw clamp 上限，360/390/430 下随屏宽缩放不溢出
  assert.ok(css.includes(".result-value") && css.includes("clamp(2.1rem, 10.5vw, 3.6rem)"));
  assert.ok(css.includes(".sharecard .bignum") && css.includes("clamp(2.7rem, 13vw, 4.2rem)"));
  assert.ok(css.includes(".dc-speed") && css.includes("white-space: nowrap"));
  assert.ok(ui.includes('result.options.join("/")'), "双档紧凑显示 76/77");
});

test("数据来源与证据（V4.0.6）：依据页区块、逐款口碑与未覆盖明说", () => {
  const tpl = readFileSync(new URL("../src/v3/template.html", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const sandbox2 = {};
  vm.runInNewContext(readFileSync(new URL("../src/v3/reviews.js", import.meta.url), "utf8"), sandbox2);
  const sources = sandbox2.REVIEW_SOURCES;
  const models = sandbox2.MODEL_REVIEWS;
  // 来源齐全且每条有类型/可信度/日期/覆盖/真实链接
  assert.ok(sources.length >= 12);
  for (const item of sources) {
    for (const key of ["group", "kind", "conf", "date", "title", "what", "cover"])
      assert.ok(item[key], item.title + " 缺 " + key);
    assert.match(item.url, /^https:\/\//, item.title);
  }
  for (const kind of ["官方规格", "官方认证", "学术实测", "独立测评", "球友口碑", "方法论"])
    assert.ok(sources.some(x => x.kind === kind), kind);
  // 主力 15 款逐款有条目且均有口碑分；G200 装备原页 5.2 分/1068 人用过
  const heroes = sandbox.HEROES;
  assert.equal(heroes.length, 15);
  for (const hero of heroes) assert.ok(models[hero.brand + "|" + hero.model], hero.brand + hero.model);
  assert.equal(Object.values(models).filter(x => x.score !== null).length, 15);
  assert.equal(models["李宁|G200"].score, 5.2);
  assert.ok(models["李宁|G200"].sample.includes("1068"));
  assert.ok(models["李宁|G200"].url.includes("view.php?eid=9320"));
  assert.ok(models["尤尼克斯|Mavis 600"].extraUrl.includes("yonex.com/badminton/shuttlecocks/m-600"));
  assert.ok(models["胜利|新碳音 NCS PRO"].extra.includes("单人测评"));
  // 依据页两区块 + 卡片挂载 + 口碑不冒充实测
  for (const token of ["数据来源与证据", "主力 15 款口碑", 'id="reviews-sources"', 'id="reviews-models"',
    "没有覆盖国内主力 15 款的公开逐款实测数据库"])
    assert.ok(tpl.includes(token), token);
  assert.ok(ui.includes("function reviewLine") && ui.includes("function renderReviews"));
  assert.ok((ui.match(/reviewLine\(/g) || []).length >= 3, "推荐卡与决策卡均挂逐款来源");
  assert.ok(ui.includes("总分不是耐打/打感实测分"));
  assert.ok(ui.includes("yonex.com/badminton/shuttlecocks/m-600"), "Mavis 官页挂查速结果");
  assert.ok(css.includes(".review-group") && css.includes("overflow-wrap: anywhere"));
  // 不给主力款标 BWF 认证，不改排序价格
  assert.ok(sources.some(x => x.cover.includes("主力 15 款均不在当前名单")));
});

test("购买链接（V4.0.7）：15款数据完整、亚5/亚7推广链接标注、无假直达", () => {
  const sb = {};
  vm.runInNewContext(readFileSync(new URL("../src/v3/buy-links.js", import.meta.url), "utf8"), sb);
  const links = sb.BUY_LINKS;
  assert.equal(Object.keys(links).length, 15);
  for (const hero of sandbox.HEROES) {
    const link = links[hero.brand + "|" + hero.model];
    assert.ok(link, hero.brand + hero.model);
    assert.equal(link.checked, "2026-12-14");
    assert.match(link.sourceUrl, /^https:\/\//);
    if (link.directUrl) assert.match(link.directUrl, /yangkeduo|pinduoduo/);
  }
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  for (const token of ["buyLinkHtml", "不挂假链接", "排序与链接无关", "当前无佣金", "微信里拼多多链接可能被拦"])
    assert.ok(ui.includes(token), token);
  assert.equal(Object.values(links).filter(x => x.priority).length, 5);
  assert.ok(links["胜利|新碳音 NCS PRO"].specNote.includes("不是普通版"));
  assert.ok(ui.includes("去拼多多核对规格") && ui.includes("查看同款"));
  // V4.0.7 推广链接：仅亚5/亚7，规格未核对不写查看同款，披露与价格口径
  const promo = Object.entries(links).filter(([, x]) => x.promoUrl);
  assert.deepEqual(promo.map(([k]) => k).sort(), ["亚狮龙|5号", "亚狮龙|7号", "尤尼克斯|AS-05", "胜利|大师6号", "胜利|新碳音 NCS PRO"]);
  assert.equal(links["亚狮龙|5号"].goodsId, "995828310207");
  assert.equal(links["亚狮龙|7号"].goodsId, "1039367087292");
  for (const [, x] of promo) {
    assert.match(x.promoUrl, /mobile\.yangkeduo\.com\/duo_coupon_landing\.html\?goods_id=/);
    assert.ok(x.promoUrl.includes("goods_id=" + x.goodsId));
    assert.equal(x.specVerified, false);
    assert.equal(x.status, "promo-spec-unverified");
  }
  assert.ok(links["亚狮龙|7号"].specNote.includes("1筒装"));
  assert.equal(links["胜利|新碳音 NCS PRO"].goodsId, "903160641619");
  assert.ok(links["胜利|新碳音 NCS PRO"].priceNote.includes("PRO 价格待核实"));
  assert.equal(links["胜利|大师6号"].goodsId, "1027040808698", "大师6号挂非X版MS6");
  assert.equal(links["尤尼克斯|AS-05"].goodsId, "1037582442201");
  for (const token of ["成交后本站可能获佣，佣金不影响推荐排序", "PRO 价格待核实，进店选新碳音 PRO 后看价", "参考价不是售价", "球速选上面推荐的", "buyLinkHtml(current, searchTerm, speed.label)"])
    assert.ok(ui.includes(token), token);
});

test("V4.0.8 价格对齐与购买按钮显著化", () => {
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8"), css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  assert.match(ui, /promoPriceNote/);
  assert.match(ui, /不和上面参考价算差价/);
  assert.match(ui, /不能和上面参考价直接比/);
  assert.match(ui, /dc-buy-main/);
  assert.doesNotMatch(ui, /<details class="dc-buy">/);
  assert.match(css, /\.dc-buy-main \{/);
  // 购买区在为什么推荐之前（主区域直接可见，不藏折叠）
  assert.ok(ui.indexOf('class="dc-buy"') < ui.indexOf("为什么推荐它"));
});

test("V4.0.9 规格未核对不算差价", () => {
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const linksSrc = readFileSync(new URL("../src/v3/buy-links.js", import.meta.url), "utf8");
  // 五款推广链接规格均未核对
  assert.equal((linksSrc.match(/specVerified: false/g) || []).length >= 5, true);
  // 未核对分支必须在差价计算之前返回，文案明说不算差价
  const fn = ui.slice(ui.indexOf("function promoPriceNote"), ui.indexOf("function buyLinkHtml"));
  assert.ok(fn.indexOf("!link.specVerified") > -1);
  assert.ok(fn.indexOf("!link.specVerified") < fn.indexOf("const diff"));
  assert.match(fn, /还没确认这个价对应推荐球速和 12 只装，所以不和上面参考价算差价/);
  // 未核对分支内不得出现贵/便宜差价文案
  const unverified = fn.slice(fn.indexOf("!link.specVerified"), fn.indexOf("if (refTube == null)"));
  assert.doesNotMatch(unverified, /比参考价(贵|便宜)/);
  // NCS PRO 保持不显示普通版价
  assert.match(fn, /PRO 价格待核实，进店选新碳音 PRO 后看价/);
});

test("V4.0.10 推广前合规：广告披露显著且与工具内容分隔", () => {
  const ui = readFileSync(new URL("../src/v3/ui.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/v3/style.css", import.meta.url), "utf8");
  const fn = ui.slice(ui.indexOf("function buyLinkHtml"), ui.indexOf("function renderPurchase"));
  // 五款返佣按钮旁显著披露：广告徽标 + 完整文案，且在购买按钮之前出现
  assert.match(fn, /dc-ad-badge">广告<\/span> 推广链接，成交后本站可能获佣，佣金不影响推荐排序/);
  assert.ok(fn.indexOf("dc-ad-label") > -1 && fn.indexOf("dc-ad-label") < fn.indexOf("dc-buy-main"));
  // 披露只在推广链接分支出现，非推广在售链接不冒充广告
  assert.match(fn, /link\.promoUrl\s*\?\s*'<p class="dc-ad-label">/);
  // 视觉分隔：虚线分隔 + 印章红徽标，不藏小字（字号与加粗下限）
  assert.match(css, /\.dc-ad-label \{[^}]*border-top: 1px dashed/);
  assert.match(css, /\.dc-ad-label \{[^}]*font-size: \.95rem; font-weight: 700/);
  assert.match(css, /\.dc-ad-badge \{[^}]*border: 1\.5px solid var\(--red\)/);
});
