import { defineConfig } from "wxt";

/** 動く Chrome の下限。バーと設定画面のメニューが popover と CSS の position-area を使う（docs/DESIGN.md） */
const MINIMUM_CHROME = "129";

export default defineConfig({
  srcDir: "extension",
  // publicDir は root 基準で解決されるので、srcDir に合わせて明示する
  publicDir: "extension/public",
  modules: ["@wxt-dev/module-react"],
  manifest: {
    // ストア公開で英語を既定にするため、名前と説明は _locales から引く
    name: "__MSG_extName__",
    short_name: "__MSG_extShortName__",
    description: "__MSG_extDescription__",
    default_locale: "en",
    // 設定は chrome.storage.sync。ホスト権限は content script の matches (google.com) だけで足りる
    permissions: ["storage"],
    minimum_chrome_version: MINIMUM_CHROME,
  },
  // 既定の対象は古く、light-dark() が OS の配色しか見ない書き方に直されてしまう（配色の「ダーク」が効かなくなる）
  vite: () => ({ build: { target: `chrome${MINIMUM_CHROME}` } }),
});
