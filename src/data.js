/* 羽毛球选球助手 v2 数据层
   球库/推荐/城市数据与界面、算法分离。价格核查 2026-12-14（北京时间），
   来源与可信度见 docs/DATA.md；耐打/飞行/省事为定位与口碑分档(1-5,主观),
   不是实验室测量。single=单筒直购常见价,预算筛选口径;lo=直购起价(可能需多筒/领券)。 */
var DATA = {
 "balls": [
  {
   "id": 0,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-50",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "yonex",
   "note": "顶级比赛球"
  },
  {
   "id": 1,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-40",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "yonex",
   "note": ""
  },
  {
   "id": 2,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-30",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "yonex",
   "note": "俱乐部比赛常用"
  },
  {
   "id": 3,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-20",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "yonex",
   "note": ""
  },
  {
   "id": 4,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-10",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "yonex",
   "note": ""
  },
  {
   "id": 5,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-9",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "yonex",
   "note": "主打耐打"
  },
  {
   "id": 6,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-05",
   "mat": "鸭毛",
   "use": "对抗",
   "sys": "yonex",
   "note": "鸭毛里的手感天花板，冬天偏脆"
  },
  {
   "id": 7,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-03",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "yonex",
   "note": ""
  },
  {
   "id": 8,
   "brand": "尤尼克斯 YONEX",
   "model": "AS-02",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "yonex",
   "note": ""
  },
  {
   "id": 9,
   "brand": "尤尼克斯 YONEX",
   "model": "Mavis 2000",
   "mat": "尼龙",
   "use": "训练",
   "sys": "nylon",
   "note": "尼龙球里的高端"
  },
  {
   "id": 10,
   "brand": "尤尼克斯 YONEX",
   "model": "Mavis 600",
   "mat": "尼龙",
   "use": "训练",
   "sys": "nylon",
   "note": ""
  },
  {
   "id": 11,
   "brand": "尤尼克斯 YONEX",
   "model": "Mavis 350",
   "mat": "尼龙",
   "use": "入门",
   "sys": "nylon",
   "note": "学校和新手局最常见"
  },
  {
   "id": 12,
   "brand": "尤尼克斯 YONEX",
   "model": "Mavis 300",
   "mat": "尼龙",
   "use": "入门",
   "sys": "nylon",
   "note": ""
  },
  {
   "id": 13,
   "brand": "尤尼克斯 YONEX",
   "model": "Mavis 250",
   "mat": "尼龙",
   "use": "入门",
   "sys": "nylon",
   "note": ""
  },
  {
   "id": 14,
   "brand": "胜利 VICTOR",
   "model": "大师 Ace",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 15,
   "brand": "胜利 VICTOR",
   "model": "大师1号",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 16,
   "brand": "胜利 VICTOR",
   "model": "大师3号",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 17,
   "brand": "胜利 VICTOR",
   "model": "大师5号",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 18,
   "brand": "胜利 VICTOR",
   "model": "大师6号",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": "飞行稳又耐打，口粮球常客"
  },
  {
   "id": 19,
   "brand": "胜利 VICTOR",
   "model": "大师7号",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 20,
   "brand": "胜利 VICTOR",
   "model": "比赛1号 CP1",
   "mat": "鸭毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 21,
   "brand": "胜利 VICTOR",
   "model": "比赛3号 CP3",
   "mat": "鸭毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 22,
   "brand": "胜利 VICTOR",
   "model": "比赛5号 CP5",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 23,
   "brand": "胜利 VICTOR",
   "model": "比赛7号",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 24,
   "brand": "胜利 VICTOR",
   "model": "金黄1号 GD1",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 25,
   "brand": "胜利 VICTOR",
   "model": "金黄3号 GD3",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 26,
   "brand": "胜利 VICTOR",
   "model": "金黄5号 GD5",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 27,
   "brand": "胜利 VICTOR",
   "model": "云雀4号",
   "mat": "羽毛",
   "use": "入门",
   "sys": "metric",
   "note": "材质未查到明确说法"
  },
  {
   "id": 28,
   "brand": "胜利 VICTOR",
   "model": "新碳音 NCS PRO",
   "mat": "人造",
   "use": "对抗",
   "sys": "metric",
   "note": "碳纤维毛杆，不用熏球"
  },
  {
   "id": 29,
   "brand": "胜利 VICTOR",
   "model": "新碳音 NCS MAX",
   "mat": "人造",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 30,
   "brand": "胜利 VICTOR",
   "model": "新碳音 NCS Training",
   "mat": "人造",
   "use": "多球耐打",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 31,
   "brand": "胜利 VICTOR",
   "model": "NS3000",
   "mat": "尼龙",
   "use": "训练",
   "sys": "smf",
   "note": ""
  },
  {
   "id": 32,
   "brand": "亚狮龙 RSL",
   "model": "Ultimate",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": "鹅毛高端"
  },
  {
   "id": 33,
   "brand": "亚狮龙 RSL",
   "model": "Supreme",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 34,
   "brand": "亚狮龙 RSL",
   "model": "Classic",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 35,
   "brand": "亚狮龙 RSL",
   "model": "D5",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 36,
   "brand": "亚狮龙 RSL",
   "model": "A9",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 37,
   "brand": "亚狮龙 RSL",
   "model": "A5",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 38,
   "brand": "亚狮龙 RSL",
   "model": "1号",
   "mat": "鸭毛",
   "use": "比赛",
   "sys": "metric",
   "note": "数字越小档次越高"
  },
  {
   "id": 39,
   "brand": "亚狮龙 RSL",
   "model": "2号",
   "mat": "鸭毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 40,
   "brand": "亚狮龙 RSL",
   "model": "3号",
   "mat": "鸭毛",
   "use": "对抗",
   "sys": "metric",
   "note": "比赛级鸭毛，炸毛后减速明显"
  },
  {
   "id": 41,
   "brand": "亚狮龙 RSL",
   "model": "4号",
   "mat": "鸭毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 42,
   "brand": "亚狮龙 RSL",
   "model": "5号",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": "国民口粮球，冬天偏脆"
  },
  {
   "id": 43,
   "brand": "亚狮龙 RSL",
   "model": "6号",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 44,
   "brand": "亚狮龙 RSL",
   "model": "7号",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": "亚狮龙鸭毛里的耐打款"
  },
  {
   "id": 45,
   "brand": "亚狮龙 RSL",
   "model": "8号",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 46,
   "brand": "亚狮龙 RSL",
   "model": "10号",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 47,
   "brand": "亚狮龙 RSL",
   "model": "66号",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": "66号不是6号，中端耐打款"
  },
  {
   "id": 48,
   "brand": "李宁 LI-NING",
   "model": "G900",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 49,
   "brand": "李宁 LI-NING",
   "model": "G800",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": "原 A+300"
  },
  {
   "id": 50,
   "brand": "李宁 LI-NING",
   "model": "G700",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 51,
   "brand": "李宁 LI-NING",
   "model": "G600",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 52,
   "brand": "李宁 LI-NING",
   "model": "G500",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 53,
   "brand": "李宁 LI-NING",
   "model": "G400",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 54,
   "brand": "李宁 LI-NING",
   "model": "G300",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": "原 A+70"
  },
  {
   "id": 55,
   "brand": "李宁 LI-NING",
   "model": "G200",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": "百元档耐打口粮球"
  },
  {
   "id": 56,
   "brand": "李宁 LI-NING",
   "model": "G100S",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": "现行型号名（旧称 G100）"
  },
  {
   "id": 57,
   "brand": "李宁 LI-NING",
   "model": "A+90",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": "老型号，仍有在售"
  },
  {
   "id": 58,
   "brand": "李宁 LI-NING",
   "model": "C90",
   "mat": "鸭毛",
   "use": "比赛",
   "sys": "metric",
   "note": "鹚豚鸭 C 系列"
  },
  {
   "id": 59,
   "brand": "李宁 LI-NING",
   "model": "C80",
   "mat": "鸭毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 60,
   "brand": "李宁 LI-NING",
   "model": "C70",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 61,
   "brand": "李宁 LI-NING",
   "model": "C60",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 62,
   "brand": "李宁 LI-NING",
   "model": "C50",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 63,
   "brand": "李宁 LI-NING",
   "model": "D8",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": "水鸭 D 系列"
  },
  {
   "id": 64,
   "brand": "李宁 LI-NING",
   "model": "D6",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 65,
   "brand": "超牌",
   "model": "金红超",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 66,
   "brand": "超牌",
   "model": "红超",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": "耐打口碑最好的一档，广东球馆常见"
  },
  {
   "id": 67,
   "brand": "超牌",
   "model": "粉超",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 68,
   "brand": "超牌",
   "model": "紫超",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 69,
   "brand": "超牌",
   "model": "黄超",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 70,
   "brand": "超牌",
   "model": "绿超",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 71,
   "brand": "超牌",
   "model": "铜超",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 72,
   "brand": "超牌",
   "model": "橙超",
   "mat": "鹅毛",
   "use": "入门",
   "sys": "metric",
   "note": "偏训练球"
  },
  {
   "id": 73,
   "brand": "超牌",
   "model": "银超",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 74,
   "brand": "翎美 LING-MEI",
   "model": "F1",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 75,
   "brand": "翎美 LING-MEI",
   "model": "F2",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 76,
   "brand": "翎美 LING-MEI",
   "model": "F3",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 77,
   "brand": "翎美 LING-MEI",
   "model": "F4",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 78,
   "brand": "翎美 LING-MEI",
   "model": "F5",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 79,
   "brand": "翎美 LING-MEI",
   "model": "F6",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": "俱乐部业余对抗常用"
  },
  {
   "id": 80,
   "brand": "翎美 LING-MEI",
   "model": "F7",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": "口粮球"
  },
  {
   "id": 81,
   "brand": "翎美 LING-MEI",
   "model": "F8",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 82,
   "brand": "翎美 LING-MEI",
   "model": "F9",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": "主打耐打"
  },
  {
   "id": 83,
   "brand": "翎美 LING-MEI",
   "model": "L07",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 84,
   "brand": "威肯 WECAN",
   "model": "金威肯",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 85,
   "brand": "威肯 WECAN",
   "model": "红威肯",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 86,
   "brand": "威肯 WECAN",
   "model": "黑威肯",
   "mat": "鸭毛",
   "use": "训练",
   "sys": "metric",
   "note": "新手耐打款，也有高原速"
  },
  {
   "id": 87,
   "brand": "威肯 WECAN",
   "model": "深蓝威肯",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 88,
   "brand": "威肯 WECAN",
   "model": "绿威肯",
   "mat": "羽毛",
   "use": "入门",
   "sys": "metric",
   "note": "材质说法不一（鹅毛/鸭毛均有）"
  },
  {
   "id": 89,
   "brand": "威肯 WECAN",
   "model": "紫威肯",
   "mat": "羽毛",
   "use": "训练",
   "sys": "metric",
   "note": "材质未查到明确说法"
  },
  {
   "id": 90,
   "brand": "威肯 WECAN",
   "model": "橙威肯",
   "mat": "鹅毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 91,
   "brand": "威肯 WECAN",
   "model": "黄威肯",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 92,
   "brand": "威肯 WECAN",
   "model": "粉威肯",
   "mat": "鸭毛",
   "use": "入门",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 93,
   "brand": "航宇",
   "model": "白金",
   "mat": "鹅毛",
   "use": "对抗",
   "sys": "metric",
   "note": "大方鹅毛，性价比款"
  },
  {
   "id": 94,
   "brand": "航宇",
   "model": "绿航宇",
   "mat": "鹅毛",
   "use": "训练",
   "sys": "metric",
   "note": ""
  },
  {
   "id": 95,
   "brand": "空对空",
   "model": "CK1688",
   "mat": "鸭毛",
   "use": "对抗",
   "sys": "metric",
   "note": "俱乐部常用"
  },
  {
   "id": 96,
   "brand": "航空 Aeroplane",
   "model": "EG1130",
   "mat": "鹅毛",
   "use": "比赛",
   "sys": "old",
   "note": "出口向旧标，国内零售少见"
  }
 ],
 "recs": [
  {
   "brand": "尤尼克斯",
   "model": "Mavis 600",
   "lo": 65,
   "hi": 85,
   "single": 75,
   "pack": 6,
   "dur": 5,
   "fly": 2,
   "easy": 5,
   "uses": [
    5,
    2,
    1,
    0
   ],
   "why": "尼龙球，一筒能打很久，不用熏球、不怕断毛。",
   "caveat": "手感和羽毛球是两回事，冷天明显发沉。",
   "basis": "拼多多单筒券后65.25、直购74.8–75；34–46是M250/M300合并引流",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "威肯",
   "model": "黑威肯",
   "lo": 70,
   "hi": 81,
   "single": 77,
   "pack": 12,
   "dur": 4,
   "fly": 2,
   "easy": 2,
   "uses": [
    5,
    3,
    1,
    0
   ],
   "why": "便宜的耐打口粮，学生局随便造不心疼。",
   "caveat": "飞行一致性一般，筒里个别球会飘。",
   "basis": "拼多多单筒券后70–73、直购77–81",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "金黄3号 GD3",
   "lo": 70,
   "hi": 102,
   "single": 89,
   "pack": 12,
   "dur": 3,
   "fly": 3,
   "easy": 1,
   "uses": [
    4,
    4,
    2,
    0
   ],
   "why": "大牌里最便宜的一档，日常训练够用。",
   "caveat": "鸭毛，冬天干冷时毛片脆。",
   "basis": "拼多多2筒139折69.5/筒；单筒券后89、直购84–102",
   "chan": "拼多多",
   "ptype": "2筒折算/单筒",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "翎美",
   "model": "F9",
   "lo": 101,
   "hi": 106,
   "single": 101,
   "pack": 12,
   "dur": 4,
   "fly": 3,
   "easy": 2,
   "uses": [
    3,
    5,
    2,
    0
   ],
   "why": "鹅毛耐打款，这个价位少见。",
   "caveat": "飞行偏训练球，对抗局略钝。",
   "basis": "拼多多单筒多家100.9；淘宝券后78.9–83更便宜",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "大师7号",
   "lo": 82,
   "hi": 101,
   "single": 91,
   "pack": 12,
   "dur": 4,
   "fly": 3,
   "easy": 2,
   "uses": [
    3,
    5,
    2,
    0
   ],
   "why": "鹅毛训练球，多筒装最划算。",
   "caveat": "对抗局飞行差一口气。",
   "basis": "拼多多2筒164折82/筒；单筒券后91、直购101",
   "chan": "拼多多",
   "ptype": "2筒折算/单筒",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "新碳音 NCS PRO",
   "lo": 92,
   "hi": 112,
   "single": 95,
   "pack": 12,
   "dur": 5,
   "fly": 3,
   "easy": 5,
   "uses": [
    3,
    4,
    3,
    1
   ],
   "why": "碳纤维人造毛，不用熏球，耐打和一致性都稳。",
   "caveat": "打感比天然羽毛硬一点，切吊手感有别。",
   "basis": "拼多多明确PRO单筒92–112；京东官方95。70/77含Training低配",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "亚狮龙",
   "model": "7号",
   "lo": 115,
   "hi": 128,
   "single": 125,
   "pack": 12,
   "dur": 3,
   "fly": 3,
   "easy": 1,
   "uses": [
    3,
    4,
    2,
    0
   ],
   "why": "亚狮龙鸭毛里的耐打款，球馆里最常见。",
   "caveat": "球速偏快、飞行一般，冬天照样脆。",
   "basis": "拼多多单筒115–128；94是GAME版、98是SK7，别买混",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "亚狮龙",
   "model": "5号",
   "lo": 117,
   "hi": 140,
   "single": 129,
   "pack": 12,
   "dur": 2,
   "fly": 4,
   "easy": 1,
   "uses": [
    2,
    4,
    3,
    1
   ],
   "why": "国民口粮球，飞行比 7 号好一截。",
   "caveat": "冬天脆是老毛病，不熏球一局废两三颗。",
   "basis": "拼多多2筒折116.5/筒；单筒127–140。66/69是SK/GAME变体",
   "chan": "拼多多",
   "ptype": "2筒折算/单筒",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "威肯",
   "model": "红威肯",
   "lo": 115,
   "hi": 128,
   "single": 125,
   "pack": 12,
   "dur": 3,
   "fly": 3,
   "easy": 1,
   "uses": [
    2,
    4,
    2,
    0
   ],
   "why": "全圆鸭毛，威肯里飞行较好的一款。",
   "caveat": "拼多多渠道少，淘宝 108 更便宜。",
   "basis": "拼多多券后114.98、直购125–128；淘宝108券后",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "翎美",
   "model": "F7",
   "lo": 110,
   "hi": 123,
   "single": 110,
   "pack": 12,
   "dur": 4,
   "fly": 3,
   "easy": 2,
   "uses": [
    2,
    4,
    3,
    0
   ],
   "why": "鹅毛口粮，耐打和飞行都中规中矩。",
   "caveat": "没有特别突出的点。",
   "basis": "拼多多单筒109.9–122.9",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "超牌",
   "model": "黄超",
   "lo": 124,
   "hi": 127,
   "single": 126,
   "pack": 12,
   "dur": 5,
   "fly": 3,
   "easy": 2,
   "uses": [
    2,
    4,
    3,
    1
   ],
   "why": "超牌的耐打基因，训练造不坏。",
   "caveat": "飞行不如红超细腻。",
   "basis": "拼多多明确价2筒折124/筒、单筒125.9；99是合并引流",
   "chan": "拼多多",
   "ptype": "2筒折算/单筒",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "李宁",
   "model": "G200",
   "lo": 89,
   "hi": 112,
   "single": 95,
   "pack": 12,
   "dur": 4,
   "fly": 3,
   "easy": 2,
   "uses": [
    2,
    4,
    3,
    1
   ],
   "why": "拼多多券后能进百元内的鹅毛，抗撕裂线圈耐打。",
   "caveat": "77 的高销量链接疑合并低配，别贪。",
   "basis": "拼多多券后88.8、直购91–112；77起疑合并低配",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "翎美",
   "model": "F6",
   "lo": 117,
   "hi": 130,
   "single": 117,
   "pack": 12,
   "dur": 4,
   "fly": 4,
   "easy": 2,
   "uses": [
    1,
    3,
    4,
    2
   ],
   "why": "俱乐部业余对抗常用，鹅毛均衡。",
   "caveat": "拼多多链接少，淘宝 107。",
   "basis": "拼多多单筒117；淘宝券后106.9",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "大师6号",
   "lo": 119,
   "hi": 144,
   "single": 142,
   "pack": 12,
   "dur": 4,
   "fly": 4,
   "easy": 2,
   "uses": [
    1,
    4,
    5,
    2
   ],
   "why": "飞行稳又耐打，业余对抗的保险选择。",
   "caveat": "高磅重杀下毛片还是会炸。",
   "basis": "拼多多2筒238折119/筒；单筒130.6–144，官方旗舰168；122是大师6X",
   "chan": "拼多多",
   "ptype": "2筒折算/单筒",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "李宁",
   "model": "G300",
   "lo": 136,
   "hi": 163,
   "single": 136,
   "pack": 12,
   "dur": 4,
   "fly": 4,
   "easy": 2,
   "uses": [
    1,
    3,
    4,
    2
   ],
   "why": "比 G200 飞行好，鹅毛对抗款。",
   "caveat": "G300S 是另一规格，别买混；京东 130。",
   "basis": "拼多多单筒136–163；京东券后130。G300S是另一规格",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "大师5号",
   "lo": 169,
   "hi": 169,
   "single": 169,
   "pack": 12,
   "dur": 4,
   "fly": 4,
   "easy": 2,
   "uses": [
    1,
    3,
    4,
    3
   ],
   "why": "大师6 往上一档，毛片更整。",
   "caveat": "拼多多链接极少，淘宝 129 更划算，这款别在拼多多买。",
   "basis": "拼多多仅见169；淘宝券后129，这款别在拼多多买",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "新碳音 NCS MAX",
   "lo": 139,
   "hi": 159,
   "single": 139,
   "pack": 12,
   "dur": 5,
   "fly": 3,
   "easy": 5,
   "uses": [
    2,
    3,
    3,
    1
   ],
   "why": "人造球，不用熏、一致性稳。",
   "caveat": "这个价已经够买不错的鹅毛球，图的就是省事。",
   "basis": "京东单筒139；拼多多明确MAX单筒价未查到，77–92是合并低配",
   "chan": "京东",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "亚狮龙",
   "model": "1号",
   "lo": 148,
   "hi": 182,
   "single": 173,
   "pack": 12,
   "dur": 2,
   "fly": 5,
   "easy": 1,
   "uses": [
    0,
    2,
    4,
    4
   ],
   "why": "亚狮龙鸭毛天花板，飞行干脆。",
   "caveat": "贵且脆，日常训练打太烧钱。",
   "basis": "拼多多单筒148.4、百补150、直购172.9–182.1",
   "chan": "拼多多",
   "ptype": "单筒直购/百补",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "尤尼克斯",
   "model": "AS-05",
   "lo": 184,
   "hi": 199,
   "single": 189,
   "pack": 12,
   "dur": 2,
   "fly": 5,
   "easy": 1,
   "uses": [
    0,
    2,
    5,
    4
   ],
   "why": "鸭毛手感天花板，落点准、声音脆。",
   "caveat": "冬天偏脆，单筒直接买 184 起，不便宜。",
   "basis": "拼多多明确AS-05单筒184券后–199；155是含AS03/AS9的合并引流价，已剔除",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "亚狮龙",
   "model": "3号",
   "lo": 137,
   "hi": 161,
   "single": 161,
   "pack": 12,
   "dur": 2,
   "fly": 5,
   "easy": 1,
   "uses": [
    0,
    2,
    5,
    3
   ],
   "why": "比赛级鸭毛，炸毛前飞行一流。",
   "caveat": "炸毛后减速明显，耐打不是它的强项。",
   "basis": "拼多多单筒137.2–161（多家161），10筒折138.2",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "李宁",
   "model": "G600",
   "lo": 164,
   "hi": 206,
   "single": 206,
   "pack": 12,
   "dur": 4,
   "fly": 4,
   "easy": 2,
   "uses": [
    0,
    2,
    4,
    4
   ],
   "why": "鹅毛中高端，耐打比鸭毛比赛球好。",
   "caveat": "没券 206，先领券再下单。",
   "basis": "拼多多55元券后164、无券206",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "大师3号",
   "lo": 157,
   "hi": 186,
   "single": 157,
   "pack": 12,
   "dur": 3,
   "fly": 5,
   "easy": 2,
   "uses": [
    0,
    1,
    4,
    5
   ],
   "why": "鹅毛比赛球，飞行和一致性都在线。",
   "caveat": "拼多多没查到靠谱单筒价，天猫官方活动价才香。",
   "basis": "天猫官方券后157；京东第三方186；拼多多无靠谱单筒价",
   "chan": "天猫官方",
   "ptype": "单筒券后",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "超牌",
   "model": "红超",
   "lo": 184,
   "hi": 216,
   "single": 196,
   "pack": 12,
   "dur": 5,
   "fly": 4,
   "easy": 2,
   "uses": [
    0,
    2,
    5,
    4
   ],
   "why": "耐打口碑最好的一档，有人打到球托软了毛还没掉。",
   "caveat": "拼多多也还站在 180 以上，不便宜。",
   "basis": "拼多多单筒184–215.7，多家196；104是二手修复球",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "尤尼克斯",
   "model": "AS-30",
   "lo": 186,
   "hi": 240,
   "single": 238,
   "pack": 12,
   "dur": 3,
   "fly": 5,
   "easy": 2,
   "uses": [
    0,
    1,
    3,
    5
   ],
   "why": "尤尼克斯鹅毛比赛球，俱乐部比赛常用。",
   "caveat": "大额券看账号，没有券就贵。",
   "basis": "拼多多96元大券后186（看账号），无券238–240",
   "chan": "拼多多",
   "ptype": "单筒大券后/直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "李宁",
   "model": "G800",
   "lo": 192,
   "hi": 241,
   "single": 198,
   "pack": 12,
   "dur": 3,
   "fly": 5,
   "easy": 2,
   "uses": [
    0,
    1,
    3,
    5
   ],
   "why": "李宁鹅毛高端，原 A+300。",
   "caveat": "G800S 是另一型号，下单前核对。",
   "basis": "拼多多单筒192、券后197.9、直购241；G800S是另一型号",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "高",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取）/识货监控，见 docs/DATA.md"
  },
  {
   "brand": "亚狮龙",
   "model": "66号",
   "lo": 91,
   "hi": 93,
   "single": 92,
   "pack": 12,
   "dur": 4,
   "fly": 3,
   "easy": 1,
   "uses": [
    2,
    4,
    3,
    0
   ],
   "why": "亚狮龙中端耐打款，填补5号和7号之间。",
   "caveat": "飞行不如5号，图的是耐打。",
   "basis": "拼多多百补券后91–93",
   "chan": "拼多多",
   "ptype": "百补券后",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "李宁",
   "model": "G100S",
   "lo": 77,
   "hi": 95,
   "single": 85,
   "pack": 12,
   "dur": 3,
   "fly": 3,
   "easy": 2,
   "uses": [
    3,
    4,
    2,
    0
   ],
   "why": "百元内鹅毛入门，训练造不贵。",
   "caveat": "飞行偏训练球。",
   "basis": "拼多多百补77.42起，上限为估算区间，下单复核",
   "chan": "拼多多",
   "ptype": "百补起价",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "李宁",
   "model": "C50",
   "lo": 116,
   "hi": 119,
   "single": 118,
   "pack": 12,
   "dur": 3,
   "fly": 4,
   "easy": 1,
   "uses": [
    2,
    4,
    3,
    1
   ],
   "why": "鹚豚鸭毛，鸭毛对抗档飞行干脆。",
   "caveat": "鸭毛冬天脆，老问题。",
   "basis": "拼多多单筒115.98–119",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "翎美",
   "model": "F8",
   "lo": 109,
   "hi": 120,
   "single": 109,
   "pack": 12,
   "dur": 4,
   "fly": 3,
   "easy": 2,
   "uses": [
    2,
    4,
    3,
    0
   ],
   "why": "鹅毛口粮，F7/F9之间。",
   "caveat": "没有突出点。",
   "basis": "京东单筒109.3",
   "chan": "京东",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "威肯",
   "model": "粉威肯",
   "lo": 87,
   "hi": 95,
   "single": 87,
   "pack": 12,
   "dur": 4,
   "fly": 2,
   "easy": 1,
   "uses": [
    4,
    3,
    1,
    0
   ],
   "why": "便宜耐打，学生局随便造。",
   "caveat": "飞行一致性一般。",
   "basis": "拼多多单筒87.49",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "威肯",
   "model": "黄威肯",
   "lo": 73,
   "hi": 83,
   "single": 78,
   "pack": 12,
   "dur": 4,
   "fly": 2,
   "easy": 1,
   "uses": [
    4,
    3,
    1,
    0
   ],
   "why": "黑威肯同档便宜耐打。",
   "caveat": "飞行一般。",
   "basis": "拼多多券后73.19、直购82.7",
   "chan": "拼多多",
   "ptype": "单筒券后/直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "亚狮龙",
   "model": "Ultimate",
   "lo": 190,
   "hi": 230,
   "single": 210,
   "pack": 12,
   "dur": 3,
   "fly": 5,
   "easy": 2,
   "uses": [
    0,
    1,
    3,
    5
   ],
   "why": "亚狮龙鹅毛高端，比赛档。",
   "caveat": "贵，日常打烧钱。",
   "basis": "拼多多单筒190–230，2筒折189",
   "chan": "拼多多",
   "ptype": "单筒直购",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "胜利",
   "model": "比赛1号 CP1",
   "lo": 143,
   "hi": 155,
   "single": 149,
   "pack": 12,
   "dur": 3,
   "fly": 4,
   "easy": 1,
   "uses": [
    1,
    3,
    4,
    3
   ],
   "why": "胜利鸭毛比赛档，飞行在线。",
   "caveat": "鸭毛耐打有限。",
   "basis": "天猫/京东券后142.8–155",
   "chan": "天猫/京东",
   "ptype": "单筒券后",
   "conf": "中",
   "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-09至12-13抓取），见 docs/DATA.md"
  },
  {
   "brand": "尤尼克斯", "model": "AS-9", "lo": 153, "hi": 175, "single": 153, "pack": 12,
   "dur": 4, "fly": 4, "easy": 2, "uses": [1, 3, 5, 3],
   "why": "鹅毛对抗款，主打耐打，销量证据强（中羽榜单 4254 人用过）。",
   "caveat": "参考价为京东自营 3 速券后价，下单核对球速号与券条件。",
   "basis": "京东自营单筒153券后（3速），其他京东店175券后；勿与AS-05合并链接价混用",
   "chan": "京东", "ptype": "单筒券后", "conf": "中", "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-14核查），见 docs/HEROES.md"
  },
  {
   "brand": "亚狮龙", "model": "4号", "lo": 147, "hi": 155, "single": 147, "pack": 12,
   "dur": 3, "fly": 4, "easy": 1, "uses": [1, 3, 5, 3],
   "why": "亚狮龙鸭毛对抗档，俱乐部常用，销量证据强（中羽榜单 2700 人用过）。",
   "caveat": "鸭毛冬天脆；PLUS版是另一规格，别混价。",
   "basis": "拼多多明确款146.9；京东自营155.05券后。PLUS版130.9另行标注不混价",
   "chan": "拼多多/京东", "ptype": "单筒直购/券后", "conf": "中", "checked": "2026-12-14",
   "source": "中羽在线聚合在售链接（2026-12-14核查），见 docs/HEROES.md"
  }
 ],
 "cities": [
  [
   "华南",
   [
    [
     "广州",
     10
    ],
    [
     "深圳",
     15
    ],
    [
     "东莞",
     20
    ],
    [
     "佛山",
     10
    ],
    [
     "珠海",
     10
    ],
    [
     "汕头",
     5
    ],
    [
     "南宁",
     80
    ],
    [
     "海口",
     15
    ],
    [
     "三亚",
     10
    ],
    [
     "香港",
     30
    ]
   ]
  ],
  [
   "华东",
   [
    [
     "上海",
     5
    ],
    [
     "杭州",
     10
    ],
    [
     "南京",
     15
    ],
    [
     "苏州",
     5
    ],
    [
     "宁波",
     10
    ],
    [
     "合肥",
     30
    ],
    [
     "福州",
     15
    ],
    [
     "厦门",
     20
    ],
    [
     "济南",
     50
    ],
    [
     "青岛",
     30
    ],
    [
     "台北",
     10
    ]
   ]
  ],
  [
   "华北东北",
   [
    [
     "北京",
     45
    ],
    [
     "天津",
     5
    ],
    [
     "石家庄",
     80
    ],
    [
     "太原",
     800
    ],
    [
     "呼和浩特",
     1050
    ],
    [
     "沈阳",
     50
    ],
    [
     "大连",
     30
    ],
    [
     "长春",
     220
    ],
    [
     "哈尔滨",
     150
    ]
   ]
  ],
  [
   "华中",
   [
    [
     "武汉",
     25
    ],
    [
     "长沙",
     60
    ],
    [
     "郑州",
     110
    ],
    [
     "南昌",
     30
    ]
   ]
  ],
  [
   "西南",
   [
    [
     "成都",
     500
    ],
    [
     "重庆",
     260
    ],
    [
     "贵阳",
     1100
    ],
    [
     "昆明",
     1890
    ],
    [
     "大理",
     1970
    ],
    [
     "丽江",
     2400
    ],
    [
     "拉萨",
     3650
    ]
   ]
  ],
  [
   "西北",
   [
    [
     "西安",
     400
    ],
    [
     "兰州",
     1520
    ],
    [
     "西宁",
     2260
    ],
    [
     "银川",
     1100
    ],
    [
     "乌鲁木齐",
     800
    ]
   ]
  ],
  [
   "常去的国外城市",
   [
    [
     "吉隆坡",
     65
    ],
    [
     "新加坡",
     15
    ],
    [
     "曼谷",
     5
    ],
    [
     "雅加达",
     10
    ],
    [
     "胡志明市",
     10
    ],
    [
     "东京",
     40
    ],
    [
     "首尔",
     40
    ],
    [
     "悉尼",
     40
    ],
    [
     "伦敦",
     15
    ],
    [
     "巴黎",
     35
    ],
    [
     "纽约",
     10
    ],
    [
     "洛杉矶",
     90
    ],
    [
     "多伦多",
     75
    ],
    [
     "温哥华",
     5
    ],
    [
     "丹佛",
     1610
    ],
    [
     "墨西哥城",
     2240
    ]
   ]
  ]
 ]
};
