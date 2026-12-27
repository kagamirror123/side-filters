// バーとカードで共有する部品。状態とリンク先は lib/filters.ts が決め、ここは描くだけ
import { useId, useState, type FormEvent } from "react";
import { browser } from "wxt/browser";
import type { Choice, Toggle as ToggleState } from "@/lib/filters";
import { OPEN_OPTIONS } from "@/lib/messages";
import {
  addExclusion,
  checkExclusion,
  type ExclusionProblem,
  type PhraseAvailability,
} from "@/lib/query";
import { getQuery, withQuery } from "@/lib/url";
import { GEAR, X } from "./icons";

const t = browser.i18n.getMessage;

function go(href: string) {
  location.href = href;
}

/** 選択肢の中身。押せない控え（Google の「期間を指定」）はリンクにしない */
export function ChoiceItems({ choices }: { choices: Choice[] }) {
  return choices.map((choice, index) => {
    const shared = {
      className: "option",
      "aria-current": choice.selected ? ("true" as const) : undefined,
      "data-all": index === 0 ? "" : undefined,
    };
    return (
      <li key={choice.id}>
        {choice.href === null ? (
          <span {...shared}>{choice.label}</span>
        ) : (
          <a {...shared} href={choice.href}>
            {choice.label}
          </a>
        )}
      </li>
    );
  });
}

/**
 * オンとオフだけの控え。押すと URL が変わってページが読み込み直される。
 * リンクなので aria-pressed（button 用）は使わず、いまの状態は aria-current で示す。
 * 説明と「使えない理由」は title だけに置かず、必ず aria-describedby でも結び付ける
 */
export function Toggle({
  className,
  label,
  state: { href, on },
  help,
}: {
  /** カードでは一回り小さい toggle、バーでは pill */
  className: "toggle" | "pill";
  label: string;
  state: ToggleState;
  help: string;
}) {
  const helpId = `${useId()}-help`;
  const shared = {
    className,
    title: help,
    "aria-describedby": helpId,
    "aria-current": on ? ("true" as const) : undefined,
  };
  return (
    <>
      {href === null ? (
        <span {...shared} aria-disabled="true">
          {label}
        </span>
      ) : (
        <a {...shared} href={href}>
          {label}
        </a>
      )}
      <span className="sr-only" id={helpId}>
        {help}
      </span>
    </>
  );
}

export function SortByDate({
  className,
  state,
}: {
  className: "toggle" | "pill";
  state: ToggleState;
}) {
  return (
    <Toggle
      className={className}
      label={t("toggleSortByDate")}
      state={state}
      help={t("toggleSortByDateHelp")}
    />
  );
}

export function NoSocial({
  className,
  state,
}: {
  className: "toggle" | "pill";
  state: ToggleState;
}) {
  return (
    <Toggle
      className={className}
      label={t("toggleSns")}
      state={state}
      help={state.href === null ? t("toggleSnsUnavailable") : t("toggleSnsHelp")}
    />
  );
}

const PHRASE_HELP = {
  ok: "togglePhraseHelp",
  single: "togglePhraseSingleWord",
  unsupported: "togglePhraseUnavailable",
} as const satisfies Record<PhraseAvailability, string>;

/** 検索語の広げ方を変える 2 つ。完全一致とフレーズ */
export function QueryToggles({
  className,
  verbatim,
  phrase,
}: {
  className: "toggle" | "pill";
  verbatim: ToggleState;
  phrase: ToggleState & { availability: PhraseAvailability };
}) {
  return (
    <>
      <Toggle
        className={className}
        label={t("toggleVerbatim")}
        state={verbatim}
        help={t("toggleVerbatimHelp")}
      />
      <Toggle
        className={className}
        label={t("togglePhrase")}
        state={phrase}
        help={t(PHRASE_HELP[phrase.availability])}
      />
    </>
  );
}

/** 除外リスト。チップは q の -語 トークンをそのまま映したもの */
export function ExclusionField({
  url,
  exclusions,
  placeholder,
}: {
  url: string;
  exclusions: { word: string; href: string }[];
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<ExclusionProblem | null>(null);
  const id = useId();
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const query = getQuery(url);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const issue = checkExclusion(query, draft);
    if (issue === "empty") {
      setDraft("");
      setProblem(null);
      return;
    }
    if (issue !== null) {
      setProblem(issue);
      return;
    }
    go(withQuery(url, addExclusion(query, draft)));
  };

  const message =
    problem === "quote"
      ? t("exclusionErrorQuote")
      : problem === "unbalanced"
        ? t("exclusionErrorUnbalanced")
        : t("exclusionErrorDuplicate");

  return (
    <form className="exclusions" onSubmit={submit}>
      <div className="field">
        {exclusions.map(({ word, href }) => (
          <span className="token" key={word}>
            {word}
            <a className="token-remove" href={href} title={t("exclusionRemove", word)}>
              {X}
              <span className="sr-only">{t("exclusionRemove", word)}</span>
            </a>
          </span>
        ))}
        <input
          className="field-input"
          type="text"
          // 除外語は個人情報ではないので候補も綴り確認も出さない
          autoComplete="off"
          spellCheck={false}
          value={draft}
          placeholder={exclusions.length === 0 ? placeholder : ""}
          aria-label={t("exclusionPlaceholder")}
          aria-describedby={problem === null ? helpId : `${errorId} ${helpId}`}
          aria-invalid={problem === null ? undefined : true}
          title={t("exclusionHelp")}
          onChange={(event) => {
            setDraft(event.target.value);
            setProblem(null);
          }}
        />
      </div>
      <span className="sr-only" id={helpId}>
        {t("exclusionHelp")}
      </span>
      {problem === null ? null : (
        <p className="field-error" id={errorId} role="alert">
          {message}
        </p>
      )}
    </form>
  );
}

function openSettings() {
  void browser.runtime.sendMessage(OPEN_OPTIONS);
}

export function Gear() {
  return (
    <button type="button" className="gear" onClick={openSettings} title={t("openSettings")}>
      {GEAR}
      <span className="sr-only">{t("openSettings")}</span>
    </button>
  );
}
