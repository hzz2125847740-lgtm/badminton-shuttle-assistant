import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import Core from "../src/core.js";
import Decision from "../src/v3/model.js";

const sandbox = {};
vm.runInNewContext(readFileSync(new URL("../src/data.js", import.meta.url), "utf8"), sandbox);
const products = Decision.catalogue(sandbox.DATA);
const play = Decision.scenario("duel", 2, 4, 3, false, Core);
const offer = { total: 144, pack: 6, tubes: 2, date: "2025-02-28", variant: "蓝盖", source: "测试店", url: "https://example.test/sku" };

test("33 条历史价格记录均连接到唯一商品，保留 97 个既有型号", () => {
  const priced = products.filter(p => p.rec);
  assert.equal(products.length, 97);
  assert.equal(priced.length, 33);
  assert.equal(new Set(priced.map(p => p.rec)).size, 33);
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
    { url: "javascript:alert(1)" }, { url: "https://user:pw@example.test" }, { variant: " " }
  ]) assert.equal(Decision.quote({ ...offer, ...invalid }), null);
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

test("按结算总额分组，历史价不冒充可用报价", () => {
  const product = products.find(({ ball }) => ball.model === "大师6号");
  const id = product.ball.id;
  const noQuote = Decision.rank([product], play, "durable", 1000, {}, Core);
  assert.equal(noQuote.unknown.length, 1);
  const withQuote = Decision.rank([product], play, "durable", 100, { [id]: offer }, Core);
  assert.equal(withQuote.over.length, 1);
  assert.equal(withQuote.in.length, 0);
  assert.equal(Decision.rank([product], play, "durable", 144, { [id]: offer }, Core).in.length, 1);
  assert.equal(withQuote.over[0].parts.reduce((a, b) => a + b), withQuote.over[0].score);
});

test("实测球费支持多筒、六只装、半只平均值和零消耗", () => {
  assert.deepEqual(Decision.cost(offer, [0.5, 2], play), {
    perBall: 12, session: [6, 24], hourly: [0.75, 3], monthlyTubes: [13 / 12, 13 / 3]
  });
  assert.deepEqual(Decision.cost(offer, [0, 0], play).hourly, [0, 0]);
  assert.equal(Decision.cost(offer, [4, 1], play), null);
  assert.equal(Decision.cost(null, [2, 3], play), null);
  assert.equal(Decision.estimate({ mat: "尼龙" }, { dur: 5 }, play, Core), null);
});

test("V2 分享状态的 UTF-8 解码与畸形输入", () => {
  const state = { ballId: 6, temp: 17, custom: { brand: "自定义" } };
  const hash = "#result?s=" + Buffer.from(JSON.stringify(state)).toString("base64url");
  assert.deepEqual(Decision.readLegacy(hash), state);
  assert.equal(Decision.readLegacy("#result?s=__"), null);
  assert.equal(Decision.readLegacy("#result?s=" + "A".repeat(8193)), null);
});

test("历史参考只使用有单筒依据的记录，价格与实付结构隔离", () => {
  const training = products.find(p => p.ball.model === "大师7号");
  const reference = Decision.reference(training);
  assert.equal(reference.total, 101);
  assert.equal(reference.tubes, 1);
  assert.equal(reference.pack, 12);
  assert.match(reference.basis, /直购101/);
  assert.equal(Decision.quote(reference), null);
  assert.equal(Decision.reference(products.find(p => p.ball.model === "G100S")), null);
  assert.equal(Decision.reference(products.find(p => p.ball.model === "Mavis 350")), null);
});
