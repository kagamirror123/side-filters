import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * 並びが変わったとき、data-flip の付いた要素を元の位置から滑らせる。
 * 何が動いたかを目で追えるようにするため。動きを減らす設定では何もしない。
 * 測る基準にするので、root は position: relative にしておく
 */
export function useFlip<T extends HTMLElement>(signature: string) {
  const root = useRef<T>(null);
  const places = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    if (!root.current) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, { x: number; y: number }>();
    for (const element of root.current.querySelectorAll<HTMLElement>("[data-flip]")) {
      const key = element.dataset.flip!;
      const place = { x: element.offsetLeft, y: element.offsetTop };
      const old = places.current.get(key);
      if (old && !still && (old.x !== place.x || old.y !== place.y)) {
        element.animate(
          [
            { transform: `translate(${old.x - place.x}px, ${old.y - place.y}px)` },
            { transform: "none" },
          ],
          { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" },
        );
      }
      next.set(key, place);
    }
    places.current = next;
  }, [signature]);

  return root;
}

/**
 * 次に描いたあとでフォーカスを移す。
 * 並べ替えると、動いた行のボタンからフォーカスが外れる（DOM の差し替えのため）。
 * 消したときも行ごと無くなるので、近くの操作へ移す
 */
export function useFocusNext() {
  const wanted = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (wanted.current === null) return;
    const target = document.querySelector<HTMLElement>(`[data-focus="${wanted.current}"]`);
    wanted.current = null;
    target?.focus();
  });
  return useCallback((key: string) => {
    wanted.current = key;
  }, []);
}
