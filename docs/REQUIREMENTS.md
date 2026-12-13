# 需求追踪矩阵（RTM）

版本：V1.1；状态：已进入实施，按下表记录各阶段当前证据。

## 使用规则

- 本表是 P0/P1 范围的唯一状态追踪表，不替代各专业规范。编号固定；新增需求另设编号，不删除旧记录制造完成状态。S0–S9 见 [ROADMAP](ROADMAP.md)，验收编号见 [ACCEPTANCE](ACCEPTANCE.md)，组件见 [COMPONENTS](COMPONENTS.md)。
- 实施状态：NOT_STARTED / IN_PROGRESS / IMPLEMENTED / BLOCKED / DEFERRED。验收状态：NOT_RUN / PASS / FAIL / BLOCKED / N/A。IMPLEMENTED 不等于验收 PASS；P0 不允许任意 DEFERRED 或 N/A，除验收定义明确的可选子项外。P1 可经明确取舍延后。
- 开工时读取全部规范，按需求编号选择任务；实施后在本表更新相关行的状态及简短证据（路径、测试命令结果、代表性截图或人工检查记录）。不另建重复跟踪表。共享验收项必须覆盖其关联需求的全部条件，才可将相关行标记 PASS。
- 原型文件仅为视觉和交互依据。验收状态根据正式实现和表中所列验证证据填写。

## 矩阵

