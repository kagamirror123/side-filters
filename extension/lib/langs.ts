// Google の言語コード（lang_ja など）の名前と候補
import { browser } from "wxt/browser";

/** 設定画面で足すときの候補。候補に出す順 */
export const LANG_CODES: readonly string[] = [
  "lang_ja",
  "lang_en",
  "lang_zh-CN",
  "lang_zh-TW",
  "lang_ko",
  "lang_fr",
  "lang_de",
  "lang_es",
  "lang_pt",
  "lang_it",
  "lang_ru",
  "lang_nl",
  "lang_sv",
  "lang_pl",
  "lang_tr",
  "lang_id",
  "lang_ar",
];

/**
 * 言語の名前を UI 言語で返す。候補に無いコード（1.x で手で入れたもの）にも名前が付くよう、ブラウザの辞書を引く。
 * 中国語だけは、辞書だと「中国語 (中国)」のように国の名前になるので _locales に持つ
 */
export function langName(lr: string): string {
  if (lr === "lang_zh-CN") return browser.i18n.getMessage("langChineseSimplified");
  if (lr === "lang_zh-TW") return browser.i18n.getMessage("langChineseTraditional");
  const code = lr.replace(/^lang_/, "");
  try {
    const names = new Intl.DisplayNames([browser.i18n.getUILanguage()], { type: "language" });
    return names.of(code) ?? code;
  } catch {
    // コードの形をしていない値（URL に直接書かれたものなど）
    return code;
  }
}
