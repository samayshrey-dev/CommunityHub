import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../../services/api';

gsap.registerPlugin(ScrollTrigger);

export const ExperienceGallerySection: React.FC = () => {
  const navigate = useNavigate();
  const { events, prefersReducedMotion } = useHub();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const galleryEvents = events
    .filter((e) => ['approved', 'rescheduled', 'completed'].includes(e.approval_status))
    .slice(0, 6);

  useEffect(() => {
    if (
      prefersReducedMotion ||
      !wrapperRef.current ||
      !trackRef.current ||
      galleryEvents.length === 0
    )
      return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const track = trackRef.current;
      if (!track) return;
      const getScrollAmount = () =>
        Math.min(0, -(track.scrollWidth - window.innerWidth + 96));

      gsap.to(track, {
        x: getScrollAmount,
        ease: 'none',
        scrollTrigger: {
          trigger: wrapperRef.current,
          start: 'top top',
          end: () => `+=${Math.max(480, Math.abs(getScrollAmount()))}`,
          pin: true,
          scrub: 0.85,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => mm.revert();
  }, [prefersReducedMotion, galleryEvents.length]);

  return (
    <section
      ref={wrapperRef}
      className="relative overflow-hidden bg-[#FFFFFF] py-20 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:py-0"
    >
      <div className="mx-auto mb-8 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#201A2C]/10 pb-5">
          <div>
            <span className="text-xs font-semibold text-[#7047EB]">
              03 · Curated Gallery
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#201A2C] sm:text-5xl">
              Intimate salons,{' '}
              <span className="font-bold text-[#7047EB]">
                captured
              </span>{' '}
              in motion.
            </h2>
          </div>
          <p className="text-xs font-medium text-[#777180]">
            Scroll to glide horizontally →
          </p>
        </div>
      </div>

      <div
        ref={trackRef}
        data-cursor="drag"
        className="flex gap-6 overflow-x-auto px-4 pb-4 lg:w-max lg:overflow-visible lg:px-16 lg:pb-0"
      >
        {galleryEvents.map((ev, index) => {
          const isPortrait = index % 2 === 1;
          return (
            <article
              key={ev.id}
              onClick={() => navigate(`/events/${ev.id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/events/${ev.id}`);
                }
              }}
              data-cursor="view"
              className={`group relative shrink-0 cursor-pointer overflow-hidden rounded-[26px] border border-[#201A2C]/12 bg-[#201A2C] shadow-[0_20px_50px_rgba(32,26,44,0.1)] transition-all hover:border-[#7047EB] ${
                isPortrait
                  ? 'h-[430px] w-[82vw] sm:w-[390px] lg:h-[480px] lg:w-[410px]'
                  : 'h-[430px] w-[86vw] sm:w-[500px] lg:mt-6 lg:h-[440px] lg:w-[560px]'
              }`}
            >
              <img
                src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                alt={ev.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C] via-[#201A2C]/25 to-transparent" />

              <div className="absolute top-4 right-4 left-4 flex items-center justify-between">
                <span className="glass-dark-overlay rounded-full px-3 py-1 text-[11px] font-semibold text-white">
                  0{index + 1} · {ev.category}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#201A2C] transition-transform duration-300 group-hover:rotate-45 group-hover:bg-[#7047EB] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="absolute right-5 bottom-5 left-5">
                <p className="flex items-center gap-1.5 text-xs text-[#F1ECFF]">
                  <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" />
                  {ev.society_name} · {ev.venue_name}
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white">
                  {ev.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-[#F1ECFF]/80">
                  {ev.subtitle}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 font-mono-tech text-[11px] text-[#F1ECFF]/80">
                  <span>
                    {formatEventDateLabel(ev.event_date)} ·{' '}
                    {formatEventTimeRange(ev.start_time, ev.end_time)}
                  </span>
                  <span className="font-bold text-white">₹{Number(ev.price)}</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
