import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import test from "node:test";

const { chromium } = createRequire(import.meta.url)("playwright");
const origin = process.env.SHUTTLE_TEST_URL || "http://127.0.0.1:3000/";
const chromiumPath = process.env.SHUTTLE_CHROMIUM || undefined;
const abortErrors = [];

async function pageFor(browser, options, run) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on("pageerror", error => abortErrors.push(String(error)));
  try { await run(page, context); } finally { await context.close(); }
}
const hasText = async (page, selector, pattern) => assert.match(await page.locator(selector).innerText(), pattern);
const choose = async (page, selector, label) => page.locator(selector).selectOption({ label });

test("Chromium 端到端验收", async t => {
  const browser = await chromium.launch({ executablePath: chromiumPath });
  try {
    await t.test("V2 同构建产物跑完四步流程", async () => {
      await pageFor(browser, {}, async page => {
        await page.goto(new URL("archive/v2-index.html", origin).href);
        await page.locator("#toPicksBtn").click();
        await page.locator("#pickGrid button").first().click();
        await page.locator("#goBtn").click();
        await hasText(page, "#qtyBox", /先买/);
      });
    });
    await t.test("直查球速、试球清除与高海拔", async () => {
      await pageFor(browser, { viewport: { width: 390, height: 844 } }, async page => {
        await page.goto(origin);
        await hasText(page, "#speed-result", /77 速/);
        await page.locator("#temp").fill("");
        await hasText(page, "#speed-result", /请输入/);
        await page.locator("#temp").fill("22");
        await choose(page, "#speed-model", "尤尼克斯 Mavis 350");
        await hasText(page, "#speed-result", /绿盖.*蓝盖/);
        await page.locator("#calibration summary").click();
        await page.locator("#tested").selectOption("1");
        await page.locator("#landing").selectOption("short");
        await hasText(page, "#speed-result", /现场试球结果[\s\S]*红盖/);
        await choose(page, "#speed-model", "胜利 大师6号");
        assert.equal(await page.locator("#landing").inputValue(), "");
        await page.locator("#alt").fill("3000");
        await hasText(page, "#speed-result", /先确认当地规格/);
      });
    });
    await t.test("报价日期、预算、折算、实测成本、对比和刷新", async () => {
      await pageFor(browser, {}, async page => {
        await page.goto(origin);
        await page.locator("#budget").fill("100");
        await hasText(page, "#picks-result", /预算待核对/);
        await choose(page, "#purchase-model", "胜利 大师6号");
        await page.locator("#quote-panel summary").click();
        for (const [key, value] of Object.entries({ total: "144", tubes: "2", pack: "6", date: "9999-01-01",
          variant: "77 速", source: "测试用店铺", url: "https://example.test/sku" })) {
          await page.locator('#quote-form [name="' + key + '"]').fill(value);
        }
        await page.getByRole("button", { name: "保存报价" }).click();
        await hasText(page, "#quote-msg", /日期不可晚于今天/);
        await page.locator('[name="date"]').fill("2025-02-28");
        await page.getByRole("button", { name: "保存报价" }).click();
        await hasText(page, "#quote-msg", /报价已保存/);
        await hasText(page, "#purchase-result", /¥144.00[\s\S]*¥72.00[\s\S]*超预算 ¥44.00[\s\S]*约 30 天/);
        await hasText(page, "#picks-result", /报价超预算/);
        await page.locator("#purchase-result").getByRole("button", { name: "加入对比" }).click();
        await hasText(page, "#compare-result", /大师6号[\s\S]*¥12.00/);
        await page.locator("#used").fill("0");
        await hasText(page, "#cost-result", /¥0.00/);
        await page.locator("#used").fill("0.5");
        await hasText(page, "#cost-result", /¥0.75/);
        await page.reload();
        await hasText(page, "#cost-result", /¥0.75/);
        await hasText(page, "#compare-result", /大师6号/);
        for (const product of ["尤尼克斯 AS-05", "亚狮龙 3号", "超牌 红超"]) {
          await choose(page, "#purchase-model", product);
          await page.locator("#purchase-result").getByRole("button", { name: "加入对比" }).click();
        }
        assert.equal(await page.locator("#compare-result article").count(), 3);
        await hasText(page, "#compare-status", /最多比较三款/);
        assert.equal(await page.locator("#used").inputValue(), "");
        await page.locator("#compare-result").getByRole("button", { name: "移出对比" }).first().click();
        assert.equal(await page.locator("#compare-result article").count(), 2);
        await choose(page, "#purchase-model", "胜利 大师6号");
        await page.locator("#quote-panel summary").click();
        await page.locator("#remove-quote").click();
        await hasText(page, "#purchase-result", /待记录/);
        await hasText(page, "#quote-msg", /报价已删除/);
      });
    });
    await t.test("旧分享链接、畸形链接和旧本机偏好", async () => {
      const state = Buffer.from(JSON.stringify({ ballId: 6, temp: 17, alt: 10, use: "training" })).toString("base64url");
      await pageFor(browser, {}, async page => {
        await page.goto(origin + "#result?s=" + state);
        assert.equal(await page.locator("#temp").inputValue(), "17");
        await hasText(page, "#purchase-result", /AS-05/);
        await page.locator("#legacy-link").click();
        await hasText(page, "#rBall", /AS-05/);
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
          // Check the standalone document in an offline context without relying on file: access.
          await page.setContent(html);
          await hasText(page, "#speed-result", /77 速/);
          await page.locator("#search").fill("as05");
          await page.locator("#library summary").click();
          await page.locator("#library-list button").click();
          await hasText(page, "#purchase-result", /AS-05/);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + "px");
          assert.deepEqual(external, []);
        });
      }
    });
    assert.deepEqual(abortErrors, []);
  } finally { await browser.close(); }
});
