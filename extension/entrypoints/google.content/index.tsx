import { createRoot, type Root } from "react-dom/client";
import { createShadowRootUi } from "wxt/utils/content-script-ui/shadow-root";
import { defineContentScript } from "wxt/utils/define-content-script";
import { createPlacement, type Placement } from "@/lib/lifecycle";
import { attachHost, rhsColumns, type Slot } from "@/lib/placement";
import { loadSettings, watchSettings, type Settings } from "@/lib/settings";
import { detectTheme, isTransparent } from "@/lib/theme";
import { registerTools } from "@/lib/webmcp";
import { Bar } from "./Bar";
import { Card } from "./Card";
import css from "./style.css?inline";
import { searchTools } from "./tools";

/**
 * 全幅の枠の grid-column。端から端までのものと、左右の余白の列を空けるものがある。
 * どちらもいちばん右の列（余白の列）は使わないので、そこが空く
 */
const FULL_WIDTH_COLUMNS = new Set(["1 / -1", "2 / -2"]);

/** 1 行目を全幅で占める枠（AI による概要など）。無ければ null */
function findFullWidthTopBlock(): Element | null {
  const centerCol = document.querySelector("#center_col");
  // #center_col は #rcnt の直下とは限らない（display: contents の入れ物に包まれることがある）
  const parent = centerCol?.parentElement;
  if (!centerCol || !parent) return null;

  const centerTop = centerCol.getBoundingClientRect().top;
  return (
    [...parent.children].find((child) => {
      if (child === centerCol) return false;
      const box = child.getBoundingClientRect();
      // #center_col より上にあり、Grid の全列にまたがる要素
      return (
        box.height > 0 &&
        box.top < centerTop &&
        FULL_WIDTH_COLUMNS.has(getComputedStyle(child).gridColumn)
      );
    }) ?? null
  );
}

/**
 * 右上の空きを実測する。
 * 全幅の枠があると #center_col は 2 行目に落ち、その枠の右側が空く。
 * 空き幅は Grid のいちばん右の列の幅にあたる
 */
function measureWide() {
  const rcnt = document.querySelector("#rcnt");
  const columns = rcnt ? getComputedStyle(rcnt).gridTemplateColumns.split(" ") : [];
  return {
    block: findFullWidthTopBlock(),
    lastColumnWidth: Number.parseFloat(columns.at(-1) ?? "0") || 0,
  };
}

/**
 * 相手（wide は全幅の枠、grid は #center_col）の上端にカードを揃える。
 * grid でも要るのは、#center_col が Grid の全列を取る SERP があり、
 * そのときカードは次の行（検索結果の下）に落ちるため。同じ行に入る SERP では差が 0 になる。
 * 相手の高さは「もっと見る」や追加読み込みで変わるので、変わったら測り直す
 */
interface Alignment {
  /** 測り直す。隠している間は箱が無く測れないので何もしない */
  align: () => void;
  /** 監視を解除する */
  dispose: () => void;
}

function alignTop(host: HTMLElement, target: Element): Alignment {
  const align = () => {
    if (host.dataset.fit !== undefined) return;
    host.style.setProperty("--top-offset", "0px");
    const shift = target.getBoundingClientRect().top - host.getBoundingClientRect().top;
    host.style.setProperty("--top-offset", `${Math.round(shift)}px`);
  };

  align();
  const observer = new ResizeObserver(align);
  observer.observe(target);
  return { align, dispose: () => observer.disconnect() };
}

/**
 * バーの左端を #center_col の左端に揃える。まだ無ければ、現れるまで中身を見せない。
 * 幅が変わると #center_col の左端も動くので、画面幅いっぱいの host を見て測り直す
 */
function alignLeft(host: HTMLElement): Alignment {
  const align = () => {
    const centerCol = document.querySelector("#center_col");
    if (!centerCol) {
      delete host.dataset.aligned;
      return;
    }
    const left = centerCol.getBoundingClientRect().left - host.getBoundingClientRect().left;
    host.style.setProperty("--bar-left", `${Math.max(0, left)}px`);
    host.dataset.aligned = "";
  };

  align();
  const observer = new ResizeObserver(align);
  observer.observe(host);
  return { align, dispose: () => observer.disconnect() };
}

/**
 * grid のカードを置く列を Grid の実寸から求め、--columns に入れる。置ける列が無ければ false。
 *
 * 測る前に --columns を外して既定（1 / -1）へ戻す。前の幅で決めた列がいまの Grid の範囲外だと、
 * Grid に暗黙の列が足されて実寸がずれるため
 */
function chooseColumns(host: HTMLElement, rcnt: Element, centerCol: Element): boolean {
  host.style.removeProperty("--columns");
  const style = getComputedStyle(rcnt);
  const columns = rhsColumns({
    tracks: style.gridTemplateColumns.split(" ").map(Number.parseFloat).filter(Number.isFinite),
    gap: Number.parseFloat(style.columnGap) || 0,
    left: rcnt.getBoundingClientRect().left + (Number.parseFloat(style.paddingLeft) || 0),
    centerRight: centerCol.getBoundingClientRect().right,
  });
  if (columns === null) return false;
  host.style.setProperty("--columns", columns);
  return true;
}

/**
 * 置いた場所にカードが収まっているかを実測し、収まらなければ隠す。
 *
 * 幅が狭いときとズームを上げたとき、Google の Grid は列を減らす一方で #center_col は
 * 652px のまま自分の領域からはみ出す。すると右カラムの列は検索結果の上に重なる
 * （2026-09-04 に 1440px/125%・200% と 1000〜1100px で実測）。
 * #rhs も狭いと幅 0 に潰れる。どちらも「重ねるくらいなら出さない」で扱う
 */