| ID | 优先级 | 阶段 | 具体要求 | 规范位置 | 验收 ID | 实施 | 验收 | 证据 / 阻塞 |
|---|---|---|---|---|---|---|---|---|
| HOME-01 | P0 | S3 | 首页首次访问逐字显示精确欢迎语，光标闪烁，2–3 秒为目标。 | DESIGN §4.1 | H01 | IMPLEMENTED | PASS | 2026-11-30 本地 Edge 首次访问读到精确欢迎语，验证首字符、闪烁光标与就绪提示。浏览器实测约 2.43 秒。 |
| HOME-02 | P0 | S3 | 点击、触屏、Enter/Space 可跳过；无自动音效；减少动效时立即就绪。 | DESIGN §4.1 | H02,V06 | IMPLEMENTED | PASS | Edge 实测点击、触屏模拟、原生 Enter/Space 和进入后的焦点；减少动效时立即显示主菜单。开场无媒体请求。 |
| HOME-03 | P0 | S3 | 像素自然景观、磷光绿、个人定位、简短简介及四个真实入口；不设置内容聚合流。 | DESIGN §4.2 | H03,V01 | IMPLEMENTED | PASS | 对照原型查看桌面与移动菜单，Edge 加载同源景观和 Jersey 25，320px 核对四按钮未裁切。两种 base 的 HTTP 检查验证四入口。 |
| HOME-04 | P0 | S3 | 同会话回主页不重复开场；直达内页或刷新内页不强制播放。 | DESIGN §4.1 | H04 | IMPLEMENTED | PASS | Edge 验证同会话从 Research 返回首页及刷新不重播，直接进入并刷新研究文档均不触发开场。 |
| NAV-01 | P0 | S2 | 内页共享可操作顶部四栏目、Logo、真实面包屑和简洁页脚；当前项和焦点可辨。 | DESIGN §5 | H05 | IMPLEMENTED | PASS | 两种 base 核对共享链接、面包屑和页脚。Edge 实测面包屑当前项、Logo 回主菜单、跳到正文、320px 栏目折叠菜单及 Esc 焦点恢复。像素 Logo 更新后，已在线上复测同源字体及 320px 触屏返回。 |
| THEME-01 | P0 | S2 | 内页默认深色，浅色切换跨页/刷新持久；首页固定深色；避免闪白。 | DESIGN §2 | H06,D04 | IMPLEMENTED | PASS | Edge 实测默认深色、键盘切浅色、跨页与刷新保持，记录初次内容绘制时浅色已生效。首页固定深色。文档双主题见 DOC-04；Node 测试覆盖历史页面恢复与存储不可用。 |
| LIST-01 | P0 | S4 | Projects 与 Research 共用紧凑单列图文列表，移动端自适应。 | DESIGN §5.1 | P01 | IMPLEMENTED | PASS | 本地浏览器在 1280px 深色及 390px 深浅主题验证 VALORANT 真实封面与无图研究条目的 16:9 空框等宽等高、文字对齐、无横向溢出，两个条目均可进入档案。`npm run verify:s1` 验证两种 base 下的研究封面、占位、拆解类型及项目摘要。 |
| LIST-02 | P1 | S4 | 按品类和设计方向筛选（确实有需求时）；不改变按档案组织的原则。 | PRODUCT §4 | P09 | NOT_STARTED | NOT_RUN | — |
| RECORD-01 | P0 | S4 | 档案展示概览、真实元信息与分类文档索引；长文独立，缺失可选模块隐藏。 | DESIGN §5.2 | P02 | IMPLEMENTED | PASS | VALORANT 的栏目入口位于整块概览下方，栏目页的章节入口使用相同全宽样式。1280px 深色和 390px 浅色实测两页横条宽均等于正文宽，无横向溢出。键盘 Enter 可进栏目，点击章节右端可进正文。 |
| RECORD-02 | P0 | S4 | 新增本地项目、游戏及所属文档自动生成路由、列表与索引，不修改模板。 | CONTENT §2–3 | P03,C01 | IMPLEMENTED | PASS | 隔离样稿仅修改 YAML 和 Markdown，生成美术分析栏目及自命名文章，两种 base 下通过 HTTP 验证路由。仅有草稿的栏目未生成页面。 |
| RECORD-03 | P0 | S4 | 手动 order 优先、相同权重稳定排序；文档按类型分组；发布状态和项目进度分离。 | CONTENT §3 | P04 | IMPLEMENTED | PASS | `npm run verify:s1` 在两种 base 核对栏目顺序、组内 order、同权 slug 排序、当前栏目的文章及独立的项目进度。 |
| KNOW-01 | P0 | S6 | 知识库四一级分类、独立词条、普通超链接，无反向引用；默认 Combat Design，分类状态可刷新和返回。 | DESIGN §5.4 | P05 | IMPLEMENTED | PASS | 两种 base 核对四分类路由、空状态和项目/研究正文的知识链接。切换为紧凑索引后，Edge 在 1440、1024、390、320px 验证分类状态、刷新/返回、词条跳转、中英文名称排版和窄屏换行。 |
| ABOUT-01 | P0 | S6 | 数据驱动单页履历，教育、技能、游戏经历、自评、职业规划、真实简历及联系入口；缺项隐藏。 | DESIGN §5.5 | P06 | IMPLEMENTED | PASS | 首批 About 使用本人确认的姓名与方向，链接到真实研究。Edge 在 390/1440px 核对显示、同源链接和缺项隐藏。六区段、联系锚点和 PDF 下载的组件验收使用隔离样稿。 |
| TRUTH-01 | P0 | S8 | 只使用本人确认的真实作品、履历和研究；计划、推断、实测及占位性质明确。 | CONTENT §5 | P07 | IMPLEMENTED | PASS | 首批正式内容采用本人提供并确认可公开的代表研究与 About 信息。核对正文仅有获准的回合规则表格修正。未提供正式项目和词条的栏目使用空状态，模板留在 Git 忽略目录。 |
| MEDIA-01 | P0 | S5,S8 | 图片和外链来源、许可、alt、真实可达性与协议有效；无未授权资源和伪造实机。 | CONTENT §3.6,§7 | P08,D03 | IMPLEMENTED | PASS | 已核对首篇研究的六条 HTTPS 引用和首批媒体入口。VALORANT 使用[原创战术示意封面](CONTENT.md#72-研究封面)。本地预览和 Pages 产物核对 alt、同源路径与图片字节，原第三方 Logo 留在忽略目录。 |
| MEDIA-02 | P1 | S8 | 按已有真实内容增加长视频、Demo 或下载；大型媒体外置、按需加载、不自动下载。 | CONTENT §7 | P10 | IMPLEMENTED | PASS | 《序间》普通网页包在根路径和 Pages 子路径预览中均通过，用户点击后才请求游戏资源。 |
| DOC-01 | P0 | S5 | 独立文档共享三栏布局：左同级导航、中央正文、右章节目录。 | DESIGN §5.3 | D01 | IMPLEMENTED | PASS | 两种 base 的 HTTP 检查覆盖三类文档和同栏目的当前项。本地浏览器验证桌面及 390px 视口显示「VALORANT / 战斗拆解」，小屏可展开，无横向溢出，面包屑可返回栏目及游戏。 |
| DOC-02 | P0 | S5 | 标题生成目录与锚点；点击正确定位；无目录收起；左栏活动项正确。 | DESIGN §5.3 | D02 | IMPLEMENTED | PASS | Edge 实测重复中文标题的独立锚点、刷新、当前项及顶栏下方定位；无正文分节标题的样稿隐藏目录。390px 点章节后闭合目录并定位。 |
| DOC-03 | P0 | S5 | 支持 Markdown/GFM 表格、图/GIF、代码高亮、KaTeX、Mermaid、受控视频、PDF 与外链。 | CONTENT §5 | D03 | IMPLEMENTED | PASS | Edge 样稿实测表格、PNG/GIF 解码、Shiki、KaTeX、Mermaid 图像及原生源码展开、PDF 请求和外部 HTTPS 视频入口。S9 复测 Mermaid 接近视口时渲染、浅色重绘；正式媒体由 MEDIA-01 跟踪。 |
| DOC-04 | P0 | S5 | 深浅色正文、公式、代码、图表可读；宽表/长代码局部滚动。 | DESIGN §5.3 | D04,V02 | IMPLEMENTED | PASS | Edge 实测两种主题及 Mermaid 重绘。修正 Shiki 低对比度配色，重测含注释与标识符样稿，最低浅色 5.04:1、深色 9.23:1。320px 宽表与长代码在各自容器滚动；实际 200% 缩放无整页横向溢出。 |
| LINK-01 | P0 | S1,S5 | 稳定 slug URL、准确锚点与知识链接；直接访问/刷新；不链接未发布内容。 | CONTENT §4 | D05,C04 | IMPLEMENTED | PASS | 两种 base 的静态产物验证旧文章 URL、栏目面包屑、站内知识链接和正文锚点。非法或未发布的目标阻止构建。正式 VALORANT 文章继续使用 `/research/valorant/combat-design/`。 |
| SEARCH-01 | P0 | S7 | Pagefind 索引四栏目已发布标题、正文、摘要、英文名和标签；排除重复导航、草稿。 | ARCHITECTURE §5 | S01 | IMPLEMENTED | PASS | `npm run verify:s1` 用两种 base 的生产构建验证「美术分析」命中栏目页、四板块文章可检索，以及草稿栏目、导航和搜索界面文字排除。 |
| SEARCH-02 | P0 | S1,S7 | 中文、英文及混合关键词检索命中有意义结果。 | ARCHITECTURE §5 | S02 | IMPLEMENTED | PASS | `npm run verify:s1` 和 Edge 浮层均在两种 base 下命中架势、动作取消、Input Buffering、Boss 和架势 Boss。 |
| SEARCH-03 | P0 | S7 | 全局浮层经按钮与 Ctrl/Cmd+K 打开；Esc 关闭、方向键/Enter、鼠标/触屏及焦点恢复。 | DESIGN §6 | S03 | IMPLEMENTED | PASS | Edge 两种 base 验证按钮、Ctrl/Cmd+K、输入框与结果行的 Esc、关闭按钮、触发处焦点恢复、方向键及 Enter 跳转。1024px 鼠标和 390/320px 触屏模拟可操作。 |
| SEARCH-04 | P0 | S7 | 四板块筛选及全部选项，结果标题、摘要、路径与正确链接；处理空查询、无结果及索引失败。 | DESIGN §6 | S03,S04 | IMPLEMENTED | PASS | Edge 两种 base 验证五个筛选状态、摘要与路径、加载更多、空查询、无结果、同源结果跳转与刷新，以及索引请求 HTTP 503 的提示。正式空站显示暂无已发布内容。 |
| VIS-01 | P0 | S2,S3 | 使用已定主题 token、复古首页与现代内页；以原型校对构图、字号、间距与状态，不用普通模板替代。 | DESIGN §1–4,§8 | V01,V07 | IMPLEMENTED | PASS | Edge 对照生产样稿与原型，核对 1440px 首页、双列表、档案、知识、双主题文档、About 和搜索，以及 390px 的移动状态。手机文档控件纵排并全宽展开。导入正式内容后按受影响范围复测。 |
| VIS-02 | P0 | S2,S5 | 1440/1024/390px 主页面可用；320px 与 200% 缩放基本可读；侧栏依序折叠、导航可达。 | DESIGN §3,§5 | V02,V03 | IMPLEMENTED | PASS | Edge 在四种宽度检查主要路由与文档两级折叠，在实际标签页 200% 缩放下操作章节目录并检查页面无意外横向溢出；移动菜单可达，首页按钮文字未裁切。 |
| VIS-03 | P0 | S2 | 文字目标对比度、焦点、语义标题/标签/alt、键盘操作；不单靠颜色表达。 | DESIGN §7 | V04,V06 | IMPLEMENTED | PASS | 核对双主题正文与导航色值，最低约 5.40:1、5.44:1；代码色值见 DOC-04。Edge 实测 Tab 跳转、焦点环、原生键盘激活、减少动效；四种宽度核对主标题，样稿图片具 alt。 |
| VIS-04 | P0 | S2,S3 | 无明显闪白抖动、阻塞动画、拉伸图片；内容画面原色，动效克制。 | DESIGN §6 | V05 | IMPLEMENTED | PASS | Edge 记录已保存主题生效后的初次内容绘制，对照首页亮相与开场跳过状态。实际封面维持 16:9 等比裁切，无滤镜。首页流星更新后，在线核对开场结束后出现、减少动效设置立即清除、菜单可触达。 |
| CONTENT-01 | P0 | S1,S8 | 本地 Markdown/YAML/Codex 编辑、预览、排序与主动发布，README 可复现，无 CMS。 | CONTENT §6 | C01 | IMPLEMENTED | PASS | 从内容模板实际构建并预览隔离样稿，验证自动生成路由、手动改序、更新、稳定链接和搜索变化。README 记录步骤。正式作品导入见 TRUTH-01。 |
| CONTENT-02 | P0 | S1,S8 | 未公开草稿及资源只留本地忽略目录/仓库外；验证 Git 忽略与发布前 diff。 | CONTENT §1,§6 | C02,C05 | IMPLEMENTED | PASS | 首批内容的暂存范围为获准公开的三个文件，检查常见凭据、邮箱和手机号码格式。`git check-ignore` 与生产预览确认草稿和示例不进入待发布页面及索引。 |
| CONTENT-03 | P0 | S1 | 非 published 内容及未发布父档案的子文档从页面、列表、索引、客户端数据和媒体排除。 | CONTENT §3 | C03 | IMPLEMENTED | PASS | `npm run verify:s1` 在两种 base 核对草稿和未公开父档案的子文档不进入路由、应用产物、媒体或 Pagefind 索引。 |
| CONTENT-04 | P0 | S1 | Schema 验证非法字段、重复标识、父子关系及链接；必要校验失败阻止构建。 | ARCHITECTURE §4 | C04 | IMPLEMENTED | PASS | `npm run verify:s1` 验证非法状态、重复 slug、错误 owner、失效站内链接及锚点、非安全协议会阻止构建。 |
| CONTENT-05 | P0 | S8 | 撤回更新页面和索引及链接；明确历史/缓存无法保证保密。 | CONTENT §6 | C06 | IMPLEMENTED | PASS | 使用隔离子路径构建，处理引用后将文档、词条和素材移入 `_drafts/`，重建确认旧路由及媒体为 HTTP 404，Pagefind 无命中。README 说明历史、缓存和下载可能留存。 |
| SEC-01 | P0 | S1,S9 | 不公开秘密/私人资料/未授权素材；禁止任意 JS、不安全嵌入、计划外登录或服务。 | ARCHITECTURE §8 | C05,C07 | IMPLEMENTED | PASS | 已核对首批正式内容的公开范围、暂存差异与 Pages 子路径产物。仅包含确认的履历字段和研究正文，页面无不受信任嵌入。双路径样稿验证拒绝执行性协议、忽略原始正文脚本、媒体按需访问。 |
| GIT-01 | P0 | S8 | 本地可审查的 Git 回退；不强推、不复制整套工程。 | CONTENT §6 | C08 | IMPLEMENTED | PASS | 2026-11-30 从本地基线 `0b755e0` 临时检出，提交一处 README 测试修改，再执行 `git revert`。回退后的文件树哈希与基线一致，`git diff --exit-code` 通过，恢复 `main` 时工作区干净。 |
| BUILD-01 | P0 | S1,S9 | 锁文件可复现安装；check、build、生产预览通过，dist 仅发布资源。 | ARCHITECTURE §6 | B01 | IMPLEMENTED | PASS | `npm ci --offline`、`npm test`、`npm run check`、`npm run build` 通过，Astro 生产预览五条入口 HTTP 200。 |
| BUILD-02 | P0 | S1,S9 | Pages 项目子路径及根域配置下页面、媒体、搜索、刷新均正确；不硬编码账户。 | ARCHITECTURE §7 | B02 | IMPLEMENTED | PASS | `npm run verify:s1` 在两种 base 核对页面、刷新、图片、Pagefind 与结果链接。S9 新增 canonical、OG 分享地址、favicon、404 产物与 HTTP 404 正文。 |
| DEPLOY-01 | P0 | S9 | 授权后 main 触发 Actions 校验、构建、索引及部署；失败不覆盖成功版本。 | ARCHITECTURE §6–7 | B03 | IMPLEMENTED | PASS | `f7c5a88` 的[正常运行](https://github.com/W-livin/levi-portfolio/actions/runs/46424632743)通过云端测试、双路径隔离检索、产物检查及部署。[受控失败运行](https://github.com/W-livin/levi-portfolio/actions/runs/46425054083)在上传前按预期失败，上传及部署跳过。部署 ID `8166576889` 与 SHA 保持一致，首页、Projects、Knowledge 子路由 HTTP 200 且页面 SHA-256 与失败前一致。 |
| DEPLOY-02 | P0 | S9 | HTTPS、正式地址、直接路由、404、页面 title/description；未购域名时仅域名项 N/A。 | ARCHITECTURE §7 | B04 | IMPLEMENTED | PASS | 默认地址实测 HTTP 301 到 HTTPS、主要路由 HTTP 200、自定义 404 和 canonical。首批正式内容[部署成功](https://github.com/W-livin/levi-portfolio/actions/runs/46428301528)，Edge 390/1440px 复测研究、About、同源资源、直达刷新和真实搜索结果。 |
| PERF-01 | P0 | S2,S9 | 核心字体、CSS、JS、搜索及图片同源，自托管而非易失效 CDN。 | ARCHITECTURE §8 | B05 | IMPLEMENTED | PASS | Edge Network 冷缓存核对首页字体和景观、内页 CSS/JS、样稿图片、KaTeX 字体和按需 Mermaid，均同源。Pagefind 在输入后才请求同源索引。 |
| PERF-02 | P0 | S9 | 首屏关键资源目标 ≤1MB；非首屏懒加载，超预算说明与优化。 | ARCHITECTURE §8 | B06 | IMPLEMENTED | PASS | Edge 关闭缓存，在 1440/390px 测量九个样稿路由，均低于 1 MB。Mermaid 接近视口才载入，正文图片懒加载，PDF/视频首屏无请求。首批正式预览复测 About 约 44 kB、研究正文约 52 kB。 |
| DEPLOY-03 | P0 | S9 | 授权部署后实际国内无代理网络测试；不可获得网络记 BLOCKED，不能伪造通过。 | ARCHITECTURE §7,§9 | B07 | IMPLEMENTED | PASS | 2026-11-30 21:32（北京时间），中国教育科研网校园 Wi‑Fi。Edge 显式禁用代理，同一浏览器实测前后出口均为中国大陆 AS4538。正式站首页、同源图像与字体、四入口、研究档案及正文刷新、About、两条实际搜索与跳转均正常。首批无视频入口，移动网络未覆盖。 |
| DEPLOY-04 | P0 | S9 | 记录回滚与 Cloudflare 备选迁移；无授权不购买或更改外部服务。 | ARCHITECTURE §7 | B08 | IMPLEMENTED | PASS | `docs/DEPLOYMENT.md` 记录按成功 SHA 查找回退范围、审阅回退、重新部署和 Cloudflare Pages 根域配置；同工程根路径与子路径均已本地验证。 |
| SCOPE-01 | P0 | S0,S9 | 无 CMS、OAuth、数据库、评论、注册、私人工作区、在线实验、知识图谱等额外功能。 | PRODUCT §4.1 | C07,V07 | IMPLEMENTED | PASS | 核对生产样稿路由、依赖、页面与 Edge 网络，功能范围与产品规范一致。核心交互和视觉对照证据见 VIS-01 与 SEC-01。 |

## 完成门槛

每阶段退出前核对本阶段适用需求及验收；跨阶段需求可先记录部分证据，但最终 PASS 需完整条件。部署分为预发布批准门槛（本地 P0 验收、隐私与构建检查、授权）及上线后最终验收（B03/B04/B07 等实测），不得将待部署项写为 PASS。所有 P0 达到 IMPLEMENTED + PASS（或验收明确允许的可选子项 N/A）且已获发布授权，才能声明正式交付完成。

2026-12-01 内容增量（LIST-01 / P01、RECORD-01 / P02）：两份档案和正文通过内容检查，生产 HTML 中两条列表 → 档案 → 栏目 → 正文链接及 WebP 产物已核对。Pagefind 直接写入 dist 时遇到拒绝访问，改用临时输出后生成索引并复制回产物。浏览器预览端口访问受限，本次新增内容的视觉复核 BLOCKED。

2026-12-01 Research 内容增量（LIST-01、RECORD-01、RECORD-03 / P01、P02、P04）：内容校验与 Astro 静态构建通过。逐篇核对六条带 GitHub Pages base 的列表 → 档案 → 栏目 → 正文链接，以及正文标题和表格。端口回环连接返回 EACCES，浏览器视觉预览未验证。

2026-12-01 Projects 总案（RECORD-01 / P02、RECORD-03 / P04）：两份正文使用 design-document 栏目。内容校验、Astro 子路径构建及两条列表至正文链接检查通过，产物包含对应标题与设计表格。

2026-12-01 Research 封面增量（LIST-01、RECORD-01、MEDIA-01）：三张用户提供的 JPG 已核对，补全 coverAlt。内容校验通过，GitHub Pages base 下三个封面路径解析正确。浏览器实际视觉未复核，沿用此前端口访问受限的记录。

### 2026-12-07《序间》本地增量

| 需求与验收 | 状态 | 证据 |
|---|---|---|
| LIST-01、RECORD-01–03、DOC-01–04、LINK-01、VIS-02 / P01–P04、D01–D05、V02–V03 | 本地 PASS | Edge 在根路径和模拟 `/levi-portfolio/` 检查 Projects 首行与 Logo、档案快捷链接、全宽栏目、三栏 GDD、六章目录定位、直接刷新、双主题及美术图片。1440、1024、390、320px 检查相关布局。 |
| MEDIA-02、SEARCH-01、BUILD-02、PERF-02 / P10、S01、B02、B06 | 本地 PASS | 点击试玩之前无游戏请求，禁用缓存时项目首屏约 126 kB。Edge 桌面键盘和移动触屏分别完成首关、刷新结算、进入次关并返回档案；普通入口无测试按钮。Pagefind 查询「团花成锦」命中文档，试玩产物在索引后复制。 |
| BUILD-01、CONTENT-02–03 / B01、C02、C03、C05 | 本地构建及发布范围 PASS | `npm test`（作品集 9 项、独立游戏 145 项）、`npm run check`、`npm run build` 通过。公开内容为项目 YAML、两篇 Markdown、六张展示图及普通试玩包。检查试玩包文件名单、选用图片 EXIF、文本中的常见凭据和联系信息格式。旧规格、安装包、教师版、源码和其它草稿留在本地。 |
| TRUTH-01、MEDIA-01、DEPLOY-01–03 / P07、P08、B03、B04、B07 | B03、B04 及大陆 Wi‑Fi PASS；移动数据网络 BLOCKED | 2026-12-07 13:44（北京时间），发布提交 `f450377` 的构建、校验和部署成功。Edge 禁用代理，中国大陆 WLAN 出口。正式地址的项目列表、GDD 和美术直达及刷新、媒体、Pagefind、404 与试玩均正常。1440px 键盘和 390px 触屏模拟完成首关，刷新后继续至次关。试玩入口、主 JS 与许可文件的在线字节哈希匹配本地产物。当前环境无移动数据网络。[部署记录](https://github.com/W-livin/levi-portfolio/actions/runs/47758231868) |

### 2026-12-13《潮汐档案》项目与实机视频

| 需求与验收 | 状态 | 证据 |
|---|---|---|
| TRUTH-01、MEDIA-01 / P07、P08 | 本地核对通过 | 从当日游戏工作区导出 `0.5.4-portfolio.20261213`。启动 120 帧及写档、败北、重启、短刃自动首通（种子 22，20 间战斗房）和挑战读档通过。实测「回笔」锁定 334 ms、前摇 985 ms，刀气试练第三刀产生四道刀气。封面和六张正文截图来自新 PCK 脚本截帧，已核对项目素材清单、alt 与 WebP 元数据。真人时长、手柄和持续性能待测。 |
| LIST-01、RECORD-01–03、DOC-01–04、LINK-01、VIS-02、SEARCH-01–02 / P01–P04、D01–D05、V02–V03、S01–S02 | 本地 PASS | Edge 在模拟 `/levi-portfolio/` 核对列表、档案、栏目、双文档、目录定位与刷新。1440、1024、390、320 px 深浅主题抽查无整页横向溢出，320 px 连段表完整可见。搜索「折名典藏员」「精准闪避」与 Tidal Archive 命中对应页面。 |
| MEDIA-02、BUILD-01–02、PERF-02 / P10、B01、B02、B06 | 本地 PASS | 9 项网站测试、类型检查、内容校验、生产构建及样稿排除检查通过。根路径无包时无下载入口，错包校验失败。子路径实测点击前无 ZIP 请求，下载 170675344 字节，SHA-256 与指定包一致，压缩包 10 个文件逐一核对。项目页资源约 107 kB，正文实机图按需加载。 |
| MEDIA-01–02、RECORD-01、VIS-02、PERF-02 / P02、P08、P10、V02、B06 | 本地 PASS | 02:42 实机视频含画面字幕，配乐署名见 MP4 和发行说明。Edge 在 1440、1024、768、390、320 px 预览中核对排版，首屏约 113 kB，点击前没有 MP4 请求。键盘播放、三个章节定位、触控直达首领、加载失败提示、无脚本链接及搜索跳转通过。完整 Pages 产物约 94 MB，仅含一份视频，未含 Windows 包。 |
| DEPLOY-01–03 / B03、B04、B07 | 已授权，待线上复核 | 构建读取固定版本视频，核对 SHA-256，在生成搜索索引后将 MP4 复制到同源路径。 |
