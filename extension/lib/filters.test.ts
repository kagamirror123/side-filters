import { describe, expect, it } from "vitest";
import { getFilters, withoutFilters } from "./filters";
import { defaultSettings, type Settings } from "./settings";

const PLAIN = "machine learning";

/** 検索語 query の検索結果ページ */
const page = (query: string, extra = "") =>
  `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=ja${extra}`;

const BASE = page(PLAIN);

function filters(url: string, patch: Partial<Settings> = {}) {
  return getFilters(url, { ...defaultSettings(), sites: ["x.com"], ...patch });
}

const q = (href: string | null) => new URL(href!).searchParams.get("q");
const picked = (choices: { label: string; selected: boolean }[] | null) =>
  choices!.filter((choice) => choice.selected).map((choice) => choice.label);

describe("期間と言語", () => {
  it("いつも、どれか 1 つだけが選択中になる", () => {
    for (const [query, name] of [
      ["", "Any time"],
      ["&tbs=qdr:w", "1 week"],
      ["&tbs=qdr:d7", "1 week"], // 書き方が違っても同じ長さ
      ["&tbs=qdr:h5", "5 hours"], // 設定に無い長さ
      ["&tbs=qdr:zz", "Custom range"],
      ["&tbs=cdr:1,cd_min:8/1/2026,cd_max:8/31/2026", "8/1/2026 – 8/31/2026"],
      ["&tbs=cdr:1,cd_min:8/1/2026", "8/1/2026 –"],
    ] as const) {
      expect(picked(filters(BASE + query).terms)).toEqual([name]);
    }
  });

  it("設定に無い言語も、名前を付けて選択中に出す", () => {
    expect(picked(filters(`${BASE}&lr=lang_fr`).langs)).toEqual(["French"]);
    expect(picked(filters(`${BASE}&lr=lang_ja|lang_en`).langs)).toEqual(["Japanese / English"]);
  });

  it("日付順はニュースだけ、言語は設定で消せる", () => {
    expect(filters(BASE).sortByDate).toBeNull();
    expect(filters(`${BASE}&tbm=nws&tbs=sbd:1`).sortByDate?.on).toBe(true);
    expect(filters(BASE, { showLangs: false }).langs).toBeNull();
  });
});

describe("SNS 抜き", () => {
  it("押すたびに、登録したサイトの除外を足す・外す", () => {
    const off = filters(BASE).sns!;
    expect(off.on).toBe(false);
    expect(q(off.href)).toBe("machine learning -site:x.com");
    const on = filters(off.href!).sns!;
    expect(on.on).toBe(true);
    expect(q(on.href)).toBe("machine learning");
  });

  it("一部だけ除外されているときはオフとし、除外の語にはそのまま出す", () => {
    const state = filters(page(`${PLAIN} -site:x.com`), { sites: ["x.com", "tiktok.com"] });
    expect(state.sns?.on).toBe(false);
    expect(state.query?.exclusions.map(({ word }) => word)).toEqual(["site:x.com"]);
  });

  it("オンの間は、除外の語にも「もっと絞る」の数にも入れない", () => {
    const state = filters(page(`${PLAIN} -site:x.com -foo`));
    expect(state.query?.exclusions.map(({ word }) => word)).toEqual(["foo"]);
    expect(state.query?.active).toBe(1);
  });

  it("引用符が閉じていないときは押せない", () => {
    expect(filters(page('"machine learning')).sns?.href).toBeNull();
  });
});

describe("すべて解除", () => {
  it("何も絞り込んでいなければ出さない", () => {
    expect(filters(BASE).clear).toBeNull();
    // 検索語の一部に付けた引用符は、絞り込みとして扱わない
    expect(filters(page('cat "big data"')).clear).toBeNull();
  });

  it("ひとつでも効いていれば出す", () => {
    for (const url of [
      page(PLAIN, "&tbs=qdr:w"),
      page(PLAIN, "&tbs=li:1"),
      page(PLAIN, "&lr=lang_ja"),
      page(`${PLAIN} -foo`),
      page('"machine learning"'),
    ]) {
      expect(filters(url).clear).not.toBeNull();
    }
  });

  it("全部まとめて外し、検索語とほかのパラメータは残す", () => {
    const url = new URL(
      withoutFilters(
        "https://www.google.com/search?q=%22machine+learning%22+-foo+-site:x.com&hl=ja&tbm=nws&tbs=qdr:w,sbd:1,li:1&lr=lang_ja",
      ),
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "machine learning",
      hl: "ja",
      tbm: "nws",
    });
  });
});
