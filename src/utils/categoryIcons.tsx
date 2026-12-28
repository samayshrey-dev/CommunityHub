import React from 'react';
import {
  ChefHat,
  Code2,
  GraduationCap,
  HeartPulse,
  LucideIcon,
  Music,
  Palette,
  Sparkles,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Music,
  Sparkles,
  Palette,
  Code2,
  HeartPulse,
  ChefHat,
  GraduationCap,
};

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'h-4 w-4',
}) => {
  const Icon = ICON_MAP[name] || Sparkles;
  return <Icon className={className} />;
};
