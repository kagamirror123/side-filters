// 設定画面の部品。どれも標準の要素（radio・checkbox・popover）の上に見た目だけを足す
import {
  useId,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type ToggleEvent,
} from "react";
import { browser } from "wxt/browser";
import { LANG_CODES, langName } from "@/lib/langs";
import { readSite } from "@/lib/sites";
import type { SaveState } from "./autosave";
import { Icon, type IconName } from "./icons";
import type { Store } from "./store";

const t = browser.i18n.getMessage;

/** 絵だけのボタン。何をするかは label で言う。使えないときも消さず、フォーカスも残す */
export function IconButton({
  icon,
  label,
  onClick,
  disabled = false,
  size = 18,
  focusKey,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  size?: number;
  focusKey?: string;
}) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      aria-disabled={disabled || undefined}
      data-focus={focusKey}
      onClick={() => {
        if (!disabled) onClick();
      }}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

/** 出す・出さないの切り替え。入っているときは、つまみの位置に加えて印を出す */
export function Switch({
  checked,
  onChange,
  labelledBy,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  labelledBy: string;
}) {
  return (
    <span className="switch">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        aria-labelledby={labelledBy}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch-thumb" aria-hidden="true">
        <Icon name="check" size={12} weight={3} />
      </span>
    </span>
  );
}

/** どれか1つを選ぶ並び。検索結果のバーと同じ、つないだピル */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value} className="segment">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {/* 選ぶと太字になる。幅が動かないよう、太字の幅を先に取っておく */}
          <span data-text={option.label}>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

/** 数の欄。打っている間は文字のまま持ち、1 以上の数になったときだけ伝える */
export function CountInput({
  value,
  onCount,
  describedBy,
}: {
  value: number;
  onCount: (count: number) => void;
  describedBy?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="count"
      type="number"
      inputMode="numeric"
      min={1}
      max={999}
      autoComplete="off"
      aria-label={t("optionsFieldCount")}
      aria-invalid={describedBy ? true : undefined}
      aria-describedby={describedBy}
      value={draft ?? String(value)}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const text = event.target.value.slice(0, 3);
        setDraft(text);
        const next = Math.floor(Number(text));
        if (next >= 1) onCount(next);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

/** 欄やチップのすぐ下に出す、直してほしいことの説明 */
export function Problem({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p className="problem" id={id} role="alert">
      <Icon name="alert" size={16} />
      <span>{children}</span>
    </p>
  );
}

/** 開いた一覧や欄の中へ、すぐ手が届くようにする。数の欄があればそこ、無ければ最初の押せるボタン */
export function focusInside(event: ToggleEvent<HTMLElement>) {
  if (event.newState !== "open") return;
  const panel = event.currentTarget;
  const first =
    panel.querySelector<HTMLElement>("input[type=number]") ??
    panel.querySelector<HTMLElement>("button:not([aria-disabled])");
  first?.focus();
}

/** 開いた一覧の中を上下の矢印でも動けるようにする */
function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  if (step === 0) return;
  const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>("button")];
  const at = buttons.indexOf(document.activeElement as HTMLElement);
  event.preventDefault();
  buttons[(at + step + buttons.length) % buttons.length]?.focus();
}

/** 候補に並べ切れない言語を足す。押すと一覧が開き、選ぶと閉じて元のボタンへ戻る（標準の popover） */
export function LangMenu({
  hidden,
  onAdd,
}: {
  /** もう出しているものと、候補として画面に出ているもの */
  hidden: readonly string[];
  onAdd: (code: string) => void;
}) {
  const id = useId();
  const rest = LANG_CODES.filter((code) => !hidden.includes(code));
  if (rest.length === 0) return null;
  return (
    <>
      <button
        type="button"
        className="offer"
        popoverTarget={id}
        aria-haspopup="true"
        data-focus="add-lang"
        style={{ anchorName: "--add-lang" }}
      >
        <span>{t("optionsLangsOther")}</span>
        <Icon name="chevron" size={16} weight={2} />
      </button>
      <div
        className="menu"
        id={id}
        popover="auto"
        style={{ positionAnchor: "--add-lang" }}
        onToggle={focusInside}
        onKeyDown={moveFocus}
      >
        <ul>
          {rest.map((code) => (
            <li key={code}>
              <button
                type="button"
                onClick={(event) => {
                  // 足すとこのボタンは無くなる。先に閉じて、フォーカスを元のボタンへ返す
                  event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
                  onAdd(code);
                }}
              >
                {langName(code)}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** 除くサイトを足す欄。URL を貼っても名前だけを取り出す。空白や読点で区切ればまとめて足せる */
export function SiteForm({ sites, onAdd }: { sites: string[]; onAdd: (sites: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const id = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const words = draft.split(/[\s,、]+/).filter((word) => word !== "");
    if (words.length === 0) return;
    const wrong = words.find((word) => readSite(word) === null);
    if (wrong !== undefined) {
      setProblem(t("optionsSiteInvalid", wrong));
      return;
    }
    const hosts = [...new Set(words.map((word) => readSite(word)!))];
    const fresh = hosts.filter((host) => !sites.includes(host));
    if (fresh.length === 0) {
      setProblem(t("optionsSiteExists", hosts[0]!));
      return;
    }
    onAdd(fresh);
    setDraft("");
    setProblem(null);
  };

  return (
    <form className="site-form" onSubmit={submit} noValidate>
      <div className="site-field" data-invalid={problem ? "" : undefined}>
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="example.com"
          aria-label={t("optionsSitesField")}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? id : undefined}
          data-focus="add-site"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setProblem(null);
          }}
        />
        <button type="submit" className="site-add">
          {t("optionsSitesAdd")}
        </button>
      </div>
      {problem ? <Problem id={id}>{problem}</Problem> : null}
    </form>
  );
}

/**
 * 保存の状態。「保存しました」は書き込みが成功してから出す。
 * 失敗はそのまま消さず、その場でやり直せるようにする
 */
export function SaveStatus({
  state,
  repeated,
  onRetry,
}: {
  state: SaveState;
  /** 同じ長さの期間があり、保存したのは 1 つだけか */
  repeated: boolean;
  onRetry: () => void;
}) {
  if (state === "error") {
    return (
      <p className="save" role="alert" data-state="error">
        <Icon name="alert" size={18} />
        {t("optionsSaveFailed")}
        <button type="button" onClick={onRetry}>
          {t("optionsSaveRetry")}
        </button>
      </p>
    );
  }
  const text = {
    idle: t("optionsAutosave"),
    saving: t("optionsSaving"),
    saved: repeated ? t("optionsSavedWithErrors") : t("optionsSaved"),
  }[state];
  return (
    <p className="save" role="status">
      {state === "saved" ? <Icon name="check" size={16} weight={2.2} /> : null}
      {text}
    </p>
  );
}

/**
 * 既定に戻す。確認は挟まず、押したその場で取り消せるようにする。
 * 同じボタンの言葉だけを替えるので、キーボードでは続けて押すと戻る。次に何かを変えると元の言葉に返る
 */
export function ResetButton({ undo, reset }: Pick<Store, "undo" | "reset">) {
  return (
    <button type="button" className="text-button" onClick={undo ?? reset}>
      {undo ? (
        <>
          <span className="note" role="status">
            {t("optionsResetDone")}
          </span>
          <span>{t("optionsUndo")}</span>
        </>
      ) : (
        t("optionsReset")
      )}
    </button>
  );
}
