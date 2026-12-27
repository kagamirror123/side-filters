// 検索結果側の WebMCP の道具。いまの URL から次の URL を作って移動するだけで、リンクを押すのと同じことしかしない
import { withoutFilters } from "@/lib/filters";
import {
  addExclusion,
  checkExclusion,
  excludesSites,
  getWordExclusions,
  isBalanced,
  isPhrase,
  phraseAvailability,
  removeExclusion,
  setPhrase,
  setSites,
} from "@/lib/query";
import type { Settings } from "@/lib/settings";
import {
  formatQdr,
  getQuery,
  isFilterablePage,
  isNewsPage,
  withLr,
  withQdr,
  withQuery,
  withTbsFlag,
} from "@/lib/url";
import {
  InputError,
  LANGUAGE_PATTERN,
  PERIOD_SCHEMA,
  readArray,
  readBoolean,
  readLanguage,
  readPeriod,
  type PageTool,
} from "@/lib/webmcp";

/** 除外する語を、渡された一覧とちょうど同じにする。SNS 抜きの分には触らない */
function replaceWords(query: string, sites: string[], value: unknown): string {
  const words = readArray(value, "exclude_words");
  if (!isBalanced(query)) {
    throw new InputError(
      "The current search has an unclosed quotation mark, so words cannot change.",
    );
  }
  // SNS 抜きが一部だけのときのサイトは、画面と同じく普通の除外語として扱う
  const kept = excludesSites(query, sites) ? sites : [];
  let next = getWordExclusions(query, kept).reduce(removeExclusion, query);
  for (const word of words) {
    if (typeof word !== "string" || checkExclusion(next, word) === "empty") {
      throw new InputError("exclude_words must contain only non-empty strings.");
    }
    if (checkExclusion(next, word) === "quote") {
      throw new InputError(
        "exclude_words must not contain quotation marks. Phrases are quoted for you.",
      );
    }
    next = addExclusion(next, word);
  }
  return next;
}

/** 入力どおりに絞り込んだ URL。使えない指定があれば InputError を投げる */
export function filteredUrl(
  current: string,
  settings: Settings,
  input: Record<string, unknown>,
): string {
  if (!isFilterablePage(current)) {
    throw new InputError("This results page cannot be filtered. Open All, Web, News or Videos.");
  }
  let url = current;
  if (input.clear_all !== undefined && readBoolean(input.clear_all, "clear_all")) {
    url = withoutFilters(url);
  }
  if (input.period !== undefined) {
    const { period } = input;
    url = withQdr(url, period === null ? null : formatQdr(readPeriod(period, "period")));
  }
  if (input.language !== undefined) {
    const { language } = input;
    url = withLr(url, language === null ? null : readLanguage(language, "language"));
  }
  if (input.sort_by_date !== undefined) {
    const on = readBoolean(input.sort_by_date, "sort_by_date");
    if (on && !isNewsPage(url)) throw new InputError("sort_by_date works only on the News tab.");
    url = withTbsFlag(url, "sbd", on);
  }
  if (input.verbatim !== undefined) {
    url = withTbsFlag(url, "li", readBoolean(input.verbatim, "verbatim"));
  }

  const before = getQuery(url);
  let query = before;
  if (input.exclude_words !== undefined) {
    query = replaceWords(query, settings.sites, input.exclude_words);
  }
  if (input.exact_phrase !== undefined) {
    const on = readBoolean(input.exact_phrase, "exact_phrase");
    if (on !== isPhrase(query)) {
      if (phraseAvailability(query) !== "ok") {
        throw new InputError(
          "exact_phrase needs a plain search of two or more words, without operators or quotes.",
        );
      }
      query = setPhrase(query, on);
    }
  }
  if (input.exclude_social !== undefined) {
    const on = readBoolean(input.exclude_social, "exclude_social");
    if (on && settings.sites.length === 0) {
      throw new InputError("No sites are listed in the Side Filters settings.");
    }
    if (!isBalanced(query)) {
      throw new InputError(
        "The current search has an unclosed quotation mark, so sites cannot change.",
      );
    }
    query = setSites(query, settings.sites, on);
  }
  return query === before ? url : withQuery(url, query);
}

export function searchTools(settings: () => Settings): PageTool[] {
  return [
    {
      name: "filter_search_results",
      description:
        "Filter the current Google search by time, language, sites or wording, then reload the results. " +
        "Fields you leave out keep their current value. The page navigates after this returns.",
      readOnly: false,
      properties: {
        clear_all: {
          type: "boolean",
          description: "Remove every filter first, then apply the other fields.",
        },
        period: {
          ...PERIOD_SCHEMA,
          type: ["object", "null"],
          description:
            "Show only results from this recent length of time, e.g. {count: 1, unit: 'week'}. null means any time.",
        },
        language: {
          type: ["string", "null"],
          pattern: LANGUAGE_PATTERN,
          description: "Language of the results, e.g. ja, en or zh-CN. null means any language.",
        },
        sort_by_date: { type: "boolean", description: "Newest first. News tab only." },
        exclude_social: {
          type: "boolean",
          description: "Leave out the social sites listed in the Side Filters settings.",
        },
        verbatim: {
          type: "boolean",
          description: "Search the words exactly as typed, without synonyms.",
        },
        exact_phrase: {
          type: "boolean",
          description: "Match the whole search as one quoted phrase.",
        },
        exclude_words: {
          type: "array",
          items: { type: "string" },
          description: "The complete list of words to leave out. Replaces the current list.",
        },
      },
      run: (input) => {
        const current = location.href;
        const url = filteredUrl(current, settings(), input);
        if (url === current) return { ok: true, url, navigated: false };
        // すぐ移ると結果を返す前にページが無くなる。返し終えてから移る
        setTimeout(() => location.assign(url), 100);
        return { ok: true, url, navigated: true };
      },
    },
  ];
}
