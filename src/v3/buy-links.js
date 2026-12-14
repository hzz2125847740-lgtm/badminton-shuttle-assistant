/* 购买链接（2026-12-14 北京时间核查，记录见 docs/BUY-LINKS.md）。
   先接 5 款常用球（priority），其余不铺开；只有核对过型号/球速/装量的链接
   才写「查看同款」，需选规格的写「去拼多多核对规格」并标要选的那一项。
   主力 15 款逐款查中羽在线/识货/什么值得买聚合渠道：拼多多在售条目可见，
   但公开网页不暴露 yangkeduo goods_id 直达链接，中羽外链为站内跳转且抓取 404。
   亚狮龙5号、7号、NCS PRO 已由用户提供多多进宝推广链接（球速规格页未核对，
   故按钮写「去拼多多核对规格」）；其余款 directUrl/promoUrl 仍为 null，
   不挂假链接，sourceUrl 为该型号在售条目来源页。推广链接标注披露，
   排序与链接/佣金无关。失效处理：巡检发现失效或换 SKU 即下线该链接、
   回退搜索词，并在 docs/BUY-LINKS.md 记录日期。 */
var BUY_LINKS = {
  "亚狮龙|7号": { directUrl: null, promoUrl: "https://mobile.yangkeduo.com/duo_coupon_landing.html?goods_id=1039367087292&pid=45071258_319851711&goods_sign=E9D2U5VV2ihtd9dBzfLBDnzAO9t5PEIr_JTVRgxYDl&cpsSign=CC_261214_45071258_319851711_73ae593b4214cddce04b6f895542ddc5&_x_ddjb_act=%7B%22st%22%3A%221%22%7D&duoduo_type=2", status: "promo-spec-unverified", priority: true, specVerified: false, goodsId: "1039367087292", promoPrice: 106, merchantRefPrice: 392, priceNote: "1筒装抢购价", specNote: "选 RSL7号（不是 SK7/7K）、选 1筒装（别选2筒/3筒装）", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=1198&itemid=OD34ywSZ0Vqmje6C2&page=2", checked: "2026-12-14" },
  "亚狮龙|5号": { directUrl: null, promoUrl: "https://mobile.yangkeduo.com/duo_coupon_landing.html?goods_id=995828310207&pid=45071258_319851711&goods_sign=E9L2RbGw3ittd9dBzfLBDqWyI15v6Wdw_JYq2wL7AO&cpsSign=CC_261214_45071258_319851711_52e8a5749b3f62052e3a7c28a4213408&_x_ddjb_act=%7B%22st%22%3A%221%22%7D&duoduo_type=2", status: "promo-spec-unverified", priority: true, specVerified: false, goodsId: "995828310207", promoPrice: 126.99, merchantRefPrice: 721, priceNote: "1筒装抢购价", commissionRate: "3.3%", commissionEstimate: 4.19, specNote: "选 RSL5号（不是5 PLUS/GAME/SK5）、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=743&itemid=JhXAXzsyX", checked: "2026-12-14" },
  "尤尼克斯|AS-05": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 AS-05（不是 AS-03/AS-9）、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=1114&itemid=JXmMewrYG&page=3", checked: "2026-12-14" },
  "尤尼克斯|AS-9": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=4901&itemid=kzBxN0u8jq3XbDRC50&page=1", checked: "2026-12-14" },
  "胜利|大师6号": { directUrl: null, promoUrl: null, status: "no-verified-direct", priority: true, specNote: "选 大师6号（不是大师6X）、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=7214&itemid=J1PbwZKU5", checked: "2026-12-14" },
  "亚狮龙|4号": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=1116&itemid=JjbANiTrO&page=2", checked: "2026-12-14" },
  "胜利|新碳音 NCS PRO": { directUrl: null, promoUrl: "https://mobile.yangkeduo.com/duo_coupon_landing.html?goods_id=903160641619&pid=45071258_319851711&goods_sign=E972cCLfRsdtd9dBzfLBDmPJkgqqAtRA_JQkGv6SgoX&cpsSign=CC_261214_45071258_319851711_fdff9e90410f7c6fe51f700293554405&_x_ddjb_act=%7B%22st%22%3A%221%22%7D&duoduo_type=2", status: "promo-spec-unverified", priority: true, specVerified: false, goodsId: "903160641619", promoPrice: 92, priceNote: "页面抢购价 ¥92 大概率是普通版 NCS 的价格，不是 PRO 价格；选新碳音PRO 后价格以页面为准", specNote: "选新碳音PRO（不是普通版 NCS、不是 Training）、12只装单筒", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=22467&itemid=3DFasx8kO5jz9fWBQ0&page=1", checked: "2026-12-14" },
  "李宁|G200": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=9320&itemid=JQsnmLcml4", checked: "2026-12-14" },
  "亚狮龙|66号": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=8751&itemid=3XCy3b5rR06dBtLhBv", checked: "2026-12-14" },
  "亚狮龙|3号": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?eid=2238&itemid=3JKSToFzOMXhUOEbFD", checked: "2026-12-14" },
  "超牌|红超": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/view_where.php?eid=2441&t=volume&platform=", checked: "2026-12-14" },
  "胜利|金黄3号 GD3": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=7394&itemid=mYnbWQUOxqRxk3TY&page=2", checked: "2026-12-14" },
  "翎美|F9": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=9336&itemid=3wpkM7i0Y9bwv99SqB&page=3", checked: "2026-12-14" },
  "威肯|黑威肯": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=7064&itemid=10087355629045&page=2", checked: "2026-12-14" },
  "尤尼克斯|Mavis 600": { directUrl: null, promoUrl: null, status: "no-verified-direct", sourceUrl: "https://www.badmintoncn.com/cbo_eq/tao.php?t&name&sid=0&eid=7301&itemid=46670861895&page=3", checked: "2026-12-14" }
};
