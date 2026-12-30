/**
 * 图片对比主组件
 *
 * 核心功能：
 * 1. 左右并排显示两张图片进行对比
 * 2. 支持拖拽上传、点击上传、粘贴上传
 * 3. 同步/独立缩放和平移
 * 4. 多种交互方式：鼠标拖拽、滚轮缩放、触控板手势
 * 5. 深色模式支持
 * 6. 国际化支持
 */

'use client';

import type React from 'react';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, ImageIcon, X, Loader2, Languages, CheckCircle, AlertCircle, Info, HelpCircle, Lock, Unlock, Play, Pause, Volume2, VolumeX, Columns2, Ellipsis } from 'lucide-react';
import { useGesture } from '@use-gesture/react';
import { Button } from '@/components/ui/button';
import LiquidGlass from '@/components/ui/liquid-glass';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { HelpModal } from '@/components/help-modal';
import { SwipeDivider } from '@/components/swipe-divider';
import { advanceAnimation, clampTime, frameIndexAtTime, linkedSeekTime, setPlaying, type AnimationMetadata, type PlaybackState } from '@/lib/animation';
import { AnimationSession } from '@/lib/animation-session';
import { getMediaDisplayStyles, isSvgFile, type ViewState } from '@/lib/media-display';
import { GITHUB_REPOSITORY } from '@/lib/site';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { useLoadingVisibility } from '@/lib/use-loading-visibility';
import type { Translations } from '@/lib/locales';

const MOBILE_MORE_ITEM_CLASS = 'grid h-10 grid-cols-[1.125rem_minmax(0,1fr)] justify-items-start gap-2.5 px-3 text-left';

// 面板与开场状态共用的文件范围，保证两处接受的格式完全一致。
const ACCEPTED_MEDIA_TYPES = 'image/*,video/*,.gif,.png,.apng,.webp,.svg';

/**
 * 演示样本
 *
 * 同一张照片的两种编码质量：几何完全一致，差异只来自压缩，
 * 所以同步平移时看到的区别就是画质本身。
 * 照片来自 Unsplash（Picsum 分发），许可见 public/samples/README.md。
 */
const SAMPLE_PAIRS: ReadonlyArray<{ side: PanelSide; path: string; fileName: string }> = [
  { side: 'left', path: '/samples/original.jpg', fileName: 'original.jpg' },
  { side: 'right', path: '/samples/recompressed.jpg', fileName: 'recompressed.jpg' }
];

// GitHub's Octicons mark-github-16, rendered locally to inherit the toolbar color.
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false" className="size-4">
      <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
    </svg>
  );
}

/**
 * 媒体信息接口
 */
interface MediaInfo {
  src: string;        // 媒体 URL（Blob URL）
  fileName: string;   // 原始文件名
  width: number;      // 原始宽度
  height: number;     // 原始高度
  baseScale: number;  // 基础缩放比例（使媒体适应容器）
  type: 'image' | 'animation' | 'video'; // 媒体类型
  isSvg: boolean;     // SVG 使用实际尺寸缩放，保留矢量清晰度
  animation?: AnimationMetadata;
  animationSession?: AnimationSession;
}

/**
 * 视频控制接口
 */
interface DynamicControls extends PlaybackState {
  isMuted: boolean;
}

type KeyboardMediaMode = 'none' | 'image' | 'dynamic';
type PanelSide = 'left' | 'right';

interface DragMemo {
  x: number;
  y: number;
  blocked: boolean;
}

const IMAGE_KEYBOARD_PAN_STEP = 32;
const DYNAMIC_STEP = 0.5;
const FILE_NAME_HEAD_LEN = 14;
const FILE_NAME_TAIL_LEN = 10;
const FILE_NAME_FONT = '12px ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
// 预留尺寸 chip（含 A/B 前缀）与两侧内边距占用的宽度。
const FILE_NAME_BUDGET_PADDING = 108;

const textMeasureCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;

function measureTextWidth(text: string, font: string) {
  const context = textMeasureCanvas?.getContext('2d');
  if (!context) {
    return text.length * 8;
  }

  context.font = font;
  return context.measureText(text).width;
}

function fitFileNameToWidth(fileName: string, maxWidth: number, font: string) {
  if (!fileName) {
    return '';
  }

  if (maxWidth <= 0) {
    return fileName;
  }

  if (measureTextWidth(fileName, font) <= maxWidth) {
    return fileName;
  }

  const lastDotIndex = fileName.lastIndexOf('.');
  const hasExtension = lastDotIndex > 0 && lastDotIndex < fileName.length - 1;
  const baseName = hasExtension ? fileName.slice(0, lastDotIndex) : fileName;
  const extension = hasExtension ? fileName.slice(lastDotIndex) : '';
  const ellipsis = '…';

  if (measureTextWidth(ellipsis + extension, font) >= maxWidth) {
    let tailLength = Math.max(1, fileName.length - 1);

    while (tailLength > 1) {
      const candidate = `${ellipsis}${fileName.slice(-tailLength)}`;
      if (measureTextWidth(candidate, font) <= maxWidth) {
        return candidate;
      }
      tailLength -= 1;
    }

    return ellipsis;
  }

  let headLength = Math.min(FILE_NAME_HEAD_LEN, baseName.length);
  let tailLength = Math.min(FILE_NAME_TAIL_LEN, baseName.length - headLength);

  if (tailLength <= 0) {
    tailLength = Math.min(FILE_NAME_TAIL_LEN, Math.max(baseName.length - 1, 1));
    headLength = Math.max(baseName.length - tailLength, 1);
  }

  const minHeadLength = Math.min(3, Math.max(baseName.length - 1, 1));
  const minTailLength = Math.min(3, Math.max(baseName.length - 1, 1));

  while (headLength >= minHeadLength && tailLength >= minTailLength) {
    const candidate = `${baseName.slice(0, headLength)}${ellipsis}${baseName.slice(-tailLength)}${extension}`;
    if (measureTextWidth(candidate, font) <= maxWidth) {
      return candidate;
    }

    if (headLength > minHeadLength) {
      headLength -= 1;
    } else if (tailLength > minTailLength) {
      tailLength -= 1;
    } else {
      break;
    }
  }

  return `${ellipsis}${extension || fileName.slice(-Math.min(fileName.length, FILE_NAME_TAIL_LEN))}`;
}

/**
 * 媒体在面板内“适配”时的缩放比例
 *
 * 桌面左右分栏、移动端上下堆叠，都先给两侧各留 32px 呼吸位。
 * 尺寸变化（旋转、拖窗口）后重新计算，避免画面被裁切或缩成一小块。
 */
function calculateFitScale(canvasWidth: number, canvasHeight: number, mediaWidth: number, mediaHeight: number) {
  if (canvasWidth <= 0 || canvasHeight <= 0 || mediaWidth <= 0 || mediaHeight <= 0) {
    return 1;
  }

  const isDesktop = canvasWidth >= 768;
  const availableWidth = (isDesktop ? canvasWidth / 2 : canvasWidth) - 32;
  const availableHeight = (isDesktop ? canvasHeight : canvasHeight / 2) - 32;

  return Math.min(availableWidth / mediaWidth, availableHeight / mediaHeight, 1);
}

function isTouchInput(event: Event) {
  if (typeof PointerEvent !== 'undefined' && event instanceof PointerEvent) {
    return event.pointerType === 'touch';
  }

  return typeof TouchEvent !== 'undefined' && event instanceof TouchEvent;
}

function isGestureBlockedTarget(target: EventTarget | null) {
  return target instanceof Element && target.closest('[data-gesture-blocker="true"]') !== null;
}

function isDynamicProgressTarget(target: EventTarget | null): target is HTMLInputElement {
  return target instanceof HTMLInputElement && target.dataset.dynamicProgress === 'true';
}

function getDynamicProgressSide(target: EventTarget | null): PanelSide | null {
  if (!isDynamicProgressTarget(target)) {
    return null;
  }

  const side = target.dataset.dynamicSide;
  return side === 'left' || side === 'right' ? side : null;
}

function cancelledError() {
  return new DOMException('Upload cancelled', 'AbortError');
}

function isVideoFile(file: File) {
  return file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name);
}

function isSupportedMediaFile(file: File) {
  return file.type.startsWith('image/') || isVideoFile(file) || /\.(gif|png|apng|webp|jpe?g|bmp|avif|svg)$/i.test(file.name);
}

function isAnimationCandidate(file: File) {
  return ['image/gif', 'image/png', 'image/apng', 'image/webp'].includes(file.type) || /\.(gif|png|apng|webp)$/i.test(file.name);
}

function loadDimensions(url: string, isVideo: boolean, signal: AbortSignal): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve, reject) => {
    const element = isVideo ? document.createElement('video') : new Image();
    const cleanup = () => {
      element.onload = null;
      element.onerror = null;
      if (element instanceof HTMLVideoElement) { element.onloadedmetadata = null; }
      signal.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      cleanup();
      element.removeAttribute('src');
      reject(cancelledError());
    };
    if (signal.aborted) { onAbort(); return; }
    signal.addEventListener('abort', onAbort, { once: true });
    element.onerror = () => { cleanup(); reject(new Error('media-load-failed')); };
    if (element instanceof HTMLVideoElement) {
      element.preload = 'metadata';
      element.onloadedmetadata = () => {
        const result = { width: element.videoWidth, height: element.videoHeight, duration: element.duration };
        cleanup();
        resolve(result);
      };
    } else {
      element.onload = () => {
        const result = { width: element.naturalWidth, height: element.naturalHeight, duration: 0 };
        cleanup();
        resolve(result);
      };
    }
    element.src = url;
  });
}

/**
 * 媒体面板属性接口
 */
