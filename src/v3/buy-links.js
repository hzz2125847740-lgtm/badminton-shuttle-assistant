/* 购买链接（2026-12-14 北京时间核查，记录见 docs/BUY-LINKS.md）。
   先接 5 款常用球（priority），其余不铺开；只有核对过型号/球速/装量的链接
   才写「查看同款」，需选规格的写「去拼多多核对规格」并标要选的那一项。
   主力 15 款逐款查中羽在线/识货/什么值得买聚合渠道：拼多多在售条目可见，
   但公开网页不暴露 yangkeduo goods_id 直达链接，中羽外链为站内跳转且抓取 404。
   因此 directUrl 全部为 null，不挂假链接；sourceUrl 为该型号在售条目来源页。
   将来取得多多进宝 PID 后，把 promoUrl 填为带 PID 的推广链接并改标注，
   排序与链接/佣金无关。失效处理：巡检发现失效或换 SKU 即下线该链接、
   回退搜索词，并在 docs/BUY-LINKS.md 记录日期。 */
var BUY_LINKS = {
  "亚狮龙|7号": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 RSL7号（不是 SK7/7K）、77速、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=1198&itemid=100015130922&page=2", checked: "2026-12-14" },
  "亚狮龙|5号": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 RSL5号（不是5 PLUS/GAME/SK5）、77速、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=743&itemid=JAa0jRaML&page=4", checked: "2026-12-14" },
  "尤尼克斯|AS-05": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 AS-05（不是 AS-03/AS-9）、77速、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/view_specs.php?eid=1114", checked: "2026-12-14" },
  "尤尼克斯|AS-9": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t=&name=&sid=0&eid=4901&itemid=391fbKkr4orraJk0hy&page=2", checked: "2026-12-14" },
  "胜利|大师6号": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 大师6号（不是大师6X）、77速、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=7214&itemid=x8XRAZiOjQz72jdc0", checked: "2026-12-14" },
  "亚狮龙|4号": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/list.php?brand=0&sort=0&class=8&fee&name&order=think", checked: "2026-12-14" },
  "胜利|新碳音 NCS PRO": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 NCS PRO（不是普通版 NCS、不是 Training）、12只装单筒；合并链接最低价不是 PRO 的价格", sourceUrl: "https://www.badmintoncn.com/cbo_eq/list.php?brand=0&sort=0&class=8&fee&name&order=think", checked: "2026-12-14" },
  "李宁|G200": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/view.php?eid=9320", checked: "2026-12-14" },
  "亚狮龙|66号": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/list.php?brand=0&sort=0&class=8&fee&name&order=think", checked: "2026-12-14" },
  "亚狮龙|3号": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=2238&itemid=JQbRd38ggj", checked: "2026-12-14" },
  "超牌|红超": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/view_where.php?eid=2441&t=volume&platform=", checked: "2026-12-14" },
  "胜利|金黄3号 GD3": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=7394&itemid=mYnbWQUOxqRxk3TY&page=2", checked: "2026-12-14" },
  "翎美|F9": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=9336&itemid=3wpkM7i0Y9bwv99SqB&page=3", checked: "2026-12-14" },
  "威肯|黑威肯": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=7064&itemid=10087355629045&page=2", checked: "2026-12-14" },
  "尤尼克斯|Mavis 600": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=7301&itemid=46670861895&page=3", checked: "2026-12-14" }
};
