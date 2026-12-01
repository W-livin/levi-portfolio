# Levi's Portfolio — 技术架构

版本：V1.1  
状态：技术方案已定，工程基础的实测结果见 [ROADMAP](ROADMAP.md) 和 [REQUIREMENTS](REQUIREMENTS.md)  
依赖：[PRODUCT.md](PRODUCT.md) · [CONTENT.md](CONTENT.md) · [DESIGN.md](DESIGN.md)

## 1. 架构原则

静态优先、单仓库、文件驱动、可移植部署。公开访客不需要 GitHub 账号、数据库、认证服务、运行时 GitHub API 或自建后端。本地编辑内容，由 GitHub Actions 构建并部署。取消此前讨论的 Decap CMS、OAuth、管理员后台及双端内容同步。

```text
本地 Markdown/YAML/素材 + 网站源码
        │ 本地校验、预览、人工确认发布
        ▼
GitHub 公开单仓库（main）
        │ GitHub Actions
        ▼
内容校验 → Astro 静态生成 → Pagefind 索引 → 产物检查
        │
        ▼
GitHub Pages（首选） / Cloudflare Pages（备选）
        │
        ▼
默认站点地址或自定义域名 + HTTPS
```

## 2. 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Astro（static 输出）+ TypeScript |
| 样式 | 原生 CSS + CSS Variables，主题 token |
| 内容 | Markdown、YAML、Astro Content Collections 或统一轻量 loader |
| Schema | Zod（优先复用 Astro 内容校验能力） |
| 文档 | GFM、Shiki、KaTeX、Mermaid |
| 交互 | Astro + 必要的原生 TypeScript/浏览器 API |
| 搜索 | Pagefind，构建后静态索引 |
| 版本 | Git + GitHub 公开单仓库 |
| CI/CD | GitHub Actions |
| 托管 | GitHub Pages 首选、Cloudflare Pages 备选 |
| 媒体 | 小型资源随站点；视频 Bilibili；大文件按需对象存储/发布平台 |

首版不引入全量 React/Vue SPA、数据库、登录服务或独立 CMS。实际版本在工程初始化时选取相互兼容的稳定版本及受支持 Node.js LTS，提交锁文件，不凭规划猜测未来版本。新增依赖须有明确用途。

## 3. 工程组织

```text
levi-portfolio/
  AGENTS.md
  README.md
  docs/
    PRODUCT.md
    DESIGN.md
    CONTENT.md
    ARCHITECTURE.md
    ROADMAP.md
    ACCEPTANCE.md
    REQUIREMENTS.md
    COMPONENTS.md
    prototypes/                  # 设计基准，不部署
  content/                      # 详见 CONTENT.md
  src/
    pages/                      # 静态路由与页面数据
    layouts/                    # 首页、通用外壳、三栏文档
    components/                 # 列表、档案、导航、搜索、媒体等
    styles/                     # tokens、主题、排版、响应式
    scripts/                    # 首页状态、搜索、主题交互
    lib/                        # 内容、URL、资源、安全处理
    content.config.ts           # 或 Astro 版本对应位置
  public/                       # 仅明确允许公开的固定资源
  scripts/                      # 校验、链接检查及构建辅助
  tests/                        # 精简必要的自动化测试
  .github/workflows/             # CI/CD
  astro.config.mjs
  package.json
  package-lock.json
  tsconfig.json
  .gitignore
```

V1.1 规划包已按目标结构放置：`AGENTS.md` 在根目录，其余八份规范与原型置于 `docs/`。保留相对路径；禁止将 `docs/prototypes/` 整体复制进公开站点构建产物。无需为空功能建立目录。`public/` 会被静态复制，严禁把内容源/草稿/私钥整体放入其中；`content/_drafts/`、环境密钥、缓存、构建产物和临时测试文件加入 `.gitignore`。

## 4. 内容生成与渲染

### 4.1 数据管线

读取内容 → Schema 校验（字段、slug、重复标识、所属关系、状态、资源引用）→ 过滤非发布内容 → 构建统一对象索引 → 静态路由和页面 → 生成 Markdown 目录及链接 → 输出已发布引用的媒体 → 搜索索引。

- `Project`、`Game`、`Document`、`Knowledge`、`Profile` 共用内容访问层；`Link/Media` 为辅助结构。
- 项目和游戏共用横向列表、档案布局；各文档共用三栏文档布局和渲染管线。
- 栏目由已发布子文档及父档案的栏目配置生成，独立目录路由纳入站内链接校验。文档保持原有 URL，面包屑包含栏目链接。草稿不进入 HTML、JS、JSON 或搜索索引。配置与手动排序详见 CONTENT。
- 支持标题稳定锚点、站内引用、媒体引用及跨文档导航。生成阶段检查目标是否存在、大小写及部署 base 是否正确。

### 4.2 Markdown 扩展

GFM 表格、Shiki 高亮、KaTeX 公式、Mermaid 流程图、带 alt/图注图片、视频/PDF/Demo 链接。优先构建时处理公式和图表；若 Mermaid 需要客户端渲染，仅在相关文档按需加载，固定安全配置并验证深浅主题，失败时保留可识别的原始内容。视频采用白名单 URL 的受控组件或普通链接，避免 Markdown 任意 HTML/JS 执行，外部链接处理安全属性。具体插入语法在技术验证后写入 CONTENT。

### 4.3 主题与首页状态

默认深色；内页主题偏好存本地存储，首页保持深色；存储不可用时降级默认值。首页开场使用会话状态，内页直接访问不依赖首页 JS；减少动效模式及键盘可用。页面为真实可分享链接，不把所有路由塞进客户端单页状态。JS 关闭时仍尽量提供可导航内容，搜索/动效可降级。

