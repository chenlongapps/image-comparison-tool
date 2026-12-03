'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronsLeftRight } from 'lucide-react';

interface SwipeDividerProps {
  canvasRef: { current: HTMLDivElement | null };
  label: string;
}

export function SwipeDivider({ canvasRef, label }: SwipeDividerProps) {
  const heldPointer = useRef<number | null>(null);
  const positionRef = useRef(50);
  const [position, setPosition] = useState(50);

  useEffect(() => {
    const canvas = canvasRef.current;
    return () => { canvas?.style.removeProperty('--wipe-position'); };
  }, [canvasRef]);

  function moveTo(value: number) {
    const next = Math.max(0, Math.min(100, value));
    positionRef.current = next;
    // 只更新裁切边界，不让媒体解码、播放控制或画布布局随拖动重渲染。
    canvasRef.current?.style.setProperty('--wipe-position', `${next}%`);
    setPosition(Math.round(next));
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || heldPointer.current !== null) { return; }
    heldPointer.current = event.pointerId;
    const handle = event.currentTarget;
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (heldPointer.current !== event.pointerId) { return; }
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (bounds?.width) { moveTo((event.clientX - bounds.left) / bounds.width * 100); }
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (heldPointer.current === event.pointerId) { heldPointer.current = null; }
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 1;
    const actions: Record<string, number> = {
      ArrowLeft: positionRef.current - step,
      ArrowDown: positionRef.current - step,
      ArrowRight: positionRef.current + step,
      ArrowUp: positionRef.current + step,
      Home: 0,
      End: 100
    };
    if (!Object.hasOwn(actions, event.key)) { return; }
    event.preventDefault();
    event.stopPropagation();
    moveTo(actions[event.key]);
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 z-[2] w-px -translate-x-1/2 bg-white shadow-[0_0_1px_1px_#0008]"
        style={{ left: 'var(--wipe-position, 50%)' }}
      />
      <div
        role="slider"
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={position}
        aria-valuetext={`A ${position}% · B ${100 - position}%`}
        tabIndex={0}
        className="absolute top-1/2 z-[3] flex size-11 -translate-x-1/2 -translate-y-1/2 touch-none select-none items-center justify-center rounded-full bg-neutral-900/90 text-white ring-1 ring-white/75 shadow-md cursor-ew-resize focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
        style={{ left: 'clamp(22px, var(--wipe-position, 50%), calc(100% - 22px))' }}
        onPointerDown={start}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={keyDown}
      >
        <ChevronsLeftRight aria-hidden="true" className="size-5" />
      </div>
    </>
  );
}
