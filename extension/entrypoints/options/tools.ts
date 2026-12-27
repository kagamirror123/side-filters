// 設定画面の WebMCP の道具。画面の操作と同じ store を通るので、変更は画面にもその場で映る
import { PLACEMENTS, THEMES } from "@/lib/settings";
import { readSite } from "@/lib/sites";
import { lengthKey } from "@/lib/terms";
import {
  describePeriod,
  InputError,
  LANGUAGE_PATTERN,
  PERIOD_SCHEMA,
  readArray,
  readBoolean,
  readEnum,
  readLanguage,
  readPeriod,
  type PageTool,
  type ToolResult,
} from "@/lib/webmcp";
import { newTerm, type Draft, type Store } from "./store";

const PROPERTIES = {
  placement: {
    type: "string",
    enum: PLACEMENTS,
    description:
      "Where the filters appear. top: a bar under the search tabs. results: a card to the right of the results. " +
      "wide: a card at the top right when the window has room, otherwise same as results.",
  },
  periods: {
    type: "array",
    items: PERIOD_SCHEMA,
    description: "Time filters to offer, in display order. Replaces the whole list.",
  },
  languages: {
    type: "array",
    items: { type: "string", pattern: LANGUAGE_PATTERN },
    description:
      "Languages to offer, in display order, e.g. ['ja', 'en', 'zh-CN']. Replaces the whole list.",
  },
  excluded_sites: {
    type: "array",
    items: { type: "string" },
    description:
      "Host names that the 'No social' filter leaves out, e.g. ['x.com']. Replaces the whole list.",
  },
  show_languages: { type: "boolean", description: "Show the language filter." },
  show_no_social: { type: "boolean", description: "Show the 'No social' filter." },
  show_more_filters: {
    type: "boolean",
    description: "Show the verbatim, phrase and exclude-words filters.",
  },
  theme: {
    type: "string",
    enum: THEMES,
    description: "Color theme of the settings page only.",
  },
};

function describe(settings: Draft) {
  return {
    placement: settings.placement,
    periods: settings.terms.map(describePeriod),
    languages: settings.langs.map((lr) => lr.replace(/^lang_/, "")),
    excluded_sites: settings.sites,
    show_languages: settings.showLangs,
    show_no_social: settings.showSns,
    show_more_filters: settings.showQuery,
    theme: settings.theme,
  };
}

/** 一覧を読む。同じものが 2 つあれば、黙って落とさずに理由を返す */
function readList<T>(
  value: unknown,
  field: string,
  read: (item: unknown, field: string) => T,
  keyOf: (item: T) => string,
): T[] {
  const items = readArray(value, field).map((item, index) => read(item, `${field}[${index}]`));
  const seen = new Set<string>();
  items.forEach((item, index) => {
    if (seen.has(keyOf(item))) throw new InputError(`${field}[${index}] repeats an earlier item.`);
    seen.add(keyOf(item));
  });
  return items;
}

function readSiteItem(value: unknown, field: string): string {
  const site = typeof value === "string" ? readSite(value) : null;
  if (site === null) throw new InputError(`${field} must be a host name such as example.com.`);
  return site;
}

/** 渡された項目だけの変更。1 つでも形がおかしければ InputError を投げ、何も変えない */
function readPatch(input: Record<string, unknown>): Partial<Draft> {
  const patch: Partial<Draft> = {};
  const same = (item: string) => item;
  if (input.placement !== undefined) {
    patch.placement = readEnum(input.placement, PLACEMENTS, "placement");
  }
  if (input.periods !== undefined) {
    patch.terms = readList(input.periods, "periods", readPeriod, lengthKey).map(newTerm);
  }
  if (input.languages !== undefined) {
    patch.langs = readList(input.languages, "languages", readLanguage, same);
  }
  if (input.excluded_sites !== undefined) {
    patch.sites = readList(input.excluded_sites, "excluded_sites", readSiteItem, same);
  }
  if (input.show_languages !== undefined) {
    patch.showLangs = readBoolean(input.show_languages, "show_languages");
  }
  if (input.show_no_social !== undefined) {
    patch.showSns = readBoolean(input.show_no_social, "show_no_social");
  }
  if (input.show_more_filters !== undefined) {
    patch.showQuery = readBoolean(input.show_more_filters, "show_more_filters");
  }
  if (input.theme !== undefined) patch.theme = readEnum(input.theme, THEMES, "theme");
  return patch;
}

export function settingsTools({
  latest,
  update,
  reset,
  flush,
}: Pick<Store, "latest" | "update" | "reset" | "flush">): PageTool[] {
  const saved = async (): Promise<ToolResult> =>
    (await flush())
      ? { ok: true, settings: describe(latest()) }
      : { ok: false, error: "The change is shown on the page but could not be saved. Try again." };

  return [
    {
      name: "get_settings",
      description: "Get the current Side Filters settings.",
      properties: {},
      readOnly: true,
      run: () => ({ ok: true, settings: describe(latest()) }),
    },
    {
      name: "update_settings",
      description:
        "Change and save Side Filters settings. Only the fields you pass change. " +
        "If any field is invalid, nothing changes and the reason is returned.",
      properties: PROPERTIES,
      readOnly: false,
      run: (input) => {
        const patch = readPatch(input);
        if (Object.keys(patch).length === 0)
          throw new InputError("Pass at least one field to change.");
        update(patch);
        return saved();
      },
    },
    {
      name: "reset_settings",
      description:
        "Restore every Side Filters setting to its default and save. The page then offers Undo.",
      properties: {},
      readOnly: false,
      run: () => {
        reset();
        return saved();
      },
    },
  ];
}
