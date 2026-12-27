import { fakeBrowser } from "wxt/testing/fake-browser";
import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultSettings,
  keepPlacementFrom1x,
  loadSettings,
  normalizeSettings,
  saveSettings,
  watchSettings,
  type Settings,
} from "./settings";

const defaults = defaultSettings();

/** 既定とすべて違う設定 */
const custom: Settings = {
  placement: "wide",
  terms: ["h", "m2"],
  langs: ["lang_fr"],
  sites: ["example.com"],
  showLangs: false,
  showSns: false,
  showQuery: false,
  theme: "dark",
};

describe("defaultSettings", () => {
  it("新しく入れた人には、上に、期間 6 つ・言語 2 つ・SNS 抜きを出す", () => {
    expect(defaults).toMatchObject({
      placement: "top",
      terms: ["d", "w", "m", "m6", "y", "y3"],
      langs: ["lang_ja", "lang_en"],
      showLangs: true,
      showSns: true,
      showQuery: true,
      theme: "system",
    });
    expect(defaults.sites).toContain("x.com");
  });
});

describe("normalizeSettings", () => {
  it("保存が無ければ既定にする", () => {
    for (const raw of [undefined, null]) expect(normalizeSettings(raw)).toEqual(defaults);
  });

  it("正しい値はそのまま通す", () => {
    expect(normalizeSettings(custom)).toEqual(custom);
  });

  it("保存があるのに場所が読めなければ「右」にする（1.x の人の場所を変えない）", () => {
    for (const raw of [{}, { placement: "left" }, { placement: 1 }, "x", []]) {
      expect(normalizeSettings(raw).placement).toBe("results");
    }
  });

  it("1.x の形（ラベル付き）からは、中の値だけを引き継ぐ", () => {
    const out = normalizeSettings({
      terms: [
        { label: "今週", qdr: "w" },
        { label: "半年", qdr: "m6" },
      ],
      langs: [{ label: "日本語", lr: "lang_ja" }],
      showLangs: false,
      showQuery: true,
      placement: "wide",
      theme: "light",
    });
    expect(out).toEqual({
      ...defaults,
      placement: "wide",
      terms: ["w", "m6"],
      langs: ["lang_ja"],
      showLangs: false,
      theme: "light",
    });
  });

  it("壊れた項目だけ既定へ戻す", () => {
    const out = normalizeSettings({
      terms: "oops",
      langs: ["lang_en"],
      sites: 1,
      showLangs: "yes",
      showSns: 0,
      theme: "auto",
    });
    expect(out).toEqual({ ...defaults, placement: "results", langs: ["lang_en"] });
  });

  it("配列の中の不正な要素だけ捨てる", () => {
    const out = normalizeSettings({
      terms: ["w", "3d", { qdr: "zz" }, null, 1],
      langs: ["ja", 1, "lang_zh-CN"],
      sites: ["a b", "https://www.example.com/path", null],
    });
    expect(out.terms).toEqual(["w"]);
    expect(out.langs).toEqual(["lang_zh-CN"]);
    expect(out.sites).toEqual(["example.com"]);
  });

  it("空の一覧は利用者の設定としてそのまま通す（既定を復活させない）", () => {
    expect(normalizeSettings({ terms: [], langs: [], sites: [] })).toMatchObject({
      terms: [],
      langs: [],
      sites: [],
    });
    // 全部落ちたときも同じ。配列である以上、利用者の設定として扱う
    expect(normalizeSettings({ langs: ["ja"] }).langs).toEqual([]);
  });

  it("同じ長さの期間は、書き方が違っても先に出てきた 1 つだけ残す", () => {
    expect(normalizeSettings({ terms: ["w", "d7", "y", "m12", "h24", "d"] }).terms).toEqual([
      "w",
      "y",
      "h24",
    ]);
  });

  it("同じ言語とサイトも 1 つだけ残す", () => {
    const out = normalizeSettings({
      langs: ["lang_ja", "lang_ja"],
      sites: ["x.com", "www.x.com"],
    });
    expect(out.langs).toEqual(["lang_ja"]);
    expect(out.sites).toEqual(["x.com"]);
  });
});

describe("storage", () => {
  beforeEach(() => fakeBrowser.reset());

  it("未保存なら既定を返す", async () => {
    expect(await loadSettings()).toEqual(defaults);
  });

  it("保存して読み戻せる", async () => {
    await saveSettings(custom);
    expect(await loadSettings()).toEqual(custom);
  });

  it("変更を監視でき、解除できる", async () => {
    const seen: unknown[] = [];
    const unwatch = watchSettings((s) => seen.push(s.showLangs));
    await saveSettings({ ...defaults, showLangs: false });
    expect(seen).toEqual([false]);
    unwatch();
    await saveSettings({ ...defaults, showLangs: true });
    expect(seen).toEqual([false]);
  });
});

describe("1.x からの更新", () => {
  beforeEach(() => fakeBrowser.reset());

  const stored = async () => (await fakeBrowser.storage.sync.get()) as { settings?: unknown };

  it("一度も設定を保存していない人は「右」のままにする", async () => {
    await keepPlacementFrom1x("1.0.3");
    expect(await loadSettings()).toEqual({ ...defaults, placement: "results" });
  });

  it("保存した設定がある人の分は書き換えない", async () => {
    const saved = { terms: [{ label: "今週", qdr: "w" }], placement: "wide" };
    await fakeBrowser.storage.sync.set({ settings: saved });
    await keepPlacementFrom1x("1.0.3");
    expect((await stored()).settings).toEqual(saved);
  });

  it("2.0 から使い始めた人は、次の更新でも「上」のままにする", async () => {
    for (const version of ["2.0.0", "10.1.0", undefined]) await keepPlacementFrom1x(version);
    expect((await stored()).settings).toBeUndefined();
    expect((await loadSettings()).placement).toBe("top");
  });
});
