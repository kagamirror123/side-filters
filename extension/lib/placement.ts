// バーとカードをどこに挿すかを決める。依存する id は #rcnt / #center_col / #rhs の 3 つだけ（docs/DESIGN.md）

export type SlotMode = "top" | "rhs" | "grid" | "wide";

export interface Slot {
  mode: SlotMode;
  /**
   * top: この要素（#rcnt）の直前に入れる。rhs: この要素の先頭に入れる。
   * grid / wide: この要素（#center_col）の直後に入れる
   */
  anchor: Element;
}

/** カードの幅。#rhs の実測値（docs/DESIGN.md） */
export const CARD_WIDTH = 372;

export interface WideSlotMetrics {
  /**
   * 1 行目を全幅で占める枠（AI による概要など）があるか。
   * これがあるとカードは 2 行目に落ちるので、右上が空く
   */
  hasFullWidthTopBlock: boolean;
  /** Grid のいちばん右の列の幅。ウィンドウ幅から固定列と gap を引いた残り */
  lastColumnWidth: number;
}

/**
 * 右上の空きにカードを出せるか。
 * 全幅の枠がある場合にだけ空きが生まれ、かつその列にカードが収まる必要がある。
 * ウィンドウが狭いと最後の列は数十 px しかないので、そのときは通常の位置に戻す。
 */
export function canUseWideSlot({
  hasFullWidthTopBlock,
  lastColumnWidth,
}: WideSlotMetrics): boolean {
  return hasFullWidthTopBlock && lastColumnWidth >= CARD_WIDTH;
}

export interface GridMetrics {
  /** #rcnt の各列の幅（getComputedStyle の grid-template-columns を px で読んだもの） */
  tracks: number[];
  /** 列の間隔 */
  gap: number;
  /** 最初の列の左端の x 座標 */
  left: number;
  /** #center_col の右端の x 座標 */
  centerRight: number;
}

/**
 * Google が右カラムに使う列を、Grid の実寸から求める（grid-column の値）。
 *
 * 列の切り方は SERP の版で違う。36px × 20 列の版では右カラムが後ろの 7 列、
 * 「検索結果 / 溝 / 右カラム」が 1 列ずつの版では後ろから 2 番目の 1 列になる。
 * どちらも「検索結果の右隣の 1 列が溝、その次から右余白の手前までが右カラム」なので、
 * 列の番号を決め打ちせず、検索結果の右端から数える。
 * 右カラムに使える列が無ければ null
 */
export function rhsColumns({ tracks, gap, left, centerRight }: GridMetrics): string | null {
  let x = left;
  const starts = tracks.map((width) => {
    const start = x;
    x += width + gap;
    return start;
  });
  // 検索結果の右端より右で始まる最初の列が溝。1px は端数の許容
  const gutter = starts.findIndex((start) => start >= centerRight - 1);
  // 最後の列は右余白。溝と右余白の間に列が残っていなければ置けない
  if (gutter === -1 || gutter + 1 > tracks.length - 2) return null;
  // 列 i（0 始まり）の左の線は i + 1 番
  return `${gutter + 2} / -2`;
}

/**
 * カードの置き場所。SERP の骨格が見つからなければ null（壊れた表示を出すより出さない）。
 * wide が真なら、条件が揃っているときだけ右上の空きを使う
 */
export function findSlot(doc: Document, wide = false): Slot | null {
  const rcnt = doc.querySelector("#rcnt");
  const centerCol = doc.querySelector("#center_col");
  if (!rcnt || !centerCol || !rcnt.contains(centerCol)) return null;
  if (wide) return { mode: "wide", anchor: centerCol };
  const rhs = doc.querySelector("#rhs");
  if (rhs && rcnt.contains(rhs)) return { mode: "rhs", anchor: rhs };
  return { mode: "grid", anchor: centerCol };
}

/**
 * バーの置き場所。検索結果を後から押し下げないよう、#rcnt が現れた時点で決める。
 * 解析中（parsing）は #center_col がまだ無くてもよい。解析が終わっても無ければ、知らない構造なので出さない
 */
export function findTopSlot(doc: Document, parsing: boolean): Slot | null {
  const rcnt = doc.querySelector("#rcnt");
  if (!rcnt || !(parsing || rcnt.querySelector("#center_col"))) return null;
  return { mode: "top", anchor: rcnt };
}

/** host を slot に差し込み、CSS が拾えるように data-slot を付ける（grid のとき grid-column を当てる） */
export function attachHost(host: HTMLElement, slot: Slot): void {
  host.dataset.slot = slot.mode;
  if (slot.mode === "top") slot.anchor.before(host);
  else if (slot.mode === "rhs") slot.anchor.prepend(host);
  else slot.anchor.after(host);
}
