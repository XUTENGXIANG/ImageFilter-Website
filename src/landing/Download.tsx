// Copyright (c) 2026 XUTENGXIANG
// SPDX-License-Identifier: MIT
import { useEffect, useState } from "react";
import { Apple, ArrowUpRight, Layers, Monitor, Smartphone } from "lucide-react";
import Card from "./components/Card";
import FlapLabel, { useFlapTrigger } from "./components/FlapLabel";
import MacOSSigningNote from "./components/MacOSSigningNote";
import NeumorphicDownloadButton from "./components/NeumorphicDownloadButton";
import Reveal from "./components/Reveal";
import SectionHead from "./components/SectionHead";
import SplitFlapText from "./components/SplitFlapText";
import { buttonStyles } from "./components/buttonStyles";
import {
  ASSET_MATCHERS,
  COS_DOWNLOAD_BASE,
  LATEST_MANIFEST_URL,
  LATEST_RELEASE_API,
  REPOSITORY,
  RELEASES_PAGE,
} from "./downloadData";
import type { Lang } from "./i18n";
import { translations } from "./i18n";
import { cn } from "./lib/cn";
import { triggerIframeDownload } from "./lib/download";

// 安卓版沿用 1.4.0 的发行包（后续版本不再重发 Android 包）；走腾讯云 COS，香港节点。
const LOCAL_ANDROID = {
  name: "ImageFilter_1.4.0_android.apk",
  url: `${COS_DOWNLOAD_BASE}/v1.4.0/ImageFilter_1.4.0_android.apk`,
};

interface ReleaseAsset {
  name: string;
  url: string;
}

interface LatestRelease {
  tag: string;
  /** 与 ASSET_MATCHERS / cards 同序；某个平台没发布就是 undefined */
  assets: (ReleaseAsset | undefined)[];
}

const platformIcons = [Monitor, Monitor, Apple, Smartphone];

interface DownloadProps {
  lang: Lang;
}

