import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BadgeCheck,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  Compass,
  Flame,
  Heart,
  Map as MapIcon,
  MapPin,
  Search,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useHub } from '../context/HubContext';
import { CommunityEvent, LearningFormat, SkillLevel } from '../types';
import { SocietyMap } from '../components/explore/SocietyMap';
import { EventCalendar } from '../components/explore/EventCalendar';
import { Footer } from '../components/landing/Footer';
import { MagneticButton } from '../components/ui/MagneticButton';
import { CategoryIcon } from '../utils/categoryIcons';
import {
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../services/api';

export const ExplorePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    events,
    eventsLoading,
    backendReachable,
    skillCategories,
    societies,
    providers,
    registrations,
    savedIds,
    toggleSavedEvent,
    setSelectedEventId,
  } = useHub();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<'all' | SkillLevel>('all');
  const [selectedFormat, setSelectedFormat] = useState<'all' | LearningFormat>('all');
  const [selectedPrice, setSelectedPrice] = useState<'all' | 'free' | 'under800' | '800plus'>('all');
  const [selectedDateRange, setSelectedDateRange] = useState<'all' | 'week' | 'month'>('all');
  const [viewMode, setViewMode] = useState<'editorial' | 'map'>('editorial');
  const [isFiltering, setIsFiltering] = useState(false);

  useEffect(() => {
    const qParam = searchParams.get('q');
    const catParam = searchParams.get('cat');
    if (qParam !== null) setQuery(qParam);
    if (catParam !== null) setSelectedCategory(catParam);
  }, [searchParams]);

  const approvedEvents = useMemo(
    () =>
      events.filter((e) =>
        ['approved', 'rescheduled'].includes(e.approval_status)
      ),
    [events]
  );

  const activeCategoryObj = useMemo(
    () => skillCategories.find((c) => c.name === selectedCategory) || null,
    [skillCategories, selectedCategory]
  );

  const registeredEventIds = useMemo(
    () =>
      new Set(
        registrations
          .filter((r) => r.registration_status === 'confirmed')
          .map((r) => r.event)
      ),
    [registrations]
  );

  const neighborhoods = useMemo(
    () => ['All', ...Array.from(new Set(societies.map((s) => s.neighborhood)))],
    [societies]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const pool = new Set<string>();
    skillCategories.forEach((cat) => {
      cat.skills.forEach((sk) => {
        if (sk.name.toLowerCase().includes(q)) pool.add(sk.name);
      });
    });
    approvedEvents.forEach((ev) => {
      if (ev.title.toLowerCase().includes(q)) pool.add(ev.title);
      if (ev.provider_name.toLowerCase().includes(q)) pool.add(ev.provider_name);
      if (ev.category.toLowerCase().includes(q)) pool.add(ev.category);
    });
    return Array.from(pool).slice(0, 6);
  }, [approvedEvents, query, skillCategories]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return approvedEvents.filter((ev) => {
      const catMatch = selectedCategory === 'All' || ev.category === selectedCategory;
      const skillMatch =
        selectedSkill === 'All' ||
        ev.skill_name.toLowerCase() === selectedSkill.toLowerCase() ||
        ev.title.toLowerCase().includes(selectedSkill.toLowerCase());
      const locMatch =
        selectedNeighborhood === 'All' || ev.neighborhood === selectedNeighborhood;
      const levelMatch =
        selectedLevel === 'all' ||
        ev.skill_level === selectedLevel ||
        ev.skill_level === 'all_levels';
      const formatMatch =
        selectedFormat === 'all' || ev.learning_format === selectedFormat;

      const priceNum = Number(ev.price);
      const priceMatch =
        selectedPrice === 'all' ||
        (selectedPrice === 'free' && priceNum === 0) ||
        (selectedPrice === 'under800' && priceNum > 0 && priceNum < 800) ||
        (selectedPrice === '800plus' && priceNum >= 800);

      let dateMatch = true;
      if (selectedDateRange !== 'all') {
        const evDate = new Date(`${ev.event_date}T12:00:00`);
        const diffDays = (evDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
        if (selectedDateRange === 'week') dateMatch = diffDays >= 0 && diffDays <= 7;
        if (selectedDateRange === 'month') dateMatch = diffDays >= 0 && diffDays <= 30;
      }

      const qMatch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.subtitle.toLowerCase().includes(q) ||
        ev.skill_name.toLowerCase().includes(q) ||
        ev.provider_name.toLowerCase().includes(q) ||
        ev.society_name.toLowerCase().includes(q) ||
        ev.venue_name.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q);

      return (
        catMatch &&
        skillMatch &&
        locMatch &&
        levelMatch &&
        formatMatch &&
        priceMatch &&
        dateMatch &&
        qMatch
      );
    });
  }, [
    approvedEvents,
    query,
    selectedCategory,
    selectedDateRange,
    selectedFormat,
    selectedLevel,
    selectedNeighborhood,
    selectedPrice,
    selectedSkill,
  ]);

  const popularEvents = useMemo(
    () =>
      [...approvedEvents]
        .sort(
          (a, b) =>
            b.current_registrations / Math.max(1, b.max_participants) -
            a.current_registrations / Math.max(1, a.max_participants)
        )
        .slice(0, 3),
    [approvedEvents]
  );

  const triggerFilterPulse = (fn: () => void) => {
    setIsFiltering(true);
    fn();
    setTimeout(() => setIsFiltering(false), 150);
  };

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('All');
    setSelectedSkill('All');
    setSelectedNeighborhood('All');
    setSelectedLevel('all');
    setSelectedFormat('all');
    setSelectedPrice('all');
    setSelectedDateRange('all');
  };

  const renderStatusBadge = (ev: CommunityEvent) => {
    const isReg = registeredEventIds.has(ev.id);
    const seatsLeft = Math.max(0, ev.max_participants - ev.current_registrations);

    if (isReg) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#7047EB] px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-white">
          <CheckCircle2 className="h-3 w-3" />
          REGISTERED
        </span>
      );
    }
    if (seatsLeft === 0) {
      return (
        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-rose-700">
          FULL
        </span>
      );
    }
    if (Number(ev.price) === 0) {
      return (
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-emerald-700">
          FREE · {seatsLeft} OPEN
        </span>
      );
    }
    return (
      <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#45218F]">
        {seatsLeft} SEATS OPEN
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] pt-24">
      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        {!backendReachable && (
          <div className="mb-5 rounded-2xl border border-[#7047EB]/30 bg-[#F1ECFF] px-4 py-3 text-xs font-medium text-[#45218F]">
            Unable to connect to backend API. Ensure Django is running on port 8000.
          </div>
        )}

        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#201A2C]/10 pb-6">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#7047EB]">
              <Compass className="h-3.5 w-3.5" />
              Community Learning Marketplace
            </span>
            <h1 className="mt-1.5 text-3xl font-bold tracking-[-0.03em] text-[#201A2C] sm:text-5xl">
              Learn{' '}
              <span className="font-bold text-[#7047EB]">
                creative & technical
              </span>{' '}
              skills nearby.
            </h1>
          </div>

          <div className="inline-flex rounded-full border border-[#201A2C]/12 bg-[#F8F6FC] p-1">
            <button
              onClick={() => setViewMode('editorial')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                viewMode === 'editorial'
                  ? 'bg-[#7047EB] text-white shadow-xs'
                  : 'text-[#777180] hover:text-[#201A2C]'
              }`}
            >
              Marketplace
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                viewMode === 'map'
                  ? 'bg-[#7047EB] text-white shadow-xs'
                  : 'text-[#777180] hover:text-[#201A2C]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map & Calendar
            </button>
          </div>
        </div>

        {/* Dynamic Category Browser Cards (Managed from Admin DB) */}
        {skillCategories.length > 0 && (
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#777180]">
                Explore {skillCategories.length} Disciplines ·{' '}
                {skillCategories.reduce((acc, c) => acc + c.skills.length, 0)} Skills
              </p>
              {selectedCategory !== 'All' && (
                <button
                  onClick={() =>
                    triggerFilterPulse(() => {
                      setSelectedCategory('All');
                      setSelectedSkill('All');
                    })
                  }
                  className="text-xs font-semibold text-[#7047EB] hover:underline"
                >
                  Show All Categories
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {skillCategories.map((cat) => {
                const isSelected = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    onClick={() =>
                      triggerFilterPulse(() => {
                        setSelectedCategory(isSelected ? 'All' : cat.name);
                        setSelectedSkill('All');
                      })
                    }
                    className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#7047EB] bg-[#F1ECFF] shadow-[0_12px_28px_rgba(112,71,235,0.16)]'
                        : 'border-[#201A2C]/10 bg-[#F8F6FC] hover:border-[#7047EB]/45 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: cat.accent_color || '#7047EB' }}
                      >
                        <CategoryIcon name={cat.icon_name} className="h-4 w-4" />
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-[#777180]">
                        {cat.event_count} live
                      </span>
                    </div>
                    <div className="mt-3">
                      <p className="font-display text-xs font-bold leading-snug text-[#201A2C]">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#777180]">
                        {cat.skills.length} skills
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Sub-skills Chips when a Category is selected */}
            <AnimatePresence>
              {activeCategoryObj && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 overflow-hidden rounded-2xl border border-[#7047EB]/20 bg-[#F8F6FC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#201A2C]">
                      {activeCategoryObj.name}:{' '}
                      <span className="font-normal text-[#777180]">
                        {activeCategoryObj.description}
                      </span>
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button
                      onClick={() => triggerFilterPulse(() => setSelectedSkill('All'))}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        selectedSkill === 'All'
                          ? 'bg-[#7047EB] text-white'
                          : 'bg-white text-[#777180] ring-1 ring-[#201A2C]/10 hover:text-[#201A2C]'
                      }`}
                    >
                      All {activeCategoryObj.name}
                    </button>
                    {activeCategoryObj.skills.map((sk) => (
                      <button
                        key={sk.id}
                        onClick={() =>
                          triggerFilterPulse(() =>
                            setSelectedSkill(selectedSkill === sk.name ? 'All' : sk.name)
                          )
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          selectedSkill === sk.name
                            ? 'bg-[#45218F] text-white'
                            : 'bg-white text-[#201A2C] ring-1 ring-[#7047EB]/20 hover:bg-[#F1ECFF]'
                        }`}
                      >
                        {sk.name}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}

        {/* Search + Multi-Dimensional Filters */}
        <div className="mt-6 space-y-3">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <div className="flex items-center gap-3 rounded-2xl border border-[#201A2C]/12 bg-[#F8F6FC] px-4 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
                <Search className="h-4 w-4 text-[#7047EB]" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                  onChange={(e) => triggerFilterPulse(() => setQuery(e.target.value))}
                  placeholder="Search Python, Guitar, Bollywood, Pottery, Financial Literacy..."
                  className="w-full bg-transparent text-sm text-[#201A2C] placeholder:text-[#777180]/70 focus:outline-none"
                />
                {query && (
                  <button
                    onClick={() => triggerFilterPulse(() => setQuery(''))}
                    aria-label="Clear search"
                    className="rounded-full p-1 text-[#777180] hover:bg-[#F1ECFF]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <AnimatePresence>
                {searchFocused && suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-[#201A2C]/12 bg-white p-1.5 shadow-2xl"
                  >
                    {suggestions.map((item) => (
                      <button
                        key={item}
                        onMouseDown={() => {
                          setQuery(item);
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#201A2C] hover:bg-[#F1ECFF]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#7047EB]" />
                        {item}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative md:col-span-3">
              <div className="flex items-center justify-between rounded-2xl border border-[#201A2C]/12 bg-[#F8F6FC] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#7047EB]" />
                  <select
                    aria-label="Filter by neighborhood"
                    value={selectedNeighborhood}
                    onChange={(e) =>
                      triggerFilterPulse(() => setSelectedNeighborhood(e.target.value))
                    }
                    className="w-full cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold text-[#201A2C] focus:outline-none"
                  >
                    {neighborhoods.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc === 'All' ? 'All Locations' : loc}
                      </option>
                    ))}
                  </select>
                </div>
                <ChevronDown className="pointer-events-none h-3.5 w-3.5 text-[#777180]" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 md:col-span-3">
              <select
                aria-label="Filter by date"
                value={selectedDateRange}
                onChange={(e) =>
                  triggerFilterPulse(() =>
                    setSelectedDateRange(e.target.value as 'all' | 'week' | 'month')
                  )
                }
                className="rounded-2xl border border-[#201A2C]/12 bg-[#F8F6FC] px-3 py-2.5 text-xs font-semibold text-[#201A2C]"
              >
                <option value="all">Any Date</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>

              <select
                aria-label="Filter by price"
                value={selectedPrice}
                onChange={(e) =>
                  triggerFilterPulse(() =>
                    setSelectedPrice(
                      e.target.value as 'all' | 'free' | 'under800' | '800plus'
                    )
                  )
                }
                className="rounded-2xl border border-[#201A2C]/12 bg-[#F8F6FC] px-3 py-2.5 text-xs font-semibold text-[#201A2C]"
              >
                <option value="all">All Prices</option>
                <option value="free">Free Only</option>
                <option value="under800">Under ₹800</option>
                <option value="800plus">₹800+</option>
              </select>
            </div>
          </div>

          {/* Skill Level & Learning Format Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                Level:
              </span>
              {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => triggerFilterPulse(() => setSelectedLevel(lvl))}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition ${
                    selectedLevel === lvl
                      ? 'bg-[#7047EB] text-white'
                      : 'bg-[#F8F6FC] text-[#777180] hover:text-[#201A2C]'
                  }`}
                >
                  {lvl === 'all' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                Format:
              </span>
              {([
                { id: 'all', label: 'All Formats' },
                { id: 'group', label: 'Group Class' },
                { id: 'individual', label: '1-on-1 Individual' },
              ] as const).map((fmt) => (
                <button
                  key={fmt.id}
                  onClick={() => triggerFilterPulse(() => setSelectedFormat(fmt.id))}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    selectedFormat === fmt.id
                      ? 'bg-[#45218F] text-white'
                      : 'bg-[#F8F6FC] text-[#777180] hover:text-[#201A2C]'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Featured Instructors Strip */}
        {providers.length > 0 && viewMode === 'editorial' && (
          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#7047EB]">
                Featured Community Instructors
              </p>
              <span className="text-[11px] text-[#777180]">
                Click any instructor for full credentials & availability
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {providers.slice(0, 5).map((inst) => (
                <button
                  key={inst.id}
                  onClick={() => navigate(`/instructors/${inst.id}`)}
                  className="surface-card group flex items-center gap-3 rounded-2xl p-3 text-left transition hover:border-[#7047EB]"
                >
                  <img
                    src={inst.profile_photo_url || '/images/pottery-session.jpg'}
                    alt={inst.name}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="truncate font-display text-xs font-bold text-[#201A2C] group-hover:text-[#7047EB]">
                        {inst.name}
                      </p>
                      <BadgeCheck className="h-3 w-3 shrink-0 text-[#7047EB]" />
                    </div>
                    <p className="truncate text-[10px] text-[#777180]">
                      {inst.professional_title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 font-mono-tech text-[10px] font-semibold text-[#45218F]">
                      <Star className="h-2.5 w-2.5 fill-[#7047EB] text-[#7047EB]" />
                      {Number(inst.rating).toFixed(2)} · {inst.sessions_hosted} classes
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Popular Workshops Strip */}
        {query === '' && selectedCategory === 'All' && viewMode === 'editorial' && popularEvents.length > 0 && (
          <div className="mt-7 rounded-2xl border border-[#7047EB]/15 bg-[#F8F6FC] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#45218F]">
                <Flame className="h-3.5 w-3.5 text-[#7047EB]" />
                Popular Workshops & Upcoming Classes
              </span>
              <span className="text-[11px] text-[#777180]">
                {filteredEvents.length} matching sessions
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {popularEvents.map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => navigate(`/events/${ev.id}`)}
                  className="flex items-center gap-3 rounded-xl border border-[#201A2C]/8 bg-white p-2.5 text-left transition hover:border-[#7047EB]"
                >
                  <img
                    src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                    alt={ev.title}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-xs font-bold text-[#201A2C]">
                      {ev.title}
                    </p>
                    <p className="truncate text-[11px] text-[#777180]">
                      {ev.skill_name || ev.category} · {ev.skill_level.replace('_', ' ')}
                    </p>
                    <p className="mt-0.5 font-mono-tech text-[10px] font-semibold text-[#7047EB]">
                      {ev.current_registrations}/{ev.max_participants} booked ·{' '}
                      {Number(ev.price) === 0 ? 'Free' : `₹${Number(ev.price)}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Content Feed */}
        <div className="mt-8">
          {eventsLoading || isFiltering ? (
            <div className="grid gap-6 md:grid-cols-12">
              <div className="h-[340px] animate-pulse rounded-[24px] bg-[#F8F6FC] md:col-span-12" />
              <div className="h-[300px] animate-pulse rounded-[24px] bg-[#F8F6FC] md:col-span-5" />
              <div className="h-[300px] animate-pulse rounded-[24px] bg-[#F8F6FC] md:col-span-7" />
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="surface-lavender flex flex-col items-center justify-center rounded-[28px] px-6 py-16 text-center">
              <Compass className="h-8 w-8 text-[#7047EB]" />
              <h2 className="mt-4 font-display text-xl font-bold text-[#201A2C]">
                No workshops match those filters
              </h2>
              <p className="mt-1.5 max-w-md text-xs text-[#777180]">
                Try clearing the skill, price, or date filters to explore more classes.
              </p>
              <div className="mt-5">
                <MagneticButton variant="primary" onClick={resetFilters}>
                  Reset All Filters
                </MagneticButton>
              </div>
            </div>
          ) : viewMode === 'map' ? (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <SocietyMap
                  events={filteredEvents}
                  onSelectEvent={(id) => navigate(`/events/${id}`)}
                />
              </div>
              <div className="lg:col-span-4">
                <EventCalendar
                  events={filteredEvents}
                  onSelectEvent={(id) => navigate(`/events/${id}`)}
                />
              </div>
            </div>
          ) : (
            <motion.div layout className="grid gap-6 md:grid-cols-12">
              {filteredEvents.map((ev, index) => {
                const isSaved = savedIds.includes(ev.id);
                const colClass =
                  index === 0
                    ? 'md:col-span-12'
                    : index === 1
                    ? 'md:col-span-5'
                    : index === 2
                    ? 'md:col-span-7'
                    : 'md:col-span-4';

                if (index === 0) {
                  return (
                    <motion.article
                      layout
                      key={ev.id}
                      className={`${colClass} surface-card group grid overflow-hidden rounded-[28px] transition-all hover:border-[#7047EB]/45 md:grid-cols-12`}
                    >
                      <div
                        onClick={() => navigate(`/events/${ev.id}`)}
                        data-cursor="view"
                        className="relative min-h-[260px] cursor-pointer overflow-hidden md:col-span-7 md:min-h-[360px]"
                      >
                        <img
                          src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                          alt={ev.title}
                          className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C]/75 via-transparent to-transparent" />
                        <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                          <span className="glass-dark-overlay rounded-full px-3 py-1 font-mono-tech text-[10px] tracking-widest text-white uppercase">
                            Featured Class · {ev.total_sessions} Session{ev.total_sessions > 1 ? 's' : ''}
                          </span>
                          {renderStatusBadge(ev)}
                        </div>
                      </div>

                      <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-tech text-[11px] font-bold tracking-widest text-[#7047EB] uppercase">
                              {ev.category} {ev.skill_name ? `· ${ev.skill_name}` : ''}
                            </span>
                            <button
                              onClick={() => toggleSavedEvent(ev.id)}
                              aria-label="Save workshop"
                              className="rounded-full border border-[#201A2C]/12 p-2 text-[#201A2C] transition hover:border-[#7047EB]"
                            >
                              <Heart
                                className={`h-4 w-4 ${
                                  isSaved ? 'fill-[#7047EB] text-[#7047EB]' : ''
                                }`}
                              />
                            </button>
                          </div>

                          <h2
                            onClick={() => navigate(`/events/${ev.id}`)}
                            className="mt-2.5 cursor-pointer font-display text-2xl font-bold tracking-tight text-[#201A2C] transition-colors hover:text-[#7047EB] sm:text-3xl"
                          >
                            {ev.title}
                          </h2>
                          <p className="mt-2 text-sm leading-relaxed text-[#777180]">
                            {ev.description}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#45218F]">
                              {ev.skill_level.replace('_', ' ')}
                            </span>
                            <span className="rounded-full bg-[#F8F6FC] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#201A2C] ring-1 ring-[#201A2C]/10">
                              {ev.learning_format === 'individual' ? '1-on-1 Individual' : 'Group Class'}
                            </span>
                            <span className="rounded-full bg-[#F8F6FC] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#777180]">
                              {ev.program_type.replace('_', ' ')}
                            </span>
                          </div>

                          <div className="mt-4 space-y-1.5 border-t border-[#201A2C]/8 pt-4 text-xs text-[#201A2C]">
                            <p className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-[#7047EB]" />
                              {ev.society_name} · {ev.venue_name}
                            </p>
                            <p className="flex items-center gap-2">
                              <CalendarIcon className="h-3.5 w-3.5 text-[#45218F]" />
                              {formatEventDateLabel(ev.event_date)} ·{' '}
                              {formatEventTimeRange(ev.start_time, ev.end_time)}
                            </p>
                            <p
                              onClick={() => navigate(`/instructors/${ev.provider}`)}
                              className="flex cursor-pointer items-center gap-2 font-semibold text-[#7047EB] hover:underline"
                            >
                              <Users className="h-3.5 w-3.5" />
                              Instructor: {ev.provider_name}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#201A2C]/8 pt-4">
                          <div>
                            <span className="font-mono-tech text-2xl font-bold text-[#201A2C]">
                              {Number(ev.price) === 0 ? 'Free' : `₹${Number(ev.price)}`}
                            </span>
                            {Number(ev.price) > 0 && (
                              <span className="ml-1 text-xs text-[#777180]">/ seat</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setSelectedEventId(ev.id)}
                              className="rounded-full border border-[#201A2C]/15 px-3.5 py-2 text-xs font-semibold text-[#201A2C] hover:border-[#7047EB]"
                            >
                              Quick Book
                            </button>
                            <MagneticButton
                              variant="primary"
                              onClick={() => navigate(`/events/${ev.id}`)}
                              className="px-4 py-2 text-xs"
                            >
                              View Syllabus
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </MagneticButton>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  );
                }

                return (
                  <motion.article
                    layout
                    key={ev.id}
                    className={`${colClass} surface-card group flex flex-col overflow-hidden rounded-[24px] transition-all hover:border-[#7047EB]/45`}
                  >
                    <div
                      onClick={() => navigate(`/events/${ev.id}`)}
                      data-cursor="view"
                      className={`relative cursor-pointer overflow-hidden ${
                        index === 1 || index === 2 ? 'h-56' : 'h-48'
                      }`}
                    >
                      <img
                        src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                        alt={ev.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C]/68 via-transparent to-transparent" />
                      <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between gap-2">
                        {renderStatusBadge(ev)}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSavedEvent(ev.id);
                          }}
                          aria-label="Save workshop"
                          className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#201A2C]"
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              isSaved ? 'fill-[#7047EB] text-[#7047EB]' : ''
                            }`}
                          />
                        </button>
                      </div>
                      <span className="absolute bottom-3 left-3.5 font-mono-tech text-[10px] font-semibold text-white">
                        {ev.neighborhood} · {ev.society_name}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                            {ev.skill_name || ev.category}
                          </p>
                          <button
                            onClick={() => navigate(`/instructors/${ev.provider}`)}
                            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#45218F] hover:underline"
                          >
                            <UserCheck className="h-3 w-3 text-[#7047EB]" />
                            {ev.provider_name}
                          </button>
                        </div>
                        <h3
                          onClick={() => navigate(`/events/${ev.id}`)}
                          className="mt-1.5 cursor-pointer font-display text-lg font-bold text-[#201A2C] transition-colors group-hover:text-[#7047EB]"
                        >
                          {ev.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#777180]">
                          {ev.subtitle}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <span className="rounded-full bg-[#F1ECFF] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#45218F]">
                            {ev.skill_level.replace('_', ' ')}
                          </span>
                          <span className="rounded-full bg-[#F8F6FC] px-2 py-0.5 text-[10px] font-medium text-[#777180]">
                            {ev.total_sessions} session{ev.total_sessions > 1 ? 's' : ''} ·{' '}
                            {ev.learning_format === 'individual' ? '1-on-1' : 'Group'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-[#201A2C]/8 pt-3.5">
                        <div className="flex items-center justify-between text-xs text-[#777180]">
                          <span>
                            {formatEventDateLabel(ev.event_date)} ·{' '}
                            {formatEventTimeRange(ev.start_time, ev.end_time)}
                          </span>
                          <span className="font-display text-sm font-bold text-[#201A2C]">
                            {Number(ev.price) === 0 ? 'Free' : `₹${Number(ev.price)}`}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <button
                            onClick={() => setSelectedEventId(ev.id)}
                            className="text-xs font-medium text-[#777180] hover:text-[#201A2C]"
                          >
                            Quick Book
                          </button>
                          <button
                            onClick={() => navigate(`/events/${ev.id}`)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#7047EB] hover:text-[#45218F]"
                          >
                            Open Details
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};
