// 「出すもの」のピル。青いピルが出ているもの、枠だけのピルが足せるもの
import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { browser } from "wxt/browser";
import { useFlip, useFocusNext } from "./hooks";
import { Icon } from "./icons";
import { focusInside, IconButton } from "./ui";

const t = browser.i18n.getMessage;

/** 画面に出さずに読み上げへ伝える */
export type Announce = (message: string) => void;

/**
 * ピルをつかんで並べ替える（標準のドラッグ）。
 * 相手の真ん中を越えたときだけ入れ替えるので、行ったり来たりしない。
 * 同じことは、ピルを押して出る「前へ・後へ」でもできる
 */
function useDragOrder(onMove: (from: number, to: number) => void) {
  const from = useRef<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  return (index: number) => ({
    draggable: true,
    "data-held": held === index ? "" : undefined,
    onDragStart: (event: DragEvent) => {
      from.current = index;
      event.dataTransfer.effectAllowed = "move";
      // 薄くするのは、つかんだ姿が写し取られたあと
      requestAnimationFrame(() => setHeld(index));
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      const start = from.current;
      if (start === null) return;
      event.preventDefault();
      if (start === index) return;
      const box = event.currentTarget.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      const passed = start < index ? event.clientX > middle : event.clientX < middle;
      if (!passed) return;
      // 次の dragover が古い並びを見ないよう、その場で描き切る
      flushSync(() => onMove(start, index));
      from.current = index;
      setHeld(index);
    },
    onDragEnd: () => {
      from.current = null;
      setHeld(null);
    },
  });
}

/** 足せるもの。押すと上の並びに入る */
export function Offer({
  name,
  focusKey,
  onAdd,
}: {
  name: string;
  focusKey: string;
  onAdd: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className="offer"
        aria-label={t("optionsAddNamed", name)}
        data-focus={focusKey}
        onClick={onAdd}
      >
        <Icon name="plus" size={15} weight={2} />
        <span aria-hidden="true">{name}</span>
      </button>
    </li>
  );
}

/** 並べ替えの操作。つかんで動かすのと同じことを、ボタンでもできるようにする */
function MoveButtons({
  index,
  count,
  onMove,
}: {
  index: number;
  count: number;
  onMove: (to: number) => void;
}) {
  return (
    <div className="move">
      <button
        type="button"
        className="text-button"
        aria-disabled={index === 0 || undefined}
        onClick={() => {
          if (index > 0) onMove(index - 1);
        }}
      >
        <Icon name="left" size={18} />
        {t("optionsMoveBefore")}
      </button>
      <button
        type="button"
        className="text-button"
        aria-disabled={index === count - 1 || undefined}
        onClick={() => {
          if (index < count - 1) onMove(index + 1);
        }}
      >
        {t("optionsMoveAfter")}
        <Icon name="right" size={18} />
      </button>
    </div>
  );
}

interface Item {
  id: string;
  name: string;
  /** 直してほしいことがある */
  invalid?: boolean;
}

/** 出ているものの並び。押すと直す欄が開き、つかむと並べ替えられる。× で外す */
export function Chips({
  anchor,
  items,
  empty,
  addKey,
  announce,
  onMove,
  onRemove,
  fields,
}: {
  /** 直す欄を出す位置の目印（anchor-name）の頭。画面の中で重ならない名前 */
  anchor: string;
  items: Item[];
  /** 1つも無いときの言葉 */
  empty: string;
  /** 最後の1つを外したときに、フォーカスを移す先 */
  addKey: string;
  announce: Announce;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  /** 直す欄の中身。並べ替えだけなら要らない */
  fields?: (index: number) => ReactNode;
}) {
  const [open, setOpen] = useState<{ id: string; slot: number } | null>(null);
  const list = useFlip<HTMLUListElement>(items.map((item) => item.id).join());
  const focusNext = useFocusNext();
  const reorder = (from: number, to: number) => {
    onMove(from, to);
    announce(t("optionsMoved", [items[from]!.name, String(to + 1)]));
  };
  const drag = useDragOrder(reorder);

  // 直す欄は並びの外に、並べ替えても変わらない順で置く。DOM の中を動くと、開いた popover が閉じてしまうため
  const editors = items
    .map((item, index) => ({ ...item, index }))
    .toSorted((a, b) => (a.id < b.id ? -1 : 1));

  return (
    <>
      <ul className="chips" ref={list}>
        {items.length === 0 ? <li className="none">{empty}</li> : null}
        {items.map(({ id, name, invalid }, index) => (
          // 目印は外側の li に付ける。中のピルは並べ替えのときに滑るので、そちらに付けると欄がつられて揺れる
          <li key={id} style={{ anchorName: `--${anchor}-${index}` }}>
            <div
              className="chip"
              data-flip={id}
              data-invalid={invalid ? "" : undefined}
              data-open={open?.id === id ? "" : undefined}
              {...drag(index)}
            >
              <button
                type="button"
                className="chip-body"
                popoverTarget={`editor-${id}`}
                title={fields ? t("optionsEditHint") : t("optionsMoveHint")}
                aria-label={t(fields ? "optionsEditNamed" : "optionsMoveNamed", name)}
              >
                {invalid ? <Icon name="alert" size={16} /> : null}
                {name}
              </button>
              <IconButton
                icon="x"
                size={15}
                label={t("optionsRemoveNamed", name)}
                focusKey={`remove-${id}`}
                onClick={() => {
                  const next = items[index + 1] ?? items[index - 1];
                  onRemove(index);
                  focusNext(next ? `remove-${next.id}` : addKey);
                  announce(t("optionsRemoved", name));
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      {editors.map(({ id, name, index }) => (
        <div
          className="menu editor"
          key={id}
          id={`editor-${id}`}
          popover="auto"
          role="group"
          aria-label={name}
          // 開いたときの場所に留める。ピルに付いて動くと、続けて押すときに「後へ」が指の下から逃げる
          style={{ positionAnchor: `--${anchor}-${open?.id === id ? open.slot : index}` }}
          onBeforeToggle={({ newState }) =>
            setOpen((now) =>
              newState === "open" ? { id, slot: index } : now?.id === id ? null : now,
            )
          }
          onToggle={focusInside}
          onKeyDown={(event) => {
            // 数を打って Enter で終える。変更はもう入っているので、閉じるだけでよい。
            // 既定の動きを止めないと、同じ Enter が戻り先のピルを押して、また開いてしまう
            if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
              event.preventDefault();
              event.currentTarget.hidePopover();
            }
          }}
        >
          {fields?.(index)}
          <MoveButtons index={index} count={items.length} onMove={(to) => reorder(index, to)} />
        </div>
      ))}
    </>
  );
}
