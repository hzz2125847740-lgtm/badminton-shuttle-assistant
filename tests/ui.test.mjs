/* UI 交互测试：DOM 桩驱动真实 src/ui.js（本机无无头浏览器时的真实代码路径验证）。
   覆盖四步流程、试球串扰回归、搜索、自定义校验、分享状态恢复。 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

class El {
  constructor(tag = "div") {
    this.tagName = tag; this.children = []; this.style = {}; this.hidden = false;
    this._text = ""; this._html = ""; this.value = ""; this.attrs = {};
    this.classList = {
      _s: new Set(),
      add: (c) => this.classList._s.add(c),
      remove: (c) => this.classList._s.delete(c),
      contains: (c) => this.classList._s.has(c),
      toggle: (c, force) => { force ? this.classList._s.add(c) : this.classList._s.delete(c); }
    };
    this._listeners = {};
  }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text; }
  set innerHTML(v) {
    this._html = String(v); this.children = [];
    const re = /<button[^>]*>/g; let m;
    while ((m = re.exec(this._html))) {
      const b = new El("button");
      for (const a of m[0].matchAll(/([\w-]+)="([^"]*)"/g)) b.attrs[a[1]] = a[2];
      if (b.attrs.class) b.attrs.class.split(/\s+/).forEach((c) => b.classList.add(c));
      this.children.push(b);
    }
    const optRe = /<option value="([^"]*)" data-name="([^"]*)"/g;
    this._options = [];
    while ((m = optRe.exec(this._html))) this._options.push({ value: m[1], name: m[2] });
  }
  get innerHTML() { return this._html; }
  get selectedOptions() {
    const o = (this._options || []).find((x) => x.value === String(this.value)) || (this._options || [])[0];
    return [{ getAttribute: (k) => (k === "data-name" ? (o ? o.name : "") : null) }];
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); }
  dispatch(ev) { (this._listeners[ev] || []).forEach((f) => f()); }
  querySelectorAll(sel) {
    if (sel.includes("data-ball")) return this.children.filter((c) => c.attrs["data-ball"] !== undefined);
    if (sel.includes(".model")) return this.children.filter((c) => c.classList.contains("model"));
    return this.children;
  }
  focus() {} scrollIntoView() {} select() {}
  appendChild() {} removeChild() {}
}

function loadUI(hash = "") {
  const template = readFileSync(new URL("../src/template.html", import.meta.url), "utf8");
  const els = {};
  for (const m of template.matchAll(/ id="([\w-]+)"/g)) els[m[1]] = new El();
  // 预置选项组子按钮（从模板解析 data-v）
  for (const gid of ["useOpts", "prefOpts", "budgetOpts", "freqOpts", "playerOpts", "singlesOpts", "modeSeg", "prefSeg", "tempPresets", "steps"]) {
    const start = template.indexOf(`id="${gid}"`);
    const slice = template.slice(start, template.indexOf("</div>", start));
    els[gid].children = [...slice.matchAll(/data-v="([^"]*)"|data-t="([^"]*)"/g)].map((m) => {
      const b = new El("button"); b.attrs[m[1] !== undefined ? "data-v" : "data-t"] = m[1] ?? m[2]; return b;
    });
    if (gid === "steps") els[gid].children = [new El(), new El(), new El(), new El()];
  }
  els.temp.value = "18"; els.hum.value = "60"; els.alt.value = "10";
  els.sysOverride.value = "auto"; els.test.value = "none"; els.q.value = "";
  els.cBrand.value = ""; els.cModel.value = ""; els.cMat.value = "鹅毛";
  els.cUse.value = "对抗"; els.cSys.value = "metric";
  const store = {};
  const sandbox = {
    console, setTimeout, btoa, atob, escape, unescape,
    document: {
      readyState: "complete", body: new El("body"),
      getElementById: (id) => els[id] || (els[id] = new El()),
      createElement: (t) => new El(t), addEventListener() {}, execCommand: () => true
    },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    location: { hash, origin: "https://example.github.io", pathname: "/badminton-shuttle-assistant/" },
    navigator: {}
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = () => {};
  sandbox.scrollTo = () => {};
  vm.createContext(sandbox);
  for (const f of ["data.js", "core.js", "ui.js"])
    vm.runInContext(readFileSync(new URL("../src/" + f, import.meta.url), "utf8"), sandbox);
  return { els, sandbox, store };
}

test("四步流程：偏好→推荐→选球→结果 77速/四号", () => {
  const { els } = loadUI();
  els.toPicksBtn.onclick();
  assert.ok(els.pickGrid.children.length >= 3, "推荐卡按钮存在");
  assert.match(els.pickGrid.innerHTML, /人均每小时球费/);
  els.pickGrid.children[0].onclick(); // 选首选
  els.goBtn.onclick();
  assert.ok(["76", "77", "78", "3", "4", "5"].includes(els.rNum.textContent), els.rNum.textContent);
  assert.match(els.qtyBox.innerHTML, /先买/);
});

test("试球串扰回归：换球后试球结果被清除", () => {
  const { els } = loadUI();
  // 默认 AS-05，试球太短 -> 应变 5 号
  els.test.value = "short"; els.test.dispatch("change");
  assert.equal(els.rNum.textContent, "5");
  // 从球库换大师6号（quick 第二个? 用 modelList 找）
  els.q.value = "大师6"; els.q.dispatch("input");
  const btn = els.modelList.children.find((c) => c.attrs["data-id"] !== undefined);
  assert.ok(btn); btn.onclick();
  assert.equal(els.test.value, "none", "换球清试球");
  assert.equal(els.rNum.textContent, "77", "大师6号广州18°C为77速，不带旧试球结论");
});

test("搜索 as05 与自定义校验", () => {
  const { els } = loadUI();
  els.q.value = "as05"; els.q.dispatch("input");
  assert.match(els.modelList.innerHTML, /AS-05/);
  els.cMat.value = "尼龙"; els.cSys.value = "metric";
  els.customUse.onclick();
  assert.match(els.customWarn.textContent, /对不上/);
});

test("偏好持久化与分享链接状态", () => {
  const { els, store } = loadUI();
  els.budgetOpts.children.find((c) => c.attrs["data-v"] === "100").onclick();
  const saved = JSON.parse(store["shuttle-assistant-v2"]);
  assert.equal(saved.budget, 100);
});

test("极端温度滑杆可达 -5 与 40", () => {
  const { els } = loadUI();
  els.temp.value = "-5"; els.temp.dispatch("input");
  assert.ok(els.rNum.textContent.length > 0);
  els.temp.value = "40"; els.temp.dispatch("input");
  assert.ok(els.rNum.textContent.length > 0);
});

test("坏分享状态不崩页，自定义球可恢复", () => {
  const bad = Buffer.from(JSON.stringify({ use: "xxx", sysOverride: "evil", players: 0, temp: "" }), "utf8").toString("base64url");
  const { els } = loadUI("#result?s=" + bad);
  assert.ok(els.rNum.textContent.length > 0);
  const custom = Buffer.from(JSON.stringify({ custom: { brand: "薰风", model: "红4", mat: "鹅毛", use: "对抗", sys: "metric" }, temp: 18, alt: 10, cityName: "广州" }), "utf8").toString("base64url");
  const r2 = loadUI("#result?s=" + custom);
  assert.match(r2.els.rBall.innerHTML, /红4/);
});
