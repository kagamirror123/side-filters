// SNS 抜きで外すサイトの読み取り

/** 既定で外すサイト */
export const DEFAULT_SITES: readonly string[] = [
  "instagram.com",
  "linkedin.com",
  "facebook.com",
  "x.com",
  "tiktok.com",
  "threads.net",
  "pinterest.com",
];

const HOST = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])$/;

/** 打った文字や貼った URL からホスト名だけを取り出す。サイトの形でなければ null */
export function readSite(raw: string): string | null {
  const text = raw.trim();
  if (text === "") return null;
  try {
    const { hostname } = new URL(text.includes("://") ? text : `https://${text}`);
    const host = hostname.replace(/^www\./, "");
    return HOST.test(host) ? host : null;
  } catch {
    return null;
  }
}
