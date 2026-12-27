import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { browser } from "wxt/browser";
import { getFilters, type Choice } from "@/lib/filters";
import type { Settings } from "@/lib/settings";
import { CARET } from "./icons";
import { ChoiceItems, ExclusionField, Gear, NoSocial, QueryToggles, SortByDate } from "./parts";

interface BarProps {
  /** 現在の検索結果ページの URL。すべての控えの状態とリンク先はここから決まる */
  url: string;
  settings: Settings;
}

const t = browser.i18n.getMessage;

/**
 * 1 行に入らないときの畳み方。0 はどちらも連結ピル、1 は言語をメニューに、2 は期間もメニューにする
 */
type Stage = 0 | 1 | 2;

/**
 * どこまで畳めば 1 行に入るかを実寸で決める。連結ピルから始め、はみ出している間だけ 1 段ずつ進める。
 * layout effect の中の更新は描画前に続けて処理されるので、途中の姿は画面に出ない
 */
function useStage(signature: string) {
  const frame = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ signature: string; stage: Stage }>({ signature, stage: 0 });
  // 並ぶものが変わったら、連結ピルから測り直す
  const stage = fit.signature === signature ? fit.stage : 0;

  useLayoutEffect(() => {
    const element = bar.current;
    if (!element || stage === 2) return;
    if (element.scrollWidth > element.clientWidth) {
      setFit({ signature, stage: stage === 0 ? 1 : 2 });
    }
  }, [fit, signature, stage]);

  useLayoutEffect(() => {
    if (!frame.current) return;
    // 幅が変わったら測り直す。畳むと幅が変わるバー自身ではなく、外枠を見る
    const observer = new ResizeObserver(() => {
      flushSync(() => setFit((now) => ({ ...now, stage: 0 })));
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  return { frame, bar, stage };
}

/**
 * 押すと下にメニューが開くボタン。Esc と外側のクリックで閉じる動作、開閉の読み上げ、
 * Google の要素より前に出す重なり順は popover に任せる
 */
function MenuButton({
  anchor,
  label,
  name,
  active,
  children,
}: {
  /** メニューを出す位置の目印（anchor-name）。バーの中で重ならない名前 */
  anchor: `--${string}`;
  label: string;
  /** 見えている文字だけでは何のボタンか分からないときの読み上げ名 */
  name?: string;
  active: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="pill"
        popoverTarget={id}
        aria-label={name}
        data-active={active ? "" : undefined}
        style={{ anchorName: anchor }}
      >
        <span className="pill-label">{label}</span>
        {CARET}
      </button>
      <div className="menu" id={id} popover="auto" style={{ positionAnchor: anchor }}>
        {children}
      </div>
    </>
  );
}

/** どれか 1 つを選ぶ並び。入らないときは、いま選ばれているものだけをボタンに出す */
function ChoiceGroup({
  name,
  anchor,
  choices,
  folded,
}: {
  name: string;
  anchor: `--${string}`;
  choices: Choice[];
  folded: boolean;
}) {
  if (!folded) {
    return (
      <ul className="options" data-layout="track" aria-label={name}>
        <ChoiceItems choices={choices} />
      </ul>
    );
  }
  const current = choices.find((choice) => choice.selected) ?? choices[0]!;
  return (
    <MenuButton
      anchor={anchor}
      label={current.label}
      name={`${name}: ${current.label}`}
      active={current !== choices[0]}
    >
      <ul className="menu-options" aria-label={name}>
        <ChoiceItems choices={choices} />
      </ul>
    </MenuButton>
  );
}

export function Bar({ url, settings }: BarProps) {
  const { terms, sortByDate, langs, sns, query, clear } = getFilters(url, settings);
  // 幅に効くものだけを並べる。これが変わったときだけ畳み方を求め直す
  const signature = JSON.stringify([
    terms.map((choice) => [choice.label, choice.selected]),
    langs?.map((choice) => [choice.label, choice.selected]),
    [sortByDate?.on, sns?.on, query?.active, clear !== null],
  ]);
  const { frame, bar, stage } = useStage(signature);

  return (
    <div className="bar-frame" ref={frame}>
      <section className="bar" aria-label={t("cardLabel")} ref={bar}>
        <ChoiceGroup
          name={t("sectionTerms")}
          anchor="--terms"
          choices={terms}
          folded={stage === 2}
        />
        {sortByDate ? <SortByDate className="pill" state={sortByDate} /> : null}
        {langs ? (
          <ChoiceGroup
            name={t("sectionLangs")}
            anchor="--langs"
            choices={langs}
            folded={stage >= 1}
          />
        ) : null}
        {sns ? <NoSocial className="pill" state={sns} /> : null}
        {query ? (
          <MenuButton
            anchor="--more"
            label={
              query.active === 0 ? t("moreFilters") : t("moreFiltersActive", String(query.active))
            }
            active={query.active > 0}
          >
            <div className="menu-query">
              <h2 className="section-title">{t("sectionQuery")}</h2>
              <div className="menu-row">
                <QueryToggles className="pill" {...query} />
              </div>
              <h2 className="section-title">{t("exclusionPlaceholder")}</h2>
              <ExclusionField
                url={url}
                exclusions={query.exclusions}
                placeholder={t("exclusionHint")}
              />
            </div>
          </MenuButton>
        ) : null}
        <Gear />
        {clear === null ? null : (
          <a className="clear" href={clear}>
            {t("clearAll")}
          </a>
        )}
      </section>
    </div>
  );
}
