import { useState } from "react";

/**
 * 下载线路开关。
 *
 * true  = 腾讯云 COS（dl.tensyn.online，香港节点，国内访问更稳）
 * false = GitHub 直连
 *
 * 默认走腾讯云；用户手动选过 GitHub 的，保留 localStorage 里的 "github"。
 */
const STORAGE_KEY = "download-mirror";

export function useDownloadMirror() {
  const [mirror, setMirrorState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "github";
    } catch {
      return true;
    }
  });

  const setMirror = (next: boolean) => {
    setMirrorState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "fast" : "github");
    } catch {
      // 隐私模式下只用当前会话的选择。
    }
  };

  return [mirror, setMirror] as const;
}
