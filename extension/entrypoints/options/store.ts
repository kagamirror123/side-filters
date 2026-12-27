// 設定画面の状態。画面の操作も WebMCP の道具も、ここの update / reset だけを通る
import { useCallback, useRef, useState } from "react";
import { defaultSettings, normalizeSettings, saveSettings, type Settings } from "@/lib/settings";
import { lengthKey } from "@/lib/terms";
import { formatQdr, parseQdr, type Qdr, type QdrParts } from "@/lib/url";
import { useAutoSave, type SaveState } from "./autosave";
import { applyTheme } from "./theme";

/** 編集中の期間。id は長さを直しても並べ替えても変わらない行の名前で、保存するときに落とす */
export interface Term extends QdrParts {
  id: string;
}

export interface Draft extends Omit<Settings, "terms"> {
  terms: Term[];
}

let serial = 0;

export function newTerm({ count, unit }: QdrParts): Term {
  serial += 1;
  return { id: `t${serial}`, count, unit };
}

/** 1日は「24時間」と呼ぶので、直す欄でも 24 と時間に見せる */
function toTerm(qdr: Qdr): Term {
  const parts = parseQdr(qdr)!;
  return newTerm(qdr === "d" ? { count: 24, unit: "h" } : parts);
}

export function toDraft(settings: Settings): Draft {
  return { ...settings, terms: settings.terms.map(toTerm) };
}

/** 24時間は Google 自身が使う d にして保存する */
export function toQdr(length: QdrParts): Qdr {
  return lengthKey(length) === "24h" ? "d" : formatQdr(length);
}

/** 保存する形。同じ長さの期間は先の 1 つだけになる。見本にもこれを渡し、実際に出る姿と揃える */
export function toSettings(draft: Draft): Settings {
  return normalizeSettings({ ...draft, terms: draft.terms.map(toQdr) });
}

/** その行より上に同じ長さがあれば、その行。検索結果には上の 1 つだけを出す */
export function duplicateOf(terms: Term[], index: number): Term | undefined {
  const key = lengthKey(terms[index]!);
  return terms.slice(0, index).find((other) => lengthKey(other) === key);
}

export function move<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}

export interface Store {
  settings: Draft;
  update: (patch: Partial<Draft>) => void;
  reset: () => void;
  /** 既定に戻した直後だけ入る。押すと戻す前の設定に返す */
  undo: (() => void) | null;
  save: SaveState;
  /** 待っている変更をすぐ書く。書けたかを返す */
  flush: () => Promise<boolean>;
  /** いまの設定。描画を待たずに読める */
  latest: () => Draft;
}

export function useStore(initial: Settings): Store {
  const [settings, setSettings] = useState(() => toDraft(initial));
  const [before, setBefore] = useState<Draft | null>(null);
  const { state, push, flush } = useAutoSave(saveSettings);
  // 続けて変えたときや道具から変えたときに、描画前の古い設定へ重ねないための控え
  const current = useRef(settings);

  const put = useCallback(
    (next: Draft) => {
      current.current = next;
      setSettings(next);
      // 保存を待たずに見た目を切り替える
      applyTheme(next.theme);
      push(toSettings(next));
    },
    [push],
  );

  const update = useCallback(
    (patch: Partial<Draft>) => {
      setBefore(null);
      put({ ...current.current, ...patch });
    },
    [put],
  );

  const reset = useCallback(() => {
    // 続けて戻しても、最初に戻す前の設定を控えておく
    setBefore((kept) => kept ?? current.current);
    put(toDraft(defaultSettings()));
  }, [put]);

  const undo =
    before === null
      ? null
      : () => {
          setBefore(null);
          put(before);
        };

  const latest = useCallback(() => current.current, []);

  return { settings, update, reset, undo, save: state, flush, latest };
}
