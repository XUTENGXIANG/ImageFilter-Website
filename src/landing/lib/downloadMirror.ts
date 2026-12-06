import { useState } from "react";

/**
 * 下载线路开关。
 *
 * true  = 默认线路（底层是腾讯云 COS，UI 只显示「默认」）
 * false = GitHub 直连（备选）
 *
 * 默认走默认线路；用户手动选过 GitHub 的，保留 localStorage 里的 "github"。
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
      localStorage.setItem(STORAGE_KEY, next ? "default" : "github");
    } catch {
      // 隐私模式下只用当前会话的选择。
    }
  };

  return [mirror, setMirror] as const;
}
