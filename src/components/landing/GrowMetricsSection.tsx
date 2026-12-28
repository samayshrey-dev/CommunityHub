import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHub } from '../../context/HubContext';

gsap.registerPlugin(ScrollTrigger);

export const GrowMetricsSection: React.FC = () => {
  const { overviewAnalytics, prefersReducedMotion } = useHub();
  const sectionRef = useRef<HTMLElement>(null);

  const counters = [
    {
      label: 'Active Neighborhood Learners',
      target: overviewAnalytics?.active_learners ?? 2240,
      suffix: '+',
    },
    {
      label: 'Curated Monthly Salons',
      target: overviewAnalytics?.monthly_salons ?? 148,
      suffix: '',
    },
    {
      label: 'Repeat Resident Participation',
      target: overviewAnalytics?.retention_rate ?? 98,
      suffix: '%',
    },
    {
      label: 'Partnered Societies',
      target: overviewAnalytics?.partnered_societies ?? 4,
      suffix: '',
    },
  ];

  const chartData = overviewAnalytics?.growth_series ?? [];

  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sectionRef.current,
        { backgroundColor: '#FFFFFF' },
        {
          backgroundColor: '#F8F6FC',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 75%',
            end: 'top 25%',
            scrub: true,
          },
        }
      );

      document.querySelectorAll<HTMLElement>('.grow-counter').forEach((el) => {
        const endVal = Number(el.dataset.target || '0');
        const suffix = el.dataset.suffix || '';
        const obj = { val: 0 };

        gsap.to(obj, {
          val: endVal,
          duration: 1.6,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${Math.round(obj.val).toLocaleString()}${suffix}`;
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion, overviewAnalytics]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#FFFFFF] py-24 sm:py-32"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold text-[#7047EB]">
              04 · Community Velocity
            </span>
            <h2 className="mt-2 text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-[#201A2C] sm:text-5xl">
              From quiet towers to{' '}
              <span className="font-bold text-[#7047EB]">
                living
              </span>{' '}
              ecosystems.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#777180]">
              Every workshop strengthens neighborhood trust, activates dormant
              clubhouses, and delivers transparent metrics for society committees.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#201A2C]/10 pt-6">
              {counters.map((item) => (
                <div
                  key={item.label}
                  className="surface-card rounded-2xl p-4"
                >
                  <p
                    className="grow-counter font-mono-tech text-2xl font-bold text-[#45218F] sm:text-3xl"
                    data-target={item.target}
                    data-suffix={item.suffix}
                  >
                    {prefersReducedMotion
                      ? `${item.target.toLocaleString()}${item.suffix}`
                      : `0${item.suffix}`}
                  </p>
                  <p className="mt-1 text-xs text-[#777180]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="surface-card rounded-[24px] p-6 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#7047EB]">
                    6-Month Participation Trajectory
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#201A2C]">
                    Monthly Resident Attendance
                  </h3>
                </div>
                <span className="rounded-full bg-[#F1ECFF] px-3 py-1 font-mono-tech text-[11px] font-semibold text-[#45218F]">
                  Live Telemetry
                </span>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="purpleGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7047EB" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#F1ECFF" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="rgba(32,26,44,0.06)"
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      stroke="#777180"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#777180"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'rgba(112,71,235,0.2)',
                        borderRadius: '14px',
                        color: '#201A2C',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="residents"
                      name="Participating Residents"
                      stroke="#7047EB"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#purpleGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