export default function Download({ lang }: DownloadProps) {
  const t = translations[lang];
  // 版本号不再写死在页面里：打开页面时去问一次 GitHub 的最新正式版，附件直链也从那里取。
  // 这样发新版不用再回来改这 3 行 —— 之前那三条写死的链接停在 v1.0.0 上，落后了三个版本。
  const [latest, setLatest] = useState<LatestRelease | null>(null);
  const [failed, setFailed] = useState(false);
  const moreFlap = useFlapTrigger();

  useEffect(() => {
    let cancelled = false;

    // 首选同源的 latest.json：大陆访问稳定，不依赖 GitHub API。
    const fromManifest = () =>
      fetch(`${LATEST_MANIFEST_URL}?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((data) => {
          const tag = typeof data?.tag === "string" ? data.tag : "";
          const names: unknown[] = Array.isArray(data?.assets) ? data.assets : [];
          if (!tag || names.length !== ASSET_MATCHERS.length) {
            throw new Error("invalid manifest");
          }
          return {
            tag,
            assets: names.map((name) =>
              typeof name === "string" && name
                ? {
                    name,
                    // GitHub 回退链接；腾讯云线路在渲染时按 COS_DOWNLOAD_BASE 重新拼。
                    url: `https://github.com/${REPOSITORY}/releases/download/${tag}/${name}`,
                  }
                : undefined,
            ) as (ReleaseAsset | undefined)[],
          };
        });

    const fromGithub = () =>
      fetch(LATEST_RELEASE_API, { headers: { Accept: "application/vnd.github+json" } })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((data) => {
          const raw: { name?: unknown; browser_download_url?: unknown }[] = Array.isArray(data?.assets)
            ? data.assets
            : [];
          const pick = (test: (name: string) => boolean): ReleaseAsset | undefined => {
            const hit = raw.find((a) => typeof a?.name === "string" && test(a.name));
            if (!hit || typeof hit.name !== "string") return undefined;
            return { name: hit.name, url: String(hit.browser_download_url ?? "") };
          };
          return {
            tag: typeof data?.tag_name === "string" ? data.tag_name : "",
            assets: ASSET_MATCHERS.map(pick),
          };
        });

    fromManifest()
      .catch(fromGithub)
      .then((release) => {
        if (!cancelled) setLatest(release);
      })
      .catch(() => {
        // 取不到就照实说，并把卡片的按钮退回 Releases 页（不留死链，也不假装有版本号）
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const versionLabel = latest?.tag
    ? latest.tag
    : failed
      ? t.download.fetchFailed
      : t.download.loading;

  return (
    <section
      id="download"
      className="relative scroll-mt-24 px-6 py-20 lg:py-28 max-hero:px-[18px]"
    >
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
            <SectionHead
              eyebrow={t.download.eyebrow}
              title={t.download.title}
              actions={
                <span
                  aria-live="polite"
                  className="mb-1 rounded-full border border-line bg-white/[0.03] px-3 py-1 font-landing-mono text-[10.5px] tabular-nums text-ink-faint"
                >
                  {versionLabel}
                </span>
              }
            />
            <div className="shrink-0 pb-1" aria-hidden="true">
              <SplitFlapText
                words={lang === "zh" ? ["下载", "即刻使用"] : ["DOWNLOAD", "USE NOW"]}
                flipDuration={0.12}
                stagger={0.05}
                cycleDelay={2600}
                charset="alphanumeric"
                flipsPerChar={6}
                order="left"
                align="center"
                tileStyle="board"
                tileColor="#1c1c1c"
                textColor="#fafafa"
                glare={0}
                depth={0.6}
                tileRadius={9}
                gap={5}
                fontSize={34}
                loop
                padTo={lang === "zh" ? 4 : 8}
                intro
                className="download-flap"
              />
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {t.download.cards.map((card, index) => {
            const Icon = platformIcons[index];
            const releaseAsset = latest?.assets[index];
            const asset = releaseAsset ?? (index === 3 ? LOCAL_ANDROID : undefined);
            const href = asset?.url || RELEASES_PAGE;
            const fileName = asset?.name ?? "—";
            const recommended = index === 0;
            const isAsset = Boolean(asset?.url);
            // 主按钮默认走官网国内直链（腾讯云 COS）；旁边的 GitHub 按钮走 Release 附件。
            // LOCAL_ANDROID（安卓沿用 1.4.0 包）没有 releaseAsset → 主按钮直接用自带的 COS 直链，
            // 不会被重拼成 imagefilter/<最新 tag>/ImageFilter_1.4.0_android.apk。
            const cosHref =
              releaseAsset && latest?.tag
                ? `${COS_DOWNLOAD_BASE}/${latest.tag}/${releaseAsset.name}`
                : undefined;
            const downloadHref = cosHref ?? href;
            const githubHref =
              releaseAsset && latest?.tag
                ? `https://github.com/${REPOSITORY}/releases/download/${latest.tag}/${releaseAsset.name}`
                : RELEASES_PAGE;

            return (
              <Reveal key={card.platform} delay={index * 0.05}>
                <Card
                  className={cn(
                    "flex h-full flex-col p-6",
                    recommended && "bg-white/[0.06] ring-1 ring-white/15",
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <Icon className="size-5 text-white/55" aria-hidden="true" />
                    {card.badge ? (
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-1 font-landing-mono text-[10px] uppercase tracking-[0.08em]",
                          recommended
                            ? "border-data/30 bg-data/10 text-data"
                            : "border-line text-ink-faint",
                        )}
                      >
                        {card.badge}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-5 font-display text-title font-medium text-ink">
                    {card.platform}
                  </h3>
                  <p
                    className="mt-2 truncate font-landing-mono text-mono-sm text-ink-muted"
                    title={fileName}
                  >
                    {fileName}
                  </p>
                  <p className="mt-3 text-body leading-[1.65] text-ink-muted">
                    {card.description}
                  </p>

                  <div className="mt-auto flex items-stretch gap-3 pt-7">
                    <div className="min-w-0 flex-1">
                      <NeumorphicDownloadButton
                        href={downloadHref}
                        filename={asset?.name}
                        external={!isAsset}
                        label={card.action}
                        downloadingLabel={t.download.downloading}
                        doneLabel={t.download.downloaded}
                      />
                    </div>
                    <a
                      href={githubHref}
                      {...(releaseAsset
                        ? {
                            onClick: (event: React.MouseEvent) => {
                              event.preventDefault();
                              triggerIframeDownload(githubHref);
                            },
                          }
                        : { target: "_blank", rel: "noreferrer" })}
                      aria-label={`${card.action} · GitHub`}
                      title={t.download.githubNote}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-white/[0.03] px-5 font-landing text-[13px] font-medium text-white/[0.86] transition-colors duration-200 hover:border-line-strong hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                    >
                      {t.download.githubDownload}
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </div>

        <p className="mt-4 max-w-2xl text-caption leading-[1.6] text-ink-faint text-pretty">
          {t.download.mobileNote}
        </p>

        <Reveal delay={0.12} className="mt-6">
          <MacOSSigningNote lang={lang} />
        </Reveal>

        {/* 更多版本：进入 #/versions，列出全部 releases */}
        <Reveal delay={0.15} className="mt-6">
          <a
            href="#/versions"
            onMouseEnter={() => moreFlap.trigger()}
            onFocus={() => moreFlap.trigger()}
            className={buttonStyles({ variant: "ghost", size: "md", className: "gap-2.5 px-5" })}
          >
            <Layers className="size-4" aria-hidden="true" />
            <FlapLabel
              label={t.download.moreVersions}
              intro={moreFlap.intro}
              flipKey={moreFlap.flipKey}
            />
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </Reveal>

        <div className="mt-8">
          <a
            href={RELEASES_PAGE}
            target="_blank"
            rel="noreferrer"
            className="text-body text-ink-muted hover:text-ink"
          >
            {t.download.releases}
          </a>
        </div>
      </div>
    </section>
  );
}
