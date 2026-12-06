export const REPOSITORY = "XUTENGXIANG/ImageFilter";
export const RELEASES_PAGE = `https://github.com/${REPOSITORY}/releases`;
export const LATEST_RELEASE_API = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;
export const ALL_RELEASES_API = `https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`;

/**
 * 腾讯云 COS 下载域名（香港桶，自定义域名，无需 ICP 备案）。
 * 发布附件按 imagefilter/<tag>/<asset-name> 上传，站点用同一规则拼出直链。
 */
export const COS_DOWNLOAD_BASE = "https://dl.tensyn.online/imagefilter";

/**
 * 最新版本清单（随站点部署，同源 `/latest.json`，避免跨域 fetch）。
 * 顺序与 ASSET_MATCHERS 一致：[exe, msi, dmg, apk]。有了它，下载区不再依赖 GitHub API。
 * 发版时更新 `public/latest.json`，并把安装包上传到 COS。
 */
export const LATEST_MANIFEST_URL = "/latest.json";

/** 三张卡片（= download.cards 的顺序）各自从 release 附件里挑哪一个 */
export const ASSET_MATCHERS: ((name: string) => boolean)[] = [
  (name) => /-setup\.exe$/i.test(name), // NSIS 安装包
  (name) => /\.msi$/i.test(name), // MSI
  (name) => /\.dmg$/i.test(name), // macOS
  (name) => /\.apk$/i.test(name), // Android
];
