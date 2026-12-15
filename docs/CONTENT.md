# Levi's Portfolio — 内容模型与维护规范

版本：V1.1  
关联：[PRODUCT.md](PRODUCT.md) · [ARCHITECTURE.md](ARCHITECTURE.md)

## 1. 内容源

Markdown 正文 + YAML 档案与 frontmatter + Git 统一管理。使用本地编辑器或 Codex，不提供网页后台。常规新增与修改内容无需变更网页模板。所有提交到公开仓库的源码、历史、分支、原始文档和素材均可能被他人访问；未打算公开的草稿只存放本地忽略目录，不提交、不推送。

## 2. 文件组织

```text
content/
  projects/
    <project-slug>/
      index.yaml
      design-document.md
      combat-design.md
      system-design.md
      devlog/<entry>.md
      assets/
  research/
    <game-slug>/
      index.yaml
      combat/<entry>.md
      system/<entry>.md
      assets/
  knowledge/
    combat-design/<entry>.md
    system-design/<entry>.md
    design-method/<entry>.md
    technical-understanding/<entry>.md
  about/
    profile.yaml
    gaming-experience.yaml
    self-assessment.md
    career-plan.md
    assets/
  _drafts/                       # 本地专用；Git 忽略且构建排除
```

上述是规范结构，不是需要预创建的空目录。项目/游戏根目录可放多个独立文档，按需要设子目录；所属对象由路径确定。媒体保留一份源文件，由构建流程将公开资源输出到 `dist/`。不要把所有原始内容目录直接复制到公开目录。

## 3. 字段规范

采用 UTF-8；标识为英文小写短横线格式（如 `sifu`、`input-buffering`），在所属范围唯一。已发布 slug 保持稳定；重命名显示标题不改变 URL。日期使用 ISO 8601（YYYY-MM-DD）。`order` 为整数，越小越靠前；同权重按 slug 稳定排序。允许缺少可选字段，但不允许假数据。

### 3.1 Project 原创项目（index.yaml）

| 字段 | 类型/要求 |
|---|---|
| title | string，必需 |
| englishTitle | string，可选 |
| slug | string，必需；与目录一致 |
| description | string，必需；简短定位 |
| cover | 本地相对路径，可选；无图时列表显示文字条目 |
| coverAlt | string，cover 存在时必需 |
| genre | string，必需 |
| disciplines | string[]，设计方向 |
| tools | string[]，可选 |
| roles | string[]，个人真实职责 |
| projectStatus | concept / prototype / in-development / completed |
| startDate / endDate | date，可选 |
| overview | string，可选；补充核心体验与设计目标 |
| sections | 可选栏目配置，字段见 §3.3 |
| links | Link[]，可选；video、demo、download、repository、reference 等 |
| order | integer，默认 100 |
| status | draft / published，必需；正式构建只输出 published |

`projectStatus` 为实际开发进度，与页面发布状态 `status` 分离。设计文档从所属目录读取，不手工维护重复 URL 列表。

### 3.2 Game 商业游戏研究（index.yaml）

| 字段 | 类型/要求 |
|---|---|
| title / englishTitle | 中文或常用名称必需；英文名可选 |
| slug | string，必需；与目录一致 |
| description | string，游戏简介 |
| cover / coverAlt | 可选图像，有图须写 alt。研究列表为缺图条目预留 16:9 封面位 |
| genre | string，必需 |
| developer | string，可选，资料需准确 |
| disciplines | string[]，研究方向 |
| overview | string，可选；说明研究范围 |
| sections | 可选栏目配置，字段见 §3.3 |
| links | Link[]，可选；官网、商店或参考资料 |
| order | integer，默认 100 |
| status | draft / published，必需 |

详情页显示已有发布内容的栏目入口，栏目页列出对应文章。

### 3.3 Document 通用文档（Markdown）

长文拆章时，各章使用相同的 `type`，并以 `order` 排序。`chapterGroup` 可为连续章节设置篇名，供左栏和栏目索引分组。若第一章沿用原文地址，可给每章填写旧标题的 `previousAnchor`（不含 #），使原章节书签跳转至新页面。

```yaml
---
title: 架势系统设计研究
slug: posture-system
description: 架势机制与攻防转换分析
owner: sifu
type: combat-analysis
category: combat-design
tags: [架势, 攻防博弈]
createdAt: "2026-11-28"
updatedAt: "2026-11-28"
status: draft
order: 10
---
```

示例仅为字段说明，不表示文章已完成，不应直接作为公开内容提交。`owner` 必须与父档案一致；`slug` 在该档案中唯一；`title/slug/description/owner/type/status` 必需；`category` 为四类知识领域之一或适当扩展的专业领域标识，`tags`、日期及 `order` 可选（顺序默认 100）。正文使用 Markdown，页面标题由 frontmatter 生成，正文从二级标题开始。

类型建议：

- Projects：`design-document`、`combat-design`、`system-design`、`implementation`、`devlog`、`retrospective`。
- Research：`overview`、`combat-analysis`、`system-analysis`、`topic`、`mechanic-analysis`、`research-summary`。

