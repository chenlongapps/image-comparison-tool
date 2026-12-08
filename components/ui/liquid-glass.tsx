'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Glass } from 'glisse';
import { cn } from '@/lib/utils';

interface LiquidGlassProps {
  radius?: number;
  /** 染色强度：越大越不透明，0 附近即几乎只靠折射和高光成形。 */
  frost?: number;
  /** 背景模糊半径（px）。清玻璃默认近乎不模糊，保留底下的细节。 */
  blur?: number;
  /** clear = 透亮的清玻璃（默认）；regular = 更接近毛玻璃的磨砂玻璃。 */
  variant?: 'clear' | 'regular';
  className?: string;
  containerClassName?: string;
  children?: ReactNode;
}

export default function LiquidGlass({
  radius = 16,
  frost = 0.05,
  blur,
  variant = 'clear',
  className,
  containerClassName,
  children
}: LiquidGlassProps) {
  const isClear = variant === 'clear';
  // 通透感来自“极低染色 + 近乎不模糊”：只留一层很薄的白色，让背后的画面透出来。
  const tint = Math.min(0.28, Math.max(0.03, (isClear ? 0.03 : 0.16) + frost * 0.4));
  const material = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    // 亮处染色更薄，暗处略多一点白色以维持玻璃边缘的可读性。
    '--lg-glass-clear': `light-dark(rgb(255 255 255 / ${(tint * 0.85).toFixed(3)}), rgb(255 255 255 / ${(tint * 1.25).toFixed(3)}))`,
    '--lg-glass': `light-dark(rgb(255 255 255 / ${tint.toFixed(3)}), rgb(22 22 24 / ${(tint + 0.08).toFixed(3)}))`,
    // 清玻璃提高边缘折射和色散，让轮廓“亮”起来而不是糊成一片。
    '--lg-glass-dispersion': isClear ? 1.1 : 0.6,
    '--lg-rim-shine': isClear ? 0.55 : 0.3,
    '--lg-blur': `${blur ?? (isClear ? 0.5 : 6)}px`
  } as CSSProperties;

  return (
    <div className={cn('relative block opacity-100', containerClassName)} style={{ borderRadius: radius }}>
      {/* 玻璃只绘制底层；布局、点击和手势仍由现有内容层负责。 */}
      <Glass
        aria-hidden="true"
        variant={variant}
        className="comparison-glass-material"
        style={material}
      />
      <div className={cn('relative w-full h-full overflow-hidden rounded-[inherit]', className)}>
        {children}
      </div>
    </div>
  );
}
