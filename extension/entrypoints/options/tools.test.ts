import { describe, expect, it, vi } from "vitest";
import { defaultSettings, type Settings } from "@/lib/settings";
import { toDraft, toSettings, type Draft } from "./store";
import { settingsTools } from "./tools";

/** 画面の代わりに設定を持つだけの store */
function setup(written = true) {
  let draft = toDraft(defaultSettings());
  const update = vi.fn((patch: Partial<Draft>) => {
    draft = { ...draft, ...patch };
  });
  const tools = settingsTools({
    latest: () => draft,
    update,
    reset: () => {
      draft = toDraft(defaultSettings());
    },
    flush: () => Promise.resolve(written),
  });
  return {
    update,
    settings: (): Settings => toSettings(draft),
    call: async (name: string, input: Record<string, unknown> = {}) =>
      tools.find((tool) => tool.name === name)!.run(input),
  };
}

describe("設定画面の道具", () => {
  it("期間は数と単位、言語は ja の形で読み書きする", async () => {
    const page = setup();
    const result = await page.call("update_settings", {
      placement: "wide",
      periods: [
        { count: 1, unit: "day" },
        { count: 2, unit: "month" },
      ],
      languages: ["fr", "zh-CN"],
      excluded_sites: ["https://www.example.com/a"],
      show_languages: false,
    });
    expect(result).toMatchObject({
      ok: true,
      settings: { placement: "wide", languages: ["fr", "zh-CN"], show_languages: false },
    });
    expect(page.settings()).toEqual({
      ...defaultSettings(),
      placement: "wide",
      terms: ["d", "m2"],
      langs: ["lang_fr", "lang_zh-CN"],
      sites: ["example.com"],
      showLangs: false,
    });
  });

  it("ひとつでも形がおかしければ、何も変えない", async () => {
    const page = setup();
    for (const [input, reason] of [
      [{ placement: "left", show_languages: false }, "placement must be one of"],
      [
        {
          periods: [
            { count: 12, unit: "month" },
            { count: 1, unit: "year" },
          ],
        },
        "periods[1] repeats",
      ],
      [{ languages: ["ja", "ja"] }, "languages[1] repeats"],
      [{ excluded_sites: ["twitter"] }, "excluded_sites[0] must be a host name"],
      [{ languages: "ja" }, "languages must be an array"],
      [{}, "at least one field"],
    ] as const) {
      await expect(page.call("update_settings", input)).rejects.toThrow(reason);
    }
    expect(page.update).not.toHaveBeenCalled();
  });

  it("保存できなかったら、できたとは言わない", async () => {
    const page = setup(false);
    expect(await page.call("update_settings", { theme: "dark" })).toMatchObject({ ok: false });
  });

  it("既定に戻せる", async () => {
    const page = setup();
    await page.call("update_settings", { periods: [], placement: "results" });
    expect(await page.call("reset_settings")).toMatchObject({
      ok: true,
      settings: { placement: "top" },
    });
    expect(page.settings()).toEqual(defaultSettings());
  });
});
