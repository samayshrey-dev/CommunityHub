import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Compass,
  LayoutDashboard,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { formatEventDateLabel } from '../../services/api';
import { MOTION_EASE } from '../../utils/motion';

interface CommandItem {
  id: string;
  group: 'Workshop' | 'Skill' | 'Instructor' | 'Navigation';
  title: string;
  subtitle: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { user, events, skillCategories, providers } = useHub();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    // Navigation shortcuts
    list.push({
      id: 'nav-explore',
      group: 'Navigation',
      title: 'Explore All Workshops & Skills',
      subtitle: 'Browse categories, filters, and society map',
      action: () => navigate('/explore'),
    });

    if (user) {
      const dashPath =
        user.role === 'admin'
          ? '/dashboard/admin'
          : user.role === 'provider'
          ? '/dashboard/provider'
          : '/dashboard/resident';
      list.push({
        id: 'nav-dash',
        group: 'Navigation',
        title: `Open ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Workspace`,
        subtitle: `Signed in as ${user.full_name}`,
        action: () => navigate(dashPath),
      });
    } else {
      list.push({
        id: 'nav-login',
        group: 'Navigation',
        title: 'Sign In to EventHub',
        subtitle: 'Access your passes, studio, or society console',
        action: () => navigate('/login'),
      });
    }

    // Approved Workshops
    events
      .filter((e) => ['approved', 'rescheduled'].includes(e.approval_status))
      .forEach((ev) => {
        list.push({
          id: `ev-${ev.id}`,
          group: 'Workshop',
          title: ev.title,
          subtitle: `${ev.society_name} · ${formatEventDateLabel(ev.event_date)}`,
          action: () => navigate(`/events/${ev.id}`),
        });
      });

    // Instructors
    providers.forEach((prov) => {
      list.push({
        id: `prov-${prov.id}`,
        group: 'Instructor',
        title: prov.name,
        subtitle: prov.professional_title,
        action: () => navigate(`/instructors/${prov.id}`),
      });
    });

    // All 56 Skills
    skillCategories.forEach((cat) => {
      cat.skills.forEach((sk) => {
        list.push({
          id: `sk-${sk.id}`,
          group: 'Skill',
          title: sk.name,
          subtitle: cat.name,
          action: () =>
            navigate(`/explore?q=${encodeURIComponent(sk.name)}&cat=${encodeURIComponent(cat.name)}`),
        });
      });
    });

    if (!q) return list.slice(0, 10);
    return list
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [events, navigate, providers, query, skillCategories, user]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) =>
          items.length ? (i - 1 + items.length) % items.length : 0
        );
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, items, onClose, open]);

  const iconFor = (group: CommandItem['group']) => {
    if (group === 'Workshop') return <Calendar className="h-4 w-4 text-[#7047EB]" />;
    if (group === 'Instructor') return <UserCheck className="h-4 w-4 text-[#45218F]" />;
    if (group === 'Skill') return <Sparkles className="h-4 w-4 text-[#7047EB]" />;
    return user ? (
      <LayoutDashboard className="h-4 w-4 text-[#7047EB]" />
    ) : (
      <Compass className="h-4 w-4 text-[#7047EB]" />
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] flex items-start justify-center bg-[#201A2C]/45 px-4 pt-20 backdrop-blur-sm sm:pt-28"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#7047EB]/25 bg-white shadow-[0_30px_90px_rgba(32,26,44,0.28)]"
          >
            <div className="flex items-center gap-3 border-b border-[#201A2C]/10 px-4 py-3.5">
              <Search className="h-4 w-4 text-[#7047EB]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to Python, Guitar, Pottery, instructors, or workshops..."
                className="w-full bg-transparent text-sm text-[#201A2C] placeholder:text-[#777180]/70 focus:outline-none"
              />
              <button
                onClick={onClose}
                aria-label="Close quick search"
                className="rounded-lg p-1 text-[#777180] hover:bg-[#F8F6FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#777180]">
                  No matching skills, workshops, or instructors.
                </p>
              ) : (
                items.map((item, idx) => {
                  const selected = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        selected ? 'bg-[#F1ECFF]' : 'hover:bg-[#F8F6FC]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-xs ring-1 ring-[#201A2C]/8">
                          {iconFor(item.group)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#201A2C]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[#777180]">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-[#45218F] ring-1 ring-[#7047EB]/15">
                          {item.group}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#7047EB]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#201A2C]/8 bg-[#F8F6FC] px-4 py-2 text-[11px] text-[#777180]">
              <span>Navigate with ↑ ↓ and Enter</span>
              <span className="font-mono-tech">Esc to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
