import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { browser } from "wxt/browser";
import { langName } from "@/lib/langs";
import {
  PLACEMENTS,
  THEMES,
  type Placement,
  type Settings,
  type ThemePreference,
} from "@/lib/settings";
import { insertByLength, lengthKey, lengthName, suggestions, unitName } from "@/lib/terms";
import { QDR_UNITS, type QdrParts } from "@/lib/url";
import { registerTools } from "@/lib/webmcp";
import { Chips, Offer, type Announce } from "./Chips";
import { useFocusNext } from "./hooks";
import { Icon, Logo } from "./icons";
import { Scene } from "./Scene";
import { duplicateOf, move, newTerm, toSettings, useStore, type Store } from "./store";
import { settingsTools } from "./tools";
import {
  CountInput,
  focusInside,
  IconButton,
  LangMenu,
  Problem,
  ResetButton,
  SaveStatus,
  Segmented,
  SiteForm,
  Switch,
} from "./ui";

const t = browser.i18n.getMessage;

const PLACEMENT_TEXT: Record<Placement, { name: string; detail: string }> = {
  top: { name: t("placementTop"), detail: t("placementTopDetail") },
  results: { name: t("placementResults"), detail: t("placementResultsDetail") },
  wide: { name: t("placementWide"), detail: t("placementWideDetail") },
};

const THEME_NAME: Record<ThemePreference, string> = {
  system: t("themeSystem"),
  light: t("themeLight"),
  dark: t("themeDark"),
};

/** 「日本語、英語」のように並べる。区切りは UI 言語に合わせる */
const LIST = new Intl.ListFormat(browser.i18n.getUILanguage(), { type: "conjunction" });

/** 最初から見せておく言語の候補。残りは「ほかの言語」の中 */
const COMMON_LANGS = [
  "lang_ja",
  "lang_en",
  "lang_zh-CN",
  "lang_zh-TW",
  "lang_ko",
  "lang_fr",
  "lang_de",
];

/** 「ほかの長さ」を開いたときの最初の値。月の候補が残っていれば、そちらを使う */
const FIRST_LENGTH: QdrParts = { count: 2, unit: "m" };

/** 同じ長さの期間が 2 つあるときの説明 */
function repeats(term: QdrParts, other: QdrParts): string {
  const names = [lengthName(term), lengthName(other)] as [string, string];
  return names[0] === names[1] ? t("optionsTermRepeated", names[0]) : t("optionsTermSame", names);
}

/** 数と単位を選ぶ。単位は5つとも見せる */
function LengthPicker({
  length,
  onChange,
  problem,
}: {
  length: QdrParts;
  onChange: (length: QdrParts) => void;
  problem?: string;
}) {
  const id = useId();
  const count = (next: number) => onChange({ ...length, count: Math.min(999, Math.max(1, next)) });
  return (
    <>
      <div className="picker">
        <span className="stepper">
          <IconButton
            icon="minus"
            label="−1"
            disabled={length.count <= 1}
            onClick={() => count(length.count - 1)}
          />
          <CountInput value={length.count} onCount={count} describedBy={problem ? id : undefined} />
          <IconButton icon="plus" label="+1" onClick={() => count(length.count + 1)} />
        </span>
        <Segmented
          label={t("optionsFieldUnit")}
          value={length.unit}
          options={QDR_UNITS.map((unit) => ({ value: unit, label: unitName(unit, length.count) }))}
          onChange={(unit) => onChange({ ...length, unit })}
        />
      </div>
      {problem ? <Problem id={id}>{problem}</Problem> : null}
    </>
  );
}

/** 出すもの1つぶんの帯。左に名前と切り替え、右に中身 */
function Band({
  name,
  note,
  shown,
  onShow,
  children,
}: {
  name: string;
  note?: string;
  shown?: boolean;
  onShow?: (shown: boolean) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="band" aria-labelledby={id}>
      <div className="band-head">
        <h3 id={id}>{name}</h3>
        {onShow ? <Switch checked={shown ?? true} onChange={onShow} labelledBy={id} /> : null}
        {note ? <p>{note}</p> : null}
      </div>
      <div className="band-body">{children}</div>
    </section>
  );
}

