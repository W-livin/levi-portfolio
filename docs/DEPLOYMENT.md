# 部署与回滚

## GitHub Pages

完成 [预发布验收](ACCEPTANCE.md#8-发布门槛) 并取得本人授权后，在公开仓库的 **Settings → Pages** 将构建来源设为 **GitHub Actions**。`github-pages` 部署环境仅允许 `main` 部署。账号、仓库名和自定义域名以本人确认的设置为准。[GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

[Pages 工作流](../.github/workflows/pages.yml) 使用 Node 22 和锁文件，依次执行测试、类型与内容检查、双路径隔离验证、生产构建与产物检查。PR 运行检查。`main` 的推送或在 `main` 手动运行成功后才上传 `dist/`，部署任务只使用同一次运行的产物。Pages 的 `origin` 和 `base_path` 决定站点地址与子路径，由平台设置提供。[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

首次成功后，从 Actions 的部署记录打开正式 HTTPS 地址，检查首页、四栏目、长文直达和刷新、404 状态、页面标题和描述、canonical、图片、搜索和结果跳转。记录成功部署对应的提交 SHA。另在可获得的中国大陆无代理宽带与移动网络实际访问，记录时间、网络类型和可达性。未取得实测环境时，在需求矩阵保留阻塞状态。

## 回滚

- B03 可在已有一次成功发布后验收。经授权，在 Actions 的 `main` 工作流手动勾选 `verify_failure_protection` 运行一次。预期构建检查在上传前失败，部署任务被跳过。核对最新成功部署的 ID 与 SHA、主页和代表性子页，并记录失败运行链接。此选项默认关闭。
- 构建或检查失败时，工作流不会进入部署任务。用失败日志定位问题，并确认正式地址仍指向上次成功部署。
- 如果失败来自已上线版本，在干净的本地工作区查看上次成功的提交 SHA 和其后的变更。获得授权后，用 `git revert <有问题的提交>` 生成可审阅的回退提交。多项变更先确认需要回退的范围。
- 本地重新执行测试、检查和构建，核对差异与产物。经授权推送 `main` 后，等待 Actions 部署成功，再核对正式地址和搜索索引。远程历史通过新的提交保留。

## Cloudflare Pages 备选

GitHub Pages 的实际访问不满足需求且经本人授权后，将同一仓库连接到 Cloudflare Pages 测试。正式分支设为 `main`，根目录为仓库根，Node 为 22，构建命令为 `npm run build`，产物目录为 `dist`。设 `LEVI_SITE_BASE=/`，`LEVI_SITE_URL` 使用确认过的正式 HTTPS origin，禁用不需要的预览分支部署。[Cloudflare Pages 构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)

先使用平台提供的地址验证 404、直达和刷新、同源资源、搜索及国内访问。确认替代方案后再处理正式域名、DNS、证书和 canonical。切换失败时保留上一个可用部署，按原平台记录恢复路由和域名设置，并复查 HTTPS 与搜索。
