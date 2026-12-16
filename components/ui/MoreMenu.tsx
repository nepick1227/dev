"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreVerticalIcon } from "@/components/ui/icons";

export interface MoreMenuItem {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  /** 삭제처럼 되돌릴 수 없는 동작. 구분선 아래에 빨간 글자로 둔다 */
  danger?: boolean;
  disabled?: boolean;
}

interface MoreMenuProps {
  items: MoreMenuItem[];
  /** ⋮ 버튼의 화면 읽기용 이름 */
  label?: string;
  buttonClassName?: string;
}

const MENU_WIDTH = 150;
const ITEM_HEIGHT = 40;
const ITEM_CLASS = "flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-[13px] font-semibold transition-colors disabled:text-disabled-text";

/**
 * ⋮ 버튼과 펼침 메뉴 (내 픽 기록 카드와 같은 모양).
 * 카드의 overflow에 잘리지 않도록 body에 띄우고, 화면 아래쪽이면 위로 연다.
 * 바깥을 누르거나 스크롤하거나 Esc를 누르면 닫힌다.
 */
export default function MoreMenu({ items, label = "더보기", buttonClassName }: MoreMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number; up: boolean } | null>(null);

  const close = useCallback(() => setPosition(null), []);

  const toggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (position) { setPosition(null); return; }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuHeight = items.length * ITEM_HEIGHT + 24;
    const up = window.innerHeight - rect.bottom < menuHeight + 12;
    setPosition({
      left: Math.max(8, rect.right - MENU_WIDTH),
      top: up ? rect.top - 4 : rect.bottom + 4,
      up,
    });
  }, [items.length, position]);

  useEffect(() => {
    if (!position) return;
    const opts = { capture: true } as const;
    // 열기 직전의 스크롤 이벤트가 한 프레임 늦게 와도 닫히지 않도록, 버튼이 실제로 움직였을 때만 닫는다
    const openedTop = buttonRef.current?.getBoundingClientRect().top ?? 0;
    const closeIfMoved = () => {
      const top = buttonRef.current?.getBoundingClientRect().top ?? openedTop;
      if (Math.abs(top - openedTop) > 2) setPosition(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPosition(null);
      buttonRef.current?.focus();
    };
    window.addEventListener("scroll", closeIfMoved, opts);
    window.addEventListener("wheel", close, opts);
    window.addEventListener("touchmove", close, opts);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", closeIfMoved, opts);
      window.removeEventListener("wheel", close, opts);
      window.removeEventListener("touchmove", close, opts);
      window.removeEventListener("keydown", onKey);
    };
  }, [position, close]);

  const normalItems = items.filter((item) => !item.danger);
  const dangerItems = items.filter((item) => item.danger);

  const renderItem = (item: MoreMenuItem) => (
    <button
      key={item.label}
      type="button"
      role="menuitem"
      disabled={item.disabled}
      onClick={(e) => { e.stopPropagation(); setPosition(null); item.onSelect(); }}
      className={`${ITEM_CLASS} ${item.danger ? "text-primary active:bg-primary-soft" : "text-text-body active:bg-bg-soft"}`}
    >
      {item.icon}
      {item.label}
    </button>
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={Boolean(position)}
        className={buttonClassName ?? "-my-3 flex h-11 w-9 items-center justify-center rounded-full text-text-tertiary active:bg-bg"}
      >
        <MoreVerticalIcon size={16} />
      </button>
      {position && createPortal(
        <>
          <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); close(); }} />
          <div
            role="menu"
            // 버튼 위치에서 계산한 좌표라 클래스로 둘 수 없다
            style={{ position: "fixed", left: position.left, top: position.top, transform: position.up ? "translateY(-100%)" : undefined }}
            className="z-50 w-[150px] overflow-hidden rounded-[12px] bg-surface p-1.5 shadow-[0_10px_26px_rgba(0,0,0,0.16)]"
          >
            {normalItems.map(renderItem)}
            {normalItems.length > 0 && dangerItems.length > 0 && <div className="mx-3.5 h-px bg-border" />}
            {dangerItems.map(renderItem)}
          </div>
        </>,
        document.body
      )}
    </>
  );
}
