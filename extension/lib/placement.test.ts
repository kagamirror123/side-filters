// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { attachHost, canUseWideSlot, findSlot, findTopSlot, rhsColumns } from "./placement";

/** docs/DESIGN.md の実測構造を最小限に再現したフィクスチャ */
function serp(withRhs: boolean): Document {
  document.body.innerHTML = `
    <div id="rcnt">
      <div id="ai-overview"></div>
      <div id="center_col"><div id="rso">results</div></div>
      ${withRhs ? '<div id="rhs"><div id="kp">knowledge panel</div></div>' : ""}
    </div>`;
  return document;
}

describe("findSlot", () => {
  it("#rhs があればそこを使う", () => {
    const slot = findSlot(serp(true));
    expect(slot?.mode).toBe("rhs");
    expect(slot?.anchor.id).toBe("rhs");
  });
  it("#rhs が無ければ #center_col の後ろに Grid で足す", () => {
    const slot = findSlot(serp(false));
    expect(slot?.mode).toBe("grid");
    expect(slot?.anchor.id).toBe("center_col");
  });
  it("#center_col が #rcnt の直下でなく入れ物の中でも、その直後に足す", () => {
    document.body.innerHTML = `
      <div id="rcnt">
        <div style="display: contents">
          <div id="ai-overview"></div>
          <div id="center_col"><div id="rso">results</div></div>
        </div>
      </div>`;
    const slot = findSlot(document);
    expect(slot?.mode).toBe("grid");
    const host = document.createElement("side-filters");
    attachHost(host, slot!);
    expect(host.previousElementSibling?.id).toBe("center_col");
  });
  it("骨格が無ければ null", () => {
    document.body.innerHTML = "<div id='center_col'></div>";
    expect(findSlot(document)).toBeNull();
    document.body.innerHTML = "<div id='rcnt'></div>";
    expect(findSlot(document)).toBeNull();
    document.body.innerHTML = "";
    expect(findSlot(document)).toBeNull();
  });
});

describe("findTopSlot", () => {
  it("#rcnt の直前に入れる", () => {
    const slot = findTopSlot(serp(true), false);
    expect(slot).toMatchObject({ mode: "top", anchor: { id: "rcnt" } });
    const host = document.createElement("side-filters");
    attachHost(host, slot!);
    expect(host.nextElementSibling?.id).toBe("rcnt");
    expect(host.dataset.slot).toBe("top");
  });
  it("#center_col がまだ無いときは、解析中だけ場所を返す", () => {
    document.body.innerHTML = "<div id='rcnt'></div>";
    expect(findTopSlot(document, true)?.anchor.id).toBe("rcnt");
    expect(findTopSlot(document, false)).toBeNull();
  });
  it("#rcnt が無ければ null", () => {
    document.body.innerHTML = "<div id='center_col'></div>";
    expect(findTopSlot(document, true)).toBeNull();
  });
});

describe("attachHost", () => {
  it("rhs: ナレッジパネルより前に入る", () => {
    const doc = serp(true);
    const host = doc.createElement("side-filters");
    attachHost(host, findSlot(doc)!);
    const rhs = doc.querySelector("#rhs")!;
    expect(rhs.firstElementChild).toBe(host);
    expect(host.nextElementSibling?.id).toBe("kp");
    expect(host.dataset.slot).toBe("rhs");
  });
  it("grid: #center_col の直後、#rcnt の直下に入る", () => {
    const doc = serp(false);
    const host = doc.createElement("side-filters");
    attachHost(host, findSlot(doc)!);
    expect(host.parentElement?.id).toBe("rcnt");
    expect(host.previousElementSibling?.id).toBe("center_col");
    expect(host.dataset.slot).toBe("grid");
  });
});

describe("canUseWideSlot", () => {
  it("全幅の枠があり、最後の列にカードが収まるときだけ使う", () => {
    expect(canUseWideSlot({ hasFullWidthTopBlock: true, lastColumnWidth: 1195 })).toBe(true);
    expect(canUseWideSlot({ hasFullWidthTopBlock: true, lastColumnWidth: 372 })).toBe(true);
  });
  it("全幅の枠が無ければ右上は空かない", () => {
    expect(canUseWideSlot({ hasFullWidthTopBlock: false, lastColumnWidth: 1195 })).toBe(false);
  });
  it("列が狭ければ使わない", () => {
    // ビューポート 1440px 相当（固定列 1350px を引いた残り）
    expect(canUseWideSlot({ hasFullWidthTopBlock: true, lastColumnWidth: 75 })).toBe(false);
    expect(canUseWideSlot({ hasFullWidthTopBlock: true, lastColumnWidth: 371 })).toBe(false);
  });
});

describe("findSlot（右上を使う設定のとき）", () => {
  it("wide を指定すると #rhs があっても右上に置く", () => {
    const slot = findSlot(serp(true), true);
    expect(slot?.mode).toBe("wide");
    expect(slot?.anchor.id).toBe("center_col");
  });
  it("骨格が無ければ wide でも null", () => {
    document.body.innerHTML = "";
    expect(findSlot(document, true)).toBeNull();
  });
});

describe("rhsColumns", () => {
  /** 36px × 20 列の版。左右の余白と、間隔 20px（2026-12-16 に 2545px 幅で実測） */
  const fine = [260, ...Array<number>(20).fill(36), 1145];
  /** 検索結果 / 溝 / 右カラムが 1 列ずつの版。間隔は 0（同日に実測） */
  const coarse = [666.5, 708, 76, 428, 666.5];

  it("36px × 20 列の版では後ろの 7 列（#rhs の span 7 / -2 と同じ列）", () => {
    // #center_col は 2〜13 列目の 652px
    expect(rhsColumns({ tracks: fine, gap: 20, left: 0, centerRight: 932 })).toBe("15 / -2");
  });
  it("1 列ずつの版では後ろから 2 番目の列（#rhs の -3 / -2 と同じ列）", () => {
    expect(rhsColumns({ tracks: coarse, gap: 0, left: 0, centerRight: 1374.5 })).toBe("4 / -2");
  });
  it("Grid が左端から始まらなくても（サイドバーを開いたとき）同じ列になる", () => {
    const tracks = [563.5, 708, 76, 428, 563.5];
    expect(rhsColumns({ tracks, gap: 0, left: 206, centerRight: 1477.5 })).toBe("4 / -2");
  });
  it("列が縮んでも、検索結果の右隣を溝として空けた次の列から取る", () => {
    // 1280px 幅でサイドバーを開いたときの実測。後ろの 8 列が 20px に縮む
    const tracks = [64, ...Array<number>(12).fill(34.5781), ...Array<number>(8).fill(20), 0];
    expect(rhsColumns({ tracks, gap: 20, left: 206, centerRight: 942 })).toBe("15 / -2");
  });
  it("検索結果が右カラムの列まではみ出していれば null", () => {
    // 狭い幅では列だけが縮み、#center_col は 652px のまま右へはみ出す
    const tracks = [64, ...Array<number>(12).fill(20), ...Array<number>(8).fill(20), 0];
    expect(rhsColumns({ tracks, gap: 12, left: 0, centerRight: 728 })).toBeNull();
  });
  it("右カラムの列が無い Grid（余白 / 検索結果 / 余白）では null", () => {
    expect(rhsColumns({ tracks: [84, 652, 20], gap: 0, left: 0, centerRight: 736 })).toBeNull();
  });
});
