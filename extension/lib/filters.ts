// 絞り込みの選択肢・選択状態・リンク先を、URL と設定だけから求める。
// バーもカードもこの結果を描くだけにして、片方だけ直す食い違いを防ぐ（docs/DESIGN.md）
import { browser } from "wxt/browser";
import { langName } from "./langs";
import {
  clearQuery,
  excludesSites,
  getExclusions,
  getWordExclusions,
  isBalanced,
  isPhrase,
  phraseAvailability,
  removeExclusion,
  setPhrase,
  setSites,
  type PhraseAvailability,
} from "./query";
import type { Settings } from "./settings";
import { lengthKey, termName } from "./terms";
import {
  getLr,
  getPeriod,
  getQuery,
  hasTbsFlag,
  isNewsPage,
  parseQdr,
  withLr,
  withQdr,
  withQuery,
  withTbsFlag,
  type Period,
} from "./url";

/** どれか 1 つを選ぶ並びの 1 つ */
export interface Choice {
  /** React の key に使う。設定の正規化が重複を落とすので一意になる */
  id: string;
  label: string;
  /** null は押せない控え（Google の「期間を指定」） */
  href: string | null;
  selected: boolean;
}

/** オンとオフだけの控え。href が null のときは、いまの検索語では使えない */
export interface Toggle {
  on: boolean;
  href: string | null;
}

export interface Filters {
  /** 先頭は「全期間」。いつもどれか 1 つが選択中になる */
  terms: Choice[];
  /** ニュースでしか効かないので、そこでしか出さない */
  sortByDate: Toggle | null;
  /** 先頭は「全言語」 */
  langs: Choice[] | null;
  sns: Toggle | null;
  query: {
    verbatim: Toggle;
    phrase: Toggle & { availability: PhraseAvailability };
    exclusions: { word: string; href: string }[];
    /** 効いている数。「もっと絞る 1」のように出す */
    active: number;
  } | null;
  /** すべて解除のリンク先。何も絞り込んでいなければ null */
  clear: string | null;
}

/** 設定に無い値で絞り込んでいるときに、何で絞っているかを出す名前 */
function periodName(period: Period): string {
  const t = browser.i18n.getMessage;
  if (period.kind === "preset" && parseQdr(period.qdr) !== null) return termName(period.qdr);
  if (period.kind === "custom" && (period.min !== null || period.max !== null)) {
    return `${period.min ?? ""} – ${period.max ?? ""}`.trim();
  }
  return t("termCustom");
}

function termChoices(url: string, terms: Settings["terms"]): Choice[] {
  const period = getPeriod(url);
  const keyOf = (qdr: string) => {
    const parts = parseQdr(qdr);
    return parts === null ? qdr : lengthKey(parts);
  };
  const current = period.kind === "preset" ? keyOf(period.qdr) : null;
  const choices: Choice[] = [
    {
      id: "all",
      label: browser.i18n.getMessage("termAll"),
      href: withQdr(url, null),
      selected: period.kind === "none",
    },
    ...terms.map((qdr) => ({
      id: qdr,
      label: termName(qdr),
      href: withQdr(url, qdr),
      selected: current === keyOf(qdr),
    })),
  ];
  if (choices.some((choice) => choice.selected)) return choices;
  const href = period.kind === "preset" ? withQdr(url, period.qdr) : null;
  return [...choices, { id: "current", label: periodName(period), href, selected: true }];
}

function langChoices(url: string, langs: Settings["langs"]): Choice[] {
  const lr = getLr(url);
  const choices: Choice[] = [
    {
      id: "all",
      label: browser.i18n.getMessage("langAll"),
      href: withLr(url, null),
      selected: lr === null,
    },
    ...langs.map((code) => ({
      id: code,
      label: langName(code),
      href: withLr(url, code),
      selected: lr === code,
    })),
  ];
  if (lr === null || choices.some((choice) => choice.selected)) return choices;
  // Google の検索オプションでは lang_ja|lang_en のように複数を指定できる
  const label = lr.split("|").map(langName).join(" / ");
  return [...choices, { id: "current", label, href: withLr(url, lr), selected: true }];
}

function flag(url: string, key: string): Toggle {
  const on = hasTbsFlag(url, key);
  return { on, href: withTbsFlag(url, key, !on) };
}

/** 期間・日付順・言語・完全一致・フレーズ・除外をまとめて外す */
export function withoutFilters(url: string): string {
  const cleared = withLr(
    withTbsFlag(withTbsFlag(withQdr(url, null), "sbd", false), "li", false),
    null,
  );
  const query = getQuery(url);
  const plain = clearQuery(query);
  return plain === query ? cleared : withQuery(cleared, plain);
}

function isFiltered(url: string): boolean {
  const query = getQuery(url);
  return (
    getPeriod(url).kind !== "none" ||
    hasTbsFlag(url, "sbd") ||
    hasTbsFlag(url, "li") ||
    getLr(url) !== null ||
    clearQuery(query) !== query
  );
}

export function getFilters(url: string, settings: Settings): Filters {
  const query = getQuery(url);
  const { sites } = settings;
  const showSns = settings.showSns && sites.length > 0;
  const snsOn = showSns && excludesSites(query, sites);

  let more: Filters["query"] = null;
  if (settings.showQuery) {
    const verbatim = flag(url, "li");
    const availability = phraseAvailability(query);
    const on = isPhrase(query);
    const href = availability === "ok" ? withQuery(url, setPhrase(query, !on)) : null;
    // SNS 抜きがオンの間は、その分をひとつずつは出さない
    const words = snsOn ? getWordExclusions(query, sites) : getExclusions(query);
    more = {
      verbatim,
      phrase: { on, href, availability },
      exclusions: words.map((word) => ({
        word,
        href: withQuery(url, removeExclusion(query, word)),
      })),
      active: Number(verbatim.on) + Number(on) + words.length,
    };
  }

  return {
    terms: termChoices(url, settings.terms),
    sortByDate: isNewsPage(url) ? flag(url, "sbd") : null,
    langs: settings.showLangs ? langChoices(url, settings.langs) : null,
    sns: showSns
      ? {
          on: snsOn,
          href: isBalanced(query) ? withQuery(url, setSites(query, sites, !snsOn)) : null,
        }
      : null,
    query: more,
    clear: isFiltered(url) ? withoutFilters(url) : null,
  };
}
