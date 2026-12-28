import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Compass, Palette, ShieldCheck } from 'lucide-react';
import { MagneticButton } from '../ui/MagneticButton';
import { useHub } from '../../context/HubContext';

export const JoinCtaSection: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useHub();

  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[32px] bg-[#201A2C] px-6 py-16 text-white shadow-[0_28px_70px_rgba(32,26,44,0.22)] sm:px-12 lg:px-16">
          <img
            src="/images/yoga-sunrise.jpg"
            alt="Rooftop sunrise wellness session"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#201A2C] via-[#45218F]/80 to-[#201A2C]/90" />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="text-xs font-semibold text-[#A78BFA]">
                05 · Join The Ecosystem
              </span>
              <h2 className="mt-3 text-3xl leading-[1.06] font-bold tracking-[-0.03em] sm:text-5xl">
                Your neighborhood is ready to{' '}
                <span className="font-bold text-[#D9C8FF]">
                  gather.
                </span>
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#F1ECFF]/85">
                Explore upcoming courtyard salons, host your craft across verified
                residential societies, or govern your community&apos;s venue calendar.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
              <MagneticButton
                variant="primary"
                onClick={() => navigate('/explore')}
              >
                <Compass className="h-4 w-4" />
                Explore Experiences
                <ArrowUpRight className="h-4 w-4" />
              </MagneticButton>

              <MagneticButton
                variant="secondary"
                onClick={() =>
                  navigate(user?.role === 'provider' ? '/dashboard/provider' : '/signup')
                }
              >
                <Palette className="h-4 w-4" />
                Skill Provider Studio
              </MagneticButton>

              <button
                onClick={() =>
                  navigate(user?.role === 'admin' ? '/dashboard/admin' : '/login')
                }
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                <ShieldCheck className="h-4 w-4 text-[#A78BFA]" />
                Society Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
