import React, { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HeroSection } from '../components/landing/HeroSection';
import { SkillMarqueeStrip } from '../components/landing/SkillMarqueeStrip';
import { DiscoverStorySection } from '../components/landing/DiscoverStorySection';
import { ConnectNetworkSection } from '../components/landing/ConnectNetworkSection';
import { ExperienceGallerySection } from '../components/landing/ExperienceGallerySection';
import { GrowMetricsSection } from '../components/landing/GrowMetricsSection';
import { CommunityVoicesSection } from '../components/landing/CommunityVoicesSection';
import { JoinCtaSection } from '../components/landing/JoinCtaSection';
import { ScrollChapterRail } from '../components/landing/ScrollChapterRail';
import { Footer } from '../components/landing/Footer';
import { useHub } from '../context/HubContext';

gsap.registerPlugin(ScrollTrigger);

export const LandingPage: React.FC = () => {
  const { prefersReducedMotion } = useHub();

  useEffect(() => {
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [prefersReducedMotion]);

  return (
    <main className="relative bg-[#FFFFFF]">
      <ScrollChapterRail />
      <div id="hero">
        <HeroSection />
      </div>
      <SkillMarqueeStrip />
      <div id="discover">
        <DiscoverStorySection />
      </div>
      <div id="connect">
        <ConnectNetworkSection />
      </div>
      <div id="experience">
        <ExperienceGallerySection />
      </div>
      <div id="grow">
        <GrowMetricsSection />
      </div>
      <div id="voices">
        <CommunityVoicesSection />
      </div>
      <div id="join">
        <JoinCtaSection />
      </div>
      <Footer />
    </main>
  );
};
