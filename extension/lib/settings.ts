// 設定は chrome.storage.sync に 1 項目で置く。読み出し時に形を整え、不正な値は項目単位で既定へ戻す
import { storage } from "wxt/utils/storage";
import { DEFAULT_SITES, readSite } from "./sites";
import { lengthKey } from "./terms";
import { formatQdr, isValidLangCode, parseQdr, type Qdr } from "./url";

/**
 * 出す場所。
 * - top: 検索のタブのすぐ下に、横 1 行のバー（新しく入れた人の既定）
 * - results: 検索結果の右にカード（1.x の既定）
 * - wide: AI による概要などで 1 行目が全幅に埋まり、かつ画面が広いときは右上の空きにカード
 */
export type Placement = "top" | "results" | "wide";

export const PLACEMENTS: readonly Placement[] = ["top", "results", "wide"];

/** 設定画面の配色。system は OS の設定に従う */
export type ThemePreference = "system" | "light" | "dark";

export const THEMES: readonly ThemePreference[] = ["system", "light", "dark"];

export interface Settings {
  placement: Placement;
  /** 期間。名前は数と単位から自動で作る（terms.ts） */
  terms: Qdr[];
  /** lang_ja のような Google の言語コード。名前は UI 言語で自動で出す（langs.ts） */
  langs: string[];
  /** SNS 抜きで外すサイト。instagram.com のようなホスト名 */
  sites: string[];
  showLangs: boolean;
  /** SNS 抜きを出すか。サイトが 0 件なら、true でも出さない */
  showSns: boolean;
  /** 検索語まわり（完全一致・フレーズ・除外）を出すか */
  showQuery: boolean;
  /** 設定画面だけに効く。検索結果側は Google の配色に合わせる（docs/DESIGN.md） */
  theme: ThemePreference;
}

/** 既定の設定 */
export function defaultSettings(): Settings {
  return {
    placement: "top",
    terms: ["d", "w", "m", "m6", "y", "y3"],
    langs: ["lang_ja", "lang_en"],
    sites: [...DEFAULT_SITES],
    showLangs: true,
    showSns: true,
    showQuery: true,
    theme: "system",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 一覧を整える。空配列は「利用者が全部消した」という有効な設定なので、そのまま通す。
 * 既定へ戻すのは配列ですらないとき（未設定・壊れたデータ）だけ。
 * 同じもの（keyOf が同じ）は先に出てきた 1 つだけ残す。同じ選択肢が同時に選択中になるのを防ぐ
 */
function normalizeList(
  value: unknown,
  read: (item: unknown) => string | null,
  keyOf: (item: string) => string = (item) => item,
): string[] | null {
  if (!Array.isArray(value)) return null;
  const items = new Map<string, string>();
  for (const raw of value) {
    const item = read(raw);
    if (item === null) continue;
    const key = keyOf(item);
    if (!items.has(key)) items.set(key, item);
  }
  return [...items.values()];
}

/** 1.x は { label, qdr } / { label, lr } の形で持っていた。ラベルは捨て、中の値だけを使う */
function unwrap(item: unknown, key: "qdr" | "lr"): unknown {
  return isRecord(item) ? item[key] : item;
}

function readTerm(item: unknown): Qdr | null {
  const qdr = unwrap(item, "qdr");
  const parts = typeof qdr === "string" ? parseQdr(qdr) : null;
  return parts === null ? null : formatQdr(parts);
}

function readLang(item: unknown): string | null {
  const lr = unwrap(item, "lr");
  return typeof lr === "string" && isValidLangCode(lr) ? lr : null;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readOneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((one) => one === value) ?? fallback;
}

/**
 * storage から読んだ値を Settings に整える。壊れている項目だけ既定へ戻す。
 * 出す場所だけは、保存した設定が無ければ「上」、あるのに読めなければ 1.x の既定だった「右」にする。
 * 1.x で設定を触った人の場所を、更新で動かさないため
 */
export function normalizeSettings(raw: unknown): Settings {
  const defaults = defaultSettings();
  if (raw === undefined || raw === null) return defaults;
  const saved = isRecord(raw) ? raw : {};
  return {
    placement: readOneOf(saved.placement, PLACEMENTS, "results"),
    terms:
      normalizeList(saved.terms, readTerm, (qdr) => lengthKey(parseQdr(qdr)!)) ?? defaults.terms,
    langs: normalizeList(saved.langs, readLang) ?? defaults.langs,
    sites:
      normalizeList(saved.sites, (item) => (typeof item === "string" ? readSite(item) : null)) ??
      defaults.sites,
    showLangs: readBoolean(saved.showLangs, defaults.showLangs),
    showSns: readBoolean(saved.showSns, defaults.showSns),
    showQuery: readBoolean(saved.showQuery, defaults.showQuery),
    theme: readOneOf(saved.theme, THEMES, defaults.theme),
  };
}

const settingsItem = storage.defineItem<unknown>("sync:settings");

export async function loadSettings(): Promise<Settings> {
  return normalizeSettings(await settingsItem.getValue());
}

export async function saveSettings(settings: Settings): Promise<void> {
  await settingsItem.setValue(normalizeSettings(settings));
}

/** 設定が変わるたびに呼ぶ。戻り値で監視を解除する */
export function watchSettings(callback: (settings: Settings) => void): () => void {
  return settingsItem.watch((value) => callback(normalizeSettings(value)));
}

/**
 * 1.x から更新した人の場所を変えない。
 * 設定を一度も触っていない人は保存した値が無く、そのままだと 2.0 の既定（上）に動くので、「右」とだけ書いておく。
 * 1.x かどうかを見ないと、2.0 から使い始めた人が次の更新で「右」へ動いてしまう
 */
export async function keepPlacementFrom1x(previousVersion: string | undefined): Promise<void> {
  if (!previousVersion?.startsWith("1.")) return;
  if ((await settingsItem.getValue()) === null)
    await settingsItem.setValue({ placement: "results" });
}
