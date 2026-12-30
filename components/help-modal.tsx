/**
 * 帮助面板
 *
 * 一张可滚动的说明单页，替代原先的三个标签页：
 * 1. 顶部用 A/B 面板示意说明滑动对比
 * 2. 按「放两张文件 / 一起看 / 手势 / 键盘 / 细节」分段，一次读完
 * 3. 图标与顶栏控制一一对应，键盘用真实键帽呈现
 *
 * 无障碍：role="dialog" + aria-modal、打开即聚焦、Tab 首尾循环、关闭后焦点归还触发按钮。
 */

'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ChevronsLeftRight, Columns2, ExternalLink, Hand, Mouse, MousePointer2, Move, RotateCcw, Unlock, X } from 'lucide-react';
import packageJson from '@/package.json';
import { Button } from '@/components/ui/button';
import { GITHUB_REPOSITORY } from '@/lib/site';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * 帮助面板属性接口
 */
interface HelpModalProps {
  isOpen: boolean;      // 是否打开面板
  onClose: () => void;  // 关闭回调函数
}

/** 对话标题的 DOM id，供 aria-labelledby 引用 */
const TITLE_ID = 'help-dialog-title';

/**
 * 键帽：展示真实按键，等宽字形保证「← →」与「Esc」宽度一致
 */
function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border bg-secondary/60 px-1.5 font-mono text-xs font-medium text-foreground">
      {children}
    </kbd>
  );
}

/**
 * 小节容器：只靠间距和字重分组，不加分隔线
 */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="text-[0.9375rem] font-medium text-foreground">{title}</h3>
      <div className="mt-2.5 space-y-2 text-sm leading-[1.65] text-muted-foreground">{children}</div>
    </section>
  );
}

/**
 * 顶栏控制的说明行：图标与工具栏使用同一个 lucide 组件
 */
function ControlRow({ icon: Icon, name, desc, accent }: { icon: LucideIcon; name: string; desc: string; accent?: string }) {
  return (
    <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-3">
      <Icon aria-hidden="true" className={cn('mt-1 size-4', accent ?? 'text-muted-foreground')} />
      <p>
        <span className="font-medium text-foreground">{name}</span>
        <span className="text-muted-foreground"> · {desc}</span>
      </p>
    </div>
  );
}

/**
 * 手势行：名称在上、说明在下，桌面端两列排布
 */