interface MediaPanelProps {
  media: MediaInfo | null;                    // 媒体信息
  onUpload: (file: File) => void;            // 上传回调
  onDelete: () => void;                      // 删除回调
  viewState: ViewState;                      // 视图状态
  onViewChange: (state: ViewState) => void;  // 视图变化回调
  side: PanelSide;                           // 面板侧别
  label: string;                             // 面板标签（'A' 或 'B'）
  hint: string;                              // 空面板上的提示文案
  isLoading: boolean;                        // 是否正在加载
  t: Translations;                           // 翻译文本
  activeTouchCountRef: { current: number };  // 当前页面触摸点数量
  onActivate: () => void;                    // 激活当前面板
  dynamicControls?: DynamicControls;         // 动态媒体控制状态
  onDynamicControlChange?: (controls: Partial<DynamicControls>) => void;
  onTogglePlay?: (side: PanelSide) => void;  // 按侧播放/暂停
  onSeek?: (time: number) => void;           // 按比例同步拖动进度条
  onAnimationError: (error: Error) => void;
  wipeScale?: number;
  /** 当前面板尺寸下的适配比例（随窗口变化重算） */
  baseScale: number;
  /** 媒体是否铺满面板：此时浮层落在照片上，需要切换成深色底 */
  onMedia: boolean;
}

/**
 * 媒体面板组件
 *
 * 功能：
 * - 显示图片/视频或上传提示
 * - 处理拖拽上传
 * - 处理手势交互（拖拽、缩放、滚轮）
 * - 显示媒体尺寸信息
 * - 提供删除按钮
 * - 提供视频播放控制
 */
