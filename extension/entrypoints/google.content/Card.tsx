import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { browser } from "wxt/browser";
import { getFilters, type Choice } from "@/lib/filters";
import type { Settings } from "@/lib/settings";
import { CLOCK, GLOBE, TEXT } from "./icons";
import { ChoiceItems, ExclusionField, Gear, NoSocial, QueryToggles, SortByDate } from "./parts";

interface CardProps {
  /** 現在の検索結果ページの URL。すべての控えの状態とリンク先はここから決まる */
  url: string;
  settings: Settings;
}

const t = browser.i18n.getMessage;

function Section({
  icon,
  title,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="section">
      <div className="section-head">
        <h2 className="section-title">
          {icon}
          {title}
        </h2>
        {action ? <div className="head-actions">{action}</div> : null}
      </div>
      {children}
    </div>
  );
}

/**
 * 連結ピルが 1 行に収まるかを実寸で見る。収まらなければ格子に落とす。
 * ラベルの長さもフォントも UI 言語と設定で変わるので、個数では判定できない。
 */
function useInlineFit(signature: string) {
  const ref = useRef<HTMLUListElement>(null);
  const [fits, setFits] = useState(true);

  useLayoutEffect(() => {
    const list = ref.current;
    const container = list?.parentElement;
    if (!list || !container) return;

    const check = () => {
      // 実寸は連結ピルの姿でしか意味を持たないので、測る間だけその姿に戻す
      list.dataset.measuring = "";
      const measured = list.scrollWidth <= list.clientWidth;
      delete list.dataset.measuring;
      setFits(measured);
    };

    check();
    // 列幅が変わったら測り直す。姿が変わるたびに再発火しないよう、list 自身ではなく親を見る
    const observer = new ResizeObserver(check);
    observer.observe(container);
    return () => observer.disconnect();
  }, [signature]);

  return { ref, fits };
}

/** 「全期間」「全言語」を先頭に置いた、どれか 1 つを選ぶ並び */
function OptionList({ choices }: { choices: Choice[] }) {
  const { ref, fits } = useInlineFit(choices.map((choice) => choice.label).join(" "));
  return (
    <ul className="options" data-layout={fits ? "track" : "grid"} ref={ref}>
      <ChoiceItems choices={choices} />
    </ul>
  );
}

export function Card({ url, settings }: CardProps) {
  const { terms, sortByDate, langs, sns, query } = getFilters(url, settings);

  return (
    <section className="card" aria-label={t("cardLabel")}>
      <Section
        icon={CLOCK}
        title={t("sectionTerms")}
        action={
          <>
            {sortByDate ? <SortByDate className="toggle" state={sortByDate} /> : null}
            <Gear />
          </>
        }
      >
        <OptionList choices={terms} />
      </Section>

      {langs ? (
        <Section icon={GLOBE} title={t("sectionLangs")}>
          <OptionList choices={langs} />
        </Section>
      ) : null}

      {query || sns ? (
        <Section
          icon={TEXT}
          title={t("sectionQuery")}
          action={
            <>
              {sns ? <NoSocial className="toggle" state={sns} /> : null}
              {query ? <QueryToggles className="toggle" {...query} /> : null}
            </>
          }
        >
          {query ? (
            <ExclusionField
              url={url}
              exclusions={query.exclusions}
              placeholder={t("exclusionPlaceholder")}
            />
          ) : null}
        </Section>
      ) : null}
    </section>
  );
}
