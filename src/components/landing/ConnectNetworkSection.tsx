import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BadgeCheck, Building2, Sparkles, Star } from 'lucide-react';
import { useHub } from '../../context/HubContext';

gsap.registerPlugin(ScrollTrigger);

export const ConnectNetworkSection: React.FC = () => {
  const { providers, societies, events } = useHub();
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedProviderId, setSelectedProviderId] = useState<number | null>(null);

  const visibleProviders = providers.slice(0, 4);
  const visibleSocieties = societies.slice(0, 4);

  const activeProvider =
    visibleProviders.find((p) => p.id === selectedProviderId) || visibleProviders[0];

  const connectedSocietyIds = activeProvider
    ? new Set(
        events
          .filter((e) => e.provider === activeProvider.id)
          .map((e) => e.society)
      )
    : new Set<number>();

  useEffect(() => {
    if (!sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.connect-line-anim', {
        strokeDashoffset: 360,
        duration: 1.4,
        stagger: 0.12,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 70%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#201A2C] py-24 text-white sm:py-32"
    >
      {/* Strategic dark contrast radial glow */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7047EB]/20 blur-[150px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-b border-white/12 pb-6">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold text-[#A78BFA]">
              02 · Network Architecture
            </span>
            <h2 className="mt-2 text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Master practitioners,{' '}
              <span className="font-bold text-[#C4B5FD]">
                orchestrated
              </span>{' '}
              with neighborhood spaces.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#F1ECFF]/80">
            Select any vetted skill provider to trace live venue partnerships, approval
            routes, and community reach across residential societies.
          </p>
        </div>

        <div className="relative grid items-center gap-6 lg:grid-cols-12">
          {/* Left: Skill Providers */}
          <div className="space-y-2.5 lg:col-span-4">
            <p className="mb-2 text-xs font-semibold text-[#A78BFA]">
              Vetted Skill Providers
            </p>
            {visibleProviders.map((provider) => {
              const selected = activeProvider?.id === provider.id;
              const initials = provider.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2);
              return (
                <button
                  key={provider.id}
                  onClick={() => setSelectedProviderId(provider.id)}
                  onMouseEnter={() => setSelectedProviderId(provider.id)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-300 ${
                    selected
                      ? 'border-[#7047EB] bg-[#45218F]/45 shadow-[0_14px_34px_rgba(112,71,235,0.3)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold ${
                      selected
                        ? 'bg-[#7047EB] text-white'
                        : 'bg-white/10 text-[#F1ECFF]'
                    }`}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-bold text-white">
                        {provider.name}
                      </span>
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
                    </div>
                    <p className="truncate text-xs text-[#F1ECFF]/70">
                      {provider.expertise}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono-tech text-xs font-semibold text-[#F1ECFF]">
                    <Star className="h-3 w-3 fill-[#A78BFA] text-[#A78BFA]" />
                    {Number(provider.rating).toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Center: Animated SVG Bezier Mesh + Provider Card */}
          <div className="relative flex flex-col items-center justify-center py-2 lg:col-span-4">
            <svg
              viewBox="0 0 320 220"
              className="hidden h-44 w-full lg:block"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="pulseGradDark" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7047EB" />
                  <stop offset="100%" stopColor="#EDE6FF" />
                </linearGradient>
              </defs>
              {visibleSocieties.map((targetSoc, idx) => {
                const yEnd = 35 + idx * 50;
                const active =
                  connectedSocietyIds.size === 0 ||
                  connectedSocietyIds.has(targetSoc.id);
                return (
                  <g key={targetSoc.id}>
                    <path
                      d={`M 10 110 C 120 110, 190 ${yEnd}, 310 ${yEnd}`}
                      fill="none"
                      stroke={active ? 'url(#pulseGradDark)' : 'rgba(255,255,255,0.1)'}
                      strokeWidth={active ? 2.5 : 1.2}
                      strokeDasharray={active ? 'none' : '5 5'}
                      className="connect-line-anim transition-all duration-500"
                    />
                    {active && (
                      <circle r="4" fill="#FFFFFF">
                        <animateMotion
                          dur={`${1.8 + idx * 0.25}s`}
                          repeatCount="indefinite"
                          path={`M 10 110 C 120 110, 190 ${yEnd}, 310 ${yEnd}`}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}
            </svg>

            {activeProvider && (
              <div className="w-full rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] font-semibold tracking-[0.2em] text-[#A78BFA] uppercase">
                    Active Link
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7047EB]/35 px-2.5 py-0.5 text-[11px] font-medium text-[#F1ECFF]">
                    <Sparkles className="h-3 w-3" />
                    {activeProvider.sessions_hosted} sessions
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                  {activeProvider.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#F1ECFF]/75">
                  {activeProvider.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="text-[#F1ECFF]/65">Societies Partnered</span>
                  <span className="font-mono-tech font-semibold text-white">
                    {activeProvider.societies_served || 1} communities
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Residential Societies */}
          <div className="space-y-2.5 lg:col-span-4">
            <p className="mb-2 text-xs font-semibold text-[#A78BFA]">
              Partner Residential Societies
            </p>
            {visibleSocieties.map((society) => {
              const isLinked =
                connectedSocietyIds.size === 0 ||
                connectedSocietyIds.has(society.id);
              return (
                <div
                  key={society.id}
                  className={`rounded-2xl border p-3.5 transition-all duration-300 ${
                    isLinked
                      ? 'border-[#7047EB]/70 bg-white/[0.08]'
                      : 'border-white/8 bg-white/[0.02] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#A78BFA]" />
                      <span className="font-display text-sm font-bold text-white">
                        {society.name}
                      </span>
                    </div>
                    {isLinked && (
                      <span className="rounded-full bg-[#7047EB] px-2 py-0.5 font-mono-tech text-[9px] font-semibold text-white">
                        LINKED
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#F1ECFF]/70">
                    {society.neighborhood} · {society.total_residents} residences
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {society.venue_names.map((v) => (
                      <span
                        key={v}
                        className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-[#F1ECFF]"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