function GestureRow({ icon: Icon, name, desc }: { icon: LucideIcon; name: string; desc: string }) {
  return (
    <div className="grid grid-cols-[1rem_minmax(0,1fr)] gap-x-3">
      <Icon aria-hidden="true" className="mt-1 size-4 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium text-foreground">{name}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

/**
 * 键盘行：左侧固定键帽列，右侧说明文字
 */
function KeyRow({ keys, label }: { keys: ReactNode; label: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex w-[6.75rem] shrink-0 flex-wrap gap-1">{keys}</span>
      <span className="pt-0.5 text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

/**
 * 顶部示意：两块面板加一条分界线，纯 CSS 绘制，无需位图
 */
function DividerDiagram({ caption }: { caption: string }) {
  return (
    <figure className="m-0">
      <div
        aria-hidden="true"
        className="relative flex h-24 overflow-hidden rounded-xl border border-border/70 bg-secondary/30"
      >
        <div className="flex flex-1 items-center justify-center">
          <span className="text-sm font-medium text-muted-foreground/60">A</span>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <span className="text-sm font-medium text-muted-foreground/60">B</span>
        </div>
        <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-foreground/50" />
        <div className="absolute left-1/2 top-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground/70">
          <ChevronsLeftRight className="size-3.5" aria-hidden="true" />
        </div>
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/**
 * 帮助面板主组件
 */
export function HelpModal({ isOpen, onClose }: HelpModalProps) {
  const { t } = useI18n();
  const version = packageJson.version;
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // 正文可滚动时给出底部淡出提示，避免看起来像被页脚截断。
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const updateScrollHint = useCallback(() => {
    const element = scrollRef.current;
    if (!element) {return;}
    setHasMoreBelow(element.scrollTop + element.clientHeight < element.scrollHeight - 4);
  }, []);

  useEffect(() => {
    if (!isOpen) {return;}

    updateScrollHint();
    const element = scrollRef.current;
    if (!element) {return;}

    const observer = new ResizeObserver(updateScrollHint);
    observer.observe(element);
    return () => observer.disconnect();
  }, [isOpen, updateScrollHint]);

  // 打开时锁住背景滚动并聚焦面板；关闭时恢复滚动并把焦点还给触发按钮
  useEffect(() => {
    if (!isOpen) {return;}

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [isOpen]);

  // 监听 ESC 键关闭面板
  useEffect(() => {
    if (!isOpen) {return;}

    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Tab 键在面板内首尾循环，避免焦点跑到背景内容上
  const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') {return;}

    const dialog = dialogRef.current;
    if (!dialog) {return;}

    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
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

  // 面板未打开时不渲染任何内容
  if (!isOpen) {return null;}

  // 粘贴组合键按平台显示，只是展示文案，不改变实际的 Ctrl/⌘ 行为
  const pasteModifier = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      {/* 背景遮罩：点击可关闭面板 */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] motion-safe:animate-in motion-safe:fade-in dark:bg-black/60"
        onClick={onClose}
      />

      {/* 面板本体：手机贴底、桌面居中，头部与页脚固定，只有内容滚动 */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden outline-none',
          'rounded-t-2xl border border-border bg-background shadow-2xl',
          'sm:max-h-[88dvh] sm:max-w-[34rem] sm:rounded-2xl',
          'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 sm:motion-safe:zoom-in-95'
        )}
      >
        {/* 头部：只有标题与关闭按钮 */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border/70 px-6 py-4">
          <h2 id={TITLE_ID} className="text-[0.9375rem] font-medium text-foreground">
            {t.helpTitle}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2 size-8 rounded-lg text-muted-foreground hover:text-foreground"
            onClick={onClose}
            aria-label={t.close}
            title={t.close}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {/* 内容区：可聚焦以便键盘滚动（axe: scrollable-region-focusable） */}
        <div
          ref={scrollRef}
          tabIndex={0}
          onScroll={updateScrollHint}
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5',
            'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring/60',
            hasMoreBelow && 'help-scroll-fade'
          )}
        >
          <DividerDiagram caption={t.helpDiagramCaption} />

          <Section title={t.helpAddTitle}>
            <p>{t.helpAddDrop}</p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Keycap>{pasteModifier}</Keycap>
                <Keycap>V</Keycap>
              </span>
              <span>{t.helpAddPaste}</span>
            </p>
            <p className="text-xs">{t.openFormats}</p>
            <p className="text-xs">{t.helpAddSample}</p>
          </Section>

          <Section title={t.helpCompareTitle}>
            <p>{t.helpCompareLead}</p>
            <div className="space-y-2.5 pt-0.5">
              <ControlRow icon={Columns2} name={t.swipeCompare} desc={t.helpSwipeDesc} />
              <ControlRow
                icon={Unlock}
                name={t.helpLockName}
                desc={t.helpLockDesc}
                accent="text-amber-600 dark:text-amber-400"
              />
              <ControlRow icon={RotateCcw} name={t.reset} desc={t.helpResetDesc} />
            </div>
          </Section>

          <Section title={t.helpGesturesTitle}>
            <div className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
              <GestureRow icon={MousePointer2} name={t.dragToPan} desc={t.dragToPanDesc} />
              <GestureRow icon={Mouse} name={t.scrollToZoom} desc={t.scrollToZoomDesc} />
              <GestureRow icon={Hand} name={t.pinchToZoom} desc={t.pinchToZoomDesc} />
              <GestureRow icon={Move} name={t.trackpadPan} desc={t.trackpadPanDesc} />
            </div>
          </Section>

          <Section title={t.helpKeyboardTitle}>
            <div className="space-y-2">
              <KeyRow
                keys={<><Keycap>←</Keycap><Keycap>→</Keycap><Keycap>↑</Keycap><Keycap>↓</Keycap></>}
                label={t.helpKeyPan}
              />
              <KeyRow keys={<><Keycap>←</Keycap><Keycap>→</Keycap></>} label={t.helpKeySeek} />
              <KeyRow keys={<Keycap>{t.helpKeySpace}</Keycap>} label={t.helpKeyPlay} />
              <KeyRow keys={<Keycap>Esc</Keycap>} label={t.helpKeyClose} />
            </div>
          </Section>

          <Section title={t.helpDetailsTitle}>
            <div className="space-y-1.5 text-xs leading-relaxed">
              <p>{t.helpDetailZoom}</p>
              <p>{t.helpDetailAnimation}</p>
              <p>{t.helpDetailPrivacy}</p>
            </div>
          </Section>
        </div>

        {/* 页脚：版本与仓库降为元信息，右侧只留一个关闭动作 */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/70 px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>{t.versionLabel} <span className="font-mono">v{version}</span></span>
            <span aria-hidden="true">·</span>
            <a
              href={GITHUB_REPOSITORY}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
            >
              GitHub
              <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          </p>
          <Button size="sm" onClick={onClose}>
            {t.gotIt}
          </Button>
        </div>
      </div>
    </div>
  );
}
