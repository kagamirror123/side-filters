import { describe, expect, it } from "vitest";
import { defaultSettings } from "@/lib/settings";
import { filteredUrl } from "./tools";

const page = (query: string, extra = "") =>
  `https://www.google.com/search?q=${encodeURIComponent(query)}${extra}`;

/** 道具を呼んだあとの URL のパラメータ */
function call(url: string, input: Record<string, unknown>, sites = ["x.com"]) {
  const next = filteredUrl(url, { ...defaultSettings(), sites }, input);
  return Object.fromEntries(new URL(next).searchParams);
}

describe("filter_search_results", () => {
  it("渡した項目だけを変え、ほかはそのまま残す", () => {
    const url = page("cat food", "&tbs=qdr:w,li:1&lr=lang_ja");
    expect(call(url, { period: { count: 3, unit: "month" } })).toEqual({
      q: "cat food",
      tbs: "qdr:m3,li:1",
      lr: "lang_ja",
    });
    expect(call(url, { language: null })).toEqual({ q: "cat food", tbs: "qdr:w,li:1" });
  });

  it("clear_all は先に効き、同時に渡した項目はその後に付く", () => {
    const url = page('"cat food" -foo -site:x.com', "&tbs=qdr:w&lr=lang_ja");
    expect(call(url, { clear_all: true, language: "en" })).toEqual({
      q: "cat food",
      lr: "lang_en",
    });
  });

  it("除外する語は一覧ごと置き換え、SNS 抜きの分には触らない", () => {
    expect(call(page("cat -foo -site:x.com"), { exclude_words: ["bar", "big dog"] }).q).toBe(
      'cat -site:x.com -bar -"big dog"',
    );
    expect(call(page("cat -foo -site:x.com"), { exclude_words: [] }).q).toBe("cat -site:x.com");
  });

  it("フレーズと SNS 抜きと除外を、一度に付けられる", () => {
    const input = { exact_phrase: true, exclude_social: true, exclude_words: ["foo"] };
    expect(call(page("cat food"), input).q).toBe('"cat food" -foo -site:x.com');
  });

  it("使えない指定は理由を付けて断る", () => {
    for (const [url, input, reason] of [
      [page("cat", "&udm=2"), { verbatim: true }, "cannot be filtered"],
      [page("cat"), { sort_by_date: true }, "only on the News tab"],
      [page("cat"), { exact_phrase: true }, "two or more words"],
      [page("cat"), { period: { count: 0, unit: "day" } }, "count from 1 to 999"],
      [page("cat"), { period: { count: 1, unit: "decade" } }, "unit one of"],
      [page("cat"), { language: "japanese!" }, "language code"],
      [page("cat"), { verbatim: "yes" }, "true or false"],
      [page("cat"), { exclude_words: ['a "b'] }, "quotation marks"],
      [page("cat"), { exclude_words: [""] }, "non-empty"],
      [page('cat "dog'), { exclude_social: true }, "unclosed quotation mark"],
      [page('cat "dog'), { exclude_words: ["a"] }, "unclosed quotation mark"],
    ] as const) {
      expect(() => call(url, input)).toThrow(reason);
    }
    expect(() => call(page("cat"), { exclude_social: true }, [])).toThrow("No sites");
  });
});
