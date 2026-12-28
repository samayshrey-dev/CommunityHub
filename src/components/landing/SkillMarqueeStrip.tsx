import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useHub } from '../../context/HubContext';
import { CategoryIcon } from '../../utils/categoryIcons';

export const SkillMarqueeStrip: React.FC = () => {
  const navigate = useNavigate();
  const { skillCategories, prefersReducedMotion } = useHub();

  const items = skillCategories.flatMap((cat) =>
    cat.skills.slice(0, 3).map((sk) => ({
      name: sk.name,
      category: cat.name,
      icon: cat.icon_name,
    }))
  );

  if (items.length === 0) return null;
  const doubled = [...items, ...items];

  return (
    <div className="relative overflow-hidden border-y border-[#7047EB]/15 bg-[#F8F6FC] py-3.5">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F8F6FC] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F8F6FC] to-transparent" />

      <motion.div
        animate={prefersReducedMotion ? undefined : { x: ['0%', '-50%'] }}
        transition={{
          duration: 38,
          ease: 'linear',
          repeat: Infinity,
        }}
        className="flex w-max gap-3 px-4 hover:[animation-play-state:paused]"
      >
        {doubled.map((item, idx) => (
          <button
            key={`${item.name}-${idx}`}
            onClick={() =>
              navigate(
                `/explore?q=${encodeURIComponent(item.name)}&cat=${encodeURIComponent(
                  item.category
                )}`
              )
            }
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#7047EB]/18 bg-white px-4 py-1.5 text-xs font-semibold text-[#201A2C] shadow-2xs transition hover:border-[#7047EB] hover:bg-[#F1ECFF] hover:text-[#45218F]"
          >
            <CategoryIcon name={item.icon} className="h-3.5 w-3.5 text-[#7047EB]" />
            <span>{item.name}</span>
          </button>
        ))}
      </motion.div>
    </div>
  );
};
