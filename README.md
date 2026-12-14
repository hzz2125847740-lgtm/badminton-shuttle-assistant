# 羽毛球选球助手 🏸

按偏好与预算推荐羽毛球种，结合国内电商直购价、城市海拔与馆内温度，
算出该买几速、买几筒、每小时球费多少。

**在线使用**：https://hzz2125847740-lgtm.github.io/badminton-shuttle-assistant/
（单文件零外部依赖，也可下载 `index.html` 离线打开，微信里打开慢时用离线版）

## 流程

1. **偏好与预算**：怎么打、最看重什么、每筒预算（按单筒直购价）、频率、分摊人数、单/双打
2. **推荐球种**：33 款带核查价格的推荐（首选/备选/加点预算），含单球价与人均每小时球费
3. **城市与温度**：62 个城市海拔（可自定义）+ 馆内温度
4. **球速与买几筒**：推荐号大字在最上面，临界给备选号，试球结果可校准

## v2（2026-12-14 全面审计后迭代）

- 零外部依赖：去掉 Tailwind/daisyUI/Google Fonts CDN，手写 CSS + 系统字体，大陆/微信打开快、可离线
- 价格结构化：单筒直购价筛预算，起价条件（多筒/券后/渠道）明示，每款含来源、核查日期、可信度
- 数据修正：AS-05 合并引流价等 5 处价格修正，删除 4 款未证实型号，推荐池 25→33 款
- 算法：临界备选号、高海拔不确定性提示、湿度文案纠正、手感偏好降权并对照标准号
- 成本模型：单球价、整场球费、人均每小时球费（区间），单/双打与分摊人数
- 修试球状态串扰；偏好 localStorage 保存；分享链接带完整状态
- 源码拆分 `src/data.js`（数据）`src/core.js`（算法，纯函数）`src/ui.js`（界面）
  `src/style.css` `src/template.html`，`node build.mjs` 拼回单文件 `index.html`
  （不用 ES module/fetch，因 file:// 下有 CORS 限制）
- 自动化测试 `node --test "tests/*.test.mjs"`（数据完整性、球速边界、推荐组合、成本、搜索）

审计与依据文档：[docs/AUDIT-v1.md](docs/AUDIT-v1.md) · [docs/DATA.md](docs/DATA.md) · [docs/ALGORITHM.md](docs/ALGORITHM.md)

## 开发

```bash
node build.mjs                 # 构建单文件 index.html
node --test "tests/*.test.mjs" # 跑测试
```

改数据只改 `src/data.js` 并同步核查日期，改算法同步更新 `docs/ALGORITHM.md` 与测试。

## 回滚到 v1

v1 首个 commit：`cf94df350c02c6b3b86511671c3e0a0d30d3b6ec`，原文件在
[`archive/v1-index.html`](archive/v1-index.html)。回滚：把该文件内容覆盖回根目录
`index.html` 后提交即可（不要 force push，保留历史）。

## 说明

- 球速为经验校准 + 官方温度表对照，海拔修正为估算，最终以到场试球为准
  （世界羽联试球：下手全力击球，落点在对方端线前 530–990 毫米合格）
- 价格为 2026-12-14 核查快照（拼多多为聚合渠道价），下单前以结算页为准
- 耐打/飞行分档为定位与口碑（主观），不是实验室测量

## License

MIT