function MediaPanel({ media, onUpload, onDelete, viewState, onViewChange, side, label, hint, isLoading, t, activeTouchCountRef, onActivate, dynamicControls, onDynamicControlChange, onTogglePlay, onSeek, onAnimationError, wipeScale, baseScale, onMedia }: MediaPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dynamicControlsRef = useRef(dynamicControls);
  dynamicControlsRef.current = dynamicControls;
  const animationCallbacksRef = useRef({ onAnimationError, onDynamicControlChange });
  const drawnFrameRef = useRef(-1);
  const drawnMediaRef = useRef<MediaInfo | null>(null);
  const [panelWidth, setPanelWidth] = useState(0);
  // 动图首帧尚未绘制的标记：仅在此期间显示“正在处理”遮罩，
  // 播放/拖动过程中的逐帧解码不驱动遮罩，避免按帧频闪烁。
  const [firstFramePending, setFirstFramePending] = useState(false);

  /**
   * 处理拖拽上传
   */
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      onActivate();
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file && isSupportedMediaFile(file)) {
        onUpload(file);
      }
    },
    [onActivate, onUpload]
  );

  /**
   * 处理文件选择上传
   */
  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onActivate();
      const file = e.target.files?.[0];
      if (file) {
        onUpload(file);
      }
      e.target.value = '';
    },
    [onActivate, onUpload]
  );

  /** 同步视频状态到 DOM。 */
  useEffect(() => {
    if (media?.type === 'video' && videoRef.current && dynamicControls) {
      if (dynamicControls.isPlaying && videoRef.current.paused) {
        videoRef.current.play().catch(() => onDynamicControlChange?.({ isPlaying: false }));
      } else if (!dynamicControls.isPlaying && !videoRef.current.paused) {
        videoRef.current.pause();
      }

      if (Math.abs(videoRef.current.currentTime - dynamicControls.currentTime) > 0.1) {
        videoRef.current.currentTime = dynamicControls.currentTime;
      }

      videoRef.current.muted = dynamicControls.isMuted;
    }
  }, [media?.type, dynamicControls, onDynamicControlChange]);

  /** 动图按实际经过时间播放，不改变文件中的帧时长。 */
  useEffect(() => {
    if (media?.type !== 'animation' || !media.animation || !dynamicControls?.isPlaying || !onDynamicControlChange) { return; }
    let frameRequest = 0;
    let lastTimestamp: number | null = null;
    const tick = (timestamp: number) => {
      if (lastTimestamp !== null) {
        const current = dynamicControlsRef.current;
        if (current?.isPlaying) {
          const next = advanceAnimation(current, (timestamp - lastTimestamp) / 1000, media.animation!.loopCount);
          dynamicControlsRef.current = { ...current, ...next };
          onDynamicControlChange(next);
          if (!next.isPlaying) { return; }
        }
      }
      lastTimestamp = timestamp;
      frameRequest = requestAnimationFrame(tick);
    };
    frameRequest = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRequest);
  }, [media, dynamicControls?.isPlaying, onDynamicControlChange]);

  // 回调随语言、联动状态更新，但不能因此重新消费会话的首帧。
  useEffect(() => {
    animationCallbacksRef.current = { onAnimationError, onDynamicControlChange };
  }, [onAnimationError, onDynamicControlChange]);

  /** 首帧和后续画面均由会话持有，绘制后立即关闭 ImageBitmap。 */
  useEffect(() => {
    if (media?.type !== 'animation' || !media.animationSession || !canvasRef.current) {
      drawnMediaRef.current = null;
      drawnFrameRef.current = -1;
      setFirstFramePending(false);
      return;
    }
    // 仅新媒体初始化遮罩；Strict Mode 重入时保留已绘制的首帧状态。
    if (drawnMediaRef.current !== media) {
      drawnMediaRef.current = media;
      drawnFrameRef.current = -1;
      setFirstFramePending(true);
    }
    const handleError = (error: Error) => {
      setFirstFramePending(false);
      animationCallbacksRef.current.onDynamicControlChange?.({ isPlaying: false });
      animationCallbacksRef.current.onAnimationError(error);
    };
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) {
      handleError(new Error('animation-resource-error'));
      return;
    }
    const drawFrame = (bitmap: ImageBitmap, index: number) => {
      try {
        if (drawnMediaRef.current === media && canvasRef.current === canvas) {
          // 会话输出已合成的完整帧，透明像素也必须替换旧内容。
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0);
          drawnFrameRef.current = index;
          setFirstFramePending(false);
        }
      } finally {
        bitmap.close();
      }
    };
    const first = media.animationSession.takeFirstFrame();
    if (first) { drawFrame(first, 0); }
    return media.animationSession.subscribe(drawFrame, handleError);
  }, [media]);

  // 仅负责请求目标帧：解码期间画布保留上一帧，不切换 loading 状态，
  // 否则播放或拖动进度条时遮罩会按帧率反复明灭，造成屏幕闪烁。
  useEffect(() => {
    if (media?.type !== 'animation' || !media.animation || !media.animationSession) { return; }
    const index = frameIndexAtTime(media.animation.durations, dynamicControls?.currentTime ?? 0);
    if (index !== drawnFrameRef.current) {
      media.animationSession.requestFrame(index);
    }
  }, [media, dynamicControls?.currentTime]);

  /**
   * 监听面板宽度变化，用于计算文件名可用宽度
   */
  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const updateWidth = () => {
      setPanelWidth(element.clientWidth);
    };

    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const fileName = useMemo(() => {
    if (!media) {
      return '';
    }

    return fitFileNameToWidth(media.fileName, Math.max(0, panelWidth - FILE_NAME_BUDGET_PADDING), FILE_NAME_FONT);
  }, [media, panelWidth]);

  /**
   * 使用 @use-gesture/react 处理手势交互
   */
  useGesture(
    {
      // 拖拽处理：平移媒体
      onDrag: ({ first, movement: [mx, my], memo, event }) => {
        if (!media) { return memo; }
        if (isGestureBlockedTarget(event.target)) {
          return first || !memo ? { x: viewState.offsetX, y: viewState.offsetY, blocked: true } : memo;
        }

        const isMultiTouchDrag = isTouchInput(event) && activeTouchCountRef.current > 1;
        const currentMemo: DragMemo = first || !memo
          ? { x: viewState.offsetX, y: viewState.offsetY, blocked: isMultiTouchDrag }
          : memo;

        if (isMultiTouchDrag) {
          currentMemo.blocked = true;
        }

        if (currentMemo.blocked) {
          return currentMemo;
        }

        if (first) {
          currentMemo.x = viewState.offsetX;
          currentMemo.y = viewState.offsetY;
        }

        onViewChange({
          ...viewState,
          offsetX: currentMemo.x + mx,
          offsetY: currentMemo.y + my
        });
        return currentMemo;
      },
      // 捏合缩放处理：以捏合中心点为基准缩放
      onPinch: ({ first, origin: [ox, oy], movement: [ms], memo, event }) => {
        if (!media) { return; }
        if (isGestureBlockedTarget(event.target)) { return memo; }
        event.preventDefault();

        if (first) {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) { return { initialScale: viewState.scale, initialOffset: { x: 0, y: 0 }, mouseX: 0, mouseY: 0 }; }

          const mouseX = ox - rect.left - rect.width / 2;
          const mouseY = oy - rect.top - rect.height / 2;

          return {
            initialScale: viewState.scale,
            initialOffset: { x: viewState.offsetX, y: viewState.offsetY },
            mouseX,
            mouseY
          };
        }

        const { initialScale, initialOffset, mouseX, mouseY } = memo;
        const newScale = Math.min(Math.max(initialScale * ms, 0.1), 10);
        const scaleDiff = newScale / initialScale;

        // 计算新的偏移量，使缩放以捏合中心为基准
        const newOffsetX = mouseX - (mouseX - initialOffset.x) * scaleDiff;
        const newOffsetY = mouseY - (mouseY - initialOffset.y) * scaleDiff;

        onViewChange({
          scale: newScale,
          offsetX: newOffsetX,
          offsetY: newOffsetY
        });

        return memo;
      },
      // 滚轮处理：区分触控板平移和鼠标滚轮缩放
      onWheel: ({ event, delta: [dx, dy] }) => {
        if (!media) { return; }
        if (isGestureBlockedTarget(event.target)) { return; }
        if (event.ctrlKey) { return; }

        // 水平滚动时阻止默认行为
        if (Math.abs(dx) > Math.abs(dy)) {
          event.preventDefault();
        }

        // 判断是触控板还是鼠标滚轮
        const isTrackpad = Math.abs(dy) < 40;

        if (isTrackpad) {
          // 触控板：平移内容
          event.preventDefault();
          onViewChange({
            ...viewState,
            offsetX: viewState.offsetX - dx,
            offsetY: viewState.offsetY - dy
          });
        } else {
          // 鼠标滚轮：以光标为中心缩放
          event.preventDefault();
          const delta = dy > 0 ? 0.9 : 1.1;
          const newScale = Math.min(Math.max(viewState.scale * delta, 0.1), 10);

          const rect = containerRef.current?.getBoundingClientRect();
          if (rect) {
            const mouseX = event.clientX - rect.left - rect.width / 2;
            const mouseY = event.clientY - rect.top - rect.height / 2;

            const scaleDiff = newScale / viewState.scale;
            const newOffsetX = mouseX - (mouseX - viewState.offsetX) * scaleDiff;
            const newOffsetY = mouseY - (mouseY - viewState.offsetY) * scaleDiff;

            onViewChange({
              scale: newScale,
              offsetX: newOffsetX,
              offsetY: newOffsetY
            });
          }
        }
      }
    },
    {
      target: containerRef,
      eventOptions: { passive: false },
      enabled: !!media
    }
  );

  const wipe = wipeScale !== undefined;
  // 不复制已裁切的 A/B 图层；动态素材只在暂停且尺寸可控时作为光学取样源。
  const sampleBackdrop = !wipe && !isLoading && !!media && (
    media.type === 'image' || (
      !firstFramePending && !!dynamicControls?.duration && !dynamicControls.isPlaying &&
      (media.animation?.renderWidth ?? media.width) * (media.animation?.renderHeight ?? media.height) <= 1_048_576
    )
  );
  const displayStyles = media ? getMediaDisplayStyles(media, viewState, wipeScale ?? baseScale) : null;
  const wipeClip = side === 'left'
    ? 'inset(0 calc(100% - var(--wipe-position, 50%)) 0 0)'
    : 'inset(0 0 0 var(--wipe-position, 50%))';

  // 遮罩状态做延迟展示与最短展示时长处理，避免短解码任务造成屏幕闪烁。
  const showProcessing = useLoadingVisibility(isLoading || (firstFramePending && media?.type === 'animation'));

  return (
    <div
      ref={containerRef}
      className={cn(
        'h-full relative overflow-hidden',
        wipe && 'pointer-events-none',
        media ? 'cursor-grab active:cursor-grabbing' : '',
        isLoading && 'cursor-wait'
      )}
      style={{ touchAction: 'none' }}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      onPointerDown={() => onActivate()}
      onFocusCapture={() => onActivate()}
    >
      {media ? (
        <>
          {/* 只裁切媒体和画布手势层；视频控件和文件信息仍独立可见。 */}
          <div
            data-media-layer={label}
            className="pointer-events-auto absolute inset-0 overflow-hidden"
            style={wipe ? { clipPath: wipeClip } : undefined}
          >
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={displayStyles?.container}
            >
              {media.type === 'image' ? (
                <img
                  data-glisse-backdrop={sampleBackdrop ? '' : undefined}
                  src={media.src}
                  alt={label}
                  className="max-w-none select-none pointer-events-none"
                  style={displayStyles?.image}
                  draggable={false}
                />
              ) : media.type === 'animation' ? (
                <canvas
                  data-glisse-backdrop={sampleBackdrop ? '' : undefined}
                  ref={canvasRef}
                  width={media.animation?.renderWidth}
                  height={media.animation?.renderHeight}
                  style={{ width: media.width, height: media.height }}
                  className="max-w-none select-none pointer-events-none"
                  aria-label={label}
                  role="img"
                />
              ) : (
                <video
                  data-glisse-backdrop={sampleBackdrop ? '' : undefined}
                  ref={videoRef}
                  src={media.src}
                  className="max-w-none select-none pointer-events-none"
                  muted={dynamicControls?.isMuted}
                  playsInline
                  onLoadedMetadata={(e) => {
                    if (onDynamicControlChange) {
                      onDynamicControlChange({ duration: e.currentTarget.duration });
                    }
                  }}
                  onTimeUpdate={() => {
                    if (onDynamicControlChange && videoRef.current) {
                      onDynamicControlChange({ currentTime: videoRef.current.currentTime });
                    }
                  }}
                  onEnded={() => {
                    if (onDynamicControlChange) {
                      onDynamicControlChange({ isPlaying: false, currentTime: dynamicControlsRef.current?.duration || 0 });
                    }
                  }}
                />
              )}
            </div>

          </div>

          {/* 动态媒体控制栏 */}
          {media.type !== 'image' && dynamicControls && onDynamicControlChange && (
            <div
              data-gesture-blocker="true"
              className={cn(
                'pointer-events-auto absolute bottom-12 -translate-x-1/2 z-20 flex items-center gap-2',
                wipe ? (side === 'left' ? 'left-1/4' : 'left-3/4') : 'left-1/2'
              )}
            >
              <LiquidGlass
                radius={12}
                frost={0.1}
                className={cn('flex items-center gap-2 px-3 py-1.5 transition-colors', onMedia && 'bg-neutral-900/70')}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn('focus-on-media h-7 w-7', onMedia ? 'text-white' : 'text-neutral-800 dark:text-white')}
                  aria-label={dynamicControls.isPlaying ? t.pause : t.play}
                  onClick={(e) => {
                    e.stopPropagation();
                    onActivate();
                    onTogglePlay?.(side);
                  }}
                >
                  {dynamicControls.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>

                <div className={cn('flex flex-col gap-1', wipe ? 'w-[clamp(2rem,12vw,8rem)]' : 'w-32')}>
                  <input
                    data-dynamic-progress="true"
                    data-dynamic-side={side}
                    type="range"
                    min={0}
                    max={dynamicControls.duration || 100}
                    step={0.01}
                    value={dynamicControls.currentTime}
                    aria-label={t.playbackProgress}
                    aria-valuetext={`${dynamicControls.currentTime.toFixed(1)}s / ${(dynamicControls.duration || 0).toFixed(1)}s`}
                    onChange={(e) => {
                      onActivate();
                      onSeek?.(parseFloat(e.target.value));
                    }}
                    onPointerUp={(e) => {
                      // 拖动后释放焦点，避免空格键继续操作进度条。
                      e.currentTarget.blur();
                    }}
                    onTouchEnd={(e) => {
                      e.currentTarget.blur();
                    }}
                    className={cn('media-scrub focus-on-media w-full rounded-md', onMedia && 'scrub-on-dark')}
                  />
                </div>

                {media.type === 'video' && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn('focus-on-media h-7 w-7', onMedia ? 'text-white' : 'text-neutral-800 dark:text-white')}
                    aria-label={dynamicControls.isMuted ? t.unmute : t.mute}
                    onClick={(e) => {
                      e.stopPropagation();
                      onActivate();
                      onDynamicControlChange({ isMuted: !dynamicControls.isMuted });
                    }}
                  >
                    {dynamicControls.isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </Button>
                )}
              </LiquidGlass>
            </div>
          )}

          {/* 底部信息栏：同一容器内排布，避免长文件名覆盖分辨率。 */}
          <div className={cn(
            'pointer-events-none absolute bottom-3 flex items-end justify-between gap-2',
            side === 'right' && (wipe ? 'flex-row-reverse' : 'md:flex-row-reverse'),
            !wipe ? 'left-3 right-3' : side === 'left' ? 'left-3 right-[calc(50%+0.375rem)]' : 'left-[calc(50%+0.375rem)] right-3'
          )}>
            {/* 媒体尺寸信息：A/B 前缀在两种模式下都保留，提示文案里的 A、B 才有对应物 */}
            <LiquidGlass
              radius={12}
              frost={0.1}
              containerClassName="shrink-0"
              className={cn(
                'px-3 py-1.5 text-xs font-mono transition-colors',
                wipe && 'px-2',
                // 画面铺满面板后 chip 落在照片上，深色底 + 白字才能读清。
                onMedia ? 'bg-neutral-900/70 text-white' : 'text-neutral-800 dark:text-white'
              )}
            >
              <span className="mr-1.5 font-semibold">{label}</span>
              {media.width} × {media.height} {media.type !== 'image' && `(${(dynamicControls?.currentTime ?? 0).toFixed(1)}s / ${(dynamicControls?.duration ?? 0).toFixed(1)}s)`}
            </LiquidGlass>
            {/* 文件名信息 */}
            <LiquidGlass
              radius={12}
              frost={0.1}
              containerClassName="min-w-0 max-w-full shrink"
              className={cn(
                'px-3 py-1.5 text-xs transition-colors',
                onMedia ? 'bg-neutral-900/70 text-white' : 'text-neutral-800 dark:text-white'
              )}
            >
              <span
                className="block max-w-full truncate"
                title={media.fileName}
              >
                {fileName}
              </span>
            </LiquidGlass>
          </div>
          {/* 删除按钮 */}
          <LiquidGlass
            radius={8}
            frost={0.1}
            containerClassName={cn(
              'focus-on-media pointer-events-auto absolute z-20 h-7 w-7 transition-colors',
              onMedia && 'bg-neutral-900/70',
              // 移动端顶部工具栏会覆盖上方面板，A 面板删除按钮需要避开。
              label === 'A' ? 'left-3 top-16 md:top-3' : wipe ? 'right-3 top-16 md:top-3' : 'left-3 top-3 md:left-auto md:right-3'
            )}
          >
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                'h-full w-full rounded-none border-none bg-transparent shadow-none',
                onMedia
                  ? 'text-white/85 hover:bg-white/15 hover:text-white'
                  : 'text-neutral-600 hover:bg-white/20 hover:text-neutral-900 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white'
              )}
              aria-label={t.deleteMedia}
              data-gesture-blocker="true"
              onClick={onDelete}
            >
              <X className="h-4 w-4" />
            </Button>
          </LiquidGlass>
        </>
      ) : !isLoading ? (
        /* 上传提示 */
        <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="h-10 w-10 opacity-40" />
            <div className="text-center">
              <p className="text-sm">{hint}</p>
            </div>
          </div>
          <input type="file" accept={ACCEPTED_MEDIA_TYPES} className="hidden" onChange={handleFileInput} />
        </label>
      ) : null}
      {showProcessing && (
        <div
          className={cn(
            'absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 select-none pointer-events-none',
            'bg-background/40 motion-safe:animate-in motion-safe:fade-in duration-200'
          )}
        >
          <Loader2 className="h-10 w-10 animate-spin text-neutral-600 dark:text-white/70" />
          <p className="text-sm text-neutral-600 dark:text-white/70">{t.processing}</p>
        </div>
      )}
    </div>
  );
}

