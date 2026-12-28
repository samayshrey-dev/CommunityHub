import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, MapPin, Sparkles } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { EventCategory } from '../../types';
import { resolveEventBanner } from '../../services/api';

gsap.registerPlugin(ScrollTrigger);

const STORY_STEPS: {
  step: string;
  category: EventCategory;
  title: string;
  description: string;
  fallbackImage: string;
}[] = [
  {
    step: '01',
    category: 'Art & Creativity',
    title: 'Clubhouses reborn as tactile maker studios.',
    description:
      'Independent ceramicists, watercolour painters, and sketch artists bring portable wheels and materials straight into your society pavilion.',
    fallbackImage: '/images/pottery-session.jpg',
  },
  {
    step: '02',
    category: 'Technology & Programming',
    title: 'Makerspaces alive with Python, AI & robotics.',
    description:
      'Senior engineers lead hands-on coding cohorts, AI workshops, and robotics tinkering labs steps from your apartment.',
    fallbackImage: '/images/robotics-kids.jpg',
  },
  {
    step: '03',
    category: 'Cooking & Lifestyle',
    title: 'Communal kitchens alive with shared craft.',
    description:
      'Small-group sourdough labs, regional cuisine classes, and urban gardening turn neighbors into lifelong collaborators.',
    fallbackImage: '/images/culinary-sourdough.jpg',
  },
  {
    step: '04',
    category: 'Music & Performing Arts',
    title: 'Acoustic lounges curated for live music.',
    description:
      'Guitar lessons, vocal coaching, and vinyl listening circles built for unhurried neighborhood connection.',
    fallbackImage: '/images/sound-music.jpg',
  },
];

export const DiscoverStorySection: React.FC = () => {
  const navigate = useNavigate();
  const { events, prefersReducedMotion } = useHub();
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const activeStep = STORY_STEPS[activeIndex];
  const matchedEvent =
    events.find(
      (e) =>
        e.category === activeStep.category &&
        ['approved', 'rescheduled'].includes(e.approval_status)
    ) || events[0];

  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: '+=160%',
        pin: true,
        scrub: 0.4,
        onUpdate: (self) => {
          const idx = Math.min(
            STORY_STEPS.length - 1,
            Math.floor(self.progress * STORY_STEPS.length)
          );
          setActiveIndex(idx);
        },
      });

      gsap.fromTo(
        '.discover-stage-img',
        { scale: 1.12, clipPath: 'inset(10% 6% 10% 6% round 28px)' },
        {
          scale: 1,
          clipPath: 'inset(0% 0% 0% 0% round 28px)',
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 70%',
            end: 'top top',
            scrub: true,
          },
        }
      );
    });

    return () => mm.revert();
  }, [prefersReducedMotion]);

  const previewImg = matchedEvent
    ? resolveEventBanner(matchedEvent.banner_image, matchedEvent.banner_url)
    : activeStep.fallbackImage;

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#F8F6FC] py-20 lg:flex lg:min-h-screen lg:items-center lg:py-16"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#201A2C]/10 pb-5">
          <div>
            <span className="text-xs font-semibold text-[#7047EB]">
              01 · Scroll Storytelling
            </span>
            <h2 className="mt-2 text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-[#201A2C] sm:text-5xl">
              Every courtyard holds a{' '}
              <span className="font-bold text-[#7047EB]">
                living
              </span>{' '}
              studio.
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-xs text-[#777180]">
            <span>{activeStep.step}</span>
            <div className="h-1 w-24 overflow-hidden rounded-full bg-[#F1ECFF]">
              <div
                className="h-full rounded-full bg-[#7047EB] transition-all duration-300"
                style={{
                  width: `${((activeIndex + 1) / STORY_STEPS.length) * 100}%`,
                }}
              />
            </div>
            <span>0{STORY_STEPS.length}</span>
          </div>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Interactive Step Index */}
          <div className="space-y-2.5 lg:col-span-5">
            {STORY_STEPS.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.step}
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all duration-300 ${
                    isActive
                      ? 'border-[#7047EB] bg-[#FFFFFF] shadow-[0_14px_36px_rgba(69,33,143,0.1)]'
                      : 'border-[#201A2C]/8 bg-white/50 hover:border-[#7047EB]/35 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#7047EB]">
                      {item.step} · {item.category}
                    </span>
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-[#7047EB]" />
                    )}
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[#201A2C] sm:text-lg">
                    {item.title}
                  </h3>
                  {isActive && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#777180]">
                      {item.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Masked Stage Showcase */}
          <div className="lg:col-span-7">
            <div
              onClick={() => matchedEvent && navigate(`/events/${matchedEvent.id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && matchedEvent) {
                  e.preventDefault();
                  navigate(`/events/${matchedEvent.id}`);
                }
              }}
              data-cursor="view"
              className="discover-stage-img group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-[28px] border border-[#201A2C]/12 bg-[#201A2C] shadow-[0_24px_60px_rgba(32,26,44,0.14)]"
            >
              <img
                key={previewImg}
                src={previewImg}
                alt={matchedEvent?.title || activeStep.title}
                className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C]/92 via-[#201A2C]/25 to-transparent" />

              <div className="absolute top-5 right-5 left-5 flex items-center justify-between">
                <span className="glass-dark-overlay inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[#F1ECFF]">
                  <Sparkles className="h-3 w-3 text-[#A78BFA]" />
                  {activeStep.category}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#201A2C] transition-transform group-hover:rotate-45 group-hover:bg-[#7047EB] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="absolute right-6 bottom-6 left-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h4 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    {matchedEvent?.title || activeStep.title}
                  </h4>
                  {matchedEvent && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#F1ECFF]/90">
                      <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" />
                      {matchedEvent.society_name} · {matchedEvent.venue_name}
                    </p>
                  )}
                </div>
                {matchedEvent && (
                  <div className="glass-dark-overlay rounded-xl px-4 py-2 text-right">
                    <p className="font-mono-tech text-[10px] text-[#F1ECFF]/75 uppercase">
                      Availability
                    </p>
                    <p className="font-display text-base font-bold text-white">
                      {Math.max(
                        0,
                        matchedEvent.max_participants -
                          matchedEvent.current_registrations
                      )}{' '}
                      seats open
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
