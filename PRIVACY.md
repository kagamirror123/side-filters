# Privacy Policy / プライバシーポリシー

Last updated: 2026-12-27

**Quick Filter for Google Search** — how your data is handled.

- The developer does not collect browsing history, personal data, or any other user data.
- Your settings are stored through Chrome Sync (`chrome.storage.sync`): the times and languages
  you chose, the sites you chose to leave out, and your display preferences. Chrome manages that storage; the data is never sent to the developer.
- On `https://www.google.com/search*` the extension reads the current search URL in the page,
  only to build the filter links it shows. It does not store or transmit that URL.
- In browsers that support WebMCP, an AI assistant you use in the browser can read these settings, change them,
  and filter the current search. The extension only answers those requests inside the browser.
- The extension makes no network requests of its own and contains no analytics or tracking.
- Removing the extension from `chrome://extensions` removes its settings with it.

Source code: https://github.com/kagamirror123/side-filters (MIT)

---

**Quick Filter for Google Search** のデータの扱いです。

最終更新: 2026-12-27

- 閲覧履歴や個人データをはじめ、利用者のデータを開発者が収集することはありません
- 設定（選んだ期間と言語、検索結果から外すサイトの一覧、表示の設定）は
  Chrome Sync（`chrome.storage.sync`）に保存されます。
  管理するのは Chrome で、保存された内容が開発者に送られることはありません
- `https://www.google.com/search*` では、絞り込みリンクを組み立てるためにページ内で現在の検索 URL を読みます。
  読むだけで、保存も外部送信もしません
- WebMCP に対応したブラウザでは、利用者がブラウザで使う AI が、この設定を読む・変える、いまの検索を絞り込む、
  という操作をできます。拡張はブラウザの中でその求めに応えるだけです
- 拡張自身の通信は行わず、解析やトラッキングも含みません
- `chrome://extensions` から削除すると、設定も一緒に消えます

ソースコード: https://github.com/kagamirror123/side-filters（MIT）
