# kotodama 言灵

[![GitHub Pages](https://github.com/YunYouJun/kotodama/actions/workflows/gh-pages.yml/badge.svg?branch=main)](https://github.com/YunYouJun/kotodama/actions/workflows/gh-pages.yml)
[![Cloudflare Workers](https://github.com/YunYouJun/kotodama/actions/workflows/cloudflare.yml/badge.svg?branch=main)](https://github.com/YunYouJun/kotodama/actions/workflows/cloudflare.yml)

> 💬 掌控言灵的魔法，一个优雅的纯静态评论管理后台

- Demo 预览: <https://kotodama.yunyoujun.cn>
- 备用：<https://kotodama.elpsy.cn>

kotodama 是一个纯静态的站点，您可以 fork 其自行部署，也可以直接使用已部署的 `kotodama.yunyoujun.cn` | `kotodama.elpsy.cn` 站点。

> `kotodama.yunyoujun.cn` 与 `kotodama.elpsy.cn` 均纯静态托管于 Cloudflare Workers Static Assets（[GitHub Pages](https://github.com/YunYouJun/kotodama/actions/workflows/gh-pages.yml) 作为备用），代码将始终保持开源，不会也无法获取您的用户名密码，请放心使用。

## Features

- 💬 **Kotodama 言灵 · 支持 Waline / 云言**（通过 `src/providers/` 多后端适配器平权接入 [Waline](https://github.com/walinejs/waline) 与云乐坊「云言」`/v1/comments/manage/*`）
- ⚡️ [Vue 3](https://vuejs.org/), [Vite 8](https://vite.dev/), [Vue Router 5](https://router.vuejs.org/), [Pinia 4](https://pinia.vuejs.org/), [UnoCSS](https://unocss.dev/), [pnpm](https://pnpm.io/)
- 🎨 基于 [YunLeFun Design](https://github.com/YunLeFun/design)（`@yunlefun/ui` & `@yunlefun/vue` + [Reka UI](https://reka-ui.com/)），零 Sass、零重型 UI 库依赖，支持晴空浅色与夜空深色双主题、Vite SSG 预渲染与中英双语切换

## Waline

- 适配 [Waline](https://github.com/walinejs/waline) 后台管理
  - 已实现：登录 / 注册（支持按需 Google reCAPTCHA v3）、评论状态审核（已通过 / 待审核 / 垃圾）与归属筛选、防抖关键字与当前页检索、Markdown 实时预览与内联编辑、回复、分页、删除二次确认、个人资料与密码修改
  - Todo: GitHub OAuth 登录、批量操作

> More info see [#552 | Waline](https://github.com/walinejs/waline/issues/552)

## 自行部署

> 推荐直接使用 [kotodama.yunyoujun.cn](https://kotodama.yunyoujun.cn) 或 [kotodama.elpsy.cn](https://kotodama.elpsy.cn)。如果您不放心，也可以自行部署，但可能需要自己记得更新。

```bash
# fork 或直接 clone 本项目
git clone https://github.com/YunYouJun/kotodama

cp .env.example .env
```

配置 `.env` 中的 `VITE_API_BASE_URL` 环境变量为您的 Waline 后台地址，例如 `https://waline.xxx.xxx`。

### 自行构建

环境要求：Node.js >= 24.15.0，pnpm 12。

```bash
# 安装依赖
pnpm install

# 构建产物
pnpm build
```

将 `dist` 下的静态文件托管于您的服务器。

### GitHub Actions

Fork 本项目。

进入 `Settings/Pages` Source 设置 Branch 为 `gh-pages`，以启用 GitHub Pages。

进入 `Actions`，触发 GitHub Page Workflow run。

> `.github/workflows/gh-pages.yml` 文件将会自动触发构建，并将构建产物推送至 `gh-pages` 分支。

如果您需要自定义域名，请修改项目中 `public/CNAME` 文件内容为您自己的域名。

### Cloudflare Workers

项目已配置 [cloudflare.config.ts](cloudflare.config.ts) 与 [`.github/workflows/cloudflare.yml`](.github/workflows/cloudflare.yml)，基于 Cloudflare Workers Static Assets 托管纯静态产物（`./dist`）。

- 如果您 fork 后需要自定义域名（或仅使用 `workers.dev` 子域名），请修改或移除 [`cloudflare.config.ts`](cloudflare.config.ts) 中的 `worker.domains`。
- **Cloudflare Workers Builds（推荐，Git 自动构建与预览部署）**：在 Cloudflare Dashboard 将仓库连接至 Workers，设置环境变量 `NODE_VERSION=24`、构建命令 `pnpm run build`、部署命令 `pnpm exec cf deploy ./dist`（预览部署可使用 `pnpm exec cf previews deploy ./dist`），推送代码即可自动发布。
- **本地手动部署**：本地执行 `pnpm exec cf auth login` 登录后，运行 `pnpm run deploy:cf` 一键构建并部署。
- **GitHub Actions 自动部署**：如需通过 [`.github/workflows/cloudflare.yml`](.github/workflows/cloudflare.yml) 触发部署，在仓库 `Settings -> Secrets and variables -> Actions` 中添加 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`，推送到 `main` 分支或手动触发 `Cloudflare Workers` 工作流即可完成部署。

## FAQ

### Waline 403 Authorization 错误

如果您无法正常连接您的 Waline 后台 API，您可能需要配置一下安全域名。
将 `kotodama.yunyoujun.cn` / `kotodama.elpsy.cn` 添加至您的安全域名中。

> [secureDomains | Waline](https://waline.js.org/reference/server.html#securedomains)

More info see [README.md](https://github.com/YunYouJun/kotodama/blob/main/README.md).

## [Sponsors](https://sponsors.yunyoujun.cn)

<p align="center">
  <a href="https://sponsors.yunyoujun.cn">
    <img src='https://fastly.jsdelivr.net/gh/YunYouJun/sponsors/public/sponsors.svg' alt='Sponsors'/>
  </a>
</p>
