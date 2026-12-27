// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { InputError, registerTools, type PageTool } from "./webmcp";

type Registered = { name: string; execute: (input: unknown) => Promise<unknown> };

afterEach(() => {
  delete document.modelContext;
});

const tool = (run: PageTool["run"]): PageTool => ({
  name: "sample",
  description: "Sample",
  properties: { a: { type: "string" } },
  readOnly: true,
  run,
});

/** 登録された道具を受け取るだけのブラウザ */
function browserWithTools() {
  const tools: Registered[] = [];
  const signals: AbortSignal[] = [];
  document.modelContext = {
    registerTool: (registered, { signal }) => {
      tools.push(registered);
      signals.push(signal);
    },
  };
  return { tools, signals };
}

describe("registerTools", () => {
  it("対応していないブラウザでは何もしない", () => {
    expect(() =>
      registerTools([tool(() => ({ ok: true }))], new AbortController().signal),
    ).not.toThrow();
  });

  it("入力の形がおかしければ、処理を呼ばずに理由を返す", async () => {
    const { tools } = browserWithTools();
    const run = vi.fn(() => ({ ok: true as const }));
    registerTools([tool(run)], new AbortController().signal);
    expect(await tools[0]!.execute({ b: 1 })).toEqual({
      ok: false,
      error: "Unknown field: b. Use only a.",
    });
    expect(await tools[0]!.execute([])).toMatchObject({ ok: false });
    expect(run).not.toHaveBeenCalled();
    // 入力を省いたときは、何も指定しなかったのと同じ
    expect(await tools[0]!.execute(undefined)).toEqual({ ok: true });
  });

  it("InputError は理由にして返し、ほかの失敗はそのまま投げる", async () => {
    const { tools } = browserWithTools();
    const { signal } = new AbortController();
    const fail = (error: Error) =>
      tool(() => {
        throw error;
      });
    registerTools([fail(new InputError("nope")), fail(new Error("bug"))], signal);
    expect(await tools[0]!.execute({})).toEqual({ ok: false, error: "nope" });
    await expect(tools[1]!.execute({})).rejects.toThrow("bug");
  });

  it("登録に失敗しても、画面は止めない", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    document.modelContext = {
      registerTool: () => {
        throw new Error("changed API");
      },
    };
    registerTools([tool(() => ({ ok: true }))], new AbortController().signal);
    await vi.waitFor(() => expect(warn).toHaveBeenCalledOnce());
    warn.mockRestore();
  });
});
