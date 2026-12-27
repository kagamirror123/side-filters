// 線の太さ 1.8 に揃えた 24 の格子のアイコン。検索結果側（google.content/icons.tsx）と同じ描き方

const PATHS = {
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  x: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  left: "M19 12H5M11 6l-6 6 6 6",
  right: "M5 12h14M13 6l6 6-6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  chevron: "M7 10l5 5 5-5",
  alert: "M12 7.5v5.5M12 16.4v.1M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 20,
  weight = 1.8,
}: {
  name: IconName;
  size?: number;
  weight?: number;
}) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth={weight}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 拡張のアイコン（assets/icon.svg と同じ形） */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="128" height="128" rx="28" fill="#1a73e8" />
      <rect x="22" y="34" width="34" height="60" rx="8" fill="#fff" opacity="0.55" />
      <rect x="68" y="34" width="38" height="24" rx="12" fill="#fff" />
      <rect x="68" y="70" width="38" height="24" rx="12" fill="#fff" opacity="0.55" />
    </svg>
  );
}