/**
 * 开场状态属性
 */
interface EmptyStageProps {
  t: Translations;                      // 翻译文本
  onFiles: (files: File[]) => void;     // 选中或拖入的文件
  onSample: () => void;                 // 载入演示样本
  sampleLoading: boolean;               // 样本正在载入
  loading: boolean;                     // 首个文件正在解码
}

/**
 * 开场状态组件
 *
 * 两侧都没有媒体时，画布不分裂成 A/B，而是一块完整的面：
 * 说清这是什么工具，给一个入口（一次可选两张），并允许直接试样本。
 * 只有媒体真正载入后，画布才裂成左右两栏——分割本身就是「可以对比了」的信号。
 */
function EmptyStage({ t, onFiles, onSample, sampleLoading, loading }: EmptyStageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDropActive, setIsDropActive] = useState(false);

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDropActive(false);
    const files = Array.from(event.dataTransfer.files).filter(isSupportedMediaFile);
    if (files.length > 0) {
      onFiles(files);
    }
  }, [onFiles]);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDropActive(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    // 只在真正离开整块面时收起高亮，避免在子元素之间移动时闪烁。
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDropActive(false);
  }, []);

  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter(isSupportedMediaFile);
    if (files.length > 0) {
      onFiles(files);
    }
    event.target.value = '';
  }, [onFiles]);

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-background px-6 py-10"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      {/* 拖拽悬停时整块面给出接受文件的反馈。 */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-3 rounded-2xl border border-dashed transition-colors duration-150 md:inset-5',
          isDropActive ? 'border-foreground/30 bg-foreground/[0.03]' : 'border-transparent'
        )}
      />
      <div className="relative flex w-full max-w-[34rem] flex-col items-center text-center">
        <h1 className="text-balance text-[clamp(1.5rem,2.9vw,2.5rem)] font-medium leading-[1.2] tracking-tight text-foreground">
          {t.openTitle}
        </h1>
        <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground md:text-base">
          {t.openBody}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-1 gap-y-2">
          <Button
            size="lg"
            id="choose-media-button"
            className="h-10 min-w-[8.5rem] px-5 text-[0.9375rem]"
            onClick={() => inputRef.current?.click()}
            disabled={loading || sampleLoading}
          >
            {loading && !sampleLoading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {loading && !sampleLoading ? t.processing : t.openChoose}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            id="sample-media-button"
            className="h-10 px-4 text-[0.9375rem] text-muted-foreground hover:text-foreground"
            onClick={onSample}
            disabled={loading || sampleLoading}
          >
            {sampleLoading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {sampleLoading ? t.processing : t.openSample}
          </Button>
        </div>
        <p className="mt-7 text-xs text-muted-foreground">{t.openFormats}</p>
        <p className="mt-2 text-xs text-muted-foreground">{t.helpDetailPrivacy}</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_MEDIA_TYPES}
          className="hidden"
          onChange={handleInputChange}
        />
      </div>
    </div>
  );
}

/**
 * 状态提示卡片
 *
 * 只负责呈现；播报交给外层常驻的 live region，避免提示挂载/卸载时漏读。
 */
function ToastCard({ message, type }: { message: string; type: 'success' | 'error' | 'info' }) {
  return (
    <LiquidGlass
      radius={16}
      frost={0.15}
      containerClassName="pointer-events-none max-w-full motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2"
      className={cn(
        'flex min-w-[280px] items-center justify-center gap-2 px-4 py-3',
        type === 'success'
          ? 'text-green-700 dark:text-green-300'
          : type === 'error'
            ? 'text-red-700 dark:text-red-300'
            : 'text-foreground'
      )}
    >
      {type === 'success' ? (
        <CheckCircle className="h-4 w-4" />
      ) : type === 'error' ? (
        <AlertCircle className="h-4 w-4" />
      ) : (
        <Info className="h-4 w-4" />
      )}
      <span className="text-sm font-medium">{message}</span>
    </LiquidGlass>
  );
}

/**
 * 图片对比主组件
 *
 * 功能：
 * - 管理左右两张图片的状态
 * - 控制同步/独立模式
 * - 处理上传、删除、清空等操作
 * - 提供缩放、重置等控制功能
 * - 支持粘贴上传
 * - 显示帮助模态框
 */
