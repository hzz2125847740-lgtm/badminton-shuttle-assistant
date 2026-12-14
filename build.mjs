/* 构建：把 src/ 下的样式、数据、算法、界面拼回单文件 index.html。
   单文件零外部依赖：GitHub Pages、微信内置浏览器、本地 file:// 均可直接打开
   （ES module / fetch 在 file:// 下有 CORS 限制，故不用）。 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");
let html = read("src/template.html");
html = html.replace("/*__CSS__*/", () => read("src/style.css"));
html = html.replace("/*__DATA__*/", () => read("src/data.js"));
html = html.replace("/*__CORE__*/", () => read("src/core.js"));
html = html.replace("/*__UI__*/", () => read("src/ui.js"));
if (/__(CSS|DATA|CORE|UI)__/.test(html)) throw new Error("有占位符未替换");
if (/<(script|link|img)[^>]+(src|href)="https?:\/\//.test(html)) throw new Error("不允许引入外部资源依赖");
/* archive/ 只读：归档是历史版本快照，构建不得重写，否则回滚依据失效。 */
if (!read("archive/v2-index.html").includes("羽毛球")) throw new Error("archive/v2-index.html 缺失或损坏");

const parts = { CSS: "v3/style.css", DATA: "data.js", CORE: "core.js", HEROES: "v3/heroes.js", REVIEWS: "v3/reviews.js", BUYLINKS: "v3/buy-links.js", MODEL: "v3/model.js", UI: "v3/ui.js" };
html = read("src/v3/template.html").replace(/\/\*__(CSS|DATA|CORE|HEROES|REVIEWS|BUYLINKS|MODEL|UI)__\*\//g, (_, key) => read("src/" + parts[key]));
if (/__(CSS|DATA|CORE|HEROES|REVIEWS|BUYLINKS|MODEL|UI)__/.test(html)) throw new Error("V3 有占位符未替换");
if (/<(script|link|img)[^>]+(src|href)="https?:\/\//.test(html)) throw new Error("主产物不允许引入外部资源依赖");
writeFileSync(join(root, "index.html"), html);
console.log("index.html", Buffer.byteLength(html), "bytes");