文档的 `type` 对应所属栏目。在项目或游戏的 `index.yaml` 中，可通过 `sections` 自定义栏目名称和顺序。每项填写唯一的 `slug` 和 `title`，可选 `order`。将文章的 `type` 设为栏目 `slug`，文章在栏目内按自己的 `order` 排序，标题可以是章节名、专题名或笔记名。默认栏目使用上面的类型顺序，权重依次为 10、20 等。其他栏目默认权重为 100，未配置标题时使用类型标识。文档及父档案均须发布，空栏目和仅有草稿的栏目不生成页面。[配置示例](CONTENT_TEMPLATES.md#栏目与章节)

### 3.4 Knowledge 词条

```yaml
---
title: 输入缓冲
englishTitle: Input Buffering
slug: input-buffering
category: combat-design
description: 暂存有效输入并在满足条件时执行的机制。
tags: [输入系统, 动作衔接]
status: draft
order: 10
---
```

`title/slug/category/status` 必需；其余字段可选。分类固定为四种：

| 分类 | 初始候选词条 |
|---|---|
| combat-design | 攻防博弈、动作帧、输入缓冲、动作取消、攻击判定、打击反馈、武器、技能、怪物、Boss |
| system-design | 核心循环、资源循环、成长、经济、装备、构筑、随机性、风险收益 |
| design-method | 游戏拆解、竞品分析、策划文档、原型验证、体验分析、设计迭代 |
| technical-understanding | 有限状态机、行为树、Hitbox/Hurtbox、Root Motion、动画状态机、数据驱动、GAS |

不提前建立空词条、不强制所有词条具备固定小节。简单词条可仅有定义；复杂词条可增加原理、目的、实现、实例和来源。

### 3.5 Profile / About

`profile.yaml` 管理展示名称、职业头衔、求职方向、教育经历、技能、项目链接、联系人信息、头像/简历路径等；`gaming-experience.yaml` 为游戏经历列表（title、genre、playtime、experience、researchLink、order，时长可缺省）；自评和职业规划用 Markdown。个人真实信息由本人确认，不能将示例当事实。简历可选 PDF，公开前检查隐私、文件元数据及可见内容。

游戏时长可用数字表示小时数，也可用文字保留已确认的范围或单位。缺少时长时只展示已有经历。履历的 PDF 与可选头像使用相对于 `about/` 的本地文件路径。

### 3.6 Link 与 Media

`Link`：`label`、`url`、`kind`，其中 URL 必须是有效站内路径或允许的 HTTP(S) 地址；禁止 javascript 等执行性协议。图片使用本地相对路径和替代文字，媒体可提供图注、来源、版权说明。外部视频采用受控嵌入或普通链接。大型 Demo 提供真实下载/试玩地址和说明，不自动启动或下载。

项目档案的链接可用 `placement: overview` 提升到概览，适用于主要试玩和直达文档。概览内的 `kind: demo` 链接使用主按钮样式。站内独立试玩路径须随构建提供实际的网页包。

## 4. 路由与引用

| 内容 | 规范 URL（示例） |
|---|---|
| 项目 | `/projects/soul-embers/` |
| 项目栏目 | `/projects/soul-embers/sections/combat-design/` |
| 项目文档 | `/projects/soul-embers/combat-design/` |
| 游戏 | `/research/sifu/` |
| 游戏栏目 | `/research/sifu/sections/combat-analysis/` |
| 游戏文档 | `/research/sifu/posture-system/` |
| 知识 | `/knowledge/combat-design/input-buffering/` |
| About | `/about/` |

项目与研究文档的 URL 由父 slug 和文档 slug 确定，同一档案的文档 slug 必须唯一。调整文件目录、文章所属栏目或显示标题时，原文章链接继续可用。栏目页使用独立的 `sections/<slug>/` 路径。本文路径是站点逻辑路径，构建按部署 base 正确生成，例如 GitHub 项目站点可能位于 `/levi-portfolio/`。

Markdown 引用：`[输入缓冲](/knowledge/combat-design/input-buffering/)`。渲染时识别站内逻辑路径并添加 base（只添加一次），保持外部链接原样。也允许同文档标题锚点。校验已发布内容的站内引用及锚点，不能指向未发布内容。删除公开词条时须处理相关链接；不生成反向引用。

## 5. 文档质量

原创设计文档应尽量表达设计目标、规则、流程、个人贡献、实际实现、验证/迭代与局限；未实现部分明确标注为计划。研究文章区分机制事实、观察方法、设计意图推断及评价；注明测试版本/平台、来源与观察限制（适用时）。不照搬攻略，不编造数据、素材、个人经历。通用文档不强制固定篇幅或全部章节，按内容组织。

支持标准 Markdown、GFM 表格、代码高亮、KaTeX、Mermaid、图片/GIF、受控视频、PDF 和外部链接。Markdown 图片使用相对于正文文件的路径。对位于 `content/research/<game>/combat/<entry>.md` 的文章，若图片位于同档案的 `assets/input-states.png`，可写 `![输入状态变化图](../assets/input-states.png)`。该图片需存在并已获公开许可。作者无需编写 HTML/JS。流程图需可读，配有必要文字说明。

正文用二级及以下 Markdown 标题组织，目录取自同一批标题。写作时可从本地预览的目录复制章节链接，重名标题会依次带上 `-1`、`-2` 后缀。GIF 使用与图片相同的相对路径语法，PDF 附件可写为 `[阅读检查单（PDF）](../assets/reading-check.pdf)`；视频使用普通 HTTPS 链接。Mermaid 使用标记为 `mermaid` 的围栏代码块，支持切换主题后重绘，源码可展开阅读。

## 6. 发布与本地草稿

1. 在本地更新仓库，避免基于过时内容编辑。
2. 未准备公开的内容与关联素材放入 `_drafts/` 或仓库外，并验证 Git 忽略；不要只依赖 status 字段。
3. 完成后移动到正式目录，设 `status: published`；本地预览，检查资料版权、个人隐私、实际页面与链接。
4. 检查 Git diff/暂存文件，不包含草稿、密钥、私人资料和大文件；经本人明确授权提交并推送 main。
5. GitHub Actions 校验、构建、生成搜索索引并部署；检查公开页面可访问。部署失败不应替换旧版本。
6. 撤回：更改公开状态或移除文件，重新部署并更新搜索；注意公开 Git 历史、缓存、旧下载可能仍保留，撤回不是保密措施。需要修改历史时另行评估并经本人同意。

状态 `draft` 仅控制网站是否生成页面，绝不是权限或保密控制。公开仓库的分支/PR/Actions 日志同样不得含不应公开的材料。Git 记录用于正常版本回滚，不保留工程副本。

## 7. 媒体管理

小型图片、原画（注明性质）、图表、字体和获准公开 PDF 随仓库维护；长视频优先 Bilibili；大 Demo 按需选择对象存储或发布平台，不将引擎工程、原始 PSD/FBX、长视频、安装包直接放进网站 Git 仓库。参考预算：封面 ≤300KB、常规截图 ≤500KB、首页背景 ≤500KB、小 GIF ≤3MB、首屏必要资源 ≤1MB；关键细节可按需放宽并记录理由。

所有资源需有合法公开使用依据。不要直接热链不稳定的 GitHub Raw/Google Fonts 等服务；使用本地优化图片及有效外部视频链接。只输出已发布内容引用的媒体，避免无用资源和草稿泄露。

### 7.1 首页素材来源

- [像素景观](../public/images/home-landscape.webp) 使用内置 ImageGen 生成，作为首页品牌背景。1672 × 941 的 WebP 约 41 KB。
- 首页标题、开场和按钮使用 Sarah Cadigan-Fried 设计的 Jersey 25，取自 Google Fonts 发布的拉丁字符 WOFF2，随站点自托管。[字体源项目](https://github.com/scfried/soft-type-jersey) · [本地字体](../public/fonts/jersey-25-latin.woff2) · [SIL Open Font License 1.1](../public/fonts/jersey-25-OFL.txt)

首页景观的生成提示词

> Use case: stylized-concept. Create one original 16:9 raster background for a retro game-style portfolio main menu. Pixel-art mountain valley at night in a restrained phosphor-green monochrome palette: near-black pine-green sky, a sparse handful of square stars, layered jagged mountain ridges and pine silhouettes, and a quiet narrow lake with understated broken pixel reflections. Strong depth from five or six flat green value bands, crisp hand-placed pixels, no glow or gradients. Keep the upper two-thirds and especially the central region very dark and visually quiet for centered interface text. Place the legible landscape mostly in the lower third with ridges framing the lower sides. The center crop must still read as a landscape on a tall mobile screen. Bleed edge to edge as background artwork. No words, letters, logos, watermark, frame, buttons, UI, characters, or large moon.

### 7.2 研究封面

[VALORANT 研究封面](../content/research/valorant/assets/tactical-study.webp) 是使用内置 ImageGen 生成的原创战术示意图，描绘虚构建筑平面与移动路线。1152 × 648 的 WebP 约 32 KB。生成使用文字提示，成图无游戏标志和实机素材。[OpenAI 输出使用条款](https://openai.com/policies/terms-of-use/#content)

> Use case: stylized-concept. Asset type: wide 16:9 editorial cover for a game-design research portfolio article about spatial control and coordination in tactical shooters. Create an original, fictional, abstract top-down study of a compact architectural space: a graphite architectural plan on a deep blue-black slate background, a few broad walls and intersecting corridors, and a single clean vermilion movement route connecting three small red points. Refined architectural illustration, like a carefully art-directed journal cover. Include restrained shadows, sparse muted sage grid lines, and color separation strong enough to survive a 150-pixel thumbnail. Center the important composition in the middle 75 percent, with purposeful negative space near all edges. Artwork fills the whole wide landscape frame. Use no licensed material, no reference images, no recognizably existing game map or game artwork, no UI or screenshot, no characters or gear, no emblems or logos, no lettering, labels, numbers or watermark.
