// @vitest-environment happy-dom
// つかんで並べ替える動きとメニューの位置は実 Chrome で確かめる（docs/DESIGN.md）
import { act, cleanup, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSettings, loadSettings, type Settings } from "@/lib/settings";
import { installI18n } from "@/testing/setup";
import { App } from "./App";
import { useStore } from "./store";
import { applyTheme } from "./theme";

afterEach(cleanup);

beforeEach(() => {
  fakeBrowser.reset();
  vi.restoreAllMocks();
  installI18n();
});

function show(patch: Partial<Settings> = {}) {
  return render(<App initial={{ ...defaultSettings(), ...patch }} />);
}

/** storage への書き込み回数を数える */
function countWrites() {
  return vi.spyOn(fakeBrowser.storage.sync, "set");
}

const button = (name: string) => screen.getByRole("button", { name, hidden: true });
const click = (name: string) => userEvent.click(button(name));

/** 右上に出る保存の状態 */
const status = () => document.querySelector(".save")!.textContent;
const saved = (text = "Saved") => waitFor(() => expect(status()).toBe(text));

/** 「出すもの」に並んでいるピルの名前。上から順 */
function chips(kind: "Edit" | "Reorder"): string[] {
  const pattern = new RegExp(`^${kind} “(.+)”$`);
  return screen
    .getAllByRole("button")
    .map((element) => pattern.exec(element.getAttribute("aria-label") ?? "")?.[1])
    .filter((name) => name !== undefined);
}

describe("自動保存", () => {
  it("続けて変えたぶんは、まとめて 1 回だけ書く", async () => {
    const writes = countWrites();
    show();
    await click("Remove “1 week”");
    await click("Remove “1 month”");

    // 変えた直後はまだ書かない
    expect(writes).not.toHaveBeenCalled();
    expect(status()).toBe("Saving…");

    await saved();
    expect(writes).toHaveBeenCalledTimes(1);
    expect((await loadSettings()).terms).toEqual(["d", "m6", "y", "y3"]);
  });

  it("待っている間に閉じても、最後の変更を書いてから終わる", async () => {
    const writes = countWrites();
    const view = show();
    await click("Remove “1 week”");
    expect(writes).not.toHaveBeenCalled();

    view.unmount();
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
    expect((await loadSettings()).terms).not.toContain("w");
  });

  it("タブが隠れたときも、待っている変更をすぐ書く", async () => {
    const writes = countWrites();
    show();
    await click("Remove “1 week”");
    expect(writes).not.toHaveBeenCalled();

    window.dispatchEvent(new Event("pagehide"));
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
  });

  it("保存が失敗したら理由を出し、やり直せる", async () => {
    const writes = countWrites().mockRejectedValueOnce(new Error("QUOTA_BYTES_PER_ITEM"));
    show();
    await click("Remove “1 week”");

    const alert = await screen.findByRole("alert");
    // 失敗したまま「保存しました」とは言わない
    expect(alert.textContent).toContain("Couldn’t save");

    await click("Try again");
    await saved();
    expect(writes).toHaveBeenCalledTimes(2);
    expect((await loadSettings()).terms).not.toContain("w");
  });

  it("書き込みが終わるまで「保存しました」と言わない", async () => {
    let finish = () => {};
    const writes = countWrites().mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    show();
    await click("Remove “1 week”");

    // 書き込みは始まっているが、まだ終わっていない
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
    expect(status()).toBe("Saving…");

    finish();
    await saved();
  });
});

describe("出す場所", () => {
  it("選んだ場所を保存し、見本もその場所に替える", async () => {
    show();
    expect(screen.getByRole("img", { name: /one row under/ })).toBeTruthy();
    await userEvent.click(screen.getByRole("radio", { name: "Beside" }));
    expect(screen.getByRole("img", { name: /card sits to the right of the results/ })).toBeTruthy();
    await saved();
    expect((await loadSettings()).placement).toBe("results");
  });
});

