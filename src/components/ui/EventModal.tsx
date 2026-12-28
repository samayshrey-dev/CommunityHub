import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  apiRequest,
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../../services/api';
import { EventReview, PaginatedResponse } from '../../types';
import { MagneticButton } from './MagneticButton';

export const EventModal: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    events,
    registrations,
    selectedEventId,
    setSelectedEventId,
    savedIds,
    registerForEvent,
    cancelRegistration,
    toggleSavedEvent,
    submitReview,
  } = useHub();

  const [residentFlat, setResidentFlat] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);

  const [reviews, setReviews] = useState<EventReview[]>([]);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');

  const event = events.find((e) => e.id === selectedEventId) || null;
  const activeRegistration = event
    ? registrations.find(
        (r) =>
          r.event === event.id &&
          (r.registration_status === 'confirmed' || r.registration_status === 'waitlisted')
      )
    : undefined;
  const isRegistered = activeRegistration?.registration_status === 'confirmed';
  const isWaitlisted = activeRegistration?.registration_status === 'waitlisted';
  const isFull = event ? event.current_registrations >= event.max_participants : false;
  const isSaved = event ? savedIds.includes(event.id) : false;

  useEffect(() => {
    setShowBookingForm(false);
    setFormError('');
    setResidentFlat(user?.apartment_unit || '');
    setNotes('');
    if (event) {
      apiRequest<PaginatedResponse<EventReview>>(`/reviews/?event=${event.id}`)
        .then((res) => setReviews(res.results))
        .catch(() => setReviews([]));
    }
  }, [selectedEventId, user?.apartment_unit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedEventId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSelectedEventId]);

  const handleConfirmRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    if (!residentFlat.trim() || residentFlat.trim().length < 2) {
      setFormError('Please enter your tower & apartment number (e.g., B-402).');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await registerForEvent(event.id, residentFlat.trim(), notes.trim());
      setShowBookingForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setSubmitting(true);
    try {
      await submitReview(event.id, rating, feedback);
      const res = await apiRequest<PaginatedResponse<EventReview>>(
        `/reviews/?event=${event.id}`
      );
      setReviews(res.results);
      setFeedback('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedEventId(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#211B2B]/50 p-4 backdrop-blur-md sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[#7047EB]/20 bg-[#FFFFFF] shadow-[0_32px_90px_rgba(69,33,143,0.22)]"
          >
            {/* Close & Save */}
            <div className="sticky top-4 z-20 flex justify-end gap-2 px-4 pt-4">
              <button
                onClick={() => toggleSavedEvent(event.id)}
                aria-label={isSaved ? 'Remove from saved' : 'Save workshop'}
                className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[#211B2B] transition hover:scale-105"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isSaved ? 'fill-[#7047EB] text-[#7047EB]' : ''
                  }`}
                />
              </button>
              <button
                onClick={() => setSelectedEventId(null)}
                aria-label="Close modal"
                className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[#211B2B] transition hover:scale-105"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="-mt-14 grid md:grid-cols-12">
              {/* Visual Column */}
              <div className="relative min-h-[280px] md:col-span-5 md:min-h-full">
                <img
                  src={resolveEventBanner(event.banner_image, event.banner_url)}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#211B2B]/85 via-[#211B2B]/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap gap-2">
                  {(event.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="glass-dark-overlay rounded-full px-3 py-1 font-mono-tech text-[10px] tracking-wider text-white"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Details Column */}
              <div className="p-6 sm:p-8 md:col-span-7">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#7047EB] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  {event.category}
                </div>

                <h2
                  id="event-modal-title"
                  className="mt-2 font-display text-2xl font-bold tracking-tight text-[#211B2B] sm:text-3xl"
                >
                  {event.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#777180]">
                  {event.description}
                </p>

                {/* Metadata Grid */}
                <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-[#7047EB]/15 bg-[#F7F4FF] p-4">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 text-[#7047EB]" />
                    <div>
                      <p className="text-[11px] text-[#777180]">Date & Time</p>
                      <p className="text-xs font-semibold text-[#211B2B]">
                        {formatEventDateLabel(event.event_date)}
                      </p>
                      <p className="text-[11px] text-[#777180]">
                        {formatEventTimeRange(event.start_time, event.end_time)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 text-[#45218F]" />
                    <div>
                      <p className="text-[11px] text-[#777180]">Society Venue</p>
                      <p className="text-xs font-semibold text-[#211B2B]">
                        {event.venue_name}
                      </p>
                      <p className="text-[11px] text-[#777180]">{event.society_name}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 h-4 w-4 text-[#7047EB]" />
                    <div>
                      <p className="text-[11px] text-[#777180]">Availability</p>
                      <p className="text-xs font-semibold text-[#211B2B]">
                        {Math.max(0, event.max_participants - event.current_registrations)}{' '}
                        of {event.max_participants} seats left
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 text-[#45218F]" />
                    <div>
                      <p className="text-[11px] text-[#777180]">Hosted By</p>
                      <p className="text-xs font-semibold text-[#211B2B]">
                        {event.provider_name}
                      </p>
                      <p className="text-[11px] text-[#777180]">{event.provider_role}</p>
                    </div>
                  </div>
                </div>

                {/* Highlights */}
                {event.highlights?.length > 0 && (
                  <div className="mt-5">
                    <p className="font-mono-tech text-[10px] tracking-[0.2em] text-[#777180] uppercase">
                      Included In Session
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {event.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="flex items-center gap-2.5 text-xs text-[#211B2B]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#7047EB]" />
                          {hl}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Booking CTA / Form */}
                <AnimatePresence mode="wait">
                  {showBookingForm && !isRegistered ? (
                    <motion.form
                      key="booking-form"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleConfirmRegistration}
                      className="mt-6 space-y-3 rounded-2xl border border-[#7047EB]/25 bg-[#F7F4FF] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-[#211B2B]">
                          Resident Gate Pass Details
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowBookingForm(false)}
                          className="text-[11px] text-[#777180] hover:text-[#211B2B]"
                        >
                          Back
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-[#777180]">
                            Tower / Flat No. *
                          </label>
                          <input
                            type="text"
                            value={residentFlat}
                            onChange={(e) => {
                              setResidentFlat(e.target.value);
                              if (formError) setFormError('');
                            }}
                            placeholder="e.g. Veranda B-402"
                            className="w-full rounded-xl border border-[#7047EB]/20 bg-white px-3 py-2 text-xs text-[#211B2B] focus:border-[#7047EB] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-[#777180]">
                            Dietary / Material Note
                          </label>
                          <input
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Optional preference"
                            className="w-full rounded-xl border border-[#7047EB]/20 bg-white px-3 py-2 text-xs text-[#211B2B] focus:border-[#7047EB] focus:outline-none"
                          />
                        </div>
                      </div>
                      {formError && (
                        <p className="text-[11px] font-medium text-rose-600">
                          {formError}
                        </p>
                      )}
                      <MagneticButton
                        type="submit"
                        variant="primary"
                        disabled={submitting}
                        className="w-full py-2.5"
                      >
                        {submitting
                          ? 'Submitting...'
                          : isFull && event.allow_waitlist
                          ? 'Join Waitlist (Free Hold)'
                          : `Confirm Seat · ₹${Number(event.price)}`}
                      </MagneticButton>
                    </motion.form>
                  ) : (
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#7047EB]/15 pt-5">
                      <div>
                        <span className="text-[11px] text-[#777180]">
                          Resident Contribution
                        </span>
                        <p className="font-display text-2xl font-bold text-[#211B2B]">
                          {Number(event.price) === 0 ? 'Free' : `₹${Number(event.price)}`}
                          <span className="ml-1 text-xs font-normal text-[#777180]">
                            / seat · {event.cancellation_deadline_hours || 24}h free cancel
                          </span>
                        </p>
                      </div>

                      {(isRegistered || isWaitlisted) && activeRegistration ? (
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE6FF] px-4 py-2 text-xs font-semibold text-[#45218F]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#7047EB]" />
                            {isWaitlisted
                              ? `Waitlist #${activeRegistration.waitlist_position || 1}`
                              : 'Seat Reserved'}
                          </span>
                          <button
                            onClick={() => cancelRegistration(activeRegistration.id)}
                            className="text-xs text-[#777180] underline-offset-4 hover:text-rose-600 hover:underline"
                          >
                            {isWaitlisted ? 'Leave Waitlist' : 'Cancel'}
                          </button>
                        </div>
                      ) : !user ? (
                        <MagneticButton
                          variant="primary"
                          onClick={() => {
                            setSelectedEventId(null);
                            navigate('/login');
                          }}
                        >
                          Sign In to Reserve
                          <ArrowUpRight className="h-4 w-4" />
                        </MagneticButton>
                      ) : user.role !== 'resident' ? (
                        <span className="rounded-full bg-[#F7F4FF] px-4 py-2 text-xs font-medium text-[#777180]">
                          Switch to a Resident account to book seats
                        </span>
                      ) : (
                        <MagneticButton
                          variant="primary"
                          disabled={
                            (isFull && !event.allow_waitlist) ||
                            !['approved', 'rescheduled'].includes(event.approval_status)
                          }
                          onClick={() => setShowBookingForm(true)}
                        >
                          {isFull && event.allow_waitlist
                            ? `Join Waitlist (${event.waitlist_count || 0})`
                            : isFull
                            ? 'Class Full'
                            : 'Reserve Your Seat'}
                          <ArrowUpRight className="h-4 w-4" />
                        </MagneticButton>
                      )}
                    </div>
                  )}
                </AnimatePresence>

                {/* Community Reviews */}
                <div className="mt-6 border-t border-[#7047EB]/15 pt-5">
                  <div className="flex items-center justify-between">
                    <p className="font-mono-tech text-[10px] tracking-[0.2em] text-[#777180] uppercase">
                      Neighbor Reviews ({reviews.length})
                    </p>
                    {event.average_rating && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#45218F]">
                        <Star className="h-3.5 w-3.5 fill-[#7047EB] text-[#7047EB]" />
                        {event.average_rating}
                      </span>
                    )}
                  </div>

                  {reviews.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {reviews.slice(0, 3).map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-2xl bg-[#F7F4FF] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between font-semibold text-[#211B2B]">
                            <span>{rev.resident_name}</span>
                            <span className="text-[#7047EB]">{rev.rating}/5 ★</span>
                          </div>
                          <p className="mt-1 text-[#777180]">{rev.feedback}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {user?.role === 'resident' &&
                    isRegistered &&
                    event.approval_status === 'completed' && (
                      <form onSubmit={handleReviewSubmit} className="mt-4 space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-medium text-[#211B2B]">
                            Rate this session:
                          </label>
                          <select
                            value={rating}
                            onChange={(e) => setRating(Number(e.target.value))}
                            className="rounded-lg border border-[#7047EB]/20 bg-[#F7F4FF] px-2 py-1 text-xs text-[#211B2B]"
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
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            placeholder="Share how the workshop felt..."
                            className="flex-1 rounded-xl border border-[#7047EB]/20 bg-[#F7F4FF] px-3 py-2 text-xs text-[#211B2B] focus:border-[#7047EB] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45218F]"
                          >
                            Post
                          </button>
                        </div>
                      </form>
                    )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
