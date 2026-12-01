# 组件与交互契约

版本：V1.1；仅规定正式实现行为与责任，不要求照搬原型 HTML 或其假数据。关联：[需求追踪](REQUIREMENTS.md) · [设计规范](DESIGN.md) · [视觉原型](prototypes/README.md)。

## 1. 公共组件

| 组件（建议名） | 输入/数据源 | 输出、行为与边界 | 需求 |
|---|---|---|---|
| SiteShell / TopNav | 当前路径、栏目、主题偏好 | 固定可用导航、Logo 返回主菜单、当前项下划线、搜索与主题；移动折叠菜单，真实链接 | NAV-01,THEME-01,VIS-02 |
| Breadcrumb | 当前路由和内容对象 | 真实上级逻辑路径，部署 base 统一处理 | NAV-01,LINK-01 |
| Footer | 已确认站点配置 | 版权和有效联系/外链；缺项不显示 | NAV-01,ABOUT-01 |
| BootScreen | 会话标记、减少动效偏好 | 状态 idle/typing/ready/exiting/done；点击、Enter/Space 可立即退出；完成才记录会话；直接内页不进入；无音效 | HOME-01,HOME-02,HOME-04 |
| HomeMenu | 已确认品牌文案、四路由、像素背景 | 单屏四入口；窄屏换两列/纵排；hover/pressed/focus；真实 anchor | HOME-03,VIS-01 |
| ThemeToggle | 当前偏好 | 读写本地存储；默认 dark；故障回退；不影响首页 | THEME-01 |

## 2. 内容组件

| 组件 | 数据来源 | 输出、状态、约束 | 需求 |
|---|---|---|---|
| ArchiveList / ArchiveRow | 已发布 Project/Game，稳定排序 | 紧凑单列，左侧显示 16:9 封面缩略图。研究条目缺图时预留同尺寸空框，无图的项目使用整行文字。全行链接到详情，移动端缩小缩略图，空列表显示说明 | LIST-01,RECORD-02,RECORD-03 |
| ArchiveDetail | 父档案、已有内容的栏目、有效媒体 | 概览、元信息、可选真实演示、栏目入口，空模块隐藏 | RECORD-01,RECORD-03,MEDIA-02 |
| DocumentIndex | 有序的栏目或文章链接 | 详情页显示栏目名称，栏目页显示文章标题 | RECORD-01,RECORD-03,CONTENT-03 |
| DocumentLayout | Document/Knowledge、同级对象、标题树 | 左栏显示当前栏目或知识分类的文章，中间正文，右侧本文目录。桌面侧栏固定，窄屏先收右栏再收左栏 | DOC-01,DOC-02,VIS-02 |
| MarkdownBody | 校验后 Markdown | GFM、代码、公式、Mermaid、图片、视频/下载链接；安全协议与 URL base；宽内容局部滚动；不得执行任意脚本 | DOC-03,DOC-04,LINK-01,SEC-01 |
| TableOfContents | 正文标题与锚点 | 真实标题锚点；定位不被固定导航挡住；当前项可辨；移动展开/收起 | DOC-02,VIS-02 |
| KnowledgeIndex | 四分类、已发布词条 | 默认 Combat Design，分类状态可通过 URL 访问、刷新、返回。词条紧凑单列展示，中英文名可并排，详情使用普通链接 | KNOW-01 |
| AboutPage | Profile 和游戏经历、已发布链接 | 单页履历分区、真实信息、无虚构能力评分；缺失可选文件/联系信息隐藏 | ABOUT-01,TRUTH-01 |
| Media | 已公开素材、来源与 alt、有效链接 | 不拉伸；非首屏懒加载；播放/下载按用户动作触发；失败提供合理说明或链接 | MEDIA-01,MEDIA-02,PERF-02 |

## 3. 搜索契约

SearchDialog + PagefindAdapter + SearchResultList 采用静态索引，不使用原型内的固定数据。状态 closed / idle / loading / results / empty / error；输入或筛选变化重置选中项，过时请求不得覆盖新结果。Ctrl/Cmd+K 或按钮打开，焦点移到输入框；Esc/关闭返回触发控件；方向键改变活动结果，Enter 打开当前真实 URL；点击、触屏、Tab 也可操作。分类为全部及四栏目，显示标题、摘要、路径。索引只包含发布内容；错误时不伪造结果。需求 SEARCH-01–04。

## 4. 实现边界

组件名、函数签名可按 Astro 实际实现调整，禁止改变输入数据语义、功能行为、已确认布局及验收标准。优先 Astro 组件 + 原生 TS/CSS；不同页面共用数据加载、URL 生成、媒体、主题与渲染管线。原型中的示例内容、路径、临时 Replay 按钮及 hash 导航仅用于交互演示，不可进入正式网站；正式路由按 CONTENT，搜索按 Pagefind，不使用 fixture 冒充。

## 5. 断点与关键状态

桌面 1440px 三栏；1024px 右目录折叠；390px 左栏和顶部导航折叠、正文单栏；320px/200% 缩放可操作。具体断点可按实际内容微调，必须满足对应行为。按钮 hover/pressed/focus、搜索空/无结果/错误、缺图、空分类、无目录、媒体失败、无 JS/存储不可用的合理降级均需覆盖。交互不允许以静态截图代替。
