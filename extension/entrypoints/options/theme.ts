import type { ThemePreference } from "@/lib/settings";

/**
 * この画面の配色を当てる。色は CSS の light-dark() が color-scheme を見て決めるので、
 * 「システム」は両方を渡して OS の設定に任せるだけでよい
 */
export function applyTheme(preference: ThemePreference) {
  document.documentElement.style.colorScheme = preference === "system" ? "light dark" : preference;
}