const MIN_CARD_WIDTH = 240;

function checkFit(host: HTMLElement, alignment: Alignment | null): boolean {
  const rcnt = document.querySelector("#rcnt");
  const centerCol = document.querySelector("#center_col");
  if (!rcnt || !centerCol) return false;

  // 隠している間は箱を持たないので、測る間だけ必ず出す（カード内の実寸判定と同じやり方）
  delete host.dataset.fit;
  const placed = host.dataset.slot !== "grid" || chooseColumns(host, rcnt, centerCol);
  // 列が変わると行も変わりうる。隠していた間は揃えられてもいない。測る前に上端を揃え直す
  alignment?.align();
  const box = host.getBoundingClientRect();
  const center = centerCol.getBoundingClientRect();

  // 検索結果より右にあり、読める幅があり、画面からはみ出さないこと。1px は端数の許容
  const fits =
    placed &&
    box.width >= MIN_CARD_WIDTH &&
    box.left >= center.right - 1 &&
    box.right <= document.documentElement.clientWidth + 1;
  if (!fits) host.dataset.fit = "collides";
  return fits;
}

/** Google のテーマ設定は OS と独立なので、実際に塗られている背景色から判定する */
function currentTheme(): "light" | "dark" {
  // body が透明なら html の背景で決める
  for (const el of [document.body, document.documentElement]) {
    const bg = getComputedStyle(el).backgroundColor;
    if (!isTransparent(bg)) return detectTheme(bg);
  }
  return "light";
}

export default defineContentScript({
  matches: ["https://www.google.com/search*"],
  // 検索結果を後から押し下げないよう、バーは #rcnt が現れた最初のフレームに差し込む
  runAt: "document_start",
  // CSS はスクリプトに含めて、下で Shadow DOM へ直に入れる。別のファイルだと、取りに行く間に最初の描画が済み、
  // 検索結果を後から押し下げてしまう
  cssInjectionMode: "manual",
  async main(ctx) {
    let settings: Settings;
    let root: Root | null = null;
    let alignment: Alignment | null = null;
    /** mount 直前に決める差し込み先。WXT の anchor / append の両方から読む */
    let target: Slot | null = null;
    let block: Element | null = null;
    /** 最後に描いた内容。Google の DOM が動くたびに React を回さないための照合 */
    let drawn: { url: string; settings: Settings } | null = null;

    const render = () => {
      if (!root) return;
      const url = location.href;
      if (drawn && drawn.url === url && drawn.settings === settings) return;
      drawn = { url, settings };
      const View = target?.mode === "top" ? Bar : Card;
      root.render(<View url={url} settings={settings} />);
    };

    const creating = createShadowRootUi(ctx, {
      name: "side-filters",
      css,
      position: "inline",
      // 除外欄のキー入力を Google 側へ漏らさない（Google は素の / などを拾う）
      isolateEvents: true,
      // 差し込み先は placement が決める。ここはその結果を渡すだけ
      anchor: () => target?.anchor,
      append: (_anchor, host) => {
        if (target) attachHost(host as HTMLElement, target);
      },
      onMount(container, _shadow, host) {
        host.dataset.theme = currentTheme();
        if (target?.mode === "top") alignment = alignLeft(host);
        const alignTo = block ?? (target?.mode === "grid" ? target.anchor : null);
        if (alignTo) alignment = alignTop(host, alignTo);
        root = createRoot(container);
        render();
      },
      onRemove() {
        alignment?.dispose();
        alignment = null;
        drawn = null;
        root?.unmount();
        root = null;
      },
    });

    // 設定と CSS は同時に読む。待つ間に #rcnt が現れていたら、下の update がその場で差し込む
    const [loaded, ui] = await Promise.all([loadSettings(), creating]);
    settings = loaded;

    /** 置いた場所と、いまの Google の配色に合わせ直す */
    const refit = (): boolean => {
      if (!root) return false;
      // 差し込んだ時点では body の背景色がまだ決まっていないことがあるので、毎回見直す
      ui.shadowHost.dataset.theme = currentTheme();
      if (target?.mode !== "top") return checkFit(ui.shadowHost, alignment);
      // 右のカードを隠していた印が残っていると、上に移してもバーが出ない
      delete ui.shadowHost.dataset.fit;
      alignment?.align();
      return true;
    };

    const placement = createPlacement(document, window, {
      url: () => location.href,
      preferred: () => settings.placement,
      measureWide,
      mount: (next: Placement) => {
        target = { mode: next.mode, anchor: next.anchor };
        block = next.block;
        ui.mount();
      },
      remove: () => {
        if (root) ui.remove();
      },
      host: () => (root ? ui.shadowHost : null),
      checkFit: refit,
    });

    /** 位置と内容をまとめて合わせ直す。片方だけ古い状態を作らない */
    const update = () => {
      placement.update();
      render();
    };

    // Google はタブ切替を pushState で行うことがある。
    // このイベントは URL が変わる直前に来るので、次のタスクで新しい URL を読む
    ctx.addEventListener(window, "wxt:locationchange", () => ctx.setTimeout(update, 0));
    // 設定画面での変更は開いている SERP にも即反映する（配置の変更も含む）
    ctx.onInvalidated(
      watchSettings((next) => {
        settings = next;
        update();
      }),
    );
    ctx.onInvalidated(placement.dispose);
    registerTools(
      searchTools(() => settings),
      ctx.signal,
    );

    update();
  },
});
