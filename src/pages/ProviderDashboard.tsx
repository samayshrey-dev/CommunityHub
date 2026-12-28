import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  Layers,
  MapPin,
  Plus,
  PlusCircle,
  Search,
  Star,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, DashboardTab } from '../components/dashboard/DashboardShell';
import { useHub } from '../context/HubContext';
import {
  AgeGroup,
  EventReview,
  LearningFormat,
  PaginatedResponse,
  ProgramType,
  SkillLevel,
  SkillProvider,
} from '../types';
import { MagneticButton } from '../components/ui/MagneticButton';
import {
  apiRequest,
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../services/api';
import { downloadCsv } from '../utils/exports';

export const ProviderDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    events,
    skillCategories,
    societies,
    venues,
    registrations,
    refundRequests,
    providerAnalytics,
    createEventProposal,
    updateAttendance,
    decideRefund,
    upgradeProviderPlan,
    triggerEventReminders,
    pushToast,
  } = useHub();

  const [activeTab, setActiveTab] = useState('studio');
  const [providerProfile, setProviderProfile] = useState<SkillProvider | null>(null);
  const [reviews, setReviews] = useState<EventReview[]>([]);
  const [participantSearch, setParticipantSearch] = useState('');

  // Profile Editor
  const [titleDraft, setTitleDraft] = useState('');
  const [expertiseDraft, setExpertiseDraft] = useState('');
  const [bioDraft, setBioDraft] = useState('');
  const [languagesDraft, setLanguagesDraft] = useState('English, Hindi');
  const [qualificationsDraft, setQualificationsDraft] = useState('');
  const [locationsDraft, setLocationsDraft] = useState('Indiranagar, Koramangala');
  const [availDay, setAvailDay] = useState('Saturday');
  const [availStart, setAvailStart] = useState('10:00');
  const [availEnd, setAvailEnd] = useState('13:00');

  // Multi-step Workshop / Class Creation Wizard (Steps 1..4)
  const [wizardStep, setWizardStep] = useState(1);
  const [title, setTitle] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0);
  const [selectedSkillId, setSelectedSkillId] = useState<number>(0);
  const [programType, setProgramType] = useState<ProgramType>('one_time');
  const [learningFormat, setLearningFormat] = useState<LearningFormat>('group');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('beginner');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('all_ages');
  const [description, setDescription] = useState('');
  const [societyId, setSocietyId] = useState<number>(0);
  const [venueId, setVenueId] = useState<number>(0);
  const [eventDate, setEventDate] = useState('2027-01-12');
  const [startTime, setStartTime] = useState('18:30');
  const [endTime, setEndTime] = useState('20:30');
  const [durationMinutes, setDurationMinutes] = useState('120');
  const [totalSessions, setTotalSessions] = useState('1');
  const [price, setPrice] = useState('950');
  const [capacity, setCapacity] = useState('14');
  const [objectivesInput, setObjectivesInput] = useState(
    'Build core confidence, Practice hands-on techniques'
  );
  const [materialsInput, setMaterialsInput] = useState(
    'Starter kit provided by instructor, Notebook recommended'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    apiRequest<SkillProvider>('/providers/me/')
      .then((prof) => {
        setProviderProfile(prof);
        setTitleDraft(prof.professional_title || '');
        setExpertiseDraft(prof.expertise || '');
        setBioDraft(prof.description || '');
        if (prof.languages_spoken?.length) setLanguagesDraft(prof.languages_spoken.join(', '));
        if (prof.qualifications?.length) setQualificationsDraft(prof.qualifications.join(', '));
        if (prof.preferred_locations?.length) setLocationsDraft(prof.preferred_locations.join(', '));
      })
      .catch(() => null);
    apiRequest<PaginatedResponse<EventReview>>('/reviews/?page_size=20')
      .then((res) => setReviews(res.results))
      .catch(() => setReviews([]));
  }, []);

  useEffect(() => {
    if (skillCategories.length > 0 && selectedCategoryId === 0) {
      setSelectedCategoryId(skillCategories[0].id);
    }
  }, [skillCategories, selectedCategoryId]);

  const activeCategory = useMemo(
    () => skillCategories.find((c) => c.id === selectedCategoryId) || skillCategories[0] || null,
    [skillCategories, selectedCategoryId]
  );

  useEffect(() => {
    if (activeCategory && activeCategory.skills.length > 0) {
      if (!activeCategory.skills.some((s) => s.id === selectedSkillId)) {
        setSelectedSkillId(activeCategory.skills[0].id);
      }
    }
  }, [activeCategory, selectedSkillId]);

  useEffect(() => {
    if (societies.length > 0 && societyId === 0) {
      setSocietyId(societies[0].id);
    }
  }, [societies, societyId]);

  const societyVenues = useMemo(
    () => venues.filter((v) => v.society === societyId),
    [venues, societyId]
  );

  useEffect(() => {
    if (societyVenues.length > 0 && !societyVenues.some((v) => v.id === venueId)) {
      setVenueId(societyVenues[0].id);
    }
  }, [societyVenues, venueId]);

  const myEvents = useMemo(
    () =>
      events.filter((e) =>
        providerProfile ? e.provider === providerProfile.id : false
      ),
    [events, providerProfile]
  );

  const upcomingCount = myEvents.filter((e) =>
    ['approved', 'rescheduled'].includes(e.approval_status)
  ).length;
  const completedCount = myEvents.filter(
    (e) => e.approval_status === 'completed'
  ).length;

  const filteredRegistrations = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    return registrations.filter(
      (r) =>
        !q ||
        r.resident_name.toLowerCase().includes(q) ||
        r.event_title.toLowerCase().includes(q) ||
        r.resident_email.toLowerCase().includes(q)
    );
  }, [participantSearch, registrations]);

  const tabs: DashboardTab[] = [
    { id: 'studio', label: 'Create Class / Workshop', icon: PlusCircle },
    {
      id: 'tracking',
      label: 'Submissions',
      icon: ClipboardList,
      badge: myEvents.filter((e) => e.approval_status === 'pending').length,
    },
    { id: 'registrations', label: 'Participants', icon: Users, badge: registrations.length },
    { id: 'analytics', label: 'Profile & Performance', icon: BarChart3 },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiRequest<SkillProvider>('/providers/me/', {
        method: 'PATCH',
        body: JSON.stringify({
          professional_title: titleDraft,
          expertise: expertiseDraft,
          description: bioDraft,
          languages_spoken: languagesDraft.split(',').map((s) => s.trim()).filter(Boolean),
          qualifications: qualificationsDraft.split(',').map((s) => s.trim()).filter(Boolean),
          preferred_locations: locationsDraft.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      setProviderProfile(updated);
      pushToast({ title: 'Instructor Profile Updated', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Update Failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'warning',
      });
    }
  };

  const handleAddAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/providers/availability/', {
        method: 'POST',
        body: JSON.stringify({
          day_of_week: availDay,
          start_time: `${availStart}:00`,
          end_time: `${availEnd}:00`,
        }),
      });
      const refreshed = await apiRequest<SkillProvider>('/providers/me/');
      setProviderProfile(refreshed);
      pushToast({ title: 'Teaching Slot Added', variant: 'success' });
    } catch {
      pushToast({ title: 'Could not add slot', variant: 'warning' });
    }
  };

  const handleDeleteAvailability = async (slotId: number) => {
    await apiRequest(`/providers/availability/${slotId}/`, { method: 'DELETE' });
    const refreshed = await apiRequest<SkillProvider>('/providers/me/');
    setProviderProfile(refreshed);
  };

  const handleNextStep = () => {
    setErrors({});
    if (wizardStep === 1) {
      if (title.trim().length < 4) {
        setErrors({ title: 'Enter a workshop/class title (min 4 characters).' });
        return;
      }
      if (description.trim().length < 15) {
        setErrors({ description: 'Provide a clear curriculum overview (min 15 characters).' });
        return;
      }
    }
    if (wizardStep === 2 && (!societyId || !venueId)) {
      setErrors({ venue: 'Select a target society and venue.' });
      return;
    }
    setWizardStep((s) => Math.min(4, s + 1));
  };

  const handleCreateSubmit = async () => {
    setSubmitting(true);
    try {
      const catName = activeCategory?.name || 'Art & Creativity';
      await createEventProposal({
        title: title.trim(),
        subtitle: description.trim().slice(0, 90),
        description: description.trim(),
        category: catName,
        skill_category: activeCategory?.id || null,
        skill: selectedSkillId || null,
        society: societyId,
        venue: venueId,
        event_date: eventDate,
        start_time: `${startTime}:00`,
        end_time: `${endTime}:00`,
        duration_minutes: Number(durationMinutes) || 90,
        total_sessions: Number(totalSessions) || 1,
        program_type: programType,
        learning_format: learningFormat,
        skill_level: skillLevel,
        age_group: ageGroup,
        max_participants: Number(capacity) || 14,
        price: Number(price) || 0,
        learning_objectives: objectivesInput.split(',').map((s) => s.trim()).filter(Boolean),
        required_materials: materialsInput.split(',').map((s) => s.trim()).filter(Boolean),
        highlights: [
          `${totalSessions} session${Number(totalSessions) > 1 ? 's' : ''}`,
          `${skillLevel.replace('_', ' ')} level`,
          learningFormat === 'individual' ? '1-on-1 coaching' : 'Group workshop',
        ],
        tags: [catName, skillLevel],
      });
      setTitle('');
      setDescription('');
      setWizardStep(1);
      setActiveTab('tracking');
    } catch (err) {
      setErrors({
        submit: err instanceof Error ? err.message : 'Unable to submit proposal.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSocName = societies.find((s) => s.id === societyId)?.name || 'Society';
  const selectedVenueName = societyVenues.find((v) => v.id === venueId)?.name || 'Venue';
  const selectedSkillName =
    activeCategory?.skills.find((s) => s.id === selectedSkillId)?.name || 'Skill';

  return (
    <DashboardShell
      role="provider"
      title="Instructor & Creator Studio"
      subtitle="Publish workshops, recurring weekly classes, or multi-day programs across verified societies."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        providerProfile ? (
          <button
            onClick={() => navigate(`/instructors/${providerProfile.id}`)}
            className="rounded-full border border-[#7047EB]/30 bg-[#F1ECFF] px-4 py-2 text-xs font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
          >
            View Public Profile →
          </button>
        ) : undefined
      }
    >
      {/* 6-Metric Studio Ribbon */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: 'Events Organised', value: myEvents.length, icon: Layers },
          { label: 'Upcoming Classes', value: upcomingCount, icon: Calendar },
          {
            label: 'Total Bookings',
            value: providerAnalytics?.total_registrations ?? registrations.length,
            icon: Users,
          },
          { label: 'Completed', value: completedCount, icon: CheckCircle2 },
          {
            label: 'Avg Rating',
            value: providerAnalytics?.rating ?? providerProfile?.rating ?? 5.0,
            icon: Star,
          },
          {
            label: 'Est. Revenue',
            value: `₹${(providerAnalytics?.estimated_revenue ?? 0).toLocaleString()}`,
            icon: BarChart3,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="surface-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#777180]">
                  {kpi.label}
                </span>
                <Icon className="h-3.5 w-3.5 text-[#7047EB]" />
              </div>
              <p className="mt-1.5 font-mono-tech text-2xl font-bold text-[#201A2C]">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {activeTab === 'studio' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="surface-card rounded-2xl p-6 lg:col-span-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#201A2C]/8 pb-4">
              <div>
                <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                  Step {wizardStep} of 4
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-[#201A2C]">
                  {wizardStep === 1 && 'Skill Category, Level & Format'}
                  {wizardStep === 2 && 'Society, Venue & Session Schedule'}
                  {wizardStep === 3 && 'Pricing, Objectives & Materials'}
                  {wizardStep === 4 && 'Review & Submit for Approval'}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-2 rounded-full transition-all ${
                      step === wizardStep
                        ? 'w-8 bg-[#7047EB]'
                        : step < wizardStep
                        ? 'w-4 bg-[#45218F]'
                        : 'w-4 bg-[#F1ECFF]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Workshop or Course Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Python Programming & AI Foundations Cohort"
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                      Skill Category
                    </label>
                    <select
                      value={selectedCategoryId}
                      onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2.5 text-xs font-semibold text-[#201A2C]"
                    >
                      {skillCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                      Specific Skill
                    </label>
                    <select
                      value={selectedSkillId}
                      onChange={(e) => setSelectedSkillId(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2.5 text-xs font-semibold text-[#201A2C]"
                    >
                      {(activeCategory?.skills || []).map((sk) => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#201A2C]">
                      Program Type
                    </label>
                    <select
                      value={programType}
                      onChange={(e) => setProgramType(e.target.value as ProgramType)}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-2.5 py-2 text-xs text-[#201A2C]"
                    >
                      <option value="one_time">One-Time Workshop</option>
                      <option value="recurring_weekly">Recurring Weekly</option>
                      <option value="multi_day">Multi-Day Program</option>
                      <option value="course">Structured Course</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#201A2C]">
                      Format
                    </label>
                    <select
                      value={learningFormat}
                      onChange={(e) => setLearningFormat(e.target.value as LearningFormat)}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-2.5 py-2 text-xs text-[#201A2C]"
                    >
                      <option value="group">Group Session</option>
                      <option value="individual">1-on-1 Individual</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#201A2C]">
                      Skill Level
                    </label>
                    <select
                      value={skillLevel}
                      onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-2.5 py-2 text-xs text-[#201A2C]"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="all_levels">All Levels</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#201A2C]">
                      Age Group
                    </label>
                    <select
                      value={ageGroup}
                      onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-2.5 py-2 text-xs text-[#201A2C]"
                    >
                      <option value="all_ages">All Ages</option>
                      <option value="kids">Kids (6–12)</option>
                      <option value="teens">Teens (13–17)</option>
                      <option value="adults">Adults (18+)</option>
                      <option value="seniors">Seniors (55+)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Description & Curriculum Summary *
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the structure, hands-on practice, and what learners take away..."
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
                  )}
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Target Residential Society
                  </label>
                  <select
                    value={societyId}
                    onChange={(e) => setSocietyId(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  >
                    {societies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.neighborhood})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Preferred Venue
                  </label>
                  <select
                    value={venueId}
                    onChange={(e) => setVenueId(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  >
                    {societyVenues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} (max {v.capacity})
                      </option>
                    ))}
                  </select>
                  {errors.venue && (
                    <p className="mt-1 text-xs text-rose-600">{errors.venue}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#201A2C]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#201A2C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Number of Sessions
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={totalSessions}
                    onChange={(e) => setTotalSessions(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Duration Per Session (mins)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Price Per Learner (₹ — enter 0 for Free)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Max Participants
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Learning Objectives (comma separated)
                  </label>
                  <input
                    type="text"
                    value={objectivesInput}
                    onChange={(e) => setObjectivesInput(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                    Required / Included Materials (comma separated)
                  </label>
                  <input
                    type="text"
                    value={materialsInput}
                    onChange={(e) => setMaterialsInput(e.target.value)}
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-sm text-[#201A2C]"
                  />
                </div>
              </div>
            )}

            {wizardStep === 4 && (
              <div className="space-y-3 rounded-2xl border border-[#7047EB]/20 bg-[#F8F6FC] p-5 text-xs">
                <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                  Submission Summary
                </p>
                <h3 className="font-display text-lg font-bold text-[#201A2C]">{title}</h3>
                <p className="text-[#777180]">{description}</p>
                <div className="grid gap-2 border-t border-[#201A2C]/10 pt-3 sm:grid-cols-2">
                  <p><strong>Skill:</strong> {activeCategory?.name} · {selectedSkillName}</p>
                  <p><strong>Format:</strong> {programType.replace('_', ' ')} · {learningFormat} · {skillLevel}</p>
                  <p><strong>Society & Venue:</strong> {selectedSocName} · {selectedVenueName}</p>
                  <p><strong>Schedule:</strong> {eventDate} ({totalSessions} session{Number(totalSessions) > 1 ? 's' : ''})</p>
                  <p><strong>Fee & Seats:</strong> {Number(price) === 0 ? 'Free' : `₹${price}`} · {capacity} seats</p>
                </div>
                {errors.submit && (
                  <p className="text-xs font-semibold text-rose-600">{errors.submit}</p>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-[#201A2C]/8 pt-4">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => s - 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#201A2C]/15 px-4 py-2 text-xs font-semibold text-[#201A2C] hover:bg-[#F8F6FC]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : (
                <span className="text-xs text-[#777180]">
                  Automatically builds {totalSessions} scheduled session{Number(totalSessions) > 1 ? 's' : ''}
                </span>
              )}

              {wizardStep < 4 ? (
                <MagneticButton type="button" onClick={handleNextStep} className="px-5 py-2.5 text-xs">
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </MagneticButton>
              ) : (
                <MagneticButton
                  type="button"
                  disabled={submitting}
                  onClick={handleCreateSubmit}
                  className="px-5 py-2.5 text-xs"
                >
                  {submitting ? 'Submitting...' : 'Submit Proposal'}
                </MagneticButton>
              )}
            </div>
          </div>

          {/* Live Card Preview */}
          <div className="surface-card overflow-hidden rounded-2xl lg:col-span-4">
            <div className="h-44 overflow-hidden bg-[#201A2C]">
              <img
                src={activeCategory?.banner_url || '/images/hero-workshop.jpg'}
                alt={activeCategory?.name || 'Preview'}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-5">
              <span className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                {activeCategory?.name} · {selectedSkillName}
              </span>
              <h3 className="mt-1.5 font-display text-lg font-bold text-[#201A2C]">
                {title || 'Your Class Title'}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-[#777180]">
                {description || 'Describe the learning journey residents will experience.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#45218F]">
                  {skillLevel.replace('_', ' ')}
                </span>
                <span className="rounded-full bg-[#F8F6FC] px-2.5 py-0.5 text-[10px] font-medium text-[#777180]">
                  {totalSessions} session{Number(totalSessions) > 1 ? 's' : ''} · {durationMinutes}m
                </span>
              </div>
              <div className="mt-4 space-y-1.5 border-t border-[#201A2C]/8 pt-3 text-xs text-[#777180]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#7047EB]" />
                  {selectedSocName} · {selectedVenueName}
                </p>
                <p className="flex items-center justify-between font-semibold text-[#201A2C]">
                  <span>{eventDate}</span>
                  <span>{Number(price) === 0 ? 'Free' : `₹${price}`} · {capacity} seats</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tracking' && (
        <div className="space-y-3">
          {myEvents.map((ev) => {
            const stages = ['Submitted', 'Society Review', 'Approved', 'Completed'];
            const currentStage =
              ev.approval_status === 'completed'
                ? 3
                : ev.approval_status === 'approved' || ev.approval_status === 'rescheduled'
                ? 2
                : 1;
            return (
              <div key={ev.id} className="surface-card rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                      alt={ev.title}
                      className="h-14 w-16 rounded-xl object-cover"
                    />
                    <div>
                      <h3 className="font-display text-base font-bold text-[#201A2C]">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#777180]">
                        {ev.skill_name || ev.category} · {ev.society_name} ·{' '}
                        {formatEventDateLabel(ev.event_date)} (
                        {formatEventTimeRange(ev.start_time, ev.end_time)})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[#F1ECFF] px-3 py-1 font-mono-tech text-[10px] font-bold text-[#45218F] uppercase">
                      {ev.approval_status.replace('_', ' ')}
                    </span>
                    <button
                      onClick={() => navigate(`/events/${ev.id}`)}
                      className="text-xs font-semibold text-[#7047EB] hover:underline"
                    >
                      Open Page
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 border-t border-[#201A2C]/8 pt-3">
                  {stages.map((st, idx) => (
                    <div key={st} className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          idx <= currentStage ? 'bg-[#7047EB]' : 'bg-[#F1ECFF]'
                        }`}
                      />
                      <span
                        className={`text-[11px] font-medium ${
                          idx <= currentStage ? 'text-[#201A2C]' : 'text-[#777180]'
                        }`}
                      >
                        {st}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'registrations' && (
        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#201A2C]">
              Participant Roster ({filteredRegistrations.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-[#201A2C]/12 bg-[#F8F6FC] px-3 py-2">
                <Search className="h-3.5 w-3.5 text-[#7047EB]" />
                <input
                  type="text"
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                  placeholder="Search learner or class..."
                  className="bg-transparent text-xs text-[#201A2C] focus:outline-none"
                />
              </div>
              <button
                onClick={() =>
                  downloadCsv(
                    'participant-roster.csv',
                    ['Learner', 'Email', 'Apartment', 'Workshop', 'Date', 'Attendance'],
                    filteredRegistrations.map((r) => [
                      r.resident_name,
                      r.resident_email,
                      r.apartment_unit || '',
                      r.event_title,
                      r.event_date,
                      r.attendance_status,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1ECFF] px-3.5 py-2 text-xs font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {filteredRegistrations.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#777180]">
              No matching registrations found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#201A2C]/10 text-[11px] font-semibold text-[#777180]">
                    <th className="py-2.5 pr-4">Learner</th>
                    <th className="py-2.5 pr-4">Apartment</th>
                    <th className="py-2.5 pr-4">Class</th>
                    <th className="py-2.5 pr-4">Attendance</th>
                    <th className="py-2.5 text-right">Mark Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#201A2C]/6">
                  {filteredRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-[#F8F6FC]">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#201A2C]">{reg.resident_name}</p>
                        <p className="text-[11px] text-[#777180]">{reg.resident_email}</p>
                      </td>
                      <td className="py-3 pr-4 text-[#777180]">{reg.apartment_unit || '—'}</td>
                      <td className="py-3 pr-4 font-medium text-[#201A2C]">{reg.event_title}</td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#45218F] uppercase">
                          <UserCheck className="h-3 w-3" />
                          {reg.attendance_status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => updateAttendance(reg.id, 'attended')}
                            className="rounded-lg border border-[#7047EB]/25 px-2.5 py-1 text-[11px] font-semibold text-[#7047EB] hover:bg-[#7047EB] hover:text-white"
                          >
                            Attended
                          </button>
                          <button
                            onClick={() => updateAttendance(reg.id, 'absent')}
                            className="rounded-lg border border-[#201A2C]/15 px-2.5 py-1 text-[11px] font-medium text-[#777180] hover:bg-rose-50 hover:text-rose-600"
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-5">
          {/* Provider Earnings, Commission & Plan Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card rounded-2xl p-4">
              <p className="text-[11px] text-[#777180]">Gross Bookings</p>
              <p className="mt-1 font-mono-tech text-2xl font-bold text-[#201A2C]">
                ₹{providerAnalytics?.gross_revenue ?? 0}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-[11px] text-[#777180]">
                Platform Fee ({providerAnalytics?.commission_rate_pct ?? 12}%)
              </p>
              <p className="mt-1 font-mono-tech text-2xl font-bold text-[#777180]">
                ₹{providerAnalytics?.platform_fees ?? 0}
              </p>
            </div>
            <div className="surface-card rounded-2xl border-[#7047EB]/30 bg-[#F1ECFF]/40 p-4">
              <p className="text-[11px] font-semibold text-[#45218F]">Net Practitioner Payout</p>
              <p className="mt-1 font-mono-tech text-2xl font-bold text-[#7047EB]">
                ₹{providerAnalytics?.net_payout ?? 0}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-[11px] text-[#777180]">Attendance & Waitlist</p>
              <p className="mt-1 font-mono-tech text-2xl font-bold text-[#201A2C]">
                {providerAnalytics?.attendance_rate_pct ?? 100}% · {providerAnalytics?.waitlisted_demand ?? 0} WL
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
          <div className="surface-card rounded-2xl p-6 lg:col-span-7">
            <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
              Studio Performance
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#201A2C]">
              Monthly Bookings & Revenue (₹k)
            </h2>
            <div className="mt-4 h-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={providerAnalytics?.monthly_series || []}>
                  <defs>
                    <linearGradient id="provPurpleGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7047EB" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#F1ECFF" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(32,26,44,0.06)" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="month" stroke="#777180" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#777180" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'rgba(112,71,235,0.2)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="bookings" name="Bookings" stroke="#7047EB" strokeWidth={2.5} fill="url(#provPurpleGrad2)" />
                  <Area type="monotone" dataKey="earnings" name="Revenue (₹k)" stroke="#45218F" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Full Instructor Credentials & Bio Editor */}
            <form onSubmit={handleSaveProfile} className="mt-6 space-y-3 border-t border-[#201A2C]/10 pt-5">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-[#7047EB]" />
                <h3 className="font-display text-sm font-bold text-[#201A2C]">
                  Instructor Credentials & Profile
                </h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  placeholder="Professional title"
                  className="rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
                />
                <input
                  type="text"
                  value={expertiseDraft}
                  onChange={(e) => setExpertiseDraft(e.target.value)}
                  placeholder="Core skills"
                  className="rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
                />
                <input
                  type="text"
                  value={languagesDraft}
                  onChange={(e) => setLanguagesDraft(e.target.value)}
                  placeholder="Languages spoken (comma separated)"
                  className="rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
                />
                <input
                  type="text"
                  value={locationsDraft}
                  onChange={(e) => setLocationsDraft(e.target.value)}
                  placeholder="Preferred locations"
                  className="rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
                />
              </div>
              <input
                type="text"
                value={qualificationsDraft}
                onChange={(e) => setQualificationsDraft(e.target.value)}
                placeholder="Qualifications & certifications (comma separated)"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder="About & teaching experience..."
                  className="flex-1 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45218F]"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>

          {/* Right: Teaching Availability + Reviews */}
          <div className="space-y-5 lg:col-span-5">
            <div className="surface-card rounded-2xl p-5">
              <h2 className="font-display text-base font-bold text-[#201A2C]">
                Teaching Availability Slots
              </h2>
              <form onSubmit={handleAddAvailability} className="mt-3 grid grid-cols-4 gap-2">
                <select
                  value={availDay}
                  onChange={(e) => setAvailDay(e.target.value)}
                  className="col-span-2 rounded-lg border border-[#201A2C]/15 bg-[#F8F6FC] px-2 py-1.5 text-xs"
                >
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <input
                  type="time"
                  value={availStart}
                  onChange={(e) => setAvailStart(e.target.value)}
                  className="rounded-lg border border-[#201A2C]/15 bg-[#F8F6FC] px-2 py-1.5 text-xs"
                />
                <input
                  type="time"
                  value={availEnd}
                  onChange={(e) => setAvailEnd(e.target.value)}
                  className="rounded-lg border border-[#201A2C]/15 bg-[#F8F6FC] px-2 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="col-span-4 inline-flex items-center justify-center gap-1 rounded-lg bg-[#F1ECFF] py-1.5 text-xs font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Weekly Slot
                </button>
              </form>

              <div className="mt-3 space-y-1.5">
                {(providerProfile?.availability_slots || []).map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between rounded-xl bg-[#F8F6FC] px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#201A2C]">
                      {slot.day_of_week} · {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
                    </span>
                    <button
                      onClick={() => handleDeleteAvailability(slot.id)}
                      className="text-[#777180] hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#201A2C]">
                  Practitioner Subscription Plan
                </h2>
                <button
                  type="button"
                  onClick={() => triggerEventReminders(48)}
                  className="rounded-full bg-[#F1ECFF] px-3 py-1 text-[11px] font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
                >
                  Send 48h Reminders
                </button>
              </div>
              <p className="mt-1 text-xs text-[#777180]">
                Upgrade your tier to lower platform marketplace commission fees.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(
                  [
                    ['starter', 'Starter', '12% fee'],
                    ['growth', 'Growth', '8% fee'],
                    ['pro', 'Studio Pro', '6% fee'],
                  ] as const
                ).map(([tier, label, fee]) => {
                  const active =
                    (providerProfile?.subscription_tier || providerAnalytics?.subscription_tier || 'starter') === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => upgradeProviderPlan(tier)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-[#7047EB] bg-[#F1ECFF]/80'
                          : 'border-[#201A2C]/12 bg-[#F8F6FC] hover:border-[#7047EB]/40'
                      }`}
                    >
                      <p className="font-display text-xs font-bold text-[#201A2C]">{label}</p>
                      <p className="mt-0.5 font-mono-tech text-[10px] font-bold text-[#7047EB]">{fee}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {refundRequests.length > 0 && (
              <div className="surface-card rounded-2xl p-5">
                <h2 className="font-display text-base font-bold text-[#201A2C]">
                  Refund Requests Queue ({refundRequests.filter((r) => r.status === 'pending').length})
                </h2>
                <div className="mt-3 space-y-2.5">
                  {refundRequests.slice(0, 4).map((rf) => (
                    <div
                      key={rf.id}
                      className="rounded-xl border border-[#201A2C]/10 bg-[#F8F6FC] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[#201A2C]">
                        <span>{rf.resident_name} · ₹{Number(rf.refund_amount)}</span>
                        <span className="font-mono-tech text-[10px] text-[#7047EB] uppercase">{rf.status}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#777180]">{rf.event_title} — {rf.reason}</p>
                      {rf.status === 'pending' && (
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() => decideRefund(rf.id, 'approved', 'Approved by instructor')}
                            className="rounded-lg bg-[#7047EB] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Approve Refund
                          </button>
                          <button
                            type="button"
                            onClick={() => decideRefund(rf.id, 'declined', 'Outside cancellation window')}
                            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="surface-card rounded-2xl p-5">
              <h2 className="font-display text-base font-bold text-[#201A2C]">
                Recent Learner Reviews
              </h2>
              <div className="mt-3 space-y-2.5">
                {reviews.length === 0 ? (
                  <p className="text-xs text-[#777180]">No reviews received yet.</p>
                ) : (
                  reviews.slice(0, 4).map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#201A2C]/8 bg-[#F8F6FC] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[#201A2C]">
                        <span>{rev.resident_name}</span>
                        <span className="text-[#7047EB]">{rev.rating}/5 ★</span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-[#45218F]">
                        {rev.event_title}
                      </p>
                      <p className="mt-1 text-[#777180]">{rev.feedback}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
        </div>
      )}
    </DashboardShell>
  );
};
