// バーとカードの「いつ・どこに出すか」をここ 1 か所で決める。
// 描画と配置を別々に更新すると、内容だけ新しくて位置が古い、という食い違いが出る（docs/DESIGN.md）

import { canUseWideSlot, findSlot, findTopSlot, type SlotMode } from "./placement";
import type { Placement as Preference } from "./settings";
import { isFilterablePage } from "./url";

/** いまカードを置いている場所。同じ場所なら差し直さないための照合に使う */
export interface Placement {
  mode: SlotMode;
  anchor: Element;
  /** wide のときだけ、高さを揃える相手の枠 */
  block: Element | null;
}

export interface PlacementDeps {
  /** いまの URL。カードを出す画面かの判定に使う */
  url: () => string;
  /** 設定で選んだ出す場所 */
  preferred: () => Preference;
  /** 右上の空きの実測。「空きがあれば右上」を選んでいるときだけ呼ばれる */
  measureWide: () => { block: Element | null; lastColumnWidth: number };
  /** host を差し込んで中身を作る */
  mount: (placement: Placement) => void;
  /** host を外して中身を片付ける */
  remove: () => void;
  /** 差し込み済みの host。まだ差し込んでいなければ null */
  host: () => HTMLElement | null;
  /**
   * 実際に置いてみて、検索結果と重ならず読める幅で収まっているかを実測し、
   * 収まらなければ隠す。狭い幅とズームでは Google の Grid が列を減らし、
   * #center_col が自分の領域からはみ出すので、置き場所の計算だけでは判定できない。
   * 置き場所を求め直すたびに呼ばれるので、位置と配色の合わせ直しもここで行う
   */
  checkFit: () => boolean;
}

export interface PlacementController {
  /** 置き場所を求め直し、変わっていれば差し直す。何度呼んでも同じ状態に収束する */
  update: () => void;
  /** いま置いている場所。出していなければ null */
  current: () => Placement | null;
  /** 置いた場所に収まっているか。収まらないときは隠している */
  fitted: () => boolean;
  /** 監視・タイマーをすべて止める */
  dispose: () => void;
}

/** resize と zoom はまとめて 1 回だけ評価する */
const RESIZE_DELAY = 150;

function same(a: Placement, b: Placement): boolean {
  return a.mode === b.mode && a.anchor === b.anchor && a.block === b.block;
}

export function createPlacement(
  doc: Document,
  win: Pick<
    Window,
    "addEventListener" | "removeEventListener" | "requestAnimationFrame" | "cancelAnimationFrame"
  >,
  deps: PlacementDeps,
): PlacementController {
  let placed: Placement | null = null;
  let fits = false;
  let frame = 0;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  /** HTML の解析が続いているか。続いていれば、これから要素が増える */
  const parsing = () => doc.readyState === "loading";

  /** wide を使える条件が揃っていれば、高さを揃える相手の枠。使えなければ null */
  function wideBlock(): Element | null {
    if (deps.preferred() !== "wide") return null;
    const { block, lastColumnWidth } = deps.measureWide();
    return canUseWideSlot({ hasFullWidthTopBlock: block !== null, lastColumnWidth }) ? block : null;
  }

  function desired(): Placement | null {
    if (!isFilterablePage(deps.url())) return null;
    if (deps.preferred() === "top") {
      const top = findTopSlot(doc, parsing());
      return top && { ...top, block: null };
    }
    // #rhs は #center_col より後に解析される。途中で決めると置き場所が変わるので、揃うのを待つ
    if (parsing()) return null;
    const block = wideBlock();
    const slot = findSlot(doc, block !== null);
    return slot ? { mode: slot.mode, anchor: slot.anchor, block } : null;
  }

  /** host がまだ狙った場所に付いているか。Google が差し替えた・外した場合はここで落ちる */
  function stillAttached(want: Placement): boolean {
    const host = deps.host();
    if (host === null || !host.isConnected || !want.anchor.isConnected) return false;
    switch (want.mode) {
      case "top":
        return host.nextElementSibling === want.anchor;
      case "rhs":
        return host.parentElement === want.anchor;
      case "grid":
      case "wide":
        return host.previousElementSibling === want.anchor;
    }
  }

  function reconcile() {
    const want = desired();
    if (!want) {
      if (deps.host() !== null) deps.remove();
      placed = null;
      fits = false;
      return;
    }
    if (!(placed && same(placed, want) && stillAttached(want))) {
      deps.remove();
      placed = want;
      deps.mount(want);
    }
    // 幅・ズーム・列数は置き場所が同じままでも変わる。収まるかは毎回見直す
    fits = deps.checkFit();
  }

  /*
   * 監視は必要な範囲だけに絞る。
   * #rcnt の子（#center_col / #rhs / 全幅の枠 / 自分の host）と、#rhs があればその子だけを見る。
   * #center_col が入れ物に包まれているときは、その入れ物の子も見る。
   * 「上」の host は #rcnt の外に居るので、#rcnt の親の子も見る。
   * 骨格がまだ無い間に限り、現れるまで document を広く見る。対象外の画面では何も見ない。
   * 自分の差し込みでも発火するが、reconcile は「同じ場所なら何もしない」ので往復しない
   */
  const observer = new MutationObserver(() => schedule());

  function watch() {
    observer.disconnect();
    if (!isFilterablePage(deps.url())) return;
    const top = deps.preferred() === "top";
    // 右に置くときは、解析が終わるまで何もしない（DOMContentLoaded で始める）
    if (!top && parsing()) return;
    const rcnt = doc.querySelector("#rcnt");
    if (!rcnt) {
      observer.observe(doc, { childList: true, subtree: true });
      return;
    }
    const centerCol = doc.querySelector("#center_col");
    // 解析中は #center_col が深い所に現れることがある。現れるまでは中を広く見る
    observer.observe(rcnt, { childList: true, subtree: centerCol === null });
    if (top && rcnt.parentElement) observer.observe(rcnt.parentElement, { childList: true });
    const wrapper = centerCol?.parentElement;
    if (wrapper && wrapper !== rcnt) observer.observe(wrapper, { childList: true });
    const rhs = doc.querySelector("#rhs");
    if (rhs) observer.observe(rhs, { childList: true });
  }

  function update() {
    if (disposed) return;
    watch();
    reconcile();
  }

  function schedule() {
    if (disposed || frame !== 0) return;
    // 実測が要るので、レイアウトが落ち着くフレームの頭でまとめて評価する
    frame = win.requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  }

  const onResize = () => {
    // 幅とズームで wide の可否が変わる。連続する resize はまとめる
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(schedule, RESIZE_DELAY);
  };
  win.addEventListener("resize", onResize);
  // 解析の終わりで「右」を出し始め、読み込みの終わりで配色と位置を合わせ直す（CSS が後から効くことがある）
  doc.addEventListener("DOMContentLoaded", update);
  win.addEventListener("load", schedule);

  return {
    update,
    current: () => placed,
    fitted: () => fits,
    dispose() {
      disposed = true;
      observer.disconnect();
      win.removeEventListener("resize", onResize);
      doc.removeEventListener("DOMContentLoaded", update);
      win.removeEventListener("load", schedule);
      clearTimeout(resizeTimer);
      if (frame !== 0) win.cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