describe("期間", () => {
  it("候補から足すと、長さの順の位置に入る", async () => {
    show();
    await click("Add “3 months”");
    expect(chips("Edit")).toEqual([
      "24 hours",
      "1 week",
      "1 month",
      "3 months",
      "6 months",
      "1 year",
      "3 years",
    ]);
    await saved();
    expect((await loadSettings()).terms).toEqual(["d", "w", "m", "m3", "m6", "y", "y3"]);
  });

  it("最後の 1 つを外すと空のまま保存され、既定は復活しない", async () => {
    show({ terms: ["w"] });
    await click("Remove “1 week”");
    await saved();
    expect((await loadSettings()).terms).toEqual([]);
    expect(screen.getByText(/No times yet/)).toBeTruthy();
  });

  it("外したあとは、隣の × にフォーカスが移る", async () => {
    show();
    await click("Remove “1 week”");
    expect(document.activeElement).toBe(button("Remove “1 month”"));
  });

  /** ピルを押すと開く、直す欄 */
  const editor = (name: string) => within(screen.getByRole("group", { name, hidden: true }));

  it("数を消して打ち直せる。空の間は前の数のままにする", async () => {
    show({ terms: ["m6"] });
    const count = editor("6 months").getByLabelText("Number") as HTMLInputElement;
    await userEvent.clear(count);
    expect(count.value).toBe("");
    expect(chips("Edit")).toEqual(["6 months"]);
    await userEvent.type(count, "3");
    await saved();
    expect((await loadSettings()).terms).toEqual(["m3"]);

    // 空のまま離れたら、いまの数に戻す
    await userEvent.clear(count);
    await userEvent.tab();
    expect(count.value).toBe("3");
  });

  it("ボタンでも並べ替えられる", async () => {
    show({ terms: ["d", "w", "m"] });
    await userEvent.click(editor("24 hours").getByRole("button", { name: "Later", hidden: true }));
    expect(chips("Edit")).toEqual(["1 week", "24 hours", "1 month"]);
    await saved();
    expect((await loadSettings()).terms).toEqual(["w", "d", "m"]);
  });

  it("直して同じ長さになったら理由を出し、先の 1 つだけを保存する", async () => {
    show({ terms: ["w", "d3"] });
    const count = editor("3 days").getByLabelText("Number");
    await userEvent.clear(count);
    await userEvent.type(count, "7");
    // 直している欄の中でも伝える
    expect(count.getAttribute("aria-invalid")).toBe("true");
    const reason = document.getElementById(count.getAttribute("aria-describedby")!);
    expect(reason?.textContent).toBe(
      "“7 days” is the same length as “1 week”, so only one is shown",
    );
    await saved("Saved (repeated times left out)");
    expect((await loadSettings()).terms).toEqual(["w"]);
  });
});

describe("言語とサイト", () => {
  it("言語を足せる", async () => {
    show();
    await click("Add “Korean”");
    expect(chips("Reorder")).toEqual(["Japanese", "English", "Korean"]);
    await saved();
    expect((await loadSettings()).langs).toEqual(["lang_ja", "lang_en", "lang_ko"]);
  });

  it("サイトは URL を貼っても、まとめて打っても足せる", async () => {
    show({ sites: ["x.com"] });
    const field = screen.getByLabelText("Add a site to leave out");
    await userEvent.type(field, "https://www.reddit.com/r/cats note.com{Enter}");
    await saved();
    expect((await loadSettings()).sites).toEqual(["x.com", "reddit.com", "note.com"]);
  });

  it("サイトの形でないものと、もうあるものは理由を出して足さない", async () => {
    show({ sites: ["x.com"] });
    const field = screen.getByLabelText("Add a site to leave out");
    await userEvent.type(field, "twitter{Enter}");
    const reason = () => document.getElementById(field.getAttribute("aria-describedby")!);
    expect(reason()?.textContent).toContain("isn’t a site");
    await userEvent.clear(field);
    await userEvent.type(field, "www.x.com{Enter}");
    expect(reason()?.textContent).toContain("already listed");
    expect(status()).toBe("Changes save automatically");
  });

  it("出すのをやめても、一覧は消えない", async () => {
    show({ langs: ["lang_fr"] });
    await userEvent.click(screen.getByRole("switch", { name: "Language" }));
    await saved();
    expect(await loadSettings()).toMatchObject({ showLangs: false, langs: ["lang_fr"] });
  });
});

describe("既定に戻す", () => {
  it("押したその場で取り消せる", async () => {
    const before: Partial<Settings> = { placement: "wide", terms: ["h"], sites: [] };
    show(before);
    await click("Restore defaults");
    await saved();
    expect(await loadSettings()).toEqual(defaultSettings());

    await userEvent.click(screen.getByText("Undo"));
    await saved();
    expect(await loadSettings()).toEqual({ ...defaultSettings(), ...before });
    expect(button("Restore defaults")).toBeTruthy();
  });

  it("道具などで続けて戻しても、最初に戻す前の設定へ返せる", () => {
    const { result } = renderHook(() => useStore({ ...defaultSettings(), sites: [] }));
    act(() => result.current.reset());
    act(() => result.current.reset());
    act(() => result.current.undo?.());
    expect(result.current.settings.sites).toEqual([]);
  });

  it("画面の配色もすぐ戻る", async () => {
    applyTheme("dark");
    show({ theme: "dark" });
    await click("Restore defaults");
    expect(document.documentElement.style.colorScheme).toBe("light dark");
  });
});
