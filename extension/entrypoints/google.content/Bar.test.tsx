// @vitest-environment happy-dom
// 畳み方とメニューの開閉は実寸と popover が要るので、実 Chrome で確かめる（docs/DESIGN.md）
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { defaultSettings, type Settings } from "@/lib/settings";
import { Bar } from "./Bar";

afterEach(cleanup);

const BASE = "https://www.google.com/search?q=machine+learning";

function show(url: string, patch: Partial<Settings> = {}) {
  return render(<Bar url={url} settings={{ ...defaultSettings(), ...patch }} />);
}

describe("Bar", () => {
  it("期間・言語・SNS 抜き・もっと絞る・歯車を 1 行に出す", () => {
    show(BASE);
    expect(within(screen.getByRole("list", { name: "Time" })).getAllByRole("link")).toHaveLength(7);
    expect(screen.getByRole("list", { name: "Language" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "No social" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "More filters" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Quick Filter settings" })).toBeTruthy();
  });

  it("「すべて解除」は、何か効いているときだけ出す", () => {
    show(BASE);
    expect(screen.queryByRole("link", { name: "Clear all" })).toBeNull();
    cleanup();
    show(`${BASE}&tbs=qdr:w&lr=lang_ja`);
    const clear = screen.getByRole("link", { name: "Clear all" }) as HTMLAnchorElement;
    expect(clear.href).toBe(BASE);
  });

  it("「もっと絞る」に、中で効いている数を出す", () => {
    show(`${BASE}+-foo&tbs=li:1`);
    expect(screen.getByRole("button", { name: "More filters 2" })).toBeTruthy();
  });

  it("日付順はニュースのときだけ出す", () => {
    show(BASE);
    expect(screen.queryByText("By date")).toBeNull();
    cleanup();
    show(`${BASE}&tbm=nws`);
    expect(screen.getByText("By date")).toBeTruthy();
  });

  it("設定で消したものは出さない", () => {
    show(BASE, { showLangs: false, showSns: false, showQuery: false });
    expect(screen.queryByRole("list", { name: "Language" })).toBeNull();
    expect(screen.queryByText("No social")).toBeNull();
    expect(screen.queryByText("More filters")).toBeNull();
  });
});
