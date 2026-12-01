# 内容模板

复制需要的模板到 `content/_drafts/`，在其中保留正式目录的相对结构，便于整理正文与素材。替换所有示例字段，并删去没有确认的可选字段。本人确认内容可公开后，才移到 `content/` 下对应的正式目录并改为 `status: published`。预览和撤回步骤见 [README](../README.md#本地内容维护)。字段细则见 [内容规范](CONTENT.md)。

## 项目档案

目标文件为 `projects/<project-slug>/index.yaml`。`slug` 与目录同名，`projectStatus` 按真实进度填写，可用 `concept`、`prototype`、`in-development`、`completed`。

```yaml
title: 填写项目名称
slug: project-slug
description: 填写核心玩法与项目定位
genre: 填写游戏品类
disciplines: []
roles: []
projectStatus: concept
order: 100
status: draft
```

有封面时同时添加 `cover` 与 `coverAlt`。封面使用档案目录下的相对路径，例如 `assets/cover.webp`。有真实成果时，在 `overview` 补充本人贡献，在 `links` 添加对应的演示、下载或资料链接。

## 游戏研究档案

目标文件为 `research/<game-slug>/index.yaml`。

```yaml
title: 填写游戏名称
slug: game-slug
description: 填写研究范围
genre: 填写游戏品类
disciplines: []
order: 100
status: draft
```

## 项目文档或研究文章

目标文件为 `projects/<project-slug>/<document-slug>.md` 或 `research/<game-slug>/<document-slug>.md`。`owner` 为父档案的 `slug`。研究文章可将 `type` 改为 `combat-analysis`、`system-analysis` 或其他已定义类型。

```markdown
---
title: 填写文档标题
slug: document-slug
description: 填写内容摘要
owner: project-slug
type: combat-design
order: 100
status: draft
---

## 设计目标或观察范围

## 规则与流程

## 验证、结论与限制
```

发布前删除用不到的小节。项目文档标明实际实现与计划。研究文章标明实测条件，并区分观察结果与推断。

## 栏目与章节

在项目或游戏的 `index.yaml` 中加入 `sections`。例如新增一个「美术分析」栏目。

```yaml
sections:
  - slug: art-analysis
    title: 美术分析
    order: 40
```

在该项目或游戏下添加 Markdown 文章，把 frontmatter 的 `type` 设为 `art-analysis`。用文章的 `title` 命名章节、专题或笔记，再用 `order` 调整栏目内顺序。栏目含有已发布文章时，详情页会出现对应入口。

## 知识词条

目标文件为 `knowledge/<category>/<entry-slug>.md`。`category` 与目录一致，可用 `combat-design`、`system-design`、`design-method`、`technical-understanding`。

```markdown
---
title: 填写词条名称
slug: entry-slug
category: combat-design
order: 100
status: draft
---

## 定义
```

正文可用普通 Markdown 链接引用已发布词条，如 `[词条名称](/knowledge/combat-design/entry-slug/)`。部署子路径由构建自动添加。

## About 履历

目标文件为 `about/profile.yaml`。`status: draft` 会让整份履历及其关联内容退出发布，包括游戏经历、Markdown、联系方式和附件。

```yaml
displayName: 填写对外显示名
title: Gameplay Designer
status: draft
```

按已确认资料添加简介、教育、技能、作品和联系方式。自评与职业规划分别写入 `about/self-assessment.md` 和 `about/career-plan.md`，正文从二级标题或段落开始。简历通过 `resume` 引用 `about/` 下已清理个人敏感信息及文件元数据的 PDF。

如有游戏经历，新增 `about/gaming-experience.yaml`。只在时长已经确认时填 `playtime`，数字以小时计。

```yaml
- title: 填写实际体验过的游戏
  genre: 填写游戏品类
  experience: 填写已确认的体验或研究经历
  order: 100
```
