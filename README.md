# 羽毛球选球助手

独立、专业、可信、简洁的羽毛球消费决策工具：选对球速、买对型号、算清真实使用成本。
当前公开站点运行 V3.10（决策卡理想版式，无图时纯文字排版不放占位图形；四项经验评分：均衡 / 耐打 / 打感 / 性价比；预算滑杆；城市搜索 378 个城市）。[在线使用](https://hzz2125847740-lgtm.github.io/badminton-shuttle-assistant/)

## 使用

- 首页一个主入口「下一筒买什么」：偏好（场景 / 最看重 / 每筒预算）→ 推荐 3 款 → 场馆 → 购买建议结论卡，可复制文本或链接分享到微信群。
- 已知型号可走「快速查球速」：按城市海拔、馆温、标法给出试球起点，支持现场试球校准、国内/品牌口径、手感与湿度提示。
- 价格：参考价为 2026-12-14 核查的单筒常见价（拼多多为主，聚合渠道），类型/渠道/依据/可信度随卡展示，超 45 天自动标过期；可录入整笔实付修正，只填总额和筒数。
- 预算按每筒口径判断；球费区分实测耗球与经验估算，给整场与人均每小时区间。
- 主力款 15 款按电商销量信号选定，证据见 [docs/HEROES.md](docs/HEROES.md)。推荐独立于广告与佣金。
- 偏好、报价、对比保存在浏览器本机。零外部依赖单文件，微信内置浏览器与离线打开均可。

## 构建与验证

需要 Node.js 22 或更新版本，无需安装依赖。

```bash
node build.mjs
node --test --test-isolation=none tests/*.test.mjs
python3 -m http.server 3000
```

- 根目录 `index.html` 是单文件构建产物；`archive/` 为 v1/v2 历史快照，构建不重写归档。
- 浏览器验收使用 Playwright，见 `tests/browser.mjs` 与 [运维说明](docs/V3-OPERATIONS.md)。

## 文档

- [V3.4 发布说明（预算滑杆）](docs/V3.4.md)
- [V3.3 发布说明（城市搜索）](docs/V3.3.md)
- [城市与海拔数据来源](docs/CITIES.md)
- [V3.2 发布说明与修复清单](docs/V3.2.md)
- [主力款名单与销量证据](docs/HEROES.md)
- [V3.1 设计记录](docs/V3.1.md) · [V3 审查](docs/V3-REVIEW.md) · [V3 证据](docs/V3-EVIDENCE.md) · [V3 测试](docs/V3-TESTS.md)
- 历史资料：[数据](docs/DATA.md) · [算法](docs/ALGORITHM.md) · [V1 审计](docs/AUDIT-v1.md)

许可证为 MIT。
