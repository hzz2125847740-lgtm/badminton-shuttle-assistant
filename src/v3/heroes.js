/* 主力款名单（15 款）：按电商平台销量信号定，2026-12-14 核查，证据全文见 docs/HEROES.md。
   signal 为可核实的相对信号（中羽榜单用过人数/聚合月销/评价量级），口径不统一，不编造销量。
   拼多多无法直读，信号来自中羽在线聚合与识货监控。 */
var HEROES = [
 { brand: "亚狮龙", model: "7号", signal: "中羽榜单 6102 人用过；京东自营 20万+条评论（索引）", channel: "中羽在线/京东", checked: "2026-12-14", conf: "高" },
 { brand: "亚狮龙", model: "5号", signal: "中羽榜单 3338 人用过；拼多多单链接累计销量 27.6万+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中高" },
 { brand: "尤尼克斯", model: "AS-05", signal: "中羽榜单 7096 人用过居榜首；京东排行榜前列", channel: "中羽在线/京东", checked: "2026-12-14", conf: "高" },
 { brand: "尤尼克斯", model: "AS-9", signal: "中羽榜单 4254 人用过；京东自营月销 2000+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中高" },
 { brand: "胜利", model: "大师6号", signal: "中羽榜单 2329 人用过；识货监控 66 家店铺在售", channel: "中羽在线/识货", checked: "2026-12-14", conf: "中高" },
 { brand: "亚狮龙", model: "4号", signal: "中羽榜单 2700 人用过；京东 10万条评论信号（索引）", channel: "中羽在线/京东", checked: "2026-12-14", conf: "中高" },
 { brand: "胜利", model: "新碳音 NCS PRO", signal: "中羽榜单 1517 人用过；天猫旗舰年销 7000+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中" },
 { brand: "李宁", model: "G200", signal: "京东 2万条评价、月销约 1000（聚合）；拼多多多链接销量过万", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中" },
 { brand: "亚狮龙", model: "66号", signal: "中羽榜单 1676 人用过；拼多多明确链接销量 3000+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中高" },
 { brand: "亚狮龙", model: "3号", signal: "中羽榜单 1864 人用过；京东专营月销 4000+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中高" },
 { brand: "超牌", model: "红超", signal: "中羽榜单 2335 人用过、1617 人想要；京东月销数百（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中高" },
 { brand: "胜利", model: "金黄3号 GD3", signal: "中羽榜单 2205 人用过；拼多多明确链接销量 2000-4000（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中" },
 { brand: "翎美", model: "F9", signal: "京东 1万+条评论（索引）；天猫旗舰年销 8000+（聚合）", channel: "京东/中羽在线聚合", checked: "2026-12-14", conf: "中" },
 { brand: "威肯", model: "黑威肯", signal: "中羽榜单 1124 人用过；淘宝年销 1万+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中" },
 { brand: "尤尼克斯", model: "Mavis 600", signal: "中羽榜单 1478 人用过；拼多多明确款销量 2000+（聚合）", channel: "中羽在线聚合", checked: "2026-12-14", conf: "中" }
];
