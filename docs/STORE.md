# Chrome ウェブストアの掲載内容

ストアの入力欄にそのまま貼れる形でまとめてある。掲載言語の既定は英語（manifest の `default_locale` に合わせる）。

## 公開情報

| 項目              | 値                                                                        |
| ----------------- | ------------------------------------------------------------------------- |
| ストア URL        | https://chromewebstore.google.com/detail/kblmioifeinhoabbnapjenkdlfhnbhdh |
| アイテム ID       | `kblmioifeinhoabbnapjenkdlfhnbhdh`                                        |
| パブリッシャー ID | `f3a32aae-a2c0-4792-9d17-779efd27554b`                                    |
| 初回公開          | 2026-09-09（v1.0.0）                                                      |
| 2.0 の提出        | 2026-12-27（合格すると自動で公開）                                        |

どちらの ID も秘密情報ではない。CI で使うときは GitHub の Secrets に入れる（下の「CI で自動化する場合」）。

## 基本情報

| 項目           | 値                                                                 |
| -------------- | ------------------------------------------------------------------ |
| 名前（英語）   | Quick Filter for Google Search™ – Date, Language, No Social        |
| 名前（日本語） | Quick Filter for Google Search™ – 期間指定・言語・SNS 抜き         |
| 短い名前       | Quick Filter                                                       |
| カテゴリ       | ダッシュボードの一覧から選ぶ（Tools が無ければ Productivity）      |
| 言語           | English（既定）／ 日本語                                           |
| 価格           | 無料                                                               |
| プライバシー   | 開発者はデータを収集しない（下の「データの扱い」参照）             |
| ポリシー URL   | https://github.com/kagamirror123/side-filters/blob/main/PRIVACY.md |
| サポート URL   | https://github.com/kagamirror123/side-filters/issues               |

名前と概要は manifest（`_locales` の `extName`・`extDescription`）から入る。ダッシュボードでは直せないので、変えるときは新しい zip を上げる。
2026-12-27 に Side Filters から変えた。既定の場所が結果の上になり、「Side」が合わなくなったため。
「for Google Search™」と、説明の最後の帰属文は、Google の商標の決まりに合わせたもの。

## 概要（132 文字以内）

**English**

> Filter Google search results in one click: by date, by language, or without social media sites. No tracking, no ads.

**日本語**

> Google の検索結果を1クリックで絞り込み。期間（24時間〜3年）・言語・SNS 抜きのボタンが、結果のすぐ上に並びます。解析も広告もありません。

## 詳細説明

**English**

```
Old pages crowding your Google results? Press "1 year". Too many social posts? Press "No social". One click each.

Quick Filter puts these buttons in a row above the results. No more opening Tools, then Any time, then Past year.

WHAT YOU CAN PRESS
• Time: show only the past 24 hours, 1 week, 1 month, 6 months, 1 year or 3 years.
• Language: show only pages in the language you pick. Japanese and English are there from the start, and you can add others.
• No social: leave out Instagram, Facebook, X, TikTok and other networks, all at once.
• More filters: Verbatim (your exact words, no synonyms), Phrase (your words in that order), and words to exclude. In News, you can also sort by date.
• Clear all: go back to where you started.

MAKE IT YOURS
• Set any length of time, such as 2 weeks.
• Edit the list of sites to leave out, and add any you don't want to see.
• Keep the buttons in one row under the tabs, or move them to a card beside the results.
• Light or dark, it matches the page. Available in English and Japanese.

PRIVACY
The developer does not collect browsing or personal data. Your settings are stored through Chrome Sync and are not sent to the developer. The extension reads the current search URL in the page only to build its filter links, and neither stores nor transmits it. It makes no network requests of its own and contains no analytics, tracking or ads.

It asks for one permission, "storage", and runs only on search pages at www.google.com.

Open source (MIT): https://github.com/kagamirror123/side-filters

Google Search is a trademark of Google LLC, which has no connection with this extension.
```

**日本語**

