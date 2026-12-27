import { describe, expect, it } from "vitest";
import { insertByLength, lengthKey, lengthName, suggestions, termName } from "./terms";
import { formatQdr, parseQdr, type QdrParts } from "./url";

const length = (qdr: string): QdrParts => parseQdr(qdr)!;

describe("lengthKey", () => {
  it("書き方が違っても同じ長さなら同じ値になる", () => {
    for (const [a, b] of [
      ["h24", "d"],
      ["d7", "w"],
      ["m12", "y"],
    ] as const) {
      expect(lengthKey(length(a))).toBe(lengthKey(length(b)));
    }
  });
  it("月は日数が決まらないので、日や週とは同じにしない", () => {
    expect(lengthKey(length("m"))).not.toBe(lengthKey(length("d30")));
  });
});

describe("insertByLength", () => {
  const add = (terms: string[], qdr: string) =>
    insertByLength(terms.map(length), length(qdr)).map(formatQdr);

  it("自分より長いものの手前に入る", () => {
    expect(add(["d", "w", "m", "y"], "m3")).toEqual(["d", "w", "m", "m3", "y"]);
    expect(add(["d", "w"], "h")).toEqual(["h", "d", "w"]);
  });
  it("いちばん長ければ最後に入る", () => {
    expect(add(["d", "w"], "y3")).toEqual(["d", "w", "y3"]);
    expect(add([], "w")).toEqual(["w"]);
  });
});

describe("期間の名前", () => {
  it("数と単位から決まる。1 日は Google と同じく 24 時間と呼ぶ", () => {
    expect(["d", "h", "w", "m6", "y3", "d3"].map(termName)).toEqual([
      "24 hours",
      "1 hour",
      "1 week",
      "6 months",
      "3 years",
      "3 days",
    ]);
    expect(lengthName({ count: 24, unit: "h" })).toBe("24 hours");
  });
  it("読めない値はそのまま返す", () => {
    expect(termName("zz9")).toBe("zz9");
  });
});

describe("suggestions", () => {
  it("もうある長さは、書き方が違っても候補に出さない", () => {
    const offers = suggestions([length("d"), length("d7"), length("m12")]).map(lengthKey);
    for (const qdr of ["h24", "w", "y"]) expect(offers).not.toContain(lengthKey(length(qdr)));
    expect(offers).toContain(lengthKey(length("m3")));
  });
});