function Terms({ store, announce }: { store: Store; announce: Announce }) {
  const { terms } = store.settings;
  const focusNext = useFocusNext();
  const other = useId();
  const otherPanel = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<QdrParts>(FIRST_LENGTH);

  const add = (length: QdrParts) => {
    store.update({ terms: insertByLength(terms, newTerm(length)) });
    announce(t("optionsAdded", lengthName(length)));
  };
  const taken = terms.some((term) => lengthKey(term) === lengthKey(draft));
  const offers = suggestions(terms);

  return (
    <Band name={t("sectionTerms")} note={t("optionsTermsNote")}>
      <Chips
        anchor="term"
        items={terms.map((term, index) => ({
          id: term.id,
          name: lengthName(term),
          invalid: duplicateOf(terms, index) !== undefined,
        }))}
        empty={t("optionsTermsEmpty")}
        addKey="other-length"
        announce={announce}
        onMove={(from, to) => store.update({ terms: move(terms, from, to) })}
        onRemove={(index) => store.update({ terms: terms.toSpliced(index, 1) })}
        fields={(index) => {
          const term = terms[index]!;
          // ピルの下の説明は開いた欄に隠れる。直しているのが先の方でも、欄の中で伝える
          const same = terms.find(
            (other) => other !== term && lengthKey(other) === lengthKey(term),
          );
          return (
            <LengthPicker
              length={term}
              problem={same ? repeats(term, same) : undefined}
              onChange={(length) =>
                store.update({ terms: terms.with(index, { ...term, ...length }) })
              }
            />
          );
        }}
      />
      {terms.map((term, index) => {
        const same = duplicateOf(terms, index);
        return same ? (
          <Problem key={term.id} id={`repeats-${term.id}`}>
            {repeats(term, same)}
          </Problem>
        ) : null;
      })}
      <ul className="offers" aria-label={t("optionsTermsAdd")}>
        {offers.map((length, index) => (
          <Offer
            key={lengthKey(length)}
            name={lengthName(length)}
            focusKey={`offer-${lengthKey(length)}`}
            onAdd={() => {
              const next = offers[index + 1];
              add(length);
              // 押したピルは無くなるので、次の候補へ移して続けて足せるようにする
              focusNext(next ? `offer-${lengthKey(next)}` : "other-length");
            }}
          />
        ))}
        <li>
          <button
            type="button"
            className="offer"
            popoverTarget={other}
            data-focus="other-length"
            style={{ anchorName: "--other-length" }}
            onClick={() => setDraft(offers.find(({ unit }) => unit === "m") ?? FIRST_LENGTH)}
          >
            <span>{t("optionsTermsOther")}</span>
            <Icon name="chevron" size={16} weight={2} />
          </button>
          <form
            className="menu editor"
            id={other}
            ref={otherPanel}
            popover="auto"
            style={{ positionAnchor: "--other-length" }}
            aria-label={t("optionsTermsOther")}
            noValidate
            onToggle={focusInside}
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              if (taken) return;
              add(draft);
              otherPanel.current?.hidePopover();
            }}
          >
            <LengthPicker
              length={draft}
              problem={taken ? t("optionsTermExists", lengthName(draft)) : undefined}
              onChange={setDraft}
            />
            <button type="submit" className="fill-button" disabled={taken}>
              {t("optionsAddNamed", lengthName(draft))}
            </button>
          </form>
        </li>
      </ul>
    </Band>
  );
}

function Langs({ store, announce }: { store: Store; announce: Announce }) {
  const { langs, showLangs } = store.settings;
  const focusNext = useFocusNext();
  const add = (code: string) => {
    store.update({ langs: [...langs, code] });
    announce(t("optionsAdded", langName(code)));
  };
  const offers = COMMON_LANGS.filter((code) => !langs.includes(code)).slice(0, 3);

  return (
    <Band
      name={t("sectionLangs")}
      shown={showLangs}
      onShow={(next) => store.update({ showLangs: next })}
    >
      {showLangs ? (
        <>
          <Chips
            anchor="lang"
            items={langs.map((code) => ({ id: code, name: langName(code) }))}
            empty={t("optionsLangsEmpty")}
            addKey="add-lang"
            announce={announce}
            onMove={(from, to) => store.update({ langs: move(langs, from, to) })}
            onRemove={(index) => store.update({ langs: langs.toSpliced(index, 1) })}
          />
          <ul className="offers" aria-label={t("optionsLangsAdd")}>
            {offers.map((code, index) => (
              <Offer
                key={code}
                name={langName(code)}
                focusKey={`offer-${code}`}
                onAdd={() => {
                  const next = offers[index + 1];
                  add(code);
                  focusNext(next ? `offer-${next}` : "add-lang");
                }}
              />
            ))}
            <li>
              <LangMenu hidden={[...langs, ...offers]} onAdd={add} />
            </li>
          </ul>
        </>
      ) : (
        <p className="none">{LIST.format(langs.map(langName))}</p>
      )}
    </Band>
  );
}

