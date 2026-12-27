// WebMCP。ページの操作を「名前・説明・入力の形」付きで AI に渡す仕組み（docs/DESIGN.md）。
// ブラウザが対応していなければ何もしない。説明と結果は AI が読むので英語で書く
import { isValidLangCode, type QdrParts, type QdrUnit } from "./url";

interface ModelContext {
  registerTool: (
    tool: {
      name: string;
      description: string;
      inputSchema: object;
      annotations: { readOnlyHint: boolean };
      execute: (input: unknown) => Promise<ToolResult>;
    },
    options: { signal: AbortSignal },
  ) => unknown;
}

declare global {
  interface Document {
    /** WebMCP に対応したブラウザにだけある */
    modelContext?: ModelContext;
  }
}

export type ToolResult = { ok: true; [key: string]: unknown } | { ok: false; error: string };

export interface PageTool {
  name: string;
  description: string;
  /** 受け取る項目。JSON Schema の properties */
  properties: Record<string, object>;
  readOnly: boolean;
  run: (input: Record<string, unknown>) => ToolResult | Promise<ToolResult>;
}

/** 入力の形がおかしいとき。何も変えずに、理由を AI へ返す */
export class InputError extends Error {}

/** 道具を登録する。signal が止まると登録も外れる */
export function registerTools(tools: PageTool[], signal: AbortSignal): void {
  const context = document.modelContext;
  if (!context) return;
  for (const { name, description, properties, readOnly, run } of tools) {
    const execute = async (raw: unknown): Promise<ToolResult> => {
      try {
        return await run(readInput(raw ?? {}, properties));
      } catch (error) {
        if (error instanceof InputError) return { ok: false, error: error.message };
        throw error;
      }
    };
    const inputSchema = { type: "object", properties, additionalProperties: false };
    const annotations = { readOnlyHint: readOnly };
    // 試験中の API なので、登録に失敗しても本来の画面は動かし続ける
    void (async () =>
      context.registerTool(
        { name, description, inputSchema, annotations, execute },
        { signal },
      ))().catch((error: unknown) => {
      console.warn(`Quick Filter: could not register the WebMCP tool ${name}`, error);
    });
  }
}

function readInput(raw: unknown, properties: Record<string, object>): Record<string, unknown> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new InputError("The input must be an object.");
  }
  const unknown = Object.keys(raw).filter((key) => !Object.hasOwn(properties, key));
  if (unknown.length > 0) {
    throw new InputError(
      `Unknown field: ${unknown.join(", ")}. Use only ${Object.keys(properties).join(", ")}.`,
    );
  }
  return raw as Record<string, unknown>;
}

/* ------------------------------------------------------------------ 期間と言語 */

const UNITS: Record<string, QdrUnit> = { hour: "h", day: "d", week: "w", month: "m", year: "y" };
const UNIT_WORDS = Object.keys(UNITS);

/** 期間の入力。qdr の値ではなく、数と単位で受け取る */
export const PERIOD_SCHEMA = {
  type: "object",
  description: "A length of time counted back from now, e.g. {count: 6, unit: 'month'}.",
  properties: {
    count: { type: "integer", minimum: 1, maximum: 999 },
    unit: { type: "string", enum: UNIT_WORDS },
  },
  required: ["count", "unit"],
  additionalProperties: false,
};

export const LANGUAGE_PATTERN = "^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$";

export function readPeriod(value: unknown, field: string): QdrParts {
  const { count, unit } = (typeof value === "object" && value !== null ? value : {}) as {
    count?: unknown;
    unit?: unknown;
  };
  const known = typeof unit === "string" && Object.hasOwn(UNITS, unit) ? UNITS[unit] : undefined;
  if (
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 999 ||
    known === undefined
  ) {
    throw new InputError(
      `${field} must be {count, unit}, with count from 1 to 999 and unit one of ${UNIT_WORDS.join(", ")}.`,
    );
  }
  return { count, unit: known };
}

export function describePeriod({ count, unit }: QdrParts): { count: number; unit: string } {
  return { count, unit: UNIT_WORDS.find((word) => UNITS[word] === unit)! };
}

/** ja や zh-CN を、Google の lang_ja の形にする */
export function readLanguage(value: unknown, field: string): string {
  const lr = `lang_${String(value)}`;
  if (typeof value !== "string" || !isValidLangCode(lr)) {
    throw new InputError(`${field} must be a language code such as ja, en or zh-CN.`);
  }
  return lr;
}

/* ------------------------------------------------------------------ 値の読み取り */

export function readBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new InputError(`${field} must be true or false.`);
  return value;
}

export function readArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) throw new InputError(`${field} must be an array.`);
  return value;
}

export function readEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T {
  const found = allowed.find((one) => one === value);
  if (found === undefined) throw new InputError(`${field} must be one of ${allowed.join(", ")}.`);
  return found;
}