```
古い記事ばかり出るときは「1年」、SNS の投稿ばかり出るときは「SNS 抜き」。押すのは1回だけです。
Google 標準の「ツール → 期間指定なし → 1年以内」を、毎回たどらなくて済みます。

■ 結果のすぐ上に並ぶボタン
・期間: 24時間・1週間・1か月・6か月・1年・3年のどれかに絞ります
・言語: 日本語だけ、英語だけ、のように絞ります。ほかの言語も足せます
・SNS 抜き: Instagram・Facebook・X・TikTok などを、まとめて外します
・もっと絞る: 完全一致（類義語に広げない）、フレーズ（語の並びどおり）、除外する語。ニュースでは日付順にもできます
・すべて解除: 1回で元に戻します

■ 自分用に変えられるところ
・期間は「2週間」のように、好きな長さにできます
・「SNS 抜き」で外すサイトは、足したり減らしたりできます
・置き場所は、タブの下の横1行か、結果の右のカードから選べます
・明るい画面にも暗い画面にも合います

■ データの扱い
閲覧履歴や個人データを開発者が収集することはありません。設定は Chrome Sync に保存され、開発者には送られません。検索 URL は絞り込みリンクを組み立てるためにページ内で読むだけで、保存も外部送信もしません。拡張自身の通信、解析、トラッキング、広告はありません。
必要な権限は "storage" だけで、動くのは www.google.com の検索結果だけです。

オープンソース（MIT）: https://github.com/kagamirror123/side-filters

Google Search は Google LLC の商標です。この拡張機能は同社とは関係ありません。
```

## 単一目的の説明

```
This extension has one purpose: to add filter controls to Google Search result pages.
It shows buttons on www.google.com/search that rewrite the current search URL to apply
time, language, site-exclusion and search-term filters.
```

## 権限の理由

| 権限                        | 理由                                                                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage`                   | ユーザーが選んだ期間・言語・外すサイトと、表示設定を保存するため。`chrome.storage.sync` のみを使い、外部には送らない                            |
| ホスト権限 `www.google.com` | 検索結果ページに絞り込みのボタンを描き、現在の URL を読んで絞り込みリンクを組み立てるため。content script の `matches` に含まれる唯一のドメイン |

英語で書くなら:

```
storage: Saves the user's own settings (time ranges, languages, sites to leave out) and
display preferences. Uses chrome.storage.sync only; nothing is sent anywhere.

