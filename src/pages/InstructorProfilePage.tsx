import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Calendar,
  Clock,
  Globe,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react';
import { useHub } from '../context/HubContext';
import {
  apiRequest,
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../services/api';
import { EventReview, SkillProvider } from '../types';
import { Footer } from '../components/landing/Footer';

export const InstructorProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { providers, events } = useHub();

  const providerId = Number(id);
  const [fetchedProvider, setFetchedProvider] = useState<SkillProvider | null>(null);
  const [reviews, setReviews] = useState<EventReview[]>([]);

  const provider = useMemo(
    () => providers.find((p) => p.id === providerId) || fetchedProvider,
    [providers, providerId, fetchedProvider]
  );

  useEffect(() => {
    if (!providerId) return;
    apiRequest<SkillProvider>(`/providers/${providerId}/`)
      .then((p) => setFetchedProvider(p))
      .catch(() => null);
    apiRequest<EventReview[]>(`/providers/${providerId}/reviews/`)
      .then((r) => setReviews(r))
      .catch(() => setReviews([]));
  }, [providerId]);

  if (!provider) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] pt-24">
        <p className="font-display text-xl font-bold text-[#201A2C]">
          Loading instructor profile...
        </p>
        <button
          onClick={() => navigate('/explore')}
          className="mt-3 text-xs font-semibold text-[#7047EB] hover:underline"
        >
          ← Back to Marketplace
        </button>
      </div>
    );
  }

  const upcomingClasses = events.filter(
    (e) =>
      e.provider === provider.id &&
      ['approved', 'rescheduled'].includes(e.approval_status)
  );

  return (
    <div className="min-h-screen bg-[#F8F6FC] pt-24">
      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#777180] hover:text-[#201A2C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        {/* Instructor Hero Card */}
        <div className="surface-card overflow-hidden rounded-[28px]">
          <div className="grid md:grid-cols-12">
            <div className="relative min-h-[260px] bg-[#201A2C] md:col-span-4">
              <img
                src={
                  provider.profile_photo_url ||
                  provider.profile_photo ||
                  '/images/pottery-session.jpg'
                }
                alt={provider.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C]/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                <span className="rounded-full bg-[#7047EB] px-3 py-1 font-mono-tech text-[10px] font-bold uppercase">
                  Verified Instructor
                </span>
                <span className="inline-flex items-center gap-1 font-mono-tech text-xs font-bold">
                  <Star className="h-3.5 w-3.5 fill-[#A78BFA] text-[#A78BFA]" />
                  {Number(provider.rating).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 md:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-bold tracking-tight text-[#201A2C]">
                      {provider.name}
                    </h1>
                    <BadgeCheck className="h-5 w-5 text-[#7047EB]" />
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-[#7047EB]">
                    {provider.professional_title}
                  </p>
                  <p className="mt-0.5 font-mono-tech text-xs text-[#777180]">
                    {provider.handle} · {provider.experience_years} yrs experience ·{' '}
                    {provider.sessions_hosted} sessions hosted
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#201A2C]">
                {provider.description}
              </p>

              {/* Teaching Attributes Grid */}
              <div className="mt-6 grid gap-3 border-t border-[#201A2C]/10 pt-5 sm:grid-cols-3">
                <div>
                  <p className="font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                    Teaching Levels
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(provider.teaching_levels?.length
                      ? provider.teaching_levels
                      : ['all_levels']
                    ).map((lvl) => (
                      <span
                        key={lvl}
                        className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#45218F]"
                      >
                        {lvl.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                    <Globe className="h-3 w-3 text-[#7047EB]" />
                    Languages
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#201A2C]">
                    {(provider.languages_spoken?.length
                      ? provider.languages_spoken
                      : ['English']
                    ).join(', ')}
                  </p>
                </div>

                <div>
                  <p className="flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                    <MapPin className="h-3 w-3 text-[#7047EB]" />
                    Preferred Locations
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#201A2C]">
                    {(provider.preferred_locations?.length
                      ? provider.preferred_locations
                      : ['Bengaluru']
                    ).join(', ')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details Bento */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Skills, Qualifications, Portfolio */}
          <div className="space-y-6 lg:col-span-7">
            <div className="surface-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#201A2C]">
                Skills & Specializations
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {provider.skills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#7047EB]/25 bg-[#F1ECFF] px-3 py-1 text-xs font-semibold text-[#45218F]"
                  >
                    <Sparkles className="h-3 w-3 text-[#7047EB]" />
                    {sk}
                  </span>
                ))}
              </div>

              {(provider.qualifications?.length > 0 ||
                provider.certifications?.length > 0) && (
                <div className="mt-6 grid gap-4 border-t border-[#201A2C]/10 pt-5 sm:grid-cols-2">
                  {provider.qualifications?.length > 0 && (
                    <div>
                      <p className="font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                        Qualifications
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#201A2C]">
                        {provider.qualifications.map((q) => (
                          <li key={q} className="flex items-start gap-2">
                            <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7047EB]" />
                            {q}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {provider.certifications?.length > 0 && (
                    <div>
                      <p className="font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                        Certifications
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#201A2C]">
                        {provider.certifications.map((c) => (
                          <li key={c} className="flex items-start gap-2">
                            <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#45218F]" />
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {provider.portfolio_items?.length > 0 && (
              <div className="surface-card rounded-2xl p-6">
                <h2 className="font-display text-lg font-bold text-[#201A2C]">
                  Teaching Portfolio
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {provider.portfolio_items.map((item, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-2xl border border-[#201A2C]/10 bg-[#F8F6FC]"
                    >
                      <img
                        src={item.url}
                        alt={item.caption || provider.name}
                        className="h-44 w-full object-cover"
                      />
                      {item.caption && (
                        <p className="px-3 py-2 text-xs font-medium text-[#201A2C]">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="surface-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#201A2C]">
                Learner Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="mt-2 text-xs text-[#777180]">
                  Verified learner reviews appear after completed workshops.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#201A2C]/8 bg-[#F8F6FC] p-3.5 text-xs"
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
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Available Schedules + Upcoming Workshops */}
          <div className="space-y-6 lg:col-span-5">
            <div className="surface-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#201A2C]">
                Available Teaching Schedules
              </h2>
              <div className="mt-3 space-y-2">
                {provider.availability_slots?.length > 0 ? (
                  provider.availability_slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded-xl bg-[#F8F6FC] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#201A2C]">
                        {slot.day_of_week}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-[#7047EB]">
                        <Clock className="h-3.5 w-3.5" />
                        {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                      </span>
                    </div>
                  ))
                ) : (
                  (provider.available_schedules || []).map((sched) => (
                    <div
                      key={sched}
                      className="rounded-xl bg-[#F8F6FC] px-3.5 py-2.5 text-xs font-medium text-[#201A2C]"
                    >
                      {sched}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#201A2C]">
                Upcoming Classes by {provider.name.split(' ')[0]}
              </h2>
              <div className="mt-3 space-y-3">
                {upcomingClasses.length === 0 ? (
                  <p className="text-xs text-[#777180]">
                    No upcoming sessions currently scheduled.
                  </p>
                ) : (
                  upcomingClasses.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => navigate(`/events/${ev.id}`)}
                      className="group flex cursor-pointer items-center gap-3 rounded-xl border border-[#201A2C]/10 bg-[#F8F6FC] p-3 transition hover:border-[#7047EB]"
                    >
                      <img
                        src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                        alt={ev.title}
                        className="h-14 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xs font-bold text-[#201A2C] group-hover:text-[#7047EB]">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#777180]">
                          <Calendar className="h-3 w-3 text-[#7047EB]" />
                          {formatEventDateLabel(ev.event_date)} ·{' '}
                          {formatEventTimeRange(ev.start_time, ev.end_time)}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#45218F]">
                          {Number(ev.price) === 0 ? 'Free' : `₹${Number(ev.price)}`} ·{' '}
                          {ev.society_name}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-[#777180] group-hover:text-[#7047EB]" />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};
