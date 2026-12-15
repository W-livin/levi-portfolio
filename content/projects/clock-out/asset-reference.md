---
title: 附录 H 界面与资源规范
slug: asset-reference
description: 界面信息层级、素材路径与新增内容的检查项。
owner: clock-out
type: design-document
chapterGroup: 附录
previousAnchor: h界面与资源规范
order: 380
status: published
---

## 读图与操作

| 位置 | 常驻信息 | 按需查看或操作 |
|---|---|---|
| 左上角 | 所在部门、当前层数、模式信息 | 点击进度查看本局规则。窄屏会折叠一部分文字 |
| 敌方气泡 | 当前招式、攻击、附加效果和打断条件 | 打开下一招，查看调班单和能否交换 |
| 工位接力 | 当前工位要求、即将轮到的设备、调班进度 | 战斗中可跳过或调班，战斗外可在允许的节点改装 |
| 精力与猫力 | 可用精力、能结转的储备、猫力进度 | 悬停术语查含义，点击查看状态或发动猫力技能 |
| 手牌 | 费用、牌型、牌名与基础效果，适用时显示本次效果角标 | 查看单牌明细和数值来源。触屏可选中再确认 |
| 回合操作 | 结束回合、换牌、撤回、抽牌堆和弃牌堆 | 换牌需同时确定换出的牌与指定换入的牌 |

## 素材对应关系

下表为开发目录中的资源路径。网页发行版使用按内容摘要命名的独立文件。

| 类别 | 项目内位置 | 使用约定 |
|---|---|---|
| 职员 | `assets/cast/staff_*.webp` | 8 张独立立绘，头像和全身展示沿用相同身份 |
| 敌人 | `assets/cast/crew_*.webp` | 按敌人标识映射，另有商店、休整等非战斗角色 |
| 首领 | `assets/cast/首领标识_状态.webp` | seal、server、computer 各有 calm、hurt、rage 三种状态 |
| 卡牌 | `assets/cards/牌标识.webp` | 39 张基本插画。升级沿用同一张，卡名带加号 |
| 设备 | `assets/cast/dev_*.webp` | 12 台，战斗缩略图与改装列表对应 |
| 场景 | `assets/scene/` | admin、lab、board 对应三个部门，另有路线和结算场景 |
| 界面与音效 | `battle.css`、`icons.js`、`effects.js`、`sound.js`、`curtain.js` | 战斗布局、矢量图标、动作、合成声与结算演出分别维护 |

## 新增内容的检查项

卡牌要同时核对基础值、升级值、费用、角标和战斗记录。设备要检查未匹配、正常启动、资源不足和跨回合四种局面。首领要核对阶段切换、受击和打断是否给出互相矛盾的视觉信号。窄屏需要保留牌型文字、费用和可点击区域，不能只靠颜色传递条件。

---

[← 附录 G 术语与状态](/projects/clock-out/glossary/)　·　[章节目录](/projects/clock-out/sections/design-document/)　·　[附录 I 历史模拟口径](/projects/clock-out/simulation-method/) →
