/**
 * 清空确认面板
 *
 * 清空会同时移除两侧媒体，且只能重新从磁盘选择，所以需要一个明确的确认。
 * 交互与帮助面板一致：打开即聚焦、Tab 在面板内循环、ESC 或点遮罩取消，
 * 关闭后把焦点还给触发按钮。默认聚焦「取消」，避免回车误清。
 */

'use client';

import { useCallback, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';

interface ConfirmDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const TITLE_ID = 'clear-confirm-title';
const BODY_ID = 'clear-confirm-body';

export function ConfirmDialog({ isOpen, onCancel, onConfirm }: ConfirmDialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // 打开时锁住背景滚动，并把焦点放到「取消」上。
  useEffect(() => {
    if (!isOpen) {return;}

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [isOpen]);

  // ESC 取消。
  useEffect(() => {
    if (!isOpen) {return;}

    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { onCancel(); }
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onCancel]);

  // Tab 首尾循环，焦点不会跑到背景内容上。
  const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') {return;}

    const dialog = dialogRef.current;
    if (!dialog) {return;}

    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled])'))
      .filter((element) => element.offsetParent !== null);
    if (focusable.length === 0) {return;}

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  if (!isOpen) {return null;}

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] motion-safe:animate-in motion-safe:fade-in dark:bg-black/60"
        onClick={onCancel}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        aria-describedby={BODY_ID}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative w-full max-w-[26rem] rounded-2xl border border-border bg-background p-6 shadow-2xl outline-none',
          'motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95'
        )}
      >
        <h2 id={TITLE_ID} className="text-[0.9375rem] font-medium leading-snug text-foreground">
          {t.clearConfirmTitle}
        </h2>
        <p id={BODY_ID} className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
          {t.clearConfirmBody}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button ref={cancelRef} variant="ghost" onClick={onCancel}>
            {t.cancel}
          </Button>
          <Button onClick={onConfirm}>
            {t.clear}
          </Button>
        </div>
      </div>
    </div>
  );
}
