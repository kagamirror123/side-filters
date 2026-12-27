// 期間の長さの比べ方・名前・候補。qdr の文字列そのものの読み書きは url.ts が受け持つ
import { browser } from "wxt/browser";
import { parseQdr, type Qdr, type QdrParts, type QdrUnit } from "./url";

/**
 * 同じ長さかを比べるための値。24時間と1日、7日と1週間、12か月と1年は同じ。
 * 月は日数が決まらないので、日や週とは比べない
 */
export function lengthKey({ count, unit }: QdrParts): string {
  switch (unit) {
    case "h":
      return `${count}h`;
    case "d":
      return `${count * 24}h`;
    case "w":
      return `${count * 168}h`;
    case "m":
      return `${count}m`;
    case "y":
      return `${count * 12}m`;
  }
}

/** 単位を時間に直す目安。並べる順を決めるだけに使う。月は 730 時間とみなす */
const HOURS: Record<QdrUnit, number> = { h: 1, d: 24, w: 168, m: 730, y: 8760 };

function hours({ count, unit }: QdrParts): number {
  return count * HOURS[unit];
}

/** 長さの順で合う位置に入れる。自分より長いものの手前。無ければ最後 */
export function insertByLength<T extends QdrParts>(items: T[], item: T): T[] {
  const at = items.findIndex((other) => hours(other) > hours(item));
  return at === -1 ? [...items, item] : items.toSpliced(at, 0, item);
}

/** _locales には複数形の仕組みが無いので、1 とそれ以外で別のキーを引く */
export function unitName(unit: QdrUnit, count: number): string {
  const t = browser.i18n.getMessage;
  const one = count === 1;
  switch (unit) {
    case "h":
      return one ? t("unitHour") : t("unitHours");
    case "d":
      return one ? t("unitDay") : t("unitDays");
    case "w":
      return one ? t("unitWeek") : t("unitWeeks");
    case "m":
      return one ? t("unitMonth") : t("unitMonths");
    case "y":
      return one ? t("unitYear") : t("unitYears");
  }
}

/** 期間の名前。数と単位から決まる。1日だけは Google の呼び方に合わせて「24時間」と出す */
export function lengthName({ count, unit }: QdrParts): string {
  const t = browser.i18n.getMessage;
  if (count > 1) return t("termName", [String(count), unitName(unit, count)]);
  switch (unit) {
    case "h":
      return t("termOneHour");
    case "d":
      return lengthName({ count: 24, unit: "h" });
    case "w":
      return t("termOneWeek");
    case "m":
      return t("termOneMonth");
    case "y":
      return t("termOneYear");
  }
}

/** qdr の名前。読めない値はそのまま返す */
export function termName(qdr: Qdr): string {
  const parts = parseQdr(qdr);
  return parts === null ? qdr : lengthName(parts);
}

/** よく使う長さ。設定画面で足すときの候補 */
const COMMON: readonly QdrParts[] = [
  { count: 1, unit: "h" },
  { count: 24, unit: "h" },
  { count: 3, unit: "d" },
  { count: 1, unit: "w" },
  { count: 2, unit: "w" },
  { count: 1, unit: "m" },
  { count: 3, unit: "m" },
  { count: 6, unit: "m" },
  { count: 1, unit: "y" },
  { count: 2, unit: "y" },
  { count: 3, unit: "y" },
];

/** 候補のうち、まだ無い長さ */
export function suggestions(terms: readonly QdrParts[]): QdrParts[] {
  const used = new Set(terms.map(lengthKey));
  return COMMON.filter((length) => !used.has(lengthKey(length)));
}
