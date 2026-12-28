import React, { useEffect, useRef, useState } from 'react';
import { useHub } from '../../context/HubContext';

export const CustomCursor: React.FC = () => {
  const { prefersReducedMotion } = useHub();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) setVisible(true);

      const target = (e.target as HTMLElement | null)?.closest(
        '[data-cursor]'
      ) as HTMLElement | null;
      const cursorType = target?.getAttribute('data-cursor') || '';
      setLabel(cursorType === 'view' ? 'EXPLORE' : cursorType === 'drag' ? 'SCROLL' : '');

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion, visible]);

  if (prefersReducedMotion) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] hidden lg:block">
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 -ml-1 -mt-1 h-2 w-2 rounded-full bg-[#45218F] transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 flex items-center justify-center rounded-full border transition-all duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        } ${
          label
            ? '-ml-10 -mt-10 h-20 w-20 border-[#7047EB] bg-[#EDE6FF]/85 backdrop-blur-sm shadow-lg'
            : '-ml-5 -mt-5 h-10 w-10 border-[#7047EB]/35'
        }`}
      >
        {label && (
          <span className="font-mono-tech text-[9px] font-semibold tracking-[0.2em] text-[#45218F]">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};
