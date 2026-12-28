import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowUpRight, Calendar, MapPin, Sparkles, Users } from 'lucide-react';
import { MagneticButton } from '../ui/MagneticButton';
import { useHub } from '../../context/HubContext';
import {
  formatEventDateLabel,
  resolveEventBanner,
} from '../../services/api';

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    events,
    societies,
    overviewAnalytics,
    prefersReducedMotion,
  } = useHub();

  const containerRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  const spotlightEvent =
    events.find((e) => e.approval_status === 'approved') || events[0];

  useEffect(() => {
    if (prefersReducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-char', {
        yPercent: 115,
        opacity: 0,
        duration: 0.9,
        stagger: 0.018,
        ease: 'power4.out',
        delay: 0.08,
      });

      gsap.from('.hero-layer-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
        delay: 0.45,
      });

      gsap.from('.hero-media-frame', {
        clipPath: 'inset(12% 8% 12% 8% round 28px)',
        scale: 1.07,
        duration: 1.3,
        ease: 'power3.out',
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const { innerWidth, innerHeight } = window;
    setMouse({
      x: (e.clientX / innerWidth - 0.5) * 2,
      y: (e.clientY / innerHeight - 0.5) * 2,
    });
  };

  const renderAnimatedChars = (text: string, className = '') =>
    text.split('').map((ch, i) => (
      <span key={`${ch}-${i}`} className={`hero-char inline-block ${className}`}>
        {ch === ' ' ? '\u00A0' : ch}
      </span>
    ));

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#FFFFFF] pt-24 pb-12"
    >
      {/* Subtle architectural grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(112,71,235,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(112,71,235,0.04)_1px,transparent_1px)] bg-[size:72px_72px]"
      />

      {/* Full-bleed atmospheric backdrop right-angled veil */}
      <div
        style={{
          transform: prefersReducedMotion
            ? undefined
            : `translate3d(${mouse.x * -10}px, ${mouse.y * -8}px, 0)`,
          transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[62%]"
      >
        <div className="hero-media-frame relative h-full w-full overflow-hidden lg:rounded-bl-[64px]">
          <img
            src="/images/hero-workshop.jpg"
            alt="Neighbors collaborating in a residential studio workshop"
            className="h-full w-full object-cover opacity-28 lg:opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFFFFF] via-[#FFFFFF]/88 to-[#201A2C]/25 lg:via-[#FFFFFF]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FFFFFF] via-transparent to-[#FFFFFF]/70 lg:from-[#201A2C]/65 lg:to-transparent" />
        </div>
      </div>

      {/* Main Content Layer */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          {/* Editorial Typography Composition */}
          <div className="lg:col-span-8">
            <div className="hero-layer-reveal mb-6 inline-flex items-center gap-2 rounded-full border border-[#7047EB]/20 bg-[#F8F6FC] px-3.5 py-1.5 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#7047EB]" />
              <span className="text-xs font-semibold text-[#45218F]">
                {societies.length || 4} Residential Societies ·{' '}
                {(overviewAnalytics?.active_learners || 2240).toLocaleString()} Active Neighbors
              </span>
            </div>

            <h1 className="text-[clamp(2.5rem,5.8vw,4.75rem)] leading-[1.02] font-bold tracking-[-0.035em] text-[#201A2C]">
              <span className="block overflow-hidden pb-1">
                {renderAnimatedChars('Your Community.')}
              </span>
              <span className="block overflow-hidden pb-1">
                {renderAnimatedChars('Your ', '')}
                {renderAnimatedChars(
                  'People.',
                  'font-bold text-[#7047EB]'
                )}
              </span>
              <span className="block overflow-hidden pb-2">
                {renderAnimatedChars('Your Next ')}
                {renderAnimatedChars(
                  'Experience.',
                  'font-bold text-[#45218F]'
                )}
              </span>
            </h1>

            <p className="hero-layer-reveal mt-5 max-w-lg rounded-2xl bg-[#FFFFFF]/85 py-1 pr-3 text-base leading-relaxed font-normal text-[#777180] backdrop-blur-xs sm:text-[17px] lg:px-4 lg:py-3 lg:text-[#201A2C]">
              Discover workshops, meet passionate people and bring extraordinary
              learning experiences into your community.
            </p>

            <div className="hero-layer-reveal mt-7 flex flex-wrap items-center gap-3.5">
              <MagneticButton variant="primary" onClick={() => navigate('/explore')}>
                Explore Experiences
                <ArrowUpRight className="h-4 w-4" />
              </MagneticButton>

              <MagneticButton
                variant="glass"
                onClick={() =>
                  navigate(user?.role === 'provider' ? '/dashboard/provider' : '/signup')
                }
              >
                Become a Skill Provider
              </MagneticButton>
            </div>
          </div>

          {/* Layered Foreground Portrait + Floating Live Event Ticket */}
          <div className="hero-layer-reveal flex flex-col gap-4 lg:col-span-4">
            {/* Layered Offset Studio Card */}
            <div
              style={{
                transform: prefersReducedMotion
                  ? undefined
                  : `translate3d(${mouse.x * 14}px, ${mouse.y * 10}px, 0)`,
                transition: 'transform 0.35s ease-out',
              }}
              className="hidden overflow-hidden rounded-[24px] border-4 border-white bg-[#201A2C] shadow-[0_28px_65px_rgba(32,26,44,0.28)] lg:block"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src="/images/pottery-session.jpg"
                  alt="Artisan ceramicist workshop"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C]/90 via-transparent to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between text-white">
                  <div>
                    <p className="font-mono-tech text-[10px] tracking-widest text-[#F1ECFF] uppercase">
                      Studio Spotlight
                    </p>
                    <p className="font-display text-sm font-bold">
                      Courtyard Ceramics & Makers
                    </p>
                  </div>
                  <span className="rounded-full bg-[#7047EB] px-2.5 py-1 font-mono-tech text-[10px] font-semibold">
                    LIVE
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Live Event Ticket */}
            {spotlightEvent && (
              <div
                onClick={() => navigate(`/events/${spotlightEvent.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/events/${spotlightEvent.id}`);
                  }
                }}
                data-cursor="view"
                style={{
                  transform: prefersReducedMotion
                    ? undefined
                    : `translate3d(${mouse.x * 8}px, ${mouse.y * 6}px, 0)`,
                  transition: 'transform 0.35s ease-out',
                }}
                className="glass-panel group cursor-pointer rounded-2xl bg-white p-4 transition-all hover:border-[#7047EB]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#7047EB]">
                    Next Upcoming Session
                  </span>
                  <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#45218F]">
                    {Math.max(
                      0,
                      spotlightEvent.max_participants -
                        spotlightEvent.current_registrations
                    )}{' '}
                    seats left
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3.5">
                  <img
                    src={resolveEventBanner(
                      spotlightEvent.banner_image,
                      spotlightEvent.banner_url
                    )}
                    alt={spotlightEvent.title}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-sm font-bold text-[#201A2C] group-hover:text-[#7047EB]">
                      {spotlightEvent.title}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#777180]">
                      <MapPin className="h-3 w-3 shrink-0 text-[#7047EB]" />
                      {spotlightEvent.venue_name} · {spotlightEvent.society_name}
                    </p>
                    <p className="mt-1 flex items-center gap-3 text-[11px] text-[#777180]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatEventDateLabel(spotlightEvent.event_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {spotlightEvent.current_registrations}/
                        {spotlightEvent.max_participants}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
