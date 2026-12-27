import { fakeBrowser } from "wxt/testing/fake-browser";
import { describe, expect, it, vi } from "vitest";
import { langName } from "./langs";

describe("langName", () => {
  it("UI 言語での名前を返す", () => {
    expect(langName("lang_ja")).toBe("Japanese");
    vi.mocked(fakeBrowser.i18n.getUILanguage).mockReturnValueOnce("ja");
    expect(langName("lang_ja")).toBe("日本語");
  });
  it("中国語は国の名前ではなく、字体で呼び分ける", () => {
    expect(langName("lang_zh-CN")).toBe("Chinese (Simplified)");
    expect(langName("lang_zh-TW")).toBe("Chinese (Traditional)");
  });
  it("コードの形をしていない値でも落ちない", () => {
    expect(langName("lang_???")).toBe("???");
  });
});
