# ImageFilter 官网

[ImageFilter](https://github.com/XUTENGXIANG/ImageFilter) 桌面应用的落地页与在线演示。线上地址：[https://tensyn.online/](https://tensyn.online/)（Cloudflare Pages），兼容旧路径 [tensyn.online/imagefilter/](https://tensyn.online/imagefilter/)。腾讯云 CloudBase 保留为手动备用部署。

## 改版完成（2026-11）

官网已按 [pryzm.design](https://pryzm.design/) 的视觉方向改版：石墨黑单色 + emerald 数据色、Poppins / Inter / Geist Mono 自托管、首屏截图拼贴；追加了液态玻璃卡片、液态鼠标渐变背景、Hero 与 Demo 之间的 TechText 字标；新增 FAQ，演示已同步到 **1.3.0**。

- 状态、决策、坑与验收记录：[docs/官网改版-交接.md](docs/官网改版-交接.md)
- 设计规格与实施计划：[docs/superpowers/specs/2026-11-01-website-redesign.md](docs/superpowers/specs/2026-11-01-website-redesign.md) · [docs/superpowers/plans/2026-11-01-website-redesign.md](docs/superpowers/plans/2026-11-01-website-redesign.md)
- 首屏原型（自包含 HTML，保留作参考）：[docs/prototype/hero.html](docs/prototype/hero.html)

> 首屏拼贴现在是**截图拼贴**：按用户提供的浅色 demo 状态重截的修复后截图 + 重新截取的设备树 + 彩色 DEMO 卡片，素材清单见 `src/assets/screens/README.md`。

## 结构

```
src/
  landing/       落地页组件(Hero/DemoWindow/Compare/Features/Workflow/Download/Footer/Nav)
                  TechTextBand.tsx  Hero 与 Demo 之间的 ImageFilter 字标
                  VersionsPage.tsx  #/versions 版本全览页
                  downloadData.ts   GitHub releases 常量
                  lib/surfaces.ts   毛玻璃卡片表面
                  components/  基础组件；React Bits 的 RubberSegment、SplitFlapText、TechText；rewampui 适配的 NeumorphicDownloadButton、LiquidCursorGradient；FlapButtonLink/FlapLabel
  demo/          软件迷你演示(真实 UI + mock 数据层)
    ui/          ← 从主仓库 src/ 同步的副本(见下方"demo/ui 同步")
    mock/        Tauri 命令 mock(fake-data/tauri-mock/placeholder)
  index.css      落地页样式
workers/         Cloudflare Worker 路由(手动部署, 见文件头部注释)
.github/workflows/deploy-cloudbase.yml   腾讯云 CloudBase 手动备用部署
.github/workflows/deploy.yml             GitHub Pages 手动备用部署
```

## 开发

```bash
npm install
npm run dev        # Vite dev server
npm run build      # tsc -b && vite build
npm run lint       # oxlint
npx vitest run     # mock 数据层确定性测试
```

## Favicon

- 矢量源：`public/favicon.svg`（品牌标记）。页头 Logo 仍是 `src/assets/logo.png`，两者独立，改 favicon 不会动页头。
- 回退：`public/favicon.png`（512×512）与 `public/favicon.ico`（16/32 多尺寸）。
- `index.html` 的 PNG / ICO 链接带 `?v=2`；换图时把版本号递增，避免浏览器继续用旧图标缓存。

## 液态玻璃 / 背景 / 字标

- 卡片表面统一用 `src/landing/lib/surfaces.ts` 的 `glassCard`：3.5% 白底 + `backdrop-blur-lg` + 发丝线 + inset 高光；Compare、Features、Download、macOS 说明、版本页 release 卡共用。
- `LiquidCursorGradient` 是固定 `z-0`、`pointer-events-none`、`aria-hidden` 的背景层；石墨/emerald 低透明度光斑，鼠标光斑用 spring 跟随。不要把它放到内容层之上，也不要让它拦截点击。
- `TechTextBand` 在 Hero 与 Demo 之间，React Bits `TechText` 渲染「ImageFilter」；`sweep={false}` 保证静态时字形完整；保留 `reveal="letter"`、dashed 轮廓、选择框和 specks；拖拽用 `dragLimit={16}` 限制在 ±16px，避免拖出第二个字母；`fontSize` 会随容器自动缩小。
- 毛玻璃只加在卡片上；demo 窗口、首屏截图卡、FAQ 行保持原样。

## demo/ui 同步（重要）

`src/demo/ui/` 是主仓库 `src/` 的**逐文件副本**（网页演示"零修改"运行软件真实 UI）。主仓库每次改动 `src/` 后都必须同步，否则演示会跑旧代码：

```powershell
# 主仓库 → 官网副本(排除入口/样式/类型声明)
$src = "<主仓库路径>\src"; $dst = "src\demo\ui";
Get-ChildItem $src -Recurse -File | Where-Object { $_.Name -notin @("main.tsx","index.css","vite-env.d.ts") } | ForEach-Object {
  $rel = $_.FullName.Substring($src.Length).TrimStart('\');
  $target = Join-Path $dst $rel;
  New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null;
  Copy-Item $_.FullName $target -Force;
}
Remove-Item "$dst\hooks\use-mobile.ts" -ErrorAction SilentlyContinue
```

同步后必查这几处 —— 少一处就在**网站这边**炸（`tsc -b` 报错或打开设置面板时 ReferenceError），而且报错信息不会告诉你"这是同步落下的"：

| # | 要查什么 | 落在哪 |
|---|---|---|
| 1 | **命令表增删**：主仓库 `generate_handler!` 里新增/删除的命令，mock 要同步（未知命令直接 throw，fail-fast） | `src/demo/mock/tauri-mock.ts` |
| 2 | **新增的 `@tauri-apps/*` 导入**：三处一起加 —— bundle alias、tsc 的 `declare module`、mock 里的对应导出 | `vite.config.ts` + `src/demo/mock/tauri-types.d.ts` + `tauri-mock.ts` |
| 3 | **构建期全局**（如 `__APP_VERSION__`）：声明 + `define` 都要有（主仓库 `vite-env.d.ts` 不在同步名单里） | `src/vite-env.d.ts` + `vite.config.ts` |
| 4 | **`App` 的必传参数**：1.1.1 起是 `osCapabilities`（真机由主仓库 `main.tsx` 探测后传入，而 `main.tsx` 不参与同步） | `src/demo/ImageFilterDemo.tsx` |
| 5 | **版本号**：改成主仓库 `package.json` 的 version（不能拿本仓库的 `0.0.0` 顶替） | `src/demo/app-version.ts` |
| 6 | **CSS 语义色 token（README 原先漏写）**：1.3.0 的 `text-brand` / `bg-brand-strong` / `text-danger` 等类需要 `--brand*` / `--danger*` / `--warning` / `--info` 变量与 `@theme inline` 映射；漏了不报错，但按钮/状态会静默失色 | `src/demo/index.css` |

> 1.1.2 这次同步踩到的就是 1/2/3/4/5 全部五项：Phase 7 那 5 个命令漂移、`plugin-opener` 与 `api/app` 没 alias/声明、`__APP_VERSION__` 没有 define、`App` 多要一个 `osCapabilities`、版本号停在 1.0.0。
>
> 1.3.0 同步新增：Phase 8 的 16 个命令（图库服务 / mDNS 配对）、`@tauri-apps/api/event` 的 `listen` mock 与类型声明、第 6 项语义色 token。

### 官网 demo 外壳适配（不在主仓库同步范围）

以下规则只存在于 `src/demo/index.css`，是为了让软件 UI 在落地页的框里正常显示，**不要**同步回主仓库：

- **树行样式**：`.tree-row` 的 28px 行高、`.tree-kids` 的 overflow/height 过渡、`.tree-caret` 旋转、`.press-row` 按下反馈。漏掉时文件夹树展开会互相压住。
- **浅色主题底色**：`:root[data-theme="light"] .ifdemo-scope { background:#fbfbfb }`；App 根容器是透明的，不补这一层，浅色主题中间会露出落地页黑底。
- **弹层约束**：`.ifdemo-scope .fixed { position:absolute !important }`，把图片查看器、对话框、toast 限制在 demo 框内，而不是铺满整个落地页。
- **隐藏设置入口**：`.ifdemo-scope button:has(.i-icon-setting) { display:none }`。官网演示不开放 1.3.0 的设置面板；主仓库真机不受影响。

## 部署

主站：**Cloudflare Pages**（Git 集成，push `master` 自动构建部署）。

- 项目：`imagefilter-website`
- 构建：`npm run build`，输出目录 `dist`，环境变量 `NODE_VERSION=22`
- 域名：https://tensyn.online/ ；旧路径 https://tensyn.online/imagefilter/ 由 `public/_redirects` 重写到根路径
- 本地预览：`npm run build && npm run preview`

备用部署（均为手动触发，`workflow_dispatch`）：

- **腾讯云 CloudBase**：`Deploy to Tencent CloudBase` 工作流。环境 `exclusive-coyote-d7e6xsw74741181`（体验版，2027-06-06 到期），默认域名 https://exclusive-coyote-d7e6xsw74741181-1302736693.tcloudbaseapp.com/ 。CI 凭证为 GitHub Secrets 的 `CLOUDBASE_API_KEY`（CloudBase 环境 API Key，勿写入仓库）；手动部署：`npm run build` 后 `tcb hosting deploy ./dist --env-id exclusive-coyote-d7e6xsw74741181`
- **GitHub Pages**：`Deploy to GitHub Pages` 工作流，保留作静态备份。注意 `base: "/"` 使 github.io 子路径取不到资源，只有根域名可用。
- Cloudflare Worker（`workers/` 前缀转发）：已被 Cloudflare Pages 取代；确认 Pages 正常后可删除 Worker 和对应路由。

> ⚠️ Cloudflare Pages 没有中国大陆节点，大陆访问走境外节点（约 150–200ms，部分省份可能波动）。如需大陆节点，必须 ICP 备案 + 境内源站（CloudBase 个人版/轻量）+ EdgeOne 大陆加速。

> ⚠️ CloudBase 体验版默认域名仅测试用（有限速和访问提示中间页），且不能作为 ICP 备案资源；详见 [CloudBase 备案文档](https://docs.cloudbase.net/icp/domain)。

## 下载信息维护

下载区的**版本号与三条 GitHub 直链都不再写死**：打开页面时问一次 GitHub 的 `/releases/latest`，徽章显示 `tag_name`、三张桌面卡片的文件名与直链都从该 release 的附件里挑（`-setup.exe` / `.msi` / `.dmg`）。取不到就显示"版本获取失败"，按钮退到 Releases 页 —— 所以**发新版不用再回来改这里**。

Android 卡优先取 release 的 `.apk` 附件；请求失败时回退到腾讯云 COS 的 `imagefilter/v1.3.0/ImageFilter-Mobile-1.3.0.apk`。iOS 暂未提供。

**腾讯云 COS 下载镜像**：安装包按 `imagefilter/<tag>/<release 附件名>` 上传到 `dl.tensyn.online`（香港桶，自定义域名，无需备案）。站点默认从 COS 下载，切换按钮可回退 GitHub 直连；`COS_DOWNLOAD_BASE` 定义在 `src/landing/downloadData.ts`。版本信息读同源的 `public/latest.json`（不再依赖 GitHub API），发版时把 exe/msi/dmg/apk 四个附件上传到 `imagefilter/<tag>/`，并同步更新 `latest.json` 的 `tag` 与四个文件名（顺序固定：exe、msi、dmg、apk）。

> 「更多版本」页仍读取 GitHub Releases；目前只把最新正式版镜像到 COS。

下载区的「更多版本」跳到 `#/versions` 的版本全览页：该页读取 `/releases?per_page=100`，列出每个版本的安装包（过滤掉 updater 的 `.tar.gz`/`.sig`）。这是 hash 路由，静态托管不需要 404 回退。

安装包按钮与版本页的资产行都用 **隐藏 iframe** 触发浏览器原生下载（`src/landing/lib/download.ts`）：GitHub 资源带 `Content-Disposition: attachment`，下载时当前页面保持不变，不会开新标签页；按钮的 2.2s 进度环只是视觉反馈，真实进度看浏览器下载栏。失败时错误页只会出现在隐藏 iframe 里，不会顶掉落地页。

下载区有「下载线路」切换（`src/landing/lib/downloadMirror.ts`）：

- 默认线路（底层为腾讯云 COS，UI 只显示「默认」）：按 `COS_DOWNLOAD_BASE/<tag>/<asset-name>` 拼出 `dl.tensyn.online` 直链，下载走香港 COS/CDN。
- 切到 **GitHub**（备选）后，直接使用 release 附件地址；选择写入 `localStorage`，首页共享。
- 新版本需要把 exe/msi/dmg/apk 四个附件上传到 `imagefilter/<tag>/`；没上传就切回 GitHub。
- Android 卡请求失败时回退到 COS 的 1.3.0 APK（`LOCAL_ANDROID`）；iOS 暂无。
- 「更多版本」页固定走 GitHub Releases，目前只镜像最新正式版到 COS。

下载区有一块默认收起的 **macOS 签名说明**：未做 Apple 公证、首次启动被 Gatekeeper 拦截，以及「右键打开 / 隐私与安全性 → 仍要打开」和 `sudo xattr -rd com.apple.quarantine` 两条处理路径。


## 动效组件说明

`src/demo/ui/components/` 下的 BorderGlow/ClickSpark/LiquidEther/ParticleText/SpecularButton 等为 React Bits 风格动效（JS/JSX 变体 + `.d.ts` 声明）。2026-11 改版后落地页已不再引用它们，文件保留以备复用。`src/main.tsx` 仍关闭 StrictMode（既有决定）；恢复前需单独验证 demo 的双挂载行为。

> `NeumorphicDownloadButton` 来自 rewampui registry 的 `neumorphic-download-button`。本项目的 `components.json` 没有 `registryUrl`（只配了 react-bits 的 `registries`），CLI 的 `add` 会报 `Cannot read properties of undefined (reading 'replace')`；因此按同一份 registry 源码手工落在 `src/landing/components/`，并把 `framer-motion` 换成项目已有的 `motion/react`。不要把它写进 `src/demo/ui/components/`，否则会被主仓库同步覆盖。

## 许可

AGPL-3.0-or-later（GNU Affero 通用公共许可证第 3 版或更新版本），见 [LICENSE](LICENSE)（与主仓库同一份文本、同一版权所有者）。页脚的「AGPL-3.0 许可」指向主仓库的 `LICENSE`。

主仓库自 v1.3.0 之后的版本起仅按 AGPL-3.0-or-later 授权，不再提供 MIT 选项；本仓库与之保持一致。


