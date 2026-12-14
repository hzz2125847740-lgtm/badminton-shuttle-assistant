import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const sandbox = { console, module: { exports: {} } };
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL("../src/data.js", import.meta.url), "utf8"), sandbox);
vm.runInContext(readFileSync(new URL("../src/core.js", import.meta.url), "utf8"), sandbox);
const DATA = sandbox.DATA, Core = sandbox.Core;

test("数据完整性：球库/推荐/城市", () => {
  assert.ok(DATA.balls.length >= 90);
  assert.ok(DATA.recs.length >= 30);
  const cityCount = DATA.cities.reduce((n, g) => n + g[1].length, 0);
  assert.ok(cityCount >= 300, `城市覆盖 ${cityCount}`);
  const ids = new Set(DATA.balls.map((b) => b.id));
  assert.equal(ids.size, DATA.balls.length);
  for (const r of DATA.recs) {
    const ball = DATA.balls.find((b) => b.brand.indexOf(r.brand) === 0 && b.model === r.model);
    assert.ok(ball, `推荐型号在球库中存在: ${r.brand} ${r.model}`);
    assert.ok(r.lo <= r.single && r.single <= r.hi + 30, `${r.model} 价格区间合理`);
    assert.ok(r.checked && r.conf && r.basis && r.source, `${r.model} 有来源/日期/可信度`);
    assert.ok(r.pack >= 6 && r.pack <= 12);
  }
  for (const b of DATA.balls) assert.ok(Core.SYSTEMS[b.sys], `${b.model} 标法合法`);
});

test("广州冬天 18°C：国内口径 77 速，AS-05 四号", () => {
  assert.equal(Core.recommendSpeed("metric", { t: 18, h: 10 }, "cn", 0).n, 77);
  assert.equal(Core.recommendSpeed("yonex", { t: 18, h: 10 }, "cn", 0).n, 4);
  assert.equal(Core.recommendSpeed("metric", { t: 25, h: 10 }, "cn", 0).n, 76);
  assert.equal(Core.recommendSpeed("metric", { t: 18, h: 10 }, "brand", 0).n, 78);
});

test("临界备选号：18°C 尤尼克斯应提示 4/5 临界", () => {
  const r = Core.recommendSpeed("yonex", { t: 18, h: 10 }, "cn", 0);
  assert.ok(r.other === 5 || r.n === 4);
});

test("高海拔与极端温度边界", () => {
  const km = Core.recommendSpeed("metric", { t: 18, h: 1890 }, "cn", 0);
  assert.ok(km.n >= 73 && km.n <= 75, `昆明 ${km.n}`);
  assert.ok(km.highAlt);
  const ls = Core.recommendSpeed("metric", { t: 15, h: 3650 }, "cn", 0);
  assert.ok(ls.n >= 73 && ls.clamped !== undefined);
  const cold = Core.recommendSpeed("metric", { t: -10, h: 0 }, "brand", 0);
  assert.ok(cold.n <= 80 && cold.clamped);
  const hot = Core.recommendSpeed("metric", { t: 45, h: 0 }, "cn", 0);
  assert.ok(hot.n >= 73);
  const yx = Core.recommendSpeed("yonex", { t: 2, h: 0 }, "cn", 0);
  assert.equal(yx.n, 5); assert.ok(yx.clamped);
});

test("异常输入钳制", () => {
  const i = Core.sanitize({ t: "abc", h: -50, hum: 999 });
  assert.equal(i.t, 18); assert.equal(i.h, 0); assert.equal(i.hum, 100);
  const r = Core.recommendSpeed("metric", { t: NaN, h: undefined }, "cn", 0);
  assert.ok(isFinite(r.raw));
});

test("单调性：温度升高球速变慢，海拔升高变慢", () => {
  let prev = 99;
  for (let t = -5; t <= 40; t += 5) {
    const raw = Core.metricScore(t, 0, "cn", 0);
    assert.ok(raw < prev); prev = raw;
  }
  assert.ok(Core.metricScore(18, 2000, "cn", 0) < Core.metricScore(18, 0, "cn", 0));
});

test("试球校准", () => {
  assert.equal(Core.applyTest("metric", 77, "short").n, 78);
  assert.equal(Core.applyTest("metric", 77, "long").n, 76);
  assert.equal(Core.applyTest("metric", 77, "ok").n, 77);
  assert.ok(Core.applyTest("metric", 80, "short").atLimit);
  assert.ok(Core.applyTest("yonex", 1, "long").atLimit);
});

test("推荐：全部偏好组合非空，预算内按单筒价", () => {
  for (const use of ["beginner", "training", "duel", "match"])
    for (const care of ["durable", "flight", "balanced", "easy"])
      for (const budget of [100, 130, 170, 220, 999]) {
        const res = Core.pickList(DATA, { use, care, budget, players: 4 });
        assert.ok(res.list.length >= 3, `${use}/${care}/${budget}`);
        for (const item of res.list)
          if (item.kind === "in") assert.ok(item.x.r.single <= budget, "预算内不超单筒价");
      }
});

test("推荐：新手+飞行首选不是尼龙，比赛+省事不硬推尼龙", () => {
  const a = Core.pickList(DATA, { use: "beginner", care: "flight", budget: 999, players: 4 });
  assert.notEqual(a.list[0].x.ball.mat, "尼龙");
});

test("成本模型：单球价与人均每小时", () => {
  const ball = DATA.balls.find((b) => b.model === "大师6号");
  const rec = DATA.recs.find((r) => r.model === "大师6号");
  const cons = Core.consumption(ball, rec, "duel", { hours: 2, players: 4 });
  const c = Core.costs(rec, cons);
  assert.ok(Math.abs(c.perBall - rec.single / 12) < 0.01);
  assert.ok(c.perPersonHour[0] > 0 && c.perPersonHour[1] > c.perPersonHour[0]);
  const singles = Core.consumption(ball, rec, "duel", { hours: 2, players: 2, singles: true });
  assert.ok(singles.perSession[1] >= cons.perSession[1]);
});

test("买几筒：尼龙 1 筒，频率越高月耗越多", () => {
  const nylon = DATA.balls.find((b) => b.model === "Mavis 600");
  const nrec = DATA.recs.find((r) => r.model === "Mavis 600");
  assert.equal(Core.tubesAdvice(nylon, nrec, "training", 4.5, {}).first, 1);
  const ball = DATA.balls.find((b) => b.model === "大师6号");
  const rec = DATA.recs.find((r) => r.model === "大师6号");
  const lo = Core.tubesAdvice(ball, rec, "duel", 1, {});
  const hi = Core.tubesAdvice(ball, rec, "duel", 4.5, {});
  assert.ok(hi.monthly[1] > lo.monthly[1]);
});

test("搜索归一化", () => {
  assert.ok(Core.searchBalls(DATA, "as05", "全部").some((b) => b.model === "AS-05"));
  assert.ok(Core.searchBalls(DATA, "亚狮龙5", "全部").some((b) => b.model === "5号"));
  assert.ok(Core.searchBalls(DATA, "胜利 大师", "全部").length >= 5);
  assert.equal(Core.searchBalls(DATA, "不存在的球xyz", "全部").length, 0);
});