## 5. 全站搜索

Pagefind 在 Astro 产物上构建索引，输出至站点同源静态目录。自定义搜索浮层提供栏目筛选、结果摘要与直接跳转，索引字段包括标题、正文、英文名、摘要与标签；通过 metadata/filters 标注板块及路径。About 正文可检索，页脚、导航、开场和无关重复文本排除。只索引发布页面，避免草稿内容和无关资源。

启动阶段验证中文及混合语言查询（架势、动作取消、Input Buffering、Boss）、URL base、首次索引资源请求、移动端与键盘交互。Pagefind 具体版本若无法满足基本中文检索，先评估配置/分词方案，报告不足并提出最小替代方案，不擅自引入远程搜索服务。

## 6. Git 与发布

公开仓库建议名 `levi-portfolio`；main 对应正式发布。单人项目保持轻量分支，可按需建立短期 feature 分支，但公开仓库中的任意分支、PR 与日志都不能保存非公开草稿或隐私资料。所有未公开草稿仅本地存储。提交前检查 diff、暂存区与忽略规则；仅在本人明确授权下推送/发布。发布状态只控制页面可见性，不等于仓库内容保密。

建议定义以下脚本（具体命令在实现时统一到 package.json/README）：

| 命令 | 职责 |
|---|---|
| `npm run dev` | 本地开发预览 |
| `npm run check` | 类型、内容结构及必要静态检查 |
| `npm run build` | 校验、静态生成、Pagefind、产物检查 |
| `npm run preview` | 查看生产构建产物 |
| `npm test` | 针对稳定核心逻辑的必要测试（如已建立） |

CI 使用锁文件执行可复现安装（如 npm ci），PR（若使用）只校验/构建，不发布；main 的更新或明确触发的正式工作流才部署。任何必要检查失败则终止发布，保留上一成功部署版本。Pages 工作流使用受支持的官方构建/上传/部署 Actions，权限最小化（仅部署任务需要 Pages 写入与身份令牌权限），并设置部署并发控制。禁止使用仓库 token 写入前端。

## 7. 部署方案

### 7.1 GitHub Pages（首选）

公开仓库使用免费 Pages，无需学生认证或 GitHub Pro 来满足私有仓库部署。实施时在仓库设置中选择 GitHub Actions 作为 Pages 构建来源；生成 `dist/` 后发布，而非把源码或全部内容目录作为站点根。仓库名/账号由本人实际提供；项目站点默认地址形式为 `https://<username>.github.io/levi-portfolio/`，若选择用户站点仓库则根路径不同。

Astro 的 `site` 与 `base` 由部署目标配置。导航、图片、Markdown 内部链接、Pagefind 资源/返回 URL、favicon、canonical、404 与 sitemap（如启用）必须正确适配子路径与根域；不能硬编码账号或域名。静态页面直接访问/刷新不依赖 SPA fallback。配置公开正式站点的 HTTPS、网页标题、描述、分享信息及必要 sitemap/robots。未买域名前使用 Pages 默认地址。

### 7.2 Cloudflare Pages（备选）

若 GitHub Pages 国内访问无法满足验收，可将同一仓库连接到 Cloudflare Pages，使用 `npm run build`、输出 `dist/`、正式分支 main；配置相应根 base。禁用不需要的预览部署。迁移时检查链接、canonical、搜索和 DNS，不重写页面。Cloudflare 同样不保证中国大陆访问体验；必要时另评估香港/大陆合规托管，未经用户确认不产生费用或备案承诺。

### 7.3 自定义域名

正式名称和域名待本人决定，不预先购买。先验证默认域名；需要自定义域名时按平台要求配置 DNS、域名验证、HTTPS 和 canonical，避免同时多个正式地址互相冲突。基础托管预计可使用免费方案，域名、大型媒体及未来服务按实际报价决定；不承诺永久免费。

## 8. 安全、资源与性能

- 公开仓库不是秘密存储。所有草稿、私人笔记、未经授权项目资料、密钥、含敏感个人资料的简历版本必须在提交前排除；Git 历史和缓存不保证可删除。凭据使用平台 secret；如泄露立即撤销/轮换并单独处理历史。
- 生产产物只包含可公开的内容/资源、站点脚本与必要元数据；构建时扫描禁止目录和已知测试草稿标记；不在构建日志输出正文或秘密。
- 静态核心资源同源自托管，字体子集/系统回退，图片优化、懒加载非首屏，视频不自动播放；大型下载不预加载。
- 基于设计预算控制首屏资源 ≤1MB（参考目标，实际测量，外部媒体按需加载）。避免大量依赖和重复资源。
- 前端禁用不可信 HTML/JS，验证外链协议；无自建用户数据库/后台；GitHub 开启双重认证由本人操作。

## 9. 实施前待验证事项

| 事项 | 验证方法 | 失败处理 |
|---|---|---|
| Astro 内容模型 | 小量测试档案、子文档、词条及发布过滤 | 调整 loader/Schema，保持内容语义 |
| 文档渲染 | 检查公式、Mermaid、表格、链接、两种主题 | 精简扩展，记录限制 |
| Pagefind | 本地生产构建测试中英文、筛选、base | 调整配置或提出替代方案 |
| Pages 部署 | 公开仓库与 Actions 设置、子路径/根域直接访问 | 修正 base 和工作流；备选 Cloudflare |
| 国内访问 | 无代理网络实测，包括核心图片/字体/搜索和外部视频 | 优化、自托管或评估迁移 |

Decap 兼容性、OAuth 服务、私有仓库 Pages 套餐均因架构变更退出验证范围。公开仓库和本地草稿隔离是新方案的明确限制。Plan 阶段未执行工程验证、建仓、域名注册或部署。