Host permission for www.google.com: The extension renders its filter buttons on the search
results page and reads the current URL to build the filter links. This is the only
site the content script runs on.
```

## データの扱い（ストア・ポリシー・ダッシュボードで同じ定義を使う）

ストアの説明文、[PRIVACY.md](../PRIVACY.md)、ダッシュボードの申告は、次の 1 つの定義から派生させる。
言い回しがずれると審査でも利用者への説明でも信用を失う。

> The developer does not collect browsing or personal data. Your settings (times, languages, sites
> to leave out, display preferences) are stored through Chrome Sync (`chrome.storage.sync`) and are
> not sent to the developer. The extension reads the current search URL in the page only to build its filter
> links; it does not store or transmit it. The extension makes no network requests of its own
> and contains no analytics or tracking.

ダッシュボードの「データ使用」フォームの回答:

- 個人情報・健康情報・金融情報・認証情報・個人的な通信・位置情報・ウェブ閲覧履歴・
  ユーザー活動・ウェブサイトのコンテンツ — **いずれも収集しない**（開発者へは何も送られない）
- リモートコードの使用 — **なし**（すべて拡張に同梱）
- 用途の制限、販売・譲渡しないことへの同意 — すべて該当

「収集しない」と「Chrome Sync に保存する」は矛盾しない。
Chrome Web Store の [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) と
[Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) の言うところの
「収集」は開発者側への送信を指す。ローカル／Sync のみで処理する場合も開示は要るので、上の定義をそのまま使う。

## 画像

言語ごとに 5 枚（1280×800）を `assets/store/` に置く。上げる順番は番号のとおり。
ダッシュボードでは「編集中の言語」を切り替えて「ローカライズ版スクリーンショット」に入れる。「全言語向け」は空でも提出できる。

| ファイル       | 内容                                                |
| -------------- | --------------------------------------------------- |
| `en-1`・`ja-1` | 全体。1年・日本語（英語）・SNS 抜きを押した検索結果 |
| `en-2`・`ja-2` | 期間。3 回の操作が 1 回になる                       |
| `en-3`・`ja-3` | SNS 抜き。押す前と押した後                          |
| `en-4`・`ja-4` | 設定画面                                            |
| `en-5`・`ja-5` | 右のカード。暗い画面                                |

小さいプロモタイル `promo-440x280.png` とマーキー `marquee-1400x560.png` は言語ごとに分けられないので、英語で 1 枚ずつ。

作り方は `assets/store-src/` にある。写真を撮り直したら `assets/store-src/shots/` に置き、`assets/store-src/build.sh` で全部できる。
写真は本物の画面から撮り、作図で代えない。

- 検索結果は窓 1440×900、設定画面は窓 1280×1100、どちらも 3 倍の解像度。スクロールバーは隠し、ログインしていないプロファイルを使う
- 拡張の文言は Chrome 本体の表示言語で決まる。英語の写真は Chrome を英語で起動して撮る
- 検索語は一般の人に分かるもので、上位に広告が出ないものを選ぶ。投稿者の名前と、サムネイルの写真はぼかす
- 今の検索語は、日本語が「大掃除 コツ」（SNS 抜きだけ「前髪 セルフカット コツ」）、英語が「meal prep ideas」（期間と SNS 抜きは「remote work tips」）
- 検索語を探すために続けて何十回も開くと、Google の自動アクセスの確認画面が出る。出たら回避せず、時間を空ける
- 画面が消えていると Chrome が描画せず、撮影が終わらない。起動に `--disable-gpu-vsync --disable-frame-rate-limit` を付けると撮れる

---

# 初回の申請手順

## 1. 開発者登録（1 回だけ・$5）

1. [Chrome ウェブストア デベロッパー ダッシュボード](https://chrome.google.com/webstore/devconsole) を開く
2. **拡張を所有させたい Google アカウント**でログインする。あとから移すのは手間なので、ここで決める
3. 登録料 **$5**（1 回きり、拡張ごとではない）を支払う
4. 公開元の表示名を決める。ストアの「提供元」に出る
5. アカウントに 2 段階認証を求められることがある。先に有効にしておくと詰まらない

## 2. パッケージを作る

```bash
task zip
```

`.output/side-filters-<version>-chrome.zip` ができる。バージョンは `package.json` の `version` がそのまま manifest に入る。

## 3. アイテムを作る

1. ダッシュボードで「新しいアイテム」→ 手順 2 の zip をアップロード
2. アップロードが通るとアイテム ID が発行される。**この ID を控える**（CI で自動化するときに使う）

## 4. ストアの掲載情報

このファイルの上半分から貼る。

| 欄                 | 内容                                             |
| ------------------ | ------------------------------------------------ |
| 名前               | manifest から入る（「基本情報」の節）            |
| 概要               | 「概要（132 文字以内）」の節                     |
| 説明               | 「詳細説明」の節                                 |
| カテゴリ           | Tools / Productivity（一覧から選ぶ）             |
| 言語               | English（既定）／ 日本語                         |
| スクリーンショット | `assets/store/` の言語ごとに 5 枚（上限も 5 枚） |
| アイコン           | manifest の 128px が自動で使われる               |

## 5. プライバシー

| 欄                   | 内容                                         |
| -------------------- | -------------------------------------------- |
| 単一目的             | 「単一目的の説明」の節                       |
| 権限の理由           | 「権限の理由」の節（`storage` とホスト権限） |
| データ利用の申告     | 「データの扱い」の節                         |
| プライバシーポリシー | PRIVACY.md の URL                            |

## 6. 配布

無料 / 公開 / 地域は全世界。

## 7. 審査に出す

「審査のために送信」を押す。審査は数日が目安。権限が `storage` とホスト 1 つだけなので重い部類ではない。
通ればストアに出る。

---

# 2 回目以降のリリース

## 手でやる場合

1. `package.json` の `version` を上げる（**同じバージョンは再アップロードできない**）
2. `task zip`
3. ダッシュボードの「パッケージ」タブから新しい zip をアップロード
4. 「審査のために送信」

掲載情報やスクリーンショットを変えないなら、触るのはパッケージだけでよい。

## CI で自動化する場合

`wxt submit`（[publish-browser-extension](https://github.com/aklinker1/publish-browser-extension)）が最初から入っているので、
タグを打つだけで審査に出すところまで自動化できる。

**できること / できないこと**

- できる: zip のアップロードと審査への提出、段階的公開（`--chrome-deploy-percentage`）、提出だけして公開は保留（`--chrome-publish-type STAGED_PUBLISH`）
- **できない**: 掲載情報（説明文・スクリーンショット・カテゴリ）の更新。これは常にダッシュボードで手作業
- 審査は自動化しても省けない。「送信までが自動」であって「即公開」ではない
- **初回は必ず手でやる**。アイテム ID が要るのと、掲載情報は API で入れられないため。API を使うのは 2 回目以降だけ

**準備**

1. 上の「初回の申請手順」を手で終わらせ、アイテム ID を控える
2. Google Cloud でプロジェクトを作り、**Chrome Web Store API** を有効化する
3. サービスアカウントを作り、鍵（クライアントのメールアドレスと秘密鍵）を発行する
   ※ API v2 はサービスアカウント方式。旧 v1.1（リフレッシュトークン方式）は 2026-10-15 に終了予定
4. ダッシュボードでそのサービスアカウントに、このアイテムへのアクセスを与える
5. ダッシュボードの URL（`.../devconsole/<publisher-id>/...`）から **publisher ID** を控える。v2 では必須
6. GitHub の Secrets に入れる

   | Secret 名                      | 中身                                |
   | ------------------------------ | ----------------------------------- |
   | `CHROME_EXTENSION_ID`          | 手順 1 で控えたアイテム ID          |
   | `CHROME_PUBLISHER_ID`          | 手順 5 の publisher ID（v2 で必須） |
   | `CHROME_SERVICE_ACCOUNT_EMAIL` | サービスアカウントのメールアドレス  |
   | `CHROME_SERVICE_ACCOUNT_KEY`   | サービスアカウントの秘密鍵          |

7. 手元で試すなら `npx wxt submit init` が対話的に設定を作る。
   **作られる `.env.submit` には秘密鍵が入る**ので、絶対にコミットしない（`.gitignore` 済み）。
   `--dry-run` を付ければ認証だけ確かめられる

**同梱の CLI が API v2 で要求する項目**（`npx wxt submit --help` で確認できる。publish-extension 6.1.1）

| オプション                              | 用途                                         |
| --------------------------------------- | -------------------------------------------- |
| `--chrome-api-version v2`               | v2 を使う。付けないと v1.1 の扱いになる      |
| `--chrome-extension-id`                 | アイテム ID                                  |
| `--chrome-publisher-id`                 | **v2 専用・必須**。所有する publisher        |
| `--chrome-service-account-client-email` | **v2 専用**。サービスアカウント              |
| `--chrome-service-account-private-key`  | **v2 専用**。サービスアカウントの秘密鍵      |
| `--chrome-publish-type STAGED_PUBLISH`  | 任意。提出しても即公開しない                 |
| `--chrome-deploy-percentage`            | 任意。段階的公開（0〜100）                   |
| `--dry-run`                             | 認証だけ確かめる。アップロードも提出もしない |

**CI に足すジョブ**

`.github/workflows/ci.yml` の `release` job（`v*` タグ push で走り、zip を artifact にする）の後ろに足す形になる。

```yaml
submit:
  needs: release
  if: startsWith(github.ref, 'refs/tags/v')
  runs-on: ubuntu-latest
  permissions:
    contents: read
  steps:
    - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
    - uses: jdx/mise-action@82a612c5ab8bcda7cc5db6b7e81a8e7584c3dc6e # v5.2.3
      with:
        cache: false # 配布物を作るジョブではキャッシュを復元しない（release job と同じ）
    - run: npm ci
    - run: npm run zip
    - run: >
        npx wxt submit
        --chrome-api-version v2
        --chrome-zip .output/*-chrome.zip
        --chrome-extension-id "$CHROME_EXTENSION_ID"
        --chrome-publisher-id "$CHROME_PUBLISHER_ID"
        --chrome-service-account-client-email "$CHROME_SERVICE_ACCOUNT_EMAIL"
        --chrome-service-account-private-key "$CHROME_SERVICE_ACCOUNT_KEY"
        --chrome-publish-type STAGED_PUBLISH
      env:
        CHROME_EXTENSION_ID: ${{ secrets.CHROME_EXTENSION_ID }}
        CHROME_PUBLISHER_ID: ${{ secrets.CHROME_PUBLISHER_ID }}
        CHROME_SERVICE_ACCOUNT_EMAIL: ${{ secrets.CHROME_SERVICE_ACCOUNT_EMAIL }}
        CHROME_SERVICE_ACCOUNT_KEY: ${{ secrets.CHROME_SERVICE_ACCOUNT_KEY }}
```

Secrets を入れる前にこの job を足しても意味がないので、**初回公開が済んでから足す**。

---

# 運用（runbook）

短く保つ。困ったときにここだけ見れば戻せる、を目安にする。

## リリース前チェック

1. `task check`（lint・整形・型・build・テスト）が通る
2. `task zip` の中身を確認する: `unzip -l .output/side-filters-<version>-chrome.zip`
   - `manifest.json` の `permissions` が `["storage"]` だけ
   - `content_scripts.matches` が `https://www.google.com/search*` だけ
   - `.env*` などの秘密ファイルが入っていない
3. unpacked build を実 Chrome に読み込み、下の manual matrix を通す
4. 数日 dogfood する（初回は特に）

## manual matrix

全部の組み合わせを機械的に回す必要はない。壊れやすい境目を重ねて見る。

| 軸             | 見る値                                                            |
| -------------- | ----------------------------------------------------------------- |
| ビューポート   | 1280 / 1440 / 1750 / 2560px                                       |
| ズーム         | 100 / 125 / 200%                                                  |
| テーマ         | ライト / ダーク                                                   |
| 画面           | 通常 / ニュース / 動画 / 画像（出ないこと）                       |
| ナレッジパネル | あり（例: `python`）/ なし（例: `typescript satisfies operator`） |
| 期間           | 指定なし / プリセット / Google のカスタム期間                     |
| 出す場所       | 「上」/「右」/「空きがあれば右上」を即時に切り替え                |
| 更新           | 1.x の設定がある人・無い人が、更新しても「右」のまま              |
| 遷移           | URL 遷移・タブ切替・`#rhs` の遅延追加や差し替え                   |
| 設定画面       | 空プリセットの永続化 / 編集直後に閉じる / 歯車から開く            |
| 操作           | キーボードだけで辿れる・読み上げ名・focus の見え方                |

重点は「重なり」「消失」「誤選択」「保存漏れ」の 4 つ。
「上」は狭い幅でも出て、言語、期間の順にメニューへ畳む。
「右」は狭い幅と高いズームでは**出ないのが正しい**（検索結果に重なるくらいなら隠す）。

## tag・version・artifact の関係

- `package.json` の `version` が、そのまま manifest と zip 名（`side-filters-<version>-chrome.zip`）になる
- タグは `v<version>`。**タグ名と `package.json` が食い違うと release job が落ちる**（意図的な安全弁）
- 手順: `version` を上げてコミット → `git tag v1.0.1` → `git push --follow-tags`
- タグ push で `check` → `release` が走り、zip が artifact `side-filters-v1.0.1` として残る
- 同じ version は Chrome ウェブストアへ再アップロードできない。作り直すときも version を上げる

## staged publish の流れ

1. タグを push して artifact の zip を得る（または手元の `task zip`）
2. `--chrome-publish-type STAGED_PUBLISH` で提出する。審査は通っても公開はされない
3. ダッシュボードで公開を実行する。段階的に出すなら `--chrome-deploy-percentage` を上げていく
4. 問題が出たらダッシュボードで公開を止める

## ロールバック

ダッシュボードの「パッケージ」に「以前のバージョンにロールバック」がある（2026-12-27 に見つけた。まだ使ったことはない）。
使えないときや、一部だけ戻したいときは、次の手順で前へ進んで直す。

1. 直前の正常な tag（例: `v1.0.0`）から branch を切る
2. 問題の変更だけを戻す
3. `version` を上げる（`1.0.1`）→ タグ → 提出
4. 緊急で被害が大きいときは、ダッシュボードで一時的に公開を停止（Unpublish）してから作り直す
5. 何を戻したかを、その tag のリリースノートか `docs/DESIGN.md` に 1 行残す

## Google の DOM 変更でバーやカードが出なくなったとき

fail-closed なので「壊れる」ではなく「出なくなる」形で現れる。次の順で見る。

1. `chrome://extensions` で拡張が有効か、エラーが出ていないか
2. SERP の DevTools で `document.querySelector("#rcnt")` `#center_col` `#rhs` が存在するか
   → どれかが消えていたら、それが原因。`lib/placement.ts` の依存先を見直す
3. `document.querySelector("side-filters")` が居るか
   - 居ない: 置き場所が見つかっていない（1〜2 か、`isFilterablePage` が false）
   - 居るが `data-fit="collides"`: 重なる／幅が足りないので意図的に隠している。ウィンドウ幅とズームを見る
   - 居るが `data-slot` が想定と違う: Grid の構造が変わった
4. `getComputedStyle(document.querySelector("#rcnt")).gridTemplateColumns` で列の数と幅を測る
   → `docs/DESIGN.md` の実測表と比べる
5. 直したら、実測値を `docs/DESIGN.md` に更新して `lib/placement.test.ts` の fixture も合わせる

## 問い合わせを受けるときに聞くこと

Issue テンプレートにも同じ項目を置く。

- Chrome のバージョン（`chrome://version`）と OS
- 開いていた検索結果の URL（`q` は伏せてよいが、`tbs` / `lr` / `tbm` / `udm` はそのまま）
- ウィンドウの幅とズーム倍率
- Google のテーマ（ライト / ダーク）
- `document.querySelector("side-filters")` の有無と、あれば `data-slot` / `data-fit` / `data-theme`
- `#rcnt` / `#center_col` / `#rhs` の有無
