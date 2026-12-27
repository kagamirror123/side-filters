// 使い方: node capture.mjs <一覧.json>
// 一覧は [{ "url": "file:///…", "out": "/…/x.png", "w": 1280, "h": 800, "dpr": 2, "wait": 0 }, …]
// wait は、開いてから撮るまでに待つミリ秒（最初の動きが終わるのを待つ）
// Chrome を1回だけ起動し、手元のファイルだけを順に撮る。外部のサイトは開かない
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const CHROME =
  process.env.CHROME ??
  join(
    homedir(),
    ".cache/puppeteer/chrome/mac_arm-159.0.8154.59/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  );
const jobs = JSON.parse(await readFile(process.argv[2], "utf8"));
const profile = await mkdtemp(join(tmpdir(), "store-shot-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--hide-scrollbars",
    "--allow-file-access-from-files",
    "--no-first-run",
    "--host-resolver-rules=MAP * ~NOTFOUND",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);

const endpoint = await new Promise((resolve, reject) => {
  let log = "";
  const timer = setTimeout(() => reject(new Error(`Chrome が起動しない\n${log}`)), 20000);
  chrome.stderr.on("data", (chunk) => {
    log += chunk;
    const found = log.match(/DevTools listening on (ws:\S+)/);
    if (found) {
      clearTimeout(timer);
      resolve(found[1]);
    }
  });
});

const socket = new WebSocket(endpoint);
await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
let serial = 0;
const waiting = new Map();
const listeners = new Set();
socket.addEventListener("message", ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  } else for (const listener of listeners) listener(message);
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    serial += 1;
    waiting.set(serial, { resolve, reject });
    socket.send(JSON.stringify({ id: serial, method, params, sessionId }));
  });

let failed = false;
try {
  for (const { url, out, w, h, dpr = 2, wait = 0 } of jobs) {
    if (!url.startsWith("file://")) throw new Error(`手元のファイルではない: ${url}`);
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const page = (method, params) => send(method, params, sessionId);
    await page("Page.enable");
    await page("Emulation.setDeviceMetricsOverride", {
      width: w,
      height: h,
      deviceScaleFactor: dpr,
      mobile: false,
    });
    const loaded = new Promise((resolve) => {
      const listener = (message) => {
        if (message.sessionId === sessionId && message.method === "Page.loadEventFired") {
          listeners.delete(listener);
          resolve();
        }
      };
      listeners.add(listener);
    });
    await page("Page.navigate", { url });
    await loaded;
    // 画像と文字の用意ができてから撮る。ページが自分で問題を見つけたら window.problems に入れる
    const { result } = await page("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `document.fonts.ready
        .then(() => Promise.all([...document.images].map((image) => image.decode().catch(() => {}))))
        .then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        .then(() => new Promise((done) => setTimeout(done, ${wait})))
        .then(() => window.problems ?? [])`,
    });
    for (const problem of result.value ?? []) {
      failed = true;
      console.error(`! ${out}: ${problem}`);
    }
    const { data } = await page("Page.captureScreenshot", { format: "png" });
    await writeFile(out, Buffer.from(data, "base64"));
    await send("Target.closeTarget", { targetId });
  }
} finally {
  chrome.kill();
  await new Promise((resolve) =>
    chrome.exitCode === null ? chrome.once("exit", resolve) : resolve(),
  );
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit(failed ? 1 : 0);
