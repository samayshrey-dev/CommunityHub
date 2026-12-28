import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { MOTION_EASE } from '../../utils/motion';

interface AuthLayoutProps {
  badge: string;
  headline: string;
  accentWord: string;
  subtitle: string;
  image?: string;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  badge,
  headline,
  accentWord,
  subtitle,
  image = '/images/hero-workshop.jpg',
  children,
}) => {
  return (
    <div className="min-h-screen bg-[#F8F6FC] px-4 pt-24 pb-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: MOTION_EASE }}
        className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-[#201A2C]/10 bg-[#FFFFFF] shadow-[0_24px_70px_rgba(32,26,44,0.09)] lg:grid-cols-12"
      >
        {/* Left Visual Showcase Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#201A2C] p-9 text-white lg:col-span-5 lg:flex">
          <img
            src={image}
            alt="Community EventHub workshop gathering"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C] via-[#45218F]/75 to-[#201A2C]/70" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#F1ECFF] backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              {badge}
            </span>
            <h1 className="mt-6 text-3xl leading-[1.12] font-bold tracking-tight">
              {headline}{' '}
              <span className="font-bold text-[#D9C8FF]">
                {accentWord}
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#F1ECFF]/85">
              {subtitle}
            </p>
          </div>

          <div className="relative z-10 space-y-3 border-t border-white/15 pt-5">
            {[
              'Verified residential societies & vetted practitioners',
              'Atomic seat booking & digital neighborhood passes',
              'Real-time admin governance & analytics',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-xs text-[#F1ECFF]/90">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Interactive Form Column */}
        <div className="bg-[#FFFFFF] p-7 sm:p-10 lg:col-span-7">{children}</div>
      </motion.div>
    </div>
  );
};
