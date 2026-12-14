import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import test from "node:test";

const { chromium } = createRequire(import.meta.url)("playwright");
const origin = process.env.SHUTTLE_TEST_URL || "http://127.0.0.1:3000/";
const chromiumPath = process.env.SHUTTLE_CHROMIUM || undefined;
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const abortErrors = [];

async function pageFor(browser, options, run) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on("pageerror", error => abortErrors.push(String(error)));
  try { await run(page, context); } finally { await context.close(); }
}
const hasText = async (page, selector, pattern) => assert.match(await page.locator(selector).innerText(), pattern);
const choose = async (page, selector, label) => page.locator(selector).selectOption({ label });
async function route(page, id) {
  await page.locator("main > section#" + id).waitFor();
  assert.deepEqual(await page.locator("main > section:visible").evaluateAll(nodes => nodes.map(node => node.id)), [id]);
}

test("Chromium 端到端验收", async t => {
  const browser = await chromium.launch({ executablePath: chromiumPath });
  try {
    await t.test("V2.1 归档在手机视口走完四步", async () => {
      await pageFor(browser, mobile, async page => {
        await page.goto(new URL("archive/v2-index.html", origin).href);
        await page.locator("#toPicksBtn").tap();
        await page.locator("#pickGrid button").first().tap();
        await page.locator("#goBtn").tap();
        await hasText(page, "#qtyBox", /先买/);
      });
    });
    await t.test("极简首页、单屏分步与返回保留偏好", async () => {
      await pageFor(browser, mobile, async page => {
        await page.goto(origin);
        await route(page, "home");
        assert.equal(await page.locator(".home-cta").count(), 1);
        assert.equal(await page.locator("#home .speedcard, #home a[href=\"#speed\"]").count(), 0);
        await page.getByRole("link", { name: /下一筒买什么/ }).tap();
        await route(page, "preferences");
        await page.getByRole("button", { name: "耐打", exact: true }).tap();
        await page.getByRole("button", { name: "看推荐" }).tap();
        await route(page, "picks");
        await hasText(page, "#picks-result", /首选[\s\S]*参考价/);
        await page.getByRole("button", { name: "选这款" }).first().tap();
        await route(page, "place");
        await page.getByRole("button", { name: "18°C" }).tap();
        await page.getByRole("button", { name: "看球速与购买建议" }).tap();
        await route(page, "purchase");
        await hasText(page, "#purchase-result", /参考价/);
        await page.goBack();
        await route(page, "place");
        await page.locator("#back").tap();
        await route(page, "picks");
        await page.locator("#back").tap();
        await route(page, "preferences");
        assert.equal(await page.getByRole("button", { name: "耐打", exact: true }).getAttribute("aria-pressed"), "true");
      });
    });
    await t.test("直查球速、品牌温区、输入校验、试球清除与高海拔", async () => {
      await pageFor(browser, mobile, async page => {
        await page.goto(origin + "#speed");
        await route(page, "speed");
        await hasText(page, "#speed-result", /77 速/);
        await page.locator("#temp").fill("");
        await hasText(page, "#speed-result", /请输入/);
        await page.locator("#temp").fill("22");
        await page.locator("#speed-advanced > summary").tap();
        await choose(page, "#speed-model", "尤尼克斯 Mavis 350");
        await hasText(page, "#speed-result", /绿盖.*蓝盖/);
        await page.locator("#calibration summary").tap();
        await page.locator("#tested").selectOption("1");
        await page.locator("#landing").selectOption("short");
        await hasText(page, "#speed-result", /现场试球结果[\s\S]*红盖/);
        await choose(page, "#speed-model", "胜利 大师6号");
        assert.equal(await page.locator("#landing").inputValue(), "");
        await page.locator("#alt").fill("3000");
        await hasText(page, "#speed-result", /先确认当地规格/);
      });
    });
    await t.test("实付报价覆盖参考，按每筒折算判预算；比较上限和持久化", async () => {
      await pageFor(browser, mobile, async page => {
        await page.goto(origin + "#preferences");
        await page.locator("#budget").fill("100");
        await page.getByRole("button", { name: "看推荐" }).tap();
        await page.locator("#library > summary").tap();
        await page.locator("#search").fill("大师6号");
        await page.locator("#library-list button").tap();
        await page.locator("#show-decision").tap();
        await page.locator("#quote-panel summary").tap();
        for (const [key, value] of Object.entries({ total: "144", tubes: "2", pack: "6", date: "9999-01-01",
          variant: "77 速", source: "测试用店铺", url: "https://example.test/sku" })) {
          await page.locator('#quote-form [name="' + key + '"]').fill(value);
        }
        await page.getByRole("button", { name: "按这个价算" }).tap();
        await hasText(page, "#quote-msg", /日期不可晚于今天/);
        await page.locator('[name="date"]').fill("2025-02-28");
        await page.getByRole("button", { name: "按这个价算" }).tap();
        await hasText(page, "#quote-msg", /已按你的价格算/);
        await page.getByText("查看推荐依据及价格来源", { exact: true }).tap();
        await hasText(page, "#purchase-result", /¥144.00[\s\S]*在每筒预算内/);
        await page.locator("#purchase-result").getByRole("button", { name: "加入对比" }).tap();
        await page.getByRole("link", { name: "看对比" }).tap();
        await route(page, "compare");
        await hasText(page, "#compare-result", /大师6号[\s\S]*¥72\.00/);
        await page.reload();
        await hasText(page, "#compare-result", /大师6号/);
        for (const product of ["AS-05", "亚狮龙3号", "红超"]) {
          await page.goto(origin + "#picks");
          await route(page, "picks");
          if (!(await page.locator("#search").isVisible())) await page.locator("#library > summary").tap();
          await page.locator("#search").fill(product);
          await page.locator("#library-list button").first().tap();
          await page.locator("#show-decision").tap();
          await page.locator("#purchase-result").getByRole("button", { name: "加入对比" }).tap();
        }
        await hasText(page, "#purchase-result", /已满三款/);
        await page.getByRole("link", { name: "看对比" }).tap();
        assert.equal(await page.locator("#compare-result .compare-card").count(), 3);
        await page.locator("#compare-result").getByRole("button", { name: "移出对比" }).first().tap();
        assert.equal(await page.locator("#compare-result .compare-card").count(), 2);
      });
    });
    await t.test("球费设置并入购买建议，实测耗球支持 0 与小数", async () => {
      await pageFor(browser, mobile, async page => {
        await page.goto(origin + "#preferences");
        await page.getByRole("button", { name: "看推荐" }).tap();
        await page.getByRole("button", { name: "选这款" }).first().tap();
        await page.locator("#show-decision").tap();
        await route(page, "purchase");
        await page.locator("#cost-panel summary").tap();
        await page.locator("#used").fill("0");
        await hasText(page, "#purchase-result", /整场约 ¥0/);
        await page.locator("#used").fill("0.5");
        await hasText(page, "#purchase-result", /按实测耗球|实测/);
        await page.reload();
        await route(page, "purchase");
        assert.equal(await page.locator("#used").inputValue(), "0.5");
      });
    });
    await t.test("旧分享链接、畸形链接和旧本机偏好", async () => {
      const state = Buffer.from(JSON.stringify({ ballId: 6, temp: 17, alt: 10, use: "training" })).toString("base64url");
      await pageFor(browser, {}, async page => {
        await page.goto(origin + "#result?s=" + state);
        await route(page, "purchase");
        assert.equal(await page.locator("#temp").inputValue(), "17");
        await hasText(page, "#purchase-result", /AS-05/);
        assert.match(await page.locator("#legacy-link").getAttribute("href"), /v2-index\.html#result/);
      });
      await pageFor(browser, {}, async page => {
        await page.addInitScript(() => localStorage.setItem("shuttle-assistant-v2", '{"use":"training","temp":16}'));
        await page.goto(origin + "#result?s=__");
        assert.equal(await page.locator("#temp").inputValue(), "16");
        assert.equal(await page.locator("#use").inputValue(), "training");
      });
    });
    await t.test("四档视口无横向溢出，零网络加载单文件内容", async () => {
      const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
      for (const width of [320, 390, 768, 1440]) {
        await pageFor(browser, { viewport: { width, height: 900 }, offline: true }, async page => {
          const external = [];
          page.on("request", req => { if (/^https?:/.test(req.url())) external.push(req.url()); });
          await page.setContent(html);
          await page.locator("#menu summary").click();
          await page.getByRole("link", { name: /快速查球速/ }).click();
          await route(page, "speed");
          await hasText(page, "#speed-result", /77 速/);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + "px");
          assert.deepEqual(external, []);
        });
      }
    });
    assert.deepEqual(abortErrors, []);
  } finally { await browser.close(); }
});
