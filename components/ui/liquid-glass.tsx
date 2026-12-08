'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Glass } from 'glisse';
import { cn } from '@/lib/utils';

interface LiquidGlassProps {
  radius?: number;
  frost?: number;
  blur?: number;
  className?: string;
  containerClassName?: string;
  children?: ReactNode;
}

export default function LiquidGlass({
  radius = 16,
  frost = 0.05,
  blur = 6,
  className,
  containerClassName,
  children
}: LiquidGlassProps) {
  const opacity = Math.min(0.75, Math.max(0.16, 0.16 + frost));
  const material = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    '--lg-glass': `light-dark(rgb(255 255 255 / ${opacity}), rgb(22 22 24 / ${opacity + 0.08}))`,
    '--lg-glass-dispersion': 0.6,
    '--lg-blur': `${blur}px`
  } as CSSProperties;

  return (
    <div className={cn('relative block opacity-100', containerClassName)} style={{ borderRadius: radius }}>
      {/* 玻璃只绘制底层；布局、点击和手势仍由现有内容层负责。 */}
      <Glass aria-hidden="true" className="comparison-glass-material" style={material} />
      <div className={cn('relative w-full h-full overflow-hidden rounded-[inherit]', className)}>
        {children}
      </div>
    </div>
  );
}
