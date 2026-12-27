import { describe, expect, it } from "vitest";
import { readSite } from "./sites";

describe("readSite", () => {
  it("URL を貼っても、名前だけを取り出す", () => {
    for (const raw of [
      "x.com",
      " X.com ",
      "www.x.com",
      "https://x.com/user/status/1?s=20",
      "x.com/user",
    ]) {
      expect(readSite(raw)).toBe("x.com");
    }
    expect(readSite("old.reddit.com")).toBe("old.reddit.com");
  });
  it("サイトの形でなければ null", () => {
    for (const raw of ["", "  ", "twitter", "a b.com", "-x.com", "192.168.0.1", "x.com OR y"]) {
      expect(readSite(raw)).toBeNull();
    }
  });
});
