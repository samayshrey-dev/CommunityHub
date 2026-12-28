import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  Package,
  Share2,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useHub } from '../context/HubContext';
import { downloadIcsEvent } from '../utils/exports';
import {
  apiRequest,
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../services/api';
import { CommunityEvent, EventReview, PaginatedResponse } from '../types';
import { SocietyMap } from '../components/explore/SocietyMap';
import { MagneticButton } from '../components/ui/MagneticButton';
import { Footer } from '../components/landing/Footer';

export const EventDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    user,
    events,
    providers,
    societies,
    registrations,
    savedIds,
    toggleSavedEvent,
    registerForEvent,
    cancelRegistration,
    submitReview,
    pushToast,
  } = useHub();

  const eventId = Number(id);
  const [fetchedEvent, setFetchedEvent] = useState<CommunityEvent | null>(null);
  const [similarEvents, setSimilarEvents] = useState<CommunityEvent[]>([]);
  const [reviews, setReviews] = useState<EventReview[]>([]);
  const [apartmentUnit, setApartmentUnit] = useState(user?.apartment_unit || '');
  const [notes, setNotes] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const event = useMemo(
    () => events.find((e) => e.id === eventId) || fetchedEvent,
    [events, eventId, fetchedEvent]
  );

  useEffect(() => {
    setApartmentUnit(user?.apartment_unit || '');
  }, [user?.apartment_unit]);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<CommunityEvent>(`/events/${eventId}/`)
      .then((ev) => setFetchedEvent(ev))
      .catch(() => null);
    apiRequest<PaginatedResponse<EventReview>>(`/reviews/?event=${eventId}`)
      .then((res) => setReviews(res.results))
      .catch(() => setReviews([]));
    apiRequest<{ results: CommunityEvent[] }>(`/recommendations/similar/?event_id=${eventId}&limit=3`)
      .then((res) => setSimilarEvents(res.results || []))
      .catch(() => setSimilarEvents([]));
  }, [eventId]);

  if (!event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-4 pt-24">
        <p className="font-display text-2xl font-bold text-[#201A2C]">
          Loading workshop syllabus...
        </p>
        <button
          onClick={() => navigate('/explore')}
          className="mt-4 text-xs font-semibold text-[#7047EB] hover:underline"
        >
          ← Back to Marketplace
        </button>
      </div>
    );
  }

  const provider = providers.find((p) => p.id === event.provider);
  const society = societies.find((s) => s.id === event.society);
  const activeRegistration = registrations.find(
    (r) =>
      r.event === event.id &&
      (r.registration_status === 'confirmed' || r.registration_status === 'waitlisted')
  );
  const isRegistered = activeRegistration?.registration_status === 'confirmed';
  const isWaitlisted = activeRegistration?.registration_status === 'waitlisted';
  const isSaved = savedIds.includes(event.id);
  const seatsLeft = Math.max(0, event.max_participants - event.current_registrations);
  const fillRatio = Math.min(
    100,
    Math.round((event.current_registrations / event.max_participants) * 100)
  );

  const relatedEvents =
    similarEvents.length > 0
      ? similarEvents
      : events
          .filter(
            (e) =>
              e.id !== event.id &&
              ['approved', 'rescheduled'].includes(e.approval_status)
          )
          .slice(0, 3);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!apartmentUnit.trim()) {
      setError('Please enter your tower & apartment number.');
      return;
    }
    setSubmitting(true);
    try {
      await registerForEvent(event.id, apartmentUnit.trim(), notes.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitReview(event.id, rating, feedback);
      const res = await apiRequest<PaginatedResponse<EventReview>>(
        `/reviews/?event=${event.id}`
      );
      setReviews(res.results);
      setFeedback('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] pt-20">
      <div className="relative h-[420px] w-full overflow-hidden bg-[#201A2C] sm:h-[480px]">
        <img
          src={resolveEventBanner(event.banner_image, event.banner_url)}
          alt={event.title}
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#201A2C] via-[#201A2C]/45 to-transparent" />

        <div className="absolute inset-x-0 top-6 mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate('/explore')}
            className="glass-dark-overlay inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white transition hover:bg-white hover:text-[#201A2C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Skills & Workshops
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                pushToast({
                  title: 'Link Copied',
                  description: 'Share this workshop with neighbors in your society.',
                  variant: 'success',
                });
              }}
              className="glass-dark-overlay inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            <button
              onClick={() => toggleSavedEvent(event.id)}
              className="glass-dark-overlay inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white"
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  isSaved ? 'fill-[#A78BFA] text-[#A78BFA]' : ''
                }`}
              />
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-8 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#7047EB] px-3 py-1 font-mono-tech text-[10px] font-bold tracking-widest text-white uppercase">
              {event.category} {event.skill_name ? `· ${event.skill_name}` : ''}
            </span>
            <span className="glass-dark-overlay rounded-full px-3 py-1 font-mono-tech text-[10px] capitalize text-[#F1ECFF]">
              {event.skill_level.replace('_', ' ')} ·{' '}
              {event.learning_format === 'individual' ? '1-on-1' : 'Group'} ·{' '}
              {event.age_group.replace('_', ' ')}
            </span>
          </div>
          <h1 className="mt-3 max-w-4xl text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-5xl">
            {event.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#F1ECFF]/85 sm:text-base">
            {event.subtitle}
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-8 lg:col-span-8">
          {/* Overview, Objectives & Materials */}
          <section className="surface-card rounded-3xl p-6 sm:p-8">
            <span className="font-mono-tech text-[10px] font-bold tracking-[0.2em] text-[#7047EB] uppercase">
              About This Learning Program
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[#201A2C] sm:text-base">
              {event.description}
            </p>

            {event.learning_objectives?.length > 0 && (
              <div className="mt-6 border-t border-[#201A2C]/10 pt-5">
                <p className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold tracking-widest text-[#45218F] uppercase">
                  <BookOpen className="h-3.5 w-3.5 text-[#7047EB]" />
                  Learning Objectives
                </p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {event.learning_objectives.map((obj) => (
                    <div
                      key={obj}
                      className="flex items-start gap-2 rounded-xl bg-[#F8F6FC] p-3 text-xs font-medium text-[#201A2C]"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7047EB]" />
                      {obj}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {event.required_materials?.length > 0 && (
              <div className="mt-5 border-t border-[#201A2C]/10 pt-5">
                <p className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold tracking-widest text-[#45218F] uppercase">
                  <Package className="h-3.5 w-3.5 text-[#7047EB]" />
                  Required & Provided Materials
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {event.required_materials.map((mat) => (
                    <span
                      key={mat}
                      className="rounded-full border border-[#7047EB]/20 bg-[#F1ECFF] px-3 py-1 text-xs font-medium text-[#45218F]"
                    >
                      {mat}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Multi-Session Schedule (if program has sessions) */}
          {event.class_sessions?.length > 0 && (
            <section className="surface-card rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                    Curriculum Schedule
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#201A2C]">
                    {event.total_sessions} Scheduled Session
                    {event.total_sessions > 1 ? 's' : ''} ({event.program_type.replace('_', ' ')})
                  </h2>
                </div>
                {event.learning_program?.certificate_included && (
                  <span className="rounded-full bg-[#F1ECFF] px-3 py-1 text-[11px] font-semibold text-[#45218F]">
                    Certificate Included
                  </span>
                )}
              </div>
              <div className="mt-4 space-y-2.5">
                {event.class_sessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#201A2C]/8 bg-[#F8F6FC] px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#7047EB] font-mono-tech text-[11px] font-bold text-white">
                        0{sess.session_number}
                      </span>
                      <span className="font-semibold text-[#201A2C]">{sess.topic}</span>
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#777180]">
                      {formatEventDateLabel(sess.session_date)} ·{' '}
                      {formatEventTimeRange(sess.start_time, sess.end_time)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Instructor & Society Cards */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div
              onClick={() => navigate(`/instructors/${event.provider}`)}
              className="surface-card group cursor-pointer rounded-3xl p-6 transition hover:border-[#7047EB]"
            >
              <div className="flex items-center justify-between">
                <p className="font-mono-tech text-[10px] font-bold tracking-[0.2em] text-[#7047EB] uppercase">
                  Instructor Profile
                </p>
                <span className="text-xs font-semibold text-[#7047EB] group-hover:underline">
                  View Profile →
                </span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <img
                  src={provider?.profile_photo_url || '/images/pottery-session.jpg'}
                  alt={event.provider_name}
                  className="h-12 w-12 rounded-2xl object-cover"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-lg font-bold text-[#201A2C]">
                      {event.provider_name}
                    </h2>
                    <BadgeCheck className="h-4 w-4 text-[#7047EB]" />
                  </div>
                  <p className="text-xs text-[#777180]">{event.provider_role}</p>
                </div>
              </div>
              {provider && (
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#777180]">
                  {provider.description}
                </p>
              )}
            </div>

            <div className="surface-card rounded-3xl p-6">
              <p className="font-mono-tech text-[10px] font-bold tracking-[0.2em] text-[#45218F] uppercase">
                Society & Venue
              </p>
              <h2 className="mt-3 font-display text-lg font-bold text-[#201A2C]">
                {event.society_name}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#7047EB]">
                <MapPin className="h-3.5 w-3.5" />
                {event.venue_name} · {event.neighborhood}
              </p>
              {society && (
                <p className="mt-2.5 text-xs leading-relaxed text-[#777180]">
                  {society.address} — {society.total_residents} residences
                </p>
              )}
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#201A2C]">
              Location & Courtyard Pin
            </h2>
            <SocietyMap
              events={[event]}
              activeEventId={event.id}
              onSelectEvent={() => null}
            />
          </section>

          <section className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono-tech text-[10px] font-bold tracking-[0.2em] text-[#7047EB] uppercase">
                  Community Feedback
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#201A2C]">
                  Learner Reviews ({reviews.length})
                </h2>
              </div>
              {event.average_rating && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFF] px-3.5 py-1.5 text-xs font-bold text-[#45218F]">
                  <Star className="h-3.5 w-3.5 fill-[#7047EB] text-[#7047EB]" />
                  {event.average_rating} / 5.0
                </span>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="mt-4 text-xs text-[#777180]">
                Reviews open once residents complete this class.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-[#201A2C]/8 bg-[#F8F6FC] p-4"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#201A2C]">
                      <span>{rev.resident_name}</span>
                      <span className="text-[#7047EB]">{rev.rating}/5 ★</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#777180]">
                      {rev.feedback}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {user?.role === 'resident' &&
              isRegistered &&
              event.approval_status === 'completed' && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mt-5 space-y-3 border-t border-[#201A2C]/10 pt-5"
                >
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-[#201A2C]">
                      Your Rating:
                    </label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="rounded-lg border border-[#7047EB]/25 bg-[#F8F6FC] px-3 py-1.5 text-xs font-medium text-[#201A2C]"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Share your experience with neighbors..."
                      className="flex-1 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-xl bg-[#7047EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45218F]"
                    >
                      Publish Review
                    </button>
                  </div>
                </form>
              )}
          </section>
        </div>

        {/* Sticky Sidebar */}
        <aside className="lg:col-span-4">
          <div className="surface-card sticky top-24 rounded-3xl p-6">
            <div className="flex items-baseline justify-between border-b border-[#201A2C]/10 pb-4">
              <div>
                <p className="font-mono-tech text-[10px] font-semibold text-[#777180] uppercase">
                  Program Fee
                </p>
                <p className="font-mono-tech text-3xl font-bold text-[#201A2C]">
                  {Number(event.price) === 0 ? 'Free' : `₹${Number(event.price)}`}
                </p>
              </div>
              <span className="rounded-full bg-[#F1ECFF] px-3 py-1 font-mono-tech text-[10px] font-bold text-[#45218F]">
                {seatsLeft} SEATS OPEN
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#201A2C]">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-[#7047EB]" />
                <span>
                  {formatEventDateLabel(event.event_date)} · {event.total_sessions}{' '}
                  session{event.total_sessions > 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-[#7047EB]" />
                <span>
                  {formatEventTimeRange(event.start_time, event.end_time)} (
                  {event.duration_minutes} mins)
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[#7047EB]" />
                <span>
                  {event.current_registrations} of {event.max_participants} learners
                  enrolled
                </span>
              </div>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F1ECFF]">
              <div
                className="h-full rounded-full bg-[#7047EB]"
                style={{ width: `${fillRatio}%` }}
              />
            </div>

            <div className="mt-6">
              {(isRegistered || isWaitlisted) && activeRegistration ? (
                <div className="space-y-3 rounded-2xl border border-[#7047EB]/25 bg-[#F1ECFF]/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#45218F]">
                    <Sparkles className="h-4 w-4 text-[#7047EB]" />
                    {isWaitlisted
                      ? `Waitlist Position #${activeRegistration.waitlist_position || 1} (Auto-Promoted if Seat Opens)`
                      : `Pass Confirmed (${activeRegistration.apartment_unit || 'Resident'})`}
                  </div>
                  {activeRegistration.receipt && (
                    <div className="rounded-xl bg-white/80 p-3 text-[11px] text-[#201A2C]">
                      <p className="font-mono-tech font-bold text-[#45218F]">
                        Receipt {activeRegistration.receipt.receipt_number}
                      </p>
                      <p className="text-[#777180]">
                        {activeRegistration.receipt.payment_method_label} · ₹
                        {Number(activeRegistration.receipt.gross_amount)}
                      </p>
                    </div>
                  )}
                  <button
                    onClick={() =>
                      downloadIcsEvent({
                        title: event.title,
                        description: event.subtitle || event.description,
                        location: `${event.venue_name}, ${event.society_name}`,
                        date: event.event_date,
                        startTime: event.start_time,
                        endTime: event.end_time,
                      })
                    }
                    className="w-full rounded-xl bg-[#7047EB] py-2 text-xs font-semibold text-white hover:bg-[#45218F]"
                  >
                    Add to Calendar (.ics)
                  </button>
                  <button
                    onClick={() => cancelRegistration(activeRegistration.id)}
                    className="w-full rounded-xl border border-[#45218F]/20 bg-white py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    {isWaitlisted ? 'Leave Waitlist' : 'Cancel Registration'}
                  </button>
                </div>
              ) : !user ? (
                <MagneticButton
                  variant="primary"
                  onClick={() => navigate('/login')}
                  className="w-full py-3.5"
                >
                  Sign In to Enroll
                  <ArrowUpRight className="h-4 w-4" />
                </MagneticButton>
              ) : user.role !== 'resident' ? (
                <div className="rounded-2xl bg-[#F8F6FC] p-4 text-center text-xs text-[#777180]">
                  Sign in with a Resident account to enroll in workshops.
                </div>
              ) : (
                <form onSubmit={handleBook} className="space-y-3">
                  <p className="rounded-xl bg-[#F8F6FC] px-3 py-2 text-[11px] text-[#777180]">
                    Cancellation policy: full automatic refund up to{' '}
                    <span className="font-semibold text-[#201A2C]">
                      {event.cancellation_deadline_hours || 24}h
                    </span>{' '}
                    before workshop start.
                  </p>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                      Tower / Apartment Unit *
                    </label>
                    <input
                      type="text"
                      required
                      value={apartmentUnit}
                      onChange={(e) => setApartmentUnit(e.target.value)}
                      placeholder="e.g. Veranda B-402"
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                      Experience / Material Note
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional note for instructor"
                      className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3.5 py-2.5 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
                    />
                  </div>
                  {error && (
                    <p className="text-xs font-medium text-rose-600">{error}</p>
                  )}
                  <MagneticButton
                    type="submit"
                    variant="primary"
                    disabled={submitting || (seatsLeft === 0 && !event.allow_waitlist)}
                    className="w-full py-3.5"
                  >
                    {seatsLeft === 0 && !event.allow_waitlist
                      ? 'Class Full'
                      : submitting
                      ? 'Enrolling...'
                      : seatsLeft === 0 && event.allow_waitlist
                      ? `Join Waitlist (${event.waitlist_count || 0} queued)`
                      : Number(event.price) === 0
                      ? 'Enroll Free'
                      : `Reserve Seat · ₹${Number(event.price)}`}
                  </MagneticButton>
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>

      {relatedEvents.length > 0 && (
        <section className="border-t border-[#201A2C]/10 bg-[#F8F6FC] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[#201A2C]">
              More Classes & Workshops Nearby
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {relatedEvents.map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => navigate(`/events/${rel.id}`)}
                  className="surface-card group cursor-pointer overflow-hidden rounded-2xl transition hover:border-[#7047EB]"
                >
                  <div className="h-40 overflow-hidden">
                    <img
                      src={resolveEventBanner(rel.banner_image, rel.banner_url)}
                      alt={rel.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-mono-tech text-[10px] font-bold text-[#7047EB] uppercase">
                      {rel.skill_name || rel.category}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#201A2C]">
                      {rel.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#777180]">
                      {rel.society_name} · {formatEventDateLabel(rel.event_date)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      <Footer />
    </div>
  );
};
