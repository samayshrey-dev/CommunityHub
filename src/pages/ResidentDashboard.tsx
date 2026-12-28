import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  History,
  MapPin,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { DashboardShell, DashboardTab } from '../components/dashboard/DashboardShell';
import { useHub } from '../context/HubContext';
import { SocietyMap } from '../components/explore/SocietyMap';
import { EventCalendar } from '../components/explore/EventCalendar';
import {
  apiRequest,
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../services/api';
import { DigitalPassModal } from '../components/ui/DigitalPassModal';
import { EventRegistration } from '../types';
import { downloadIcsEvent } from '../utils/exports';

export const ResidentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    events,
    skillCategories,
    registrations,
    recommendations,
    learningPaths,
    residentAnalytics,
    recMetrics,
    savedIds,
    cancelRegistration,
    toggleSavedEvent,
    submitReview,
    refreshUserWorkspace,
    updateNotificationPreferences,
    recordRecommendationFeedback,
    pushToast,
  } = useHub();

  const [activeTab, setActiveTab] = useState('feed');
  const [interests, setInterests] = useState<string[]>(
    user?.preferred_categories || []
  );
  const [skillLevelPref, setSkillLevelPref] = useState<string>(
    user?.preferred_skill_level || 'all_levels'
  );
  const [savingInterests, setSavingInterests] = useState(false);

  const [reviewingEventId, setReviewingEventId] = useState<number | null>(null);
  const [activePass, setActivePass] = useState<EventRegistration | null>(null);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');

  const approvedEvents = useMemo(
    () =>
      events.filter((e) =>
        ['approved', 'rescheduled'].includes(e.approval_status)
      ),
    [events]
  );

  const upcomingPasses = useMemo(
    () =>
      registrations.filter(
        (r) =>
          (r.registration_status === 'confirmed' || r.registration_status === 'waitlisted') &&
          r.event_status !== 'completed'
      ),
    [registrations]
  );

  const pastHistory = useMemo(
    () =>
      registrations.filter(
        (r) =>
          r.registration_status === 'confirmed' &&
          (r.event_status === 'completed' || r.attendance_status === 'attended')
      ),
    [registrations]
  );

  const savedEvents = useMemo(
    () => approvedEvents.filter((e) => savedIds.includes(e.id)),
    [approvedEvents, savedIds]
  );

  const tabs: DashboardTab[] = [
    { id: 'feed', label: 'For You', icon: Sparkles },
    {
      id: 'passes',
      label: 'Upcoming Passes',
      icon: Ticket,
      badge: upcomingPasses.length,
    },
    { id: 'nearby', label: 'Nearby Map', icon: Compass },
    {
      id: 'saved',
      label: 'Saved',
      icon: Bookmark,
      badge: savedEvents.length,
    },
    { id: 'history', label: 'History & Reviews', icon: History },
  ];

  const handleToggleInterest = async (cat: string) => {
    const next = interests.includes(cat)
      ? interests.filter((i) => i !== cat)
      : [...interests, cat];
    setInterests(next);
    setSavingInterests(true);
    try {
      await apiRequest('/accounts/me/', {
        method: 'PATCH',
        body: JSON.stringify({ preferred_categories: next }),
      });
      await refreshUserWorkspace();
      pushToast({
        title: 'Learning Interests Updated',
        description: 'Recommendations refreshed for your profile.',
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Unable to save interests', variant: 'warning' });
    } finally {
      setSavingInterests(false);
    }
  };

  const handleReviewPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingEventId) return;
    await submitReview(reviewingEventId, rating, feedback);
    setReviewingEventId(null);
    setFeedback('');
  };

  return (
    <DashboardShell
      role="resident"
      title={`Welcome, ${user?.full_name.split(' ')[0] || 'Neighbor'}`}
      subtitle="Your personalized learning calendar, nearby neighborhood workshops, and passbook."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <button
          onClick={() => navigate('/explore')}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45218F]"
        >
          Discover More
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      }
    >
      {/* Compact Resident Snapshot + Interest Manager */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="surface-card grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4 lg:col-span-6">
          <div>
            <p className="text-[11px] text-[#777180]">Upcoming & Waitlist</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold text-[#201A2C]">
              {upcomingPasses.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#777180]">Learning Hours</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold text-[#201A2C]">
              {residentAnalytics?.total_learning_hours ?? 0}h
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#777180]">Attendance Rate</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold text-[#201A2C]">
              {residentAnalytics?.attendance_rate_pct ?? 100}%
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#777180]">Interests</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold text-[#7047EB]">
              {interests.length}
            </p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
              Learning Interests & Level
            </p>
            <div className="flex items-center gap-2">
              <select
                aria-label="Preferred skill level"
                value={skillLevelPref}
                onChange={async (e) => {
                  const nextLvl = e.target.value;
                  setSkillLevelPref(nextLvl);
                  await apiRequest('/accounts/me/', {
                    method: 'PATCH',
                    body: JSON.stringify({ preferred_skill_level: nextLvl }),
                  });
                  await refreshUserWorkspace();
                  pushToast({ title: 'Skill Level Updated', variant: 'success' });
                }}
                className="rounded-lg border border-[#7047EB]/20 bg-[#F8F6FC] px-2 py-1 text-[11px] font-semibold text-[#45218F]"
              >
                <option value="all_levels">All Levels</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              {savingInterests && (
                <span className="text-[10px] text-[#777180]">Syncing...</span>
              )}
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {skillCategories.map((cat) => {
              const active = interests.includes(cat.name);
              return (
                <button
                  key={cat.id}
                  onClick={() => handleToggleInterest(cat.name)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#7047EB] text-white'
                      : 'border border-[#201A2C]/12 bg-[#F8F6FC] text-[#777180] hover:border-[#7047EB]/40'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === 'feed' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Personalized Recommendations Feed */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#201A2C]">
                Recommended Workshops For You
              </h2>
              <span className="font-mono-tech text-[11px] text-[#777180]">
                Transparent Multi-Signal Scorer · CTR {recMetrics?.ctr_pct ?? 0}%
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {recommendations.map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => {
                    recordRecommendationFeedback(
                      ev.id,
                      'clicked',
                      ev.recommendation_score || 0,
                      ev.match_reasons || []
                    );
                    navigate(`/events/${ev.id}`);
                  }}
                  className="surface-card group cursor-pointer overflow-hidden rounded-2xl transition hover:border-[#7047EB]"
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                      alt={ev.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <span className="glass-dark-overlay absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] text-white">
                      {ev.category}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-base font-bold text-[#201A2C] group-hover:text-[#7047EB]">
                      {ev.title}
                    </h3>
                    {ev.match_reasons?.[0] && (
                      <p className="mt-1.5 rounded-lg bg-[#F1ECFF] px-2.5 py-1 text-[11px] font-medium text-[#45218F]">
                        {ev.match_reasons[0]}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between text-xs text-[#777180]">
                      <span>
                        {ev.society_name} · {formatEventDateLabel(ev.event_date)}
                      </span>
                      <span className="font-bold text-[#201A2C]">
                        ₹{Number(ev.price)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Timeline Sidebar */}
          <div className="surface-card rounded-2xl p-5 lg:col-span-4">
            <h2 className="font-display text-base font-bold text-[#201A2C]">
              Upcoming Pass Timeline
            </h2>
            {upcomingPasses.length === 0 ? (
              <p className="mt-4 text-xs text-[#777180]">
                No confirmed upcoming passes. Reserve any recommended workshop!
              </p>
            ) : (
              <div className="mt-4 space-y-3 border-l-2 border-[#F1ECFF] pl-4">
                {upcomingPasses.map((reg) => (
                  <div
                    key={reg.id}
                    onClick={() => navigate(`/events/${reg.event}`)}
                    className="relative cursor-pointer rounded-xl bg-[#F8F6FC] p-3 transition hover:bg-[#F1ECFF]/60"
                  >
                    <span className="absolute top-4 -left-[21px] h-2.5 w-2.5 rounded-full bg-[#7047EB]" />
                    <p className="font-mono-tech text-[10px] font-semibold text-[#7047EB]">
                      {formatEventDateLabel(reg.event_date)} ·{' '}
                      {formatEventTimeRange(reg.event_start_time, reg.event_end_time)}
                    </p>
                    <p className="mt-0.5 font-display text-xs font-bold text-[#201A2C]">
                      {reg.event_title}
                    </p>
                    <p className="text-[11px] text-[#777180]">
                      {reg.event_venue} · {reg.event_society}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'passes' && (
        <div className="grid gap-4 md:grid-cols-2">
          {upcomingPasses.length === 0 ? (
            <div className="surface-card rounded-2xl p-10 text-center md:col-span-2">
              <p className="font-display text-lg font-bold text-[#201A2C]">
                No upcoming passes yet
              </p>
              <button
                onClick={() => navigate('/explore')}
                className="mt-3 text-xs font-semibold text-[#7047EB] hover:underline"
              >
                Browse upcoming workshops →
              </button>
            </div>
          ) : (
            upcomingPasses.map((reg) => (
              <div key={reg.id} className="surface-card rounded-2xl p-5">
                <div className="flex gap-4">
                  <img
                    src={reg.event_banner || '/images/hero-workshop.jpg'}
                    alt={reg.event_title}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#45218F]">
                      <CheckCircle2 className="h-3 w-3 text-[#7047EB]" />
                      {reg.registration_status === 'waitlisted'
                        ? `WAITLIST #${reg.waitlist_position || 1}`
                        : 'CONFIRMED PASS'}
                    </span>
                    {reg.receipt && (
                      <span className="ml-2 font-mono-tech text-[10px] font-semibold text-[#777180]">
                        {reg.receipt.receipt_number}
                      </span>
                    )}
                    <h3 className="mt-1.5 truncate font-display text-base font-bold text-[#201A2C]">
                      {reg.event_title}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#777180]">
                      <MapPin className="h-3.5 w-3.5 text-[#7047EB]" />
                      {reg.event_venue} · {reg.event_society}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#777180]">
                      <Calendar className="h-3.5 w-3.5 text-[#45218F]" />
                      {formatEventDateLabel(reg.event_date)} ·{' '}
                      {formatEventTimeRange(reg.event_start_time, reg.event_end_time)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#201A2C]/8 pt-3">
                  <button
                    onClick={() => cancelRegistration(reg.id)}
                    className="text-xs text-[#777180] hover:text-rose-600"
                  >
                    Cancel pass
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActivePass(reg)}
                      className="rounded-full bg-[#F1ECFF] px-3 py-1 text-xs font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
                    >
                      Show QR Pass
                    </button>
                    <button
                      onClick={() =>
                        downloadIcsEvent({
                          title: reg.event_title,
                          description: `Session at ${reg.event_venue}, ${reg.event_society}`,
                          location: `${reg.event_venue}, ${reg.event_society}`,
                          date: reg.event_date,
                          startTime: reg.event_start_time,
                          endTime: reg.event_end_time,
                        })
                      }
                      className="rounded-full border border-[#201A2C]/12 px-3 py-1 text-xs font-semibold text-[#201A2C] hover:border-[#7047EB]"
                    >
                      .ics
                    </button>
                    <button
                      onClick={() => navigate(`/events/${reg.event}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#7047EB] hover:underline"
                    >
                      Details
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'nearby' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SocietyMap
              events={approvedEvents}
              onSelectEvent={(id) => navigate(`/events/${id}`)}
            />
          </div>
          <div className="lg:col-span-4">
            <EventCalendar
              events={approvedEvents}
              onSelectEvent={(id) => navigate(`/events/${id}`)}
            />
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="grid gap-4 md:grid-cols-2">
          {savedEvents.length === 0 ? (
            <div className="surface-card rounded-2xl p-10 text-center md:col-span-2">
              <p className="font-display text-base font-bold text-[#201A2C]">
                Your saved collection is empty
              </p>
            </div>
          ) : (
            savedEvents.map((ev) => (
              <div
                key={ev.id}
                className="surface-card flex items-center gap-4 rounded-2xl p-4"
              >
                <img
                  src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                  alt={ev.title}
                  className="h-18 w-20 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-sm font-bold text-[#201A2C]">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-[#777180]">
                    {ev.society_name} · {formatEventDateLabel(ev.event_date)}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      onClick={() => navigate(`/events/${ev.id}`)}
                      className="text-xs font-semibold text-[#7047EB] hover:underline"
                    >
                      View & Reserve
                    </button>
                    <button
                      onClick={() => toggleSavedEvent(ev.id)}
                      className="text-xs text-[#777180] hover:text-rose-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-5">
          {learningPaths.length > 0 && (
            <div className="surface-card rounded-2xl p-6">
              <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                Structured Learning Paths
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-[#201A2C]">
                Suggested Skill Progression Tracks
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {learningPaths.map((track) => (
                  <div
                    key={track.track_title}
                    className="rounded-2xl border border-[#201A2C]/10 bg-[#F8F6FC] p-4"
                  >
                    <p className="font-mono-tech text-[10px] font-bold text-[#7047EB] uppercase">
                      {track.category}
                    </p>
                    <h3 className="mt-1 font-display text-sm font-bold text-[#201A2C]">
                      {track.track_title}
                    </h3>
                    <div className="mt-3 space-y-2">
                      {track.steps.map((s) => (
                        <button
                          key={s.event_id}
                          onClick={() => navigate(`/events/${s.event_id}`)}
                          className="flex w-full items-center justify-between rounded-xl bg-white px-3 py-2 text-left text-xs hover:border hover:border-[#7047EB]"
                        >
                          <span className="truncate font-medium text-[#201A2C]">
                            {s.step}. {s.title}
                          </span>
                          <span className="ml-2 shrink-0 text-[10px] text-[#777180] uppercase">
                            {s.skill_level.replace('_', ' ')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notification Preferences */}
          <div className="surface-card rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#201A2C]">
              Communication & Reminder Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#777180]">
              Control how EventHub delivers workshop confirmations, waitlist promotions, and reminders.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {(
                [
                  ['email_notifications', 'Email Confirmations'],
                  ['push_notifications', 'FCM Push Alerts'],
                  ['reminder_notifications', '48h Event Reminders'],
                ] as const
              ).map(([field, label]) => {
                const enabled = Boolean(user?.[field] ?? true);
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => updateNotificationPreferences({ [field]: !enabled })}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold transition ${
                      enabled
                        ? 'border-[#7047EB]/35 bg-[#F1ECFF]/60 text-[#45218F]'
                        : 'border-[#201A2C]/12 bg-[#F8F6FC] text-[#777180]'
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono-tech text-[10px] uppercase">
                      {enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#201A2C]">
              Participation History & Reviews
            </h2>
          {pastHistory.length === 0 ? (
            <p className="mt-3 text-xs text-[#777180]">
              Completed workshops will appear here so you can leave feedback.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {pastHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#201A2C]/10 bg-[#F8F6FC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#201A2C]">
                        {item.event_title}
                      </h3>
                      <p className="text-xs text-[#777180]">
                        {item.event_society} · {formatEventDateLabel(item.event_date)}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setReviewingEventId(
                          reviewingEventId === item.event ? null : item.event
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#F1ECFF] px-3.5 py-1.5 text-xs font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
                    >
                      <Star className="h-3.5 w-3.5" />
                      Leave Review
                    </button>
                  </div>

                  {reviewingEventId === item.event && (
                    <form
                      onSubmit={handleReviewPost}
                      className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#201A2C]/10 pt-3"
                    >
                      <select
                        value={rating}
                        onChange={(e) => setRating(Number(e.target.value))}
                        className="rounded-lg border border-[#7047EB]/20 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} ★
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder="Share what you loved..."
                        className="min-w-[200px] flex-1 rounded-lg border border-[#201A2C]/15 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#7047EB] px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        Submit
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
      <DigitalPassModal
        registration={activePass}
        onClose={() => setActivePass(null)}
      />
    </DashboardShell>
  );
};