function Social({ store, announce }: { store: Store; announce: Announce }) {
  const { sites, showSns } = store.settings;
  const focusNext = useFocusNext();
  return (
    <Band
      name={t("toggleSns")}
      note={t("optionsSitesNote")}
      shown={showSns}
      onShow={(next) => store.update({ showSns: next })}
    >
      {showSns ? (
        <ul className="chips" aria-label={t("optionsSitesNote")}>
          {sites.length === 0 ? <li className="none">{t("optionsSitesEmpty")}</li> : null}
          {sites.map((site, index) => (
            <li className="chip" data-plain="" key={site}>
              <span className="chip-body" title={site}>
                {site}
              </span>
              <IconButton
                icon="x"
                size={15}
                label={t("optionsRemoveNamed", site)}
                focusKey={`remove-${site}`}
                onClick={() => {
                  const next = sites[index + 1] ?? sites[index - 1];
                  store.update({ sites: sites.filter((one) => one !== site) });
                  focusNext(next ? `remove-${next}` : "add-site");
                  announce(t("optionsRemoved", site));
                }}
              />
            </li>
          ))}
          <li className="site-slot">
            <SiteForm
              sites={sites}
              onAdd={(added) => {
                store.update({ sites: [...sites, ...added] });
                announce(added.map((site) => t("optionsAdded", site)).join(" "));
              }}
            />
          </li>
        </ul>
      ) : (
        <p className="none">
          {sites.length === 1
            ? t("optionsSitesCountOne")
            : t("optionsSitesCount", String(sites.length))}
        </p>
      )}
    </Band>
  );
}

export function App({ initial }: { initial: Settings }) {
  const store = useStore(initial);
  const { settings, latest, update, reset, flush } = store;
  const [message, announce] = useState("");
  const where = useId();
  const what = useId();

  // AI に渡す道具（WebMCP）。対応していないブラウザでは何も起きない
  useEffect(() => {
    const controller = new AbortController();
    registerTools(settingsTools({ latest, update, reset, flush }), controller.signal);
    return () => controller.abort();
  }, [latest, update, reset, flush]);

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <Logo />
          <h1>{t("optionsHeading")}</h1>
        </div>
        <SaveStatus
          state={store.save}
          repeated={settings.terms.some((_, index) => duplicateOf(settings.terms, index))}
          onRetry={() => void flush()}
        />
      </header>

      <main>
        <section className="where" aria-labelledby={where}>
          <h2 id={where}>{t("optionsPlacementHeading")}</h2>
          <Segmented
            label={t("optionsPlacementHeading")}
            value={settings.placement}
            options={PLACEMENTS.map((value) => ({ value, label: PLACEMENT_TEXT[value].name }))}
            onChange={(placement) => update({ placement })}
          />
          <p className="note" aria-live="polite">
            {PLACEMENT_TEXT[settings.placement].detail}
          </p>
        </section>

        <Scene settings={toSettings(settings)} />

        <section aria-labelledby={what}>
          <div className="what">
            <h2 id={what}>{t("optionsItemsHeading")}</h2>
            <p className="note">{t("optionsItemsHint")}</p>
          </div>
          <div className="bands">
            <Terms store={store} announce={announce} />
            <Langs store={store} announce={announce} />
            <Social store={store} announce={announce} />
            <Band
              name={t("moreFilters")}
              shown={settings.showQuery}
              onShow={(showQuery) => update({ showQuery })}
            >
              <p className="none">{t("optionsMoreDetail")}</p>
            </Band>
          </div>
        </section>
      </main>

      <footer className="foot">
        <span className="note" aria-hidden="true">
          {t("optionsThemeLabel")}
        </span>
        <Segmented
          label={t("optionsThemeLabel")}
          value={settings.theme}
          options={THEMES.map((value) => ({ value, label: THEME_NAME[value] }))}
          onChange={(theme) => update({ theme })}
        />
        <ResetButton undo={store.undo} reset={reset} />
      </footer>

      <p className="sr-only" role="status">
        {message}
      </p>
    </div>
  );
}
