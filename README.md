# Levi's Portfolio · Plan V1.1

面向游戏行业招聘的个人作品集，战斗策划为主、系统策划为辅。本站使用 Astro、TypeScript、Markdown/YAML 和 Pagefind。当前工程阶段见 [ROADMAP](docs/ROADMAP.md)。

## 本地开发

使用 Node.js 22.12 或更新的受支持 LTS 版本。

全站提供两款网页试玩。检查和构建前，请按[部署说明](docs/DEPLOYMENT.md#网页试玩包)设置 `LEVI_INTERLOCK_DEMO_DIR` 和 `LEVI_CLOCK_OUT_DEMO`，分别指向《序间》解包目录和《准点下班！》4.3.2 单文件版。两款游戏均在搜索索引完成后写入站点，点击「立即试玩」才会加载。

```powershell
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
```

`npm run build` 校验内容，以 Astro 生成 `dist/` 并建立 Pagefind 索引。`npm run verify:s1` 使用系统临时内容目录、被 Git 忽略的 `.astro/` 临时产物和环回端口，验证根路径、GitHub Pages 子路径、内容与搜索。测试数据不会写入 `content/` 或 `dist/`。正式站点的 base 由 `LEVI_SITE_BASE` 配置，默认为 `/`，项目站点可设为 `/levi-portfolio/`。正式站点地址确认后可配置 `LEVI_SITE_URL`。

运行 `npm run preview:sample` 可预览阅读样稿、四类知识索引和履历样稿。命令打印三个直达链接，Ctrl+C 关闭预览。样稿和下载用的示例 PDF 在独立临时目录构建。

运行 `npm run preview:interlock` 可打开隔离的生产预览，核对《序间》项目档案、GDD、美术和试玩。游戏的静态资源在生产构建阶段写入，试玩请使用生产预览。

《潮汐档案》在 Pages 构建时从 [GitHub Release](https://github.com/W-livin/levi-portfolio/releases/tag/tidal-archive-video-2026-12-13) 获取实机视频。要预览播放器，请将 `LEVI_TIDAL_VIDEO` 设为仓库外 `TidalArchive-Levi-Web.mp4` 的绝对路径，运行 `npm run build` 和 `npm run preview`。未设置时显示静态封面。章节与文件摘要见 [standalone.ts](src/lib/standalone.ts)。

《潮汐档案》的 Windows Demo 是独立的可选下载。仅本地预览下载入口时，将 `LEVI_TIDAL_DEMO_ZIP` 设为仓库外的 `TidalArchive-20261213-windows-x64.zip` 绝对路径。两份文件分别校验 SHA-256，在 Pagefind 索引完成后复制。常规 Pages 工作流只提供视频，隐藏下载按钮。

搜索依赖生产构建生成的 Pagefind 索引。可在 `npm run preview` 或 `npm run preview:sample` 的内页点击顶栏搜索，或按 Ctrl/Cmd+K。正式内容为空时，搜索会提示暂无已发布内容。

## 本地内容维护

1. 从 [内容模板](docs/CONTENT_TEMPLATES.md) 复制所需文件到 `content/_drafts/` 或仓库外。草稿与关联素材保存在同一处。`git check-ignore -v -- content/_drafts/` 可核对 Git 忽略规则。
2. 审阅本人贡献、素材授权、隐私和链接。确认可公开后，将文件和所用素材放入 `content/` 对应正式目录，并显式设为 `status: published`。项目或研究子文档要求父档案也已发布。
3. 执行 `npm run check`、`npm run build` 和 `npm run preview`。点开栏目、档案、正文与附件，检查搜索能找到新内容。维护时保留原 `slug`，通过 `order` 排序，数字越小越靠前。同权重按 `slug` 排序。改完再次构建和预览。
4. 正式发布前审阅 `git status --short`、`git diff` 和 `git diff --cached`。逐一打开新增文件，确认它们也在公开范围内。提交、推送与部署须取得本人授权。
5. 撤回时，先处理其他公开文稿中的站内引用与锚点，再移除内容或设为 `draft`。未公开稿件与关联素材移回 `content/_drafts/` 或仓库外。重新构建后，验证对应页面、媒体和搜索结果均已移除。旧 Git 历史、访问缓存和已下载文件可能仍保留公开过的内容。

## 内容与设计依据

按 [内容规范](docs/CONTENT.md) 放置已确认可公开的素材与内容。未公开稿件及关联素材只放在被 Git 忽略的 `content/_drafts/` 或仓库外。本地开发与外部发布的权限见 [AGENTS.md](AGENTS.md)。

- [产品](docs/PRODUCT.md) · [设计](docs/DESIGN.md) · [架构](docs/ARCHITECTURE.md) · [组件](docs/COMPONENTS.md)
- [验收](docs/ACCEPTANCE.md) · [需求矩阵](docs/REQUIREMENTS.md)
- [视觉原型索引（13 张 SVG + 2 个交互 HTML）](docs/prototypes/README.md) · [主页交互](docs/prototypes/interactive/home.html) · [内页交互](docs/prototypes/interactive/inner-pages.html)
- [部署与回滚](docs/DEPLOYMENT.md)

原型为视觉和交互对照，示例封面、履历、研究内容和数据只用于演示。正式素材、字体与实际部署和网络仍待验证。
