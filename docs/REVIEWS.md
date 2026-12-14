# 权威测评与来源核查（2026-12-14 北京时间）

联网核查结论：**没有覆盖国内主力 15 款的公开逐款实测数据库。** BWF 给规格与
认证门槛，学术研究给飞行物理量，中羽在线给累计口碑，品牌官网对主力型号大多
无公开规格页。本站耐打/打感仍是低可信经验分档，不把外部来源包装成实测分。
数据层在 `src/v3/reviews.js`，依据页「权威测评与来源」与推荐/决策卡依据折叠同步展示。

## 官方规格与认证（高可信）

- BWF Laws Section 4.1：16 羽、羽长 62–70mm、整球 4.74–5.50g；测速落点
  530–990mm。76/77/78 是厂家标法。
  https://system.bwfbadminton.com/documents/folder_1_81/Statutes/CHAPTER-4---RULES-OF-THE-GAME/SECTION%204.1-%20Laws%20of%20Badminton.pdf
- BWF 认证标准（2024）：每型号送 3 筒，实验室加国际球员测轨迹/偏差/翻滚稳定；
  一筒 12 只落点差 <25cm、左右偏差 <15cm；抗杀球 3 只各 10 杀后裙径缩小
  <10% 且不断羽。及格线，不是排名分。
  https://extranet.bwf.sport/docs/document-system/81/140/165/Shuttlecocks Overview 2024.pdf
- BWF 获批名单：只有批/未批与到期日。主力 15 款均不在当前名单（AS-05、AS-9、
  Mavis 600、大师6号等），不标 BWF 认证；不在名单不等于质量差（自愿付费送检）。
  https://corporate.bwfbadminton.com/events/approved-shuttles/
- 合成球试用（2026-04-08）：仅 Victor NCS Max 与 Yonex Crosswind 70 在
  Grade 3/青少年赛事试用，NCS PRO、Mavis 600 不在其中。
  https://bwfbadminton.com/news-single/2026/04/08/bwf-approves-use-of-synthetic-shuttlecocks-at-selected-tournaments

## 独立测评与方法论

- The Deceleration Tax（个人独立站，低-中可信）：四项 10 分制（飞行/耐打/
  打感与声音/一致性），样本量未披露，未核到主力款逐款分数，只借鉴拆分方法。
  https://thedecelerationtax.co.uk/shuttles
- Polyfor/IBF BSC（方法框架中高）：目视检查、视频飞行监测、国际球员盲打问卷；
  83% 湿度存 3 周称重。不公布逐款数据。https://www.polyfor.se/testing.php
- RunRepeat（方法框架中高）：恒温恒湿、自费购样、实穿加实验室双轨、公布原始
  数据、方法版本化。测鞋不测球，只借鉴机制。https://runrepeat.com/testing-methodology

## 学术实测（通用物理量，无主力型号）

- Cohen 等 2015：翻转约 15–35ms、稳定约 130–180ms，阻力系数约 0.6–0.7。
  https://iopscience.iop.org/article/10.1088/1367-2630/17/6/063001
- Nakagawa 等 2020：风洞羽毛 vs 合成，羽毛翻转稳定更快（比 1.1–1.2）；
  样本为 NEW OFFICIAL 与 MAVIS 2000，不是 Mavis 600。
  https://www.mdpi.com/2504-3900/49/1/104
- Zhou 2025：风洞 2 羽毛加 2 合成，裙部间隙与刚度影响阻力；含 AS-50、G-990，
  不含主力款。https://pubmed.ncbi.nlm.nih.gov/40100993/
- Collet 2026：AS20 76/77/78 速终端速度约 6.19/6.34/6.48 m/s，一档只差约
  0.15 m/s。https://iopscience.iop.org/article/10.1088/1402-4896/ae5361
- 耐久/蒸球/含水量：未找到有样本量的同行评审量化研究，商业博客「寿命翻倍」
  无样本与方法，不引用为证据。

## 中羽在线逐款口碑（累计总分，非实测分）

2026-12-14 查，样本口径照原文（想要/用过/购买不可混用），评分无形成日期：
亚7 7.0（6095 用过）、亚5 7.4（3331）、AS-05 8.4（7086 用过、评价 1525）、
AS-9 7.7（4249）、大师6 8.3（2324）、亚4 7.7（2695）、NCS PRO 7.6（1511）、
亚66 7.3（1676）、亚3 8.2（1863）、红超 9.0（2334）、金黄3 6.9（2204）、
翎美 F9 6.4（478 购买）、黑威肯 7.1（1124）、Mavis 600 8.8（1476 购买）。
**李宁 G200 未核到评分与样本，未覆盖。** 逐款链接见 `src/v3/reviews.js`。
带过程的球友实测仅少数：2021 亚狮龙全家桶单人横评、2024 AS-05 社区讨论、
NCS PRO 与 Mavis 600 海外单人测评，均已挂到对应型号并标小样本。

## 品牌规格

AS-05、AS-9、Mavis 600、大师6号、G200、亚狮龙5/7号均未找到可公开访问的
品牌官网规格页；材质/球头/毛片多为经销商转述，飞行 A/耐打 A+ 分级无官方出处，
不换算成分数。
