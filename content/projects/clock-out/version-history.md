---
title: 附录 J 版本与依据
slug: version-history
description: 版本沿革、实现依据与数据来源。
owner: clock-out
type: design-document
chapterGroup: 附录
previousAnchor: j版本与依据
order: 400
status: published
---

## 关键设计变化

| 范围 | 问题 | 调整 |
|---|---|---|
| 3.0 至 4.0 前期 | 连打在多个敌人行动前就结束战斗 | 冲刺加成只算首击，红章大总管引入首枚印章前减伤 |
| 4.0 中期 | 连击复制倍率过高，战斗外规划薄弱 | 区分原有命中与额外命中，设备积累调班单，可查看败局的局部解法 |
| 4.0 后期 | 同一牌反复起手，首领难以形成节奏变化 | 开场查重、加班终战的倍率约束和逐牌战报 |
| 4.2 至 4.3 | 手牌悬停改变多个战场区域，假设值和实际值难以分开 | 恢复单牌角标，压缩敌人气泡，下一招按需查看 |
| 4.3.1 | 下一招弹窗混入过多战场信息 | 保留下一招与调班状态，交换按钮独立排列 |
| 4.3.2 | 左侧面板与卡牌风格不一，精力说明挡住数字 | 改为暖色纸面，术语分别显示解释，点击后保留明细 |

## 数据来源

当前版本的规则和数据以项目的 `data.js`、`engine.js`、`desk.js` 为依据。卡牌读数、输入与提示对应 `cardmath.js`、`game.js`、`glossary.js` 和 `index.html`。教学和首战图按相应的初始状态截取。演出时间取自代码设定，设备实显会随刷新率及动效设置变化。

历史版本的复核案例与固定策略数据来自项目内的《迭代实录》《试玩与评分》、`试玩统计.json` 和 `review.cjs`。内部评审成绩未当作玩家满意度。文中讨论设计收益和代价的部分属于策划分析，[30 后续验证](/projects/clock-out/validation/)中的新内容属于待评审方案。

---

[← 附录 I 历史模拟口径](/projects/clock-out/simulation-method/)　·　[章节目录](/projects/clock-out/sections/design-document/)