export function ImageCompare() {
  const { t, locale, setLocale } = useI18n();
  // 左右媒体状态
  const [leftMedia, setLeftMedia] = useState<MediaInfo | null>(null);
  const [rightMedia, setRightMedia] = useState<MediaInfo | null>(null);
  const [wipeEnabled, setWipeEnabled] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const canWipe = !!(leftMedia && rightMedia);
  const wipe = wipeEnabled && canWipe;
  // 叠放时按同一比例缩放，避免不同尺寸各自铺满造成虚假的细节差异。
  const wipeScale = wipe && leftMedia && rightMedia && canvasSize.width > 32 && canvasSize.height > 32
    ? Math.min(1, (canvasSize.width - 32) / Math.max(leftMedia.width, rightMedia.width),
      (canvasSize.height - 32) / Math.max(leftMedia.height, rightMedia.height))
    : wipe ? 1 : undefined;

  // 动图和视频的控制状态（每侧独立）
  const [leftDynamicControls, setLeftDynamicControls] = useState<DynamicControls | undefined>(undefined);
  const [rightDynamicControls, setRightDynamicControls] = useState<DynamicControls | undefined>(undefined);

  // 加载状态
  const [leftLoading, setLeftLoading] = useState(false);
  const [rightLoading, setRightLoading] = useState(false);
  // 样本正在下载与解码
  const [sampleLoading, setSampleLoading] = useState(false);

  // Toast 消息状态
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  /**
   * 显示 Toast
   *
   * 单一定时器：新提示会取消上一条的计时，避免第二条被提前清掉；
   * 卸载时清理，避免离开页面后仍触发状态更新。
   */
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // 帮助模态框显示状态
  const [showHelp, setShowHelp] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMore) { return; }
    const desktop = window.matchMedia('(min-width: 768px)');
    const closeOnDesktop = () => { if (desktop.matches) { setShowMore(false); } };
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !moreButtonRef.current?.contains(event.target) &&
          !moreMenuRef.current?.contains(event.target)) { setShowMore(false); }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowMore(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [showMore]);

  // 同步模式状态
  const [isSynced, setIsSynced] = useState(true);
  const isSyncedRef = useRef(isSynced);
  isSyncedRef.current = isSynced;
  const [activePanel, setActivePanel] = useState<PanelSide>('left');

  const leftHasDynamic = leftMedia?.type === 'video' || leftMedia?.type === 'animation';
  const rightHasDynamic = rightMedia?.type === 'video' || rightMedia?.type === 'animation';

  // 左右视图状态
  const [leftViewState, setLeftViewState] = useState<ViewState>({
    scale: 1,
    offsetX: 0,
    offsetY: 0
  });

  const [rightViewState, setRightViewState] = useState<ViewState>({
    scale: 1,
    offsetX: 0,
    offsetY: 0
  });
  const leftViewStateRef = useRef(leftViewState);
  const rightViewStateRef = useRef(rightViewState);

  useEffect(() => {
    leftViewStateRef.current = leftViewState;
  }, [leftViewState]);

  useEffect(() => {
    rightViewStateRef.current = rightViewState;
  }, [rightViewState]);

  /**
   * 判断当前键盘操作应控制的媒体类型
   */
  const getKeyboardMediaMode = useCallback((left: MediaInfo | null, right: MediaInfo | null): KeyboardMediaMode => {
    if (left?.type === 'animation' || left?.type === 'video' || right?.type === 'animation' || right?.type === 'video') { return 'dynamic'; }
    return left || right ? 'image' : 'none';
  }, []);

  /**
   * 处理单侧动态媒体控制变化
   */
  const handleLeftDynamicControlChange = useCallback((newControls: Partial<DynamicControls>) => {
    setLeftDynamicControls(prev => prev ? { ...prev, ...newControls } : prev);
  }, []);

  const handleRightDynamicControlChange = useCallback((newControls: Partial<DynamicControls>) => {
    setRightDynamicControls(prev => prev ? { ...prev, ...newControls } : prev);
  }, []);

  /**
   * 锁定时播放/暂停两侧；自然结束的一侧不影响另一侧。
   */
  const setAllDynamicPlayback = useCallback((shouldPlay: boolean) => {
    setLeftDynamicControls(prev => setPlaying(prev, shouldPlay));
    setRightDynamicControls(prev => setPlaying(prev, shouldPlay));
  }, []);

  const toggleAllDynamicPlayback = useCallback(() => {
    const shouldPlay = !(leftDynamicControls?.isPlaying || rightDynamicControls?.isPlaying);
    setAllDynamicPlayback(shouldPlay);
  }, [leftDynamicControls?.isPlaying, rightDynamicControls?.isPlaying, setAllDynamicPlayback]);

  /**
   * 按比例同步拖动进度条
   * 拖动一侧时，另一侧按相同比例跳转
   */
  const handleLeftSeek = useCallback((time: number) => {
    setLeftDynamicControls(prev => prev ? { ...prev, currentTime: clampTime(time, prev.duration), completedLoops: 0 } : prev);
    if (leftDynamicControls && rightDynamicControls) {
      const linkedTime = linkedSeekTime(time, leftDynamicControls.duration, rightDynamicControls.duration, isSynced);
      if (linkedTime === null) { return; }
      setRightDynamicControls(prev => prev ? {
        ...prev,
        currentTime: clampTime(linkedTime, prev.duration),
        completedLoops: 0
      } : prev);
    }
  }, [isSynced, leftDynamicControls, rightDynamicControls]);

  const handleRightSeek = useCallback((time: number) => {
    setRightDynamicControls(prev => prev ? { ...prev, currentTime: clampTime(time, prev.duration), completedLoops: 0 } : prev);
    if (leftDynamicControls && rightDynamicControls) {
      const linkedTime = linkedSeekTime(time, rightDynamicControls.duration, leftDynamicControls.duration, isSynced);
      if (linkedTime === null) { return; }
      setLeftDynamicControls(prev => prev ? {
        ...prev,
        currentTime: clampTime(linkedTime, prev.duration),
        completedLoops: 0
      } : prev);
    }
  }, [isSynced, leftDynamicControls, rightDynamicControls]);

  const handleTogglePlay = useCallback((side: PanelSide) => {
    if (isSynced) {
      toggleAllDynamicPlayback();
    } else {
      const setter = side === 'left' ? setLeftDynamicControls : setRightDynamicControls;
      setter(prev => setPlaying(prev, !prev?.isPlaying));
    }
  }, [isSynced, toggleAllDynamicPlayback]);

  const getKeyboardDynamicSide = useCallback((preferredSide?: PanelSide): PanelSide | null => {
    const side = preferredSide ?? activePanel;
    const hasPreferredDynamic = side === 'left' ? leftHasDynamic : rightHasDynamic;

    if (hasPreferredDynamic) {
      return side;
    }

    if (leftHasDynamic) {
      return 'left';
    }

    if (rightHasDynamic) {
      return 'right';
    }

    return null;
  }, [activePanel, leftHasDynamic, rightHasDynamic]);

  const toggleKeyboardDynamicPlayback = useCallback((preferredSide?: PanelSide) => {
    const side = getKeyboardDynamicSide(preferredSide);
    if (!side) {
      return;
    }

    handleTogglePlay(side);
  }, [getKeyboardDynamicSide, handleTogglePlay]);

  const seekKeyboardDynamic = useCallback((delta: number) => {
    const side = getKeyboardDynamicSide();
    if (!side) {
      return;
    }

    const controls = side === 'left' ? leftDynamicControls : rightDynamicControls;
    if (!controls) {
      return;
    }

    const nextTime = clampTime(controls.currentTime + delta, controls.duration);
    if (side === 'left') {
      handleLeftSeek(nextTime);
    } else {
      handleRightSeek(nextTime);
    }
  }, [getKeyboardDynamicSide, handleLeftSeek, handleRightSeek, leftDynamicControls, rightDynamicControls]);

  /**
   * 处理视图变化
   * 在同步模式下，一侧的新状态会直接同步到另一侧，避免变化量累计误差。
   */
  const handleViewChange = useCallback((side: PanelSide, newState: ViewState) => {
    setActivePanel(side);

    if (side === 'left') {
      leftViewStateRef.current = newState;
      setLeftViewState(newState);

      if (isSynced) {
        rightViewStateRef.current = newState;
        setRightViewState(newState);
      }
    } else {
      rightViewStateRef.current = newState;
      setRightViewState(newState);

      if (isSynced) {
        leftViewStateRef.current = newState;
        setLeftViewState(newState);
      }
    }
  }, [isSynced]);

  const containerRef = useRef<HTMLDivElement>(null);
  // 画布尺寸始终跟随窗口：适配比例按当前面板大小重算，旋转或缩放窗口后不会被裁切。
  useEffect(() => {
    const canvas = containerRef.current;
    if (!canvas) { return; }
    const update = () => {
      setCanvasSize((prev) => (
        prev.width === canvas.clientWidth && prev.height === canvas.clientHeight
          ? prev
          : { width: canvas.clientWidth, height: canvas.clientHeight }
      ));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const activeTouchIdsRef = useRef<Set<number>>(new Set());
  const activeTouchCountRef = useRef(0);

  // 管理 Blob URL，防止内存泄漏
  const objectUrlsRef = useRef<Set<string>>(new Set());

  // 使用 ref 存储媒体信息，避免闭包问题
  const leftMediaRef = useRef<MediaInfo | null>(null);
  const rightMediaRef = useRef<MediaInfo | null>(null);
  const uploadSequenceRef = useRef({ left: 0, right: 0 });
  const uploadControllerRef = useRef<{ left: AbortController | null; right: AbortController | null }>({ left: null, right: null });

  useEffect(() => {
    leftMediaRef.current = leftMedia;
  }, [leftMedia]);

  useEffect(() => {
    rightMediaRef.current = rightMedia;
  }, [rightMedia]);

  /**
   * 全局跟踪触摸点数量，避免两个面板同时触发单指拖拽造成同步冲突。
   */
  useEffect(() => {
    if (typeof PointerEvent === 'undefined') {
      const handleTouchChange = (event: TouchEvent) => {
        activeTouchCountRef.current = event.touches.length;
      };

      window.addEventListener('touchstart', handleTouchChange, { passive: true });
      window.addEventListener('touchmove', handleTouchChange, { passive: true });
      window.addEventListener('touchend', handleTouchChange, { passive: true });
      window.addEventListener('touchcancel', handleTouchChange, { passive: true });

      return () => {
        window.removeEventListener('touchstart', handleTouchChange);
        window.removeEventListener('touchmove', handleTouchChange);
        window.removeEventListener('touchend', handleTouchChange);
        window.removeEventListener('touchcancel', handleTouchChange);
      };
    }

    const updateTouchCount = () => {
      activeTouchCountRef.current = activeTouchIdsRef.current.size;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') {
        return;
      }

      activeTouchIdsRef.current.add(event.pointerId);
      updateTouchCount();
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') {
        return;
      }

      activeTouchIdsRef.current.delete(event.pointerId);
      updateTouchCount();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
      activeTouchIdsRef.current.clear();
      activeTouchCountRef.current = 0;
    };
  }, []);

  // 监听系统深色模式变化
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent) => {
      document.documentElement.classList.toggle('dark', e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  /** 新文件验证成功后再替换旧媒体，避免失败时丢失原画面。 */
  const handleUpload = useCallback(
    async(file: File, side: PanelSide) => {
      setActivePanel(side);
      uploadControllerRef.current[side]?.abort();
      const controller = new AbortController();
      uploadControllerRef.current[side] = controller;
      const sequence = ++uploadSequenceRef.current[side];
      if (side === 'left') { setLeftLoading(true); } else { setRightLoading(true); }
      const objectUrl = URL.createObjectURL(file);
      let committed = false;
      let animationSession: AnimationSession | null = null;
      try {
        let width: number;
        let height: number;
        let type: MediaInfo['type'];
        let duration = 0;
        let animation: AnimationMetadata | undefined;

        if (isVideoFile(file)) {
          const dimensions = await loadDimensions(objectUrl, true, controller.signal);
          ({ width, height, duration } = dimensions);
          type = 'video';
        } else {
          if (isAnimationCandidate(file)) {
            animationSession = await AnimationSession.create(file, controller.signal);
          }
          if (animationSession?.metadata) {
            animation = animationSession.metadata;
            width = animation.width;
            height = animation.height;
            duration = animation.duration;
            type = 'animation';
          } else {
            const dimensions = await loadDimensions(objectUrl, false, controller.signal);
            width = dimensions.width;
            height = dimensions.height;
            type = 'image';
          }
        }

        if (controller.signal.aborted || sequence !== uploadSequenceRef.current[side]) { throw cancelledError(); }
        if (!width || !height) { throw new Error('media-load-failed'); }
        const mediaInfo: MediaInfo = {
          src: objectUrl,
          fileName: file.name,
          width,
          height,
          baseScale: calculateFitScale(
            containerRef.current?.clientWidth ?? 0,
            containerRef.current?.clientHeight ?? 0,
            width,
            height
          ),
          type,
          isSvg: type === 'image' && isSvgFile(file),
          animation,
          animationSession: animationSession ?? undefined
        };
        const dynamicControls: DynamicControls | undefined = type === 'image' ? undefined : {
          isPlaying: false,
          currentTime: 0,
          duration,
          completedLoops: 0,
          isMuted: true
        };
        const oldMedia = side === 'left' ? leftMediaRef.current : rightMediaRef.current;
        objectUrlsRef.current.add(objectUrl);
        committed = true;
        if (side === 'left') {
          leftMediaRef.current = mediaInfo;
          setLeftMedia(mediaInfo);
          setLeftDynamicControls(dynamicControls);
          setLeftLoading(false);
        } else {
          rightMediaRef.current = mediaInfo;
          setRightMedia(mediaInfo);
          setRightDynamicControls(dynamicControls);
          setRightLoading(false);
        }
        if (dynamicControls && isSyncedRef.current) {
          setLeftDynamicControls(prev => prev ? { ...prev, isPlaying: false, currentTime: 0, completedLoops: 0 } : prev);
          setRightDynamicControls(prev => prev ? { ...prev, isPlaying: false, currentTime: 0, completedLoops: 0 } : prev);
        }
        oldMedia?.animationSession?.dispose();
        if (oldMedia && objectUrlsRef.current.delete(oldMedia.src)) { URL.revokeObjectURL(oldMedia.src); }
      } catch (error) {
        if (sequence === uploadSequenceRef.current[side]) {
          if (side === 'left') { setLeftLoading(false); } else { setRightLoading(false); }
          if (!(error instanceof DOMException && error.name === 'AbortError')) {
            showToast(
              error instanceof Error && error.message === 'animation-resource-error'
                ? t.animationResourceError
                : error instanceof Error && error.message === 'animation-decode-failed'
                  ? t.animationDecodeError
                  : t.loadError,
              'error'
            );
          }
        }
        throw error;
      } finally {
        if (!committed) {
          animationSession?.dispose();
          URL.revokeObjectURL(objectUrl);
        }
        if (uploadControllerRef.current[side] === controller) { uploadControllerRef.current[side] = null; }
      }
    },
    [showToast, t]
  );

  /**
   * 重置视图状态
   */
  const handleReset = useCallback(() => {
    const initialState = { scale: 1, offsetX: 0, offsetY: 0 };
    leftViewStateRef.current = initialState;
    rightViewStateRef.current = initialState;
    setLeftViewState(initialState);
    setRightViewState(initialState);
    setIsSynced(true);
    setLeftDynamicControls(prev => prev ? { ...prev, currentTime: 0, isPlaying: false, completedLoops: 0 } : prev);
    setRightDynamicControls(prev => prev ? { ...prev, currentTime: 0, isPlaying: false, completedLoops: 0 } : prev);
  }, []);

  /**
   * 放大媒体
   */
  const handleZoomIn = useCallback(() => {
    const newStateFn = (prev: ViewState) => ({
      ...prev,
      scale: Math.min(prev.scale * 1.25, 10)
    });

    setLeftViewState((prev) => {
      const nextState = newStateFn(prev);
      leftViewStateRef.current = nextState;
      return nextState;
    });
    setRightViewState((prev) => {
      const nextState = newStateFn(prev);
      rightViewStateRef.current = nextState;
      return nextState;
    });
  }, []);

  /**
   * 缩小媒体
   */
  const handleZoomOut = useCallback(() => {
    const newStateFn = (prev: ViewState) => ({
      ...prev,
      scale: Math.max(prev.scale / 1.25, 0.1)
    });

    setLeftViewState((prev) => {
      const nextState = newStateFn(prev);
      leftViewStateRef.current = nextState;
      return nextState;
    });
    setRightViewState((prev) => {
      const nextState = newStateFn(prev);
      rightViewStateRef.current = nextState;
      return nextState;
    });
  }, []);

  const hasMedia = !!(leftMedia || rightMedia);
  const isLoading = leftLoading || rightLoading;

  // 适配比例按当前画布重算；首帧尚未测量时用上传时的值兜底，避免闪一下。
  const leftFitScale = leftMedia
    ? (canvasSize.width > 0
      ? calculateFitScale(canvasSize.width, canvasSize.height, leftMedia.width, leftMedia.height)
      : leftMedia.baseScale)
    : 1;
  const rightFitScale = rightMedia
    ? (canvasSize.width > 0
      ? calculateFitScale(canvasSize.width, canvasSize.height, rightMedia.width, rightMedia.height)
      : rightMedia.baseScale)
    : 1;

  // 画面铺满面板时，浮层就落在照片上：chip、播放条与删除按钮切换成深色底。
  const isSplitDesktop = canvasSize.width >= 768;
  const panelWidth = wipe ? canvasSize.width : (isSplitDesktop ? canvasSize.width / 2 : canvasSize.width);
  const panelHeight = wipe ? canvasSize.height : (isSplitDesktop ? canvasSize.height : canvasSize.height / 2);

  const coversPanel = (media: MediaInfo | null, scale: number, fit: number) => {
    if (!media || panelWidth <= 0 || panelHeight <= 0) { return false; }
    const display = fit * scale;
    return media.width * display >= panelWidth - 1 && media.height * display >= panelHeight - 1;
  };

  const leftOnMedia = wipe || coversPanel(leftMedia, leftViewState.scale, leftFitScale);
  const rightOnMedia = wipe || coversPanel(rightMedia, rightViewState.scale, rightFitScale);
  // 顶栏横跨两侧，只要任意一侧的画面铺到它下面，就切到深色底保证可读。
  const toolbarOnMedia = wipe || leftOnMedia || rightOnMedia;

  // 读数按原始像素计：适配时显示「适配」，方便对照 1:1 判断压缩差异。
  const referenceScale = leftMedia ? leftViewState.scale : rightViewState.scale;
  const referenceFitScale = leftMedia ? leftFitScale : rightFitScale;
  const actualScale = referenceScale * referenceFitScale;
  const isFitted = Math.abs(referenceScale - 1) < 0.005;
  const isActualSize = Math.abs(actualScale - 1) < 0.005;
  const canToggleActualSize = hasMedia && Math.abs(referenceFitScale - 1) > 0.005;
  const zoomReadout = !hasMedia
    ? '100%'
    : isFitted && !isActualSize
      ? t.zoomFit
      : `${Math.round(actualScale * 100)}%`;

  /** 读数按钮：在「适配」与 1:1 实际像素之间切换，两侧保持一致。 */
  const handleToggleActualSize = useCallback(() => {
    if (!canToggleActualSize) { return; }

    const nextScale = Math.min(Math.max(isActualSize ? 1 : 1 / referenceFitScale, 0.1), 10);
    const apply = (prev: ViewState) => ({ ...prev, scale: nextScale });
    setLeftViewState((prev) => {
      const next = apply(prev);
      leftViewStateRef.current = next;
      return next;
    });
    setRightViewState((prev) => {
      const next = apply(prev);
      rightViewStateRef.current = next;
      return next;
    });
  }, [canToggleActualSize, isActualSize, referenceFitScale]);

  /**
   * 清理所有 Blob URL
   */
  const cleanupAllUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => {
      URL.revokeObjectURL(url);
    });
    objectUrlsRef.current.clear();
  }, []);

  // 组件卸载时清理 Blob URL
  useEffect(() => {
    return () => {
      uploadControllerRef.current.left?.abort();
      uploadControllerRef.current.right?.abort();
      leftMediaRef.current?.animationSession?.dispose();
      rightMediaRef.current?.animationSession?.dispose();
      cleanupAllUrls();
    };
  }, [cleanupAllUrls]);

  /**
   * 删除单侧媒体
   */
  const handleDeleteMedia = useCallback(
    (side: PanelSide) => {
      setWipeEnabled(false);
      uploadSequenceRef.current[side] += 1;
      uploadControllerRef.current[side]?.abort();
      uploadControllerRef.current[side] = null;
      const mediaRef = side === 'left' ? leftMediaRef : rightMediaRef;
      const oldUrl = mediaRef.current?.src;
      mediaRef.current?.animationSession?.dispose();
      if (oldUrl && objectUrlsRef.current.has(oldUrl)) {
        URL.revokeObjectURL(oldUrl);
        objectUrlsRef.current.delete(oldUrl);
      }

      setActivePanel((prev) => prev === side ? (side === 'left' ? 'right' : 'left') : prev);

      if (side === 'left') {
        leftMediaRef.current = null;
        setLeftMedia(null);
        setLeftDynamicControls(undefined);
        setLeftLoading(false);
      } else {
        rightMediaRef.current = null;
        setRightMedia(null);
        setRightDynamicControls(undefined);
        setRightLoading(false);
      }
    },
    []
  );

  /**
   * 清空所有媒体
   */
  const handleClearAll = useCallback(() => {
    setWipeEnabled(false);
    uploadSequenceRef.current.left += 1;
    uploadSequenceRef.current.right += 1;
    uploadControllerRef.current.left?.abort();
    uploadControllerRef.current.right?.abort();
    uploadControllerRef.current.left = null;
    uploadControllerRef.current.right = null;
    leftMediaRef.current?.animationSession?.dispose();
    rightMediaRef.current?.animationSession?.dispose();
    cleanupAllUrls();
    leftMediaRef.current = null;
    rightMediaRef.current = null;
    setLeftMedia(null);
    setRightMedia(null);
    setLeftLoading(false);
    setRightLoading(false);
    handleReset();
    setLeftDynamicControls(undefined);
    setRightDynamicControls(undefined);
  }, [cleanupAllUrls, handleReset]);

  // 清空会移除两侧素材，先确认再执行。
  const handleRequestClear = useCallback(() => {
    setShowClearConfirm(true);
  }, []);

  const handleCancelClear = useCallback(() => {
    setShowClearConfirm(false);
  }, []);

  const handleConfirmClear = useCallback(() => {
    setShowClearConfirm(false);
    handleClearAll();
    // 清空后顶栏的清空按钮会被禁用，焦点交给空态的主入口，键盘流程不断。
    requestAnimationFrame(() => document.getElementById('choose-media-button')?.focus({ preventScroll: true }));
  }, [handleClearAll]);

  const handleAnimationError = useCallback((error: Error) => {
    showToast(error.message === 'animation-resource-error' ? t.animationResourceError : t.animationDecodeError, 'error');
  }, [showToast, t]);

  /**
   * 打开帮助模态框
   */
  const handleOpenHelp = useCallback(() => {
    setShowHelp(true);
  }, []);

  /**
   * 关闭帮助模态框
   */
  const handleCloseHelp = useCallback(() => {
    setShowHelp(false);
  }, []);

  /**
   * 处理粘贴上传
   */
  const handlePaste = useCallback(
    async(e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) {return;}

      const file = Array.from(items)
        .filter((item) => item.kind === 'file')
        .map((item) => item.getAsFile())
        .find((item): item is File => item !== null && isSupportedMediaFile(item));
      if (!file) {
        return;
      }

      e.preventDefault();

      // 确定上传到哪一侧
      let targetSide: PanelSide;
      if (!leftMedia) {
        targetSide = 'left';
      } else if (!rightMedia) {
        targetSide = 'right';
      } else {
        targetSide = 'left';
      }

      try {
        await handleUpload(file, targetSide);
        const sideName = targetSide === 'left' ? 'A' : 'B';
        showToast(t.pasteSuccess.replace('{side}', sideName), 'success');
      } catch {
        // 上传流程已经显示了具体错误；取消的旧请求不需要提示。
      }
    },
    [handleUpload, leftMedia, rightMedia, showToast, t]
  );

  // 监听粘贴事件，支持移动端外接键盘或浏览器剪贴板事件。
  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  // 监听键盘快捷键（仅在桌面端）
  useEffect(() => {
    const isDesktop = window.innerWidth >= 768;
    if (!isDesktop) {return;}

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (showHelp) {
        return;
      }

      // 分区线等控件已经在自己的处理器里消费了方向键，画布不再跟着平移。
      if (e.defaultPrevented || (target instanceof Element && target.closest('[role="slider"]'))) {
        return;
      }

      if (e.key === ' ' && isDynamicProgressTarget(target)) {
        e.preventDefault();
        e.stopPropagation();
        toggleKeyboardDynamicPlayback(getDynamicProgressSide(target) ?? undefined);
        return;
      }

      if (
        target instanceof HTMLElement &&
        (
          target.closest('input, textarea, select, [contenteditable="true"]') ||
          target.isContentEditable
        )
      ) {
        return;
      }

      const mediaMode = getKeyboardMediaMode(leftMedia, rightMedia);

      if (e.key === ' ') {
        const side = getKeyboardDynamicSide();
        if (!side) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();
        toggleKeyboardDynamicPlayback(side);
        return;
      }

      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        return;
      }

      if (mediaMode === 'none' || (mediaMode === 'dynamic' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (mediaMode === 'image') {
        let deltaX = 0;
        let deltaY = 0;

        if (e.key === 'ArrowLeft') { deltaX = -IMAGE_KEYBOARD_PAN_STEP; }
        if (e.key === 'ArrowRight') { deltaX = IMAGE_KEYBOARD_PAN_STEP; }
        if (e.key === 'ArrowUp') { deltaY = -IMAGE_KEYBOARD_PAN_STEP; }
        if (e.key === 'ArrowDown') { deltaY = IMAGE_KEYBOARD_PAN_STEP; }

        if (leftMedia?.type === 'image') {
          setLeftViewState((prev) => {
            const nextState = {
              ...prev,
              offsetX: prev.offsetX + deltaX,
              offsetY: prev.offsetY + deltaY
            };
            leftViewStateRef.current = nextState;
            return nextState;
          });
        }

        if (rightMedia?.type === 'image') {
          setRightViewState((prev) => {
            const nextState = {
              ...prev,
              offsetX: prev.offsetX + deltaX,
              offsetY: prev.offsetY + deltaY
            };
            rightViewStateRef.current = nextState;
            return nextState;
          });
        }

        return;
      }

      if (mediaMode === 'dynamic' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const delta = e.key === 'ArrowLeft' ? -DYNAMIC_STEP : DYNAMIC_STEP;
        seekKeyboardDynamic(delta);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [getKeyboardMediaMode, getKeyboardDynamicSide, leftMedia, rightMedia, seekKeyboardDynamic, showHelp, toggleKeyboardDynamicPlayback]);

  const handleLeftUpload = useCallback((file: File) => { void handleUpload(file, 'left').catch(() => {}); }, [handleUpload]);
  const handleRightUpload = useCallback((file: File) => { void handleUpload(file, 'right').catch(() => {}); }, [handleUpload]);

  /**
   * 开场状态选中的文件：按 A→B 的顺序填入仍然空着的一侧。
   * 开场只在两侧都为空时出现，所以通常是「先 A 后 B」；
   * 用 ref 而不是 state 判断，避免连点时读到上一次渲染的空值。
   */
  const handleStageFiles = useCallback((files: File[]) => {
    const emptySides: PanelSide[] = [];
    if (!leftMediaRef.current) { emptySides.push('left'); }
    if (!rightMediaRef.current) { emptySides.push('right'); }
    const accepted = files.slice(0, emptySides.length);
    if (files.length > emptySides.length) {
      showToast(t.tooManyFiles, 'info');
    }
    accepted.forEach((file, index) => {
      void handleUpload(file, emptySides[index]).catch(() => {});
    });
  }, [handleUpload, showToast, t]);

  /**
   * 载入演示样本
   *
   * 取回两张同画面的照片后包成 File，走与本地文件完全相同的上传路径，
   * 因此 Blob URL 生命周期、请求取消和同步逻辑都不需要额外分支。
   */
  const handleLoadSample = useCallback(async() => {
    setSampleLoading(true);
    try {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
      const loaded = await Promise.all(SAMPLE_PAIRS.map(async(sample) => {
        const response = await fetch(`${basePath}${sample.path}`);
        if (!response.ok) { throw new Error('sample-load-failed'); }
        const blob = await response.blob();
        return { side: sample.side, file: new File([blob], sample.fileName, { type: blob.type || 'image/jpeg' }) };
      }));
      const results = await Promise.allSettled(loaded.map((item) => handleUpload(item.file, item.side)));
      if (results.every((result) => result.status === 'fulfilled')) {
        showToast(t.sampleLoaded, 'success');
      }
    } catch {
      showToast(t.loadError, 'error');
    } finally {
      setSampleLoading(false);
    }
  }, [handleUpload, showToast, t]);
  const handleLeftDelete = useCallback(() => handleDeleteMedia('left'), [handleDeleteMedia]);
  const handleRightDelete = useCallback(() => handleDeleteMedia('right'), [handleDeleteMedia]);
  const handleLeftViewChange = useCallback((state: ViewState) => handleViewChange('left', state), [handleViewChange]);
  const handleRightViewChange = useCallback((state: ViewState) => handleViewChange('right', state), [handleViewChange]);
  const activateLeft = useCallback(() => setActivePanel('left'), []);
  const activateRight = useCallback(() => setActivePanel('right'), []);

  // 只有一侧有媒体时，空着的那侧直接说明下一步要放什么。
  const leftHint = rightMedia ? t.dropSecond.replace('{side}', 'B') : t.dropOrClick;
  const rightHint = leftMedia ? t.dropSecond.replace('{side}', 'A') : t.dropOrClick;

  return (
    <div
      className="flex h-dvh flex-col bg-background"
      data-glisse-refraction={leftDynamicControls?.isPlaying || rightDynamicControls?.isPlaying ? 'off' : undefined}
      data-comparison-playing={leftDynamicControls?.isPlaying || rightDynamicControls?.isPlaying ? '' : undefined}
    >
      {/* 顶部控制栏 */}
      <div className="absolute left-1/2 top-3 z-10 w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2">
      <LiquidGlass
        radius={16}
        frost={0.1}
        containerClassName="w-full"
        className={cn(
          'flex items-center gap-1 px-2 py-1.5 transition-colors duration-200 md:px-3',
          // 画面铺到顶栏下面时，用与滑动对比手柄一致的深色底 + 浅色图标。
          toolbarOnMedia && 'dark bg-neutral-900/75'
        )}
      >
        {/* 标题 */}
        <div className="hidden items-center min-w-[120px] justify-center px-2 md:flex">
          <div className="relative flex items-center justify-center">
            {isLoading && (
              <Loader2 className="h-3 w-3 animate-spin absolute -left-5" />
            )}
            <span className="text-sm font-medium text-neutral-800 dark:text-white">
              {t.imageCompare}
            </span>
          </div>
        </div>
        <div className="hidden w-px h-4 bg-neutral-400/30 dark:bg-white/20 mx-1 md:block" />
        <Button
          variant="ghost"
          size="icon"
          className={cn('focus-on-media h-7 w-7 shrink-0 rounded-lg', wipe ? 'bg-neutral-900/10 text-neutral-900 dark:bg-white/20 dark:text-white' : 'text-neutral-600 dark:text-white/70')}
          disabled={!canWipe || isLoading}
          aria-label={t.swipeCompare}
          aria-pressed={wipe}
          title={canWipe ? t.swipeCompare : t.swipeNeedsTwo}
          onClick={() => setWipeEnabled(value => !value)}
        >
          <Columns2 className="size-4" aria-hidden="true" />
        </Button>
        <div className="mx-1 h-4 w-px shrink-0 bg-neutral-400/30 dark:bg-white/20" />
        {/* 缩放读数：按原始像素计，点一下在「适配」与 1:1 之间切换 */}
        {canToggleActualSize ? (
          <Button
            variant="ghost"
            size="sm"
            className="focus-on-media h-7 shrink-0 rounded-lg px-2 font-mono text-xs text-neutral-600 hover:text-neutral-900 hover:bg-white/30 dark:text-white/70 dark:hover:text-white dark:hover:bg-white/20"
            onClick={handleToggleActualSize}
            aria-label={isActualSize ? t.zoomToFit : t.zoomToActual}
            title={isActualSize ? t.zoomToFit : t.zoomToActual}
          >
            {zoomReadout}
          </Button>
        ) : (
          <span className="px-2 font-mono text-xs text-neutral-600 dark:text-white/70">
            {zoomReadout}
          </span>
        )}
        {/* 缩小按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className="focus-on-media h-7 w-7 rounded-lg text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20"
          onClick={handleZoomOut}
          disabled={!hasMedia || isLoading}
          title={t.zoomOut}
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        {/* 放大按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className="focus-on-media h-7 w-7 rounded-lg text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20"
          onClick={handleZoomIn}
          disabled={!hasMedia || isLoading}
          title={t.zoomIn}
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        {/* 重置按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className="focus-on-media h-7 w-7 rounded-lg text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20"
          onClick={handleReset}
          disabled={!hasMedia || isLoading}
          title={t.reset}
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        <div className="w-px h-4 bg-neutral-400/30 dark:bg-white/20 mx-1" />
        {/* 同步/独立切换按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'focus-on-media h-7 w-7 rounded-lg transition-colors',
            isSynced
              ? 'text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20'
              : 'text-amber-600 dark:text-amber-400 bg-amber-100/50 dark:bg-amber-900/30 hover:bg-amber-100 dark:hover:bg-amber-900/50'
          )}
          onClick={() => setIsSynced(!isSynced)}
          disabled={!hasMedia || isLoading}
          title={isSynced ? t.unlockView : t.lockView}
        >
          {isSynced ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
        </Button>

        <div className="w-px h-4 bg-neutral-400/30 dark:bg-white/20 mx-1" />
        {/* 清空按钮：会移除两侧素材，先确认 */}
        <Button
          variant="ghost"
          size="sm"
          className="focus-on-media hidden h-7 w-7 rounded-lg px-0 text-xs text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20 md:inline-flex md:w-auto md:px-3"
          onClick={handleRequestClear}
          disabled={!hasMedia && !isLoading}
          aria-haspopup="dialog"
          title={t.clear}
        >
          <X className="h-3.5 w-3.5 md:hidden" />
          <span className="hidden md:inline">{t.clear}</span>
        </Button>
        <div className="hidden w-px h-4 bg-neutral-400/30 dark:bg-white/20 mx-1 md:block" />
        {/* 语言切换按钮 */}
        <Button
          variant="ghost"
          size="sm"
          className="focus-on-media hidden h-7 w-7 rounded-lg px-0 text-xs text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20 items-center gap-1 md:inline-flex md:w-auto md:px-3"
          onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')}
          title={t.switchTo}
        >
          <Languages className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{t.switchTo}</span>
        </Button>
        <div className="hidden w-px h-4 bg-neutral-400/30 dark:bg-white/20 mx-1 md:block" />
        {/* 帮助按钮 */}
        <Button
          variant="ghost"
          size="sm"
          className="focus-on-media hidden h-7 w-7 rounded-lg px-0 text-xs text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20 items-center gap-1 md:inline-flex md:w-auto md:px-3"
          onClick={handleOpenHelp}
          title={t.help}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{t.help}</span>
        </Button>

        <div aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-neutral-400/30 dark:bg-white/20 mx-1 md:block" />
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="focus-on-media hidden h-7 w-7 rounded-lg text-neutral-600 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white hover:bg-white/30 dark:hover:bg-white/20 md:inline-flex"
        >
          <a href={GITHUB_REPOSITORY} target="_blank" rel="noopener noreferrer" aria-label={t.viewOnGitHub} title={t.viewOnGitHub}>
            <GitHubMark />
          </a>
        </Button>

        <Button
          ref={moreButtonRef}
          variant="ghost"
          size="icon"
          className="focus-on-media h-7 w-7 rounded-lg text-neutral-600 hover:bg-white/30 hover:text-neutral-900 aria-expanded:bg-neutral-900/10 aria-expanded:text-neutral-900 dark:text-white/70 dark:hover:bg-white/20 dark:hover:text-white dark:aria-expanded:bg-white/20 dark:aria-expanded:text-white md:hidden"
          aria-label={t.more}
          aria-expanded={showMore}
          aria-controls="mobile-toolbar-more"
          onClick={() => setShowMore(value => !value)}
        >
          <Ellipsis aria-hidden="true" className="size-3.5" />
        </Button>
      </LiquidGlass>
      {/* 菜单置于玻璃内容层之外，避免被圆角容器裁剪。 */}
      {showMore && (
        <div ref={moreMenuRef} id="mobile-toolbar-more" className="absolute right-0 top-full mt-2 w-48 md:hidden">
          <LiquidGlass radius={16} frost={0.2} className="flex flex-col gap-0.5 bg-background/95 p-1.5">
            <Button variant="ghost" className={MOBILE_MORE_ITEM_CLASS}
              onClick={() => { setShowMore(false); handleRequestClear(); }} disabled={!hasMedia && !isLoading}>
              <X className="size-4 justify-self-center" /><span>{t.clear}</span>
            </Button>
            <Button variant="ghost" className={MOBILE_MORE_ITEM_CLASS}
              onClick={() => { setLocale(locale === 'zh' ? 'en' : 'zh'); setShowMore(false); }}>
              <Languages className="size-4 justify-self-center" />
              <span>{t.language} → {t.switchTo}</span>
            </Button>
            <Button variant="ghost" className={MOBILE_MORE_ITEM_CLASS}
              onClick={() => { setShowMore(false); handleOpenHelp(); }}>
              <HelpCircle className="size-4 justify-self-center" /><span>{t.help}</span>
            </Button>
            <Button asChild variant="ghost" className={MOBILE_MORE_ITEM_CLASS}>
              <a
                href={GITHUB_REPOSITORY}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.viewOnGitHub}
                title={t.viewOnGitHub}
                onClick={() => { setShowMore(false); moreButtonRef.current?.focus(); }}
              >
                <span className="flex size-[1.125rem] items-center justify-center"><GitHubMark /></span><span>GitHub</span>
              </a>
            </Button>
          </LiquidGlass>
        </div>
      )}
      </div>

      {/* 媒体显示区域 */}
      <div ref={containerRef} className={cn('relative isolate min-h-0 flex-1', wipe ? 'bg-secondary' : 'flex flex-col md:flex-row')}>
        {/* 两侧都没有媒体时不渲染面板：空态覆盖层会挡住它们，留着只会给读屏重复念提示 */}
        {hasMedia && (
          <>
            {/* 左侧媒体面板 */}
            <div className={wipe ? 'pointer-events-none absolute inset-0' : 'min-h-0 flex-1 bg-secondary'}>
              <MediaPanel
                wipeScale={wipeScale}
                baseScale={leftFitScale}
                onMedia={leftOnMedia}
                media={leftMedia}
                onUpload={handleLeftUpload}
                onDelete={handleLeftDelete}
                viewState={leftViewState}
                onViewChange={handleLeftViewChange}
                side="left"
                label="A"
                hint={leftHint}
                isLoading={leftLoading}
                t={t}
                activeTouchCountRef={activeTouchCountRef}
                onActivate={activateLeft}
                dynamicControls={leftMedia?.type !== 'image' ? leftDynamicControls : undefined}
                onDynamicControlChange={handleLeftDynamicControlChange}
                onTogglePlay={handleTogglePlay}
                onAnimationError={handleAnimationError}
                onSeek={handleLeftSeek}
              />
            </div>
            {/* 中间分隔线：两侧共用一条发丝线 */}
            {!wipe && <div className="h-px w-full bg-white/20 backdrop-blur-sm dark:bg-white/10 md:h-auto md:w-px" />}
            {/* 右侧媒体面板 */}
            <div className={wipe ? 'pointer-events-none absolute inset-0' : 'min-h-0 flex-1 bg-secondary'}>
              <MediaPanel
                wipeScale={wipeScale}
                baseScale={rightFitScale}
                onMedia={rightOnMedia}
                media={rightMedia}
                onUpload={handleRightUpload}
                onDelete={handleRightDelete}
                viewState={rightViewState}
                onViewChange={handleRightViewChange}
                side="right"
                label="B"
                hint={rightHint}
                isLoading={rightLoading}
                t={t}
                activeTouchCountRef={activeTouchCountRef}
                onActivate={activateRight}
                dynamicControls={rightMedia?.type !== 'image' ? rightDynamicControls : undefined}
                onDynamicControlChange={handleRightDynamicControlChange}
                onTogglePlay={handleTogglePlay}
                onAnimationError={handleAnimationError}
                onSeek={handleRightSeek}
              />
            </div>
            {wipe && <SwipeDivider canvasRef={containerRef} label={t.swipePosition} />}
          </>
        )}

        {/* 两侧都没有媒体时，用一块完整的面说明工具用途并给出唯一入口 */}
        {!hasMedia && (
          <EmptyStage
            t={t}
            onFiles={handleStageFiles}
            onSample={handleLoadSample}
            sampleLoading={sampleLoading}
            loading={isLoading}
          />
        )}
      </div>

      {/* 状态提示：常驻 live region，成功/信息 polite，错误 assertive */}
      <div
        role="status"
        data-toast-region="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4"
      >
        {toast && toast.type !== 'error' && <ToastCard message={toast.message} type={toast.type} />}
      </div>
      <div
        role="alert"
        data-toast-region="error"
        aria-live="assertive"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4"
      >
        {toast?.type === 'error' && <ToastCard message={toast.message} type="error" />}
      </div>

      {/* 帮助模态框 */}
      <HelpModal
        isOpen={showHelp}
        onClose={handleCloseHelp}
      />

      {/* 清空确认 */}
      <ConfirmDialog
        isOpen={showClearConfirm}
        onCancel={handleCancelClear}
        onConfirm={handleConfirmClear}
      />
    </div>
  );
}
