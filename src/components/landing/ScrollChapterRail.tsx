import React, { useEffect, useState } from 'react';

const CHAPTERS = [
  { id: 'hero', label: 'Intro' },
  { id: 'discover', label: '01 Discover' },
  { id: 'connect', label: '02 Network' },
  { id: 'experience', label: '03 Gallery' },
  { id: 'grow', label: '04 Velocity' },
  { id: 'voices', label: '05 Stories' },
  { id: 'join', label: '06 Join' },
];

export const ScrollChapterRail: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState('hero');

  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, window.scrollY / docHeight) : 0;
      setProgress(pct);

      const mid = window.scrollY + window.innerHeight * 0.4;
      for (let i = CHAPTERS.length - 1; i >= 0; i--) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (el && el.offsetTop <= mid) {
          setActiveId(CHAPTERS[i].id);
          break;
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Top hairline progress bar */}
      <div className="pointer-events-none fixed top-0 right-0 left-0 z-[55] h-[2.5px] bg-transparent">
        <div
          className="h-full origin-left bg-gradient-to-r from-[#7047EB] to-[#45218F] transition-transform duration-100"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Desktop Chapter Rail */}
      <nav
        aria-label="Page chapters"
        className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-end gap-2 xl:flex"
      >
        {CHAPTERS.map((ch) => {
          const isActive = activeId === ch.id;
          return (
            <button
              key={ch.id}
              onClick={() => jumpTo(ch.id)}
              className="group flex items-center gap-2 rounded-full py-0.5 pl-2 text-right"
            >
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7047EB] text-white opacity-100'
                    : 'bg-white/90 text-[#777180] opacity-0 shadow-xs group-hover:opacity-100'
                }`}
              >
                {ch.label}
              </span>
              <span
                className={`block rounded-full transition-all ${
                  isActive
                    ? 'h-3 w-3 bg-[#7047EB] ring-4 ring-[#7047EB]/20'
                    : 'h-2 w-2 bg-[#201A2C]/25 group-hover:bg-[#7047EB]'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </>
  );
};
