// 検索結果の見本。灰色は Google の画面。バーとカードは検索結果側と同じ部品と CSS で描くので、見た目が食い違わない
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { browser } from "wxt/browser";
import type { Placement, Settings } from "@/lib/settings";
import { Bar } from "@/entrypoints/google.content/Bar";
import { Card } from "@/entrypoints/google.content/Card";
import serpCss from "@/entrypoints/google.content/style.css?inline";

const t = browser.i18n.getMessage;

/** 何も絞り込んでいない検索。演算子を含まない 2 語なら、どの控えも使える姿で出る */
const SAMPLE_URL = "https://www.google.com/search?q=side+filters";

const ALT: Record<Placement, string> = {
  top: t("placementTopAlt"),
  results: t("placementResultsAlt"),
  wide: t("placementWideAlt"),
};

interface Size {
  width: number;
  height: number;
}

/** 要素の大きさ。見本を枠に合わせて縮めるのに使う。縮めた後ではなく、元の寸法を読む */
function useSize(element: HTMLElement | null | undefined, first: Size): Size {
  const [size, setSize] = useState(first);
  useLayoutEffect(() => {
    if (!element) return;
    const read = () => setSize({ width: element.offsetWidth, height: element.offsetHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return size;
}

/** 検索結果側の CSS は名前がこの画面と重なるので、実物と同じく Shadow DOM の中で描く */
function SerpPart({
  root,
  onRoot,
  children,
}: {
  root: ShadowRoot | null;
  onRoot: (root: ShadowRoot) => void;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (host.current)
      onRoot(host.current.shadowRoot ?? host.current.attachShadow({ mode: "open" }));
  }, [onRoot]);
  return (
    <div data-theme="inherit" ref={host}>
      {root
        ? createPortal(
            <>
              <style>{serpCss}</style>
              {children}
            </>,
            root,
          )
        : null}
    </div>
  );
}

/** 見本の中の並べ方。数字は実際の検索結果に合わせた寸法（縮める前の px） */
interface Plan {
  /** 窓の幅。枠に入るよう、ここから全体を縮める */
  width: number;
  /** 検索結果の左端 */
  left: number;
  ai: { y: number; width: number };
  card: { x: number; y: number };
  results: number;
}

const CENTER = 652;
const CARD = 372;
const GAP = 36;
/** タブの下の線の位置 */
const HEAD = 42;
const BAR = 48;
const OVERVIEW = 72;

function plan(placement: Placement, frame: Size, bar: Size, card: Size): Plan {
  const across = CENTER + GAP + CARD;
  switch (placement) {
    case "top": {
      const left = 40;
      // バーが枠より長ければ、その分だけ引いて見せる
      const width = Math.max(frame.width, left + bar.width + 24);
      const y = HEAD + BAR + 8;
      return {
        width,
        left,
        ai: { y, width: Math.min(width - left * 2, across) },
        card: { x: width, y },
        results: y + OVERVIEW + 24,
      };
    }
    case "results": {
      const y = HEAD + 16;
      const below = y + OVERVIEW + 20;
      const natural = Math.max(frame.width, across + 96);
      // カードの下の端まで枠に入るよう、その分だけ引いて見せる
      const width = Math.max(natural, ((below + card.height + 12) * frame.width) / frame.height);
      const left = (width - across) / 2;
      return {
        width,
        left,
        ai: { y, width: across },
        card: { x: left + CENTER + GAP, y: below },
        results: below,
      };
    }
    case "wide": {
      const y = HEAD + 16;
      const width = Math.max(1760, ((y + card.height + 12) * frame.width) / frame.height);
      const left = width - 1550;
      return {
        width,
        left,
        ai: { y, width: across },
        card: { x: left + across + 20, y },
        results: y + OVERVIEW + 24,
      };
    }
  }
}

/** タブの灰色の形の幅。2 つ目が開いているタブ */
const TABS = [34, 40, 30, 31, 62, 46, 44];

/** 検索結果 1 件ぶんの灰色の形の幅（サイト名、アドレス、題、本文 2 行） */
const RESULTS = [
  [112, 176, 356, 610, 480],
  [84, 210, 298, 584, 390],
  [140, 150, 402, 632, 516],
  [96, 190, 330, 566, 300],
] as const;

export function Scene({ settings }: { settings: Settings }) {
  const { placement } = settings;
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [barRoot, setBarRoot] = useState<ShadowRoot | null>(null);
  const [cardRoot, setCardRoot] = useState<ShadowRoot | null>(null);
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [card, setCard] = useState<HTMLElement | null>(null);
  // 中身は portal で描かれた後に現れる
  useLayoutEffect(() => {
    setBar(barRoot?.querySelector<HTMLElement>(".bar") ?? null);
    setCard(cardRoot?.querySelector<HTMLElement>(".card") ?? null);
  }, [barRoot, cardRoot]);

  const size = useSize(frame, { width: 880, height: 236 });
  const view = plan(
    placement,
    size,
    useSize(bar, { width: 800, height: 32 }),
    useSize(card, { width: CARD, height: 230 }),
  );
  const scale = size.width / view.width;
  const height = size.height / scale;

  return (
    <div className="scene" ref={setFrame} role="img" aria-label={ALT[placement]}>
      {/* 本物の部品なので押せてしまう。見本では inert で操作とフォーカスを止める */}
      <div
        className="scene-page"
        inert
        style={{ width: view.width, height, transform: `scale(${scale})` }}
      >
        <div className="ghost-tabs" style={{ left: view.left, top: HEAD - 28 }}>
          {TABS.map((width, index) => (
            <i key={width} style={{ width }} data-on={index === 1 ? "" : undefined} />
          ))}
        </div>
        <div className="ghost-rule" style={{ top: HEAD }} />

        <div className="ghost-ai" style={{ left: view.left, top: view.ai.y, width: view.ai.width }}>
          <b>{t("optionsAiOverview")}</b>
          <i style={{ width: "58%" }} />
        </div>

        <div
          className="ghost-results"
          style={{ left: view.left, top: view.results, width: CENTER }}
        >
          {RESULTS.map(([name, address, title, first, second]) => (
            <div key={name}>
              <i className="ghost-dot" />
              <i style={{ left: 38, top: 4, width: name }} />
              <i style={{ left: 38, top: 18, width: address, height: 7 }} />
              <i className="ghost-title" style={{ top: 42, width: title }} />
              <i style={{ top: 72, width: first }} />
              <i style={{ top: 89, width: second }} />
            </div>
          ))}
        </div>

        <div className="scene-fade" />

        <div className="scene-bar" data-shown={placement === "top"} style={{ top: HEAD }}>
          <SerpPart root={barRoot} onRoot={setBarRoot}>
            <Bar url={SAMPLE_URL} settings={settings} />
          </SerpPart>
        </div>
        <div
          className="scene-card"
          data-shown={placement !== "top"}
          style={{ left: view.card.x, top: view.card.y, width: CARD }}
        >
          <SerpPart root={cardRoot} onRoot={setCardRoot}>
            <Card url={SAMPLE_URL} settings={settings} />
          </SerpPart>
        </div>
      </div>
    </div>
  );
}
