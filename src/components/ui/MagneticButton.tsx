import React, { useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { useHub } from '../../context/HubContext';

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'glass';
  strength?: number;
  className?: string;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  variant = 'primary',
  strength = 0.28,
  className,
  onClick,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const { prefersReducedMotion } = useHub();

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: relX * strength, y: relY * strength });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const baseStyles =
    'relative inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-300 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7047EB] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants: Record<NonNullable<MagneticButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-r from-[#7047EB] to-[#45218F] text-[#FFFFFF] shadow-[0_12px_32px_rgba(112,71,235,0.28)] hover:shadow-[0_16px_40px_rgba(69,33,143,0.38)] hover:brightness-105 px-6 py-3 text-sm tracking-[-0.01em]',
    secondary:
      'bg-[#EDE6FF] text-[#45218F] hover:bg-[#e1d5ff] border border-[#7047EB]/20 px-6 py-3 text-sm tracking-[-0.01em]',
    glass:
      'glass-pill text-[#211B2B] hover:border-[#7047EB]/45 hover:bg-[#F7F4FF] px-6 py-3 text-sm tracking-[-0.01em]',
    ghost:
      'text-[#777180] hover:text-[#211B2B] hover:bg-[#EDE6FF]/50 px-4 py-2 text-sm',
  };

  return (
    <button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.25s ease, box-shadow 0.25s ease'
            : 'transform 0.1s ease-out',
      }}
      data-cursor="magnetic"
      className={cn(baseStyles, variants[variant], className)}
      {...rest}
    >
      {children}
    </button>
  );
};
