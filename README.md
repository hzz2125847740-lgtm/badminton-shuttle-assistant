# 羽毛球选球助手 V3.1 候选版

用球馆条件查球速，按打法筛选球款，对比实付价格和每场球费。当前公开站点运行 V3。V3.1 在本地候选分支等待审阅。 [稳定站点](https://hzz2125847740-lgtm.github.io/badminton-shuttle-assistant/)

## 使用

- 打开构建好的 `index.html`，或在静态服务器上访问项目根目录。
- 查球速只需选择球筒标法、填写馆内温度和海拔。选定型号后可使用对应规则，并记录现场试球。
- 选球按偏好 → 推荐 → 场馆 → 购买建议进行。历史参考价可用于预算初筛，未核实的型号会标记。可在购买建议中录入实际报价。记录含运费、扣除优惠后的订单总额、筒数、每筒只数、球速规格、核对日期和店铺。商品链接可选。
- 加入最多三款对比。预算按实际下单总额判断，多筒均价仅用于折算。
- 算球费可独立输入每筒价格、装量和平均耗球，选球款时可用历史参考价和经验区间。预算设置、对比、计算输入和报价保存在浏览器本机。

## 构建与验证

需要 Node.js 22 或更新版本。构建和单元测试无需安装依赖。

```bash
node build.mjs
node --test --test-isolation=none tests/*.test.mjs
python3 -m http.server 3000
```

- 根目录 `index.html` 是 V3.1 单文件构建产物。
- `archive/v2-index.html` 由旧源码构建，`archive/v1-index.html` 是 V1 历史版本。
- 浏览器验收使用 Playwright，安装与复现命令见运维说明。 [部署、维护、回滚](docs/V3-OPERATIONS.md)

## 文档

- [V3.1 设计、价格口径与验收](docs/V3.1.md)

- [项目接管、独立审查、设计与架构、V2/V3 对比](docs/V3-REVIEW.md)
- [V3 数据证据和算法](docs/V3-EVIDENCE.md)
- [验证结果与剩余问题](docs/V3-TESTS.md)
- 历史资料见 [V2 数据](docs/DATA.md)、[V2 算法](docs/ALGORITHM.md)、[V1 审计](docs/AUDIT-v1.md)。

许可证为 MIT。
