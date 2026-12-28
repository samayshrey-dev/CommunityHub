export type EventCategory = string;

export type ApprovalStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'changes_requested'
  | 'completed'
  | 'cancelled'
  | 'rescheduled';

export type ProgramType = 'one_time' | 'recurring_weekly' | 'multi_day' | 'course';
export type LearningFormat = 'group' | 'individual';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
export type AgeGroup = 'all_ages' | 'kids' | 'teens' | 'adults' | 'seniors';

export type UserRole = 'resident' | 'provider' | 'admin';

export interface SkillItem {
  id: number;
  category: number;
  category_name: string;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
}

export interface SkillCategory {
  id: number;
  name: string;
  slug: string;
  icon_name: string;
  accent_color: string;
  surface_color: string;
  description: string;
  banner_url: string;
  display_order: number;
  is_active: boolean;
  skills: SkillItem[];
  event_count: number;
}

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  profile_image: string | null;
  account_status: string;
  is_email_verified: boolean;
  preferred_categories: string[];
  preferred_skill_level: string;
  society_id_hint: number | null;
  apartment_unit: string;
  email_notifications: boolean;
  push_notifications: boolean;
  reminder_notifications: boolean;
  created_at: string;
}

export interface ProviderSkillItem {
  id: number;
  skill: number;
  skill_name: string;
  category_name: string;
  teaching_level: SkillLevel;
  years_experience: number;
}

export interface ProviderAvailabilitySlot {
  id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  preferred_society: number | null;
  society_name: string | null;
  is_active: boolean;
}

export interface SkillProvider {
  id: number;
  user: string;
  name: string;
  email: string;
  handle: string;
  professional_title: string;
  profile_photo: string | null;
  profile_photo_url: string;
  skills: string[];
  expertise: string;
  experience_years: number;
  description: string;
  qualifications: string[];
  certifications: string[];
  portfolio_items: { type: 'image' | 'video'; url: string; caption?: string }[];
  teaching_levels: string[];
  languages_spoken: string[];
  preferred_locations: string[];
  available_schedules: string[];
  provider_skills: ProviderSkillItem[];
  availability_slots: ProviderAvailabilitySlot[];
  verification_status: string;
  rating: string | number;
  sessions_hosted: number;
  societies_served: number;
  subscription_tier: 'starter' | 'growth' | 'pro';
  subscription_status: string;
  subscription_renews_at: string | null;
  commission_rate_pct: number;
}

export interface ResidentialSociety {
  id: number;
  name: string;
  address: string;
  neighborhood: string;
  city: string;
  latitude: string | number;
  longitude: string | number;
  description: string;
  administrator: string;
  administrator_name: string;
  total_residents: number;
  verification_status: string;
  subscription_tier: 'community' | 'plus' | 'enterprise';
  subscription_status: string;
  venue_names: string[];
}

export interface VenueSlot {
  id: number;
  society: number;
  society_name: string;
  name: string;
  capacity: number;
  facilities: string[];
  availability_status: 'active' | 'maintenance' | 'reserved';
  utilization_pct: number;
  next_available: string;
}

export interface ClassSessionItem {
  id: number;
  session_number: number;
  topic: string;
  session_date: string;
  start_time: string;
  end_time: string;
  is_completed: boolean;
}

export interface WorkshopMaterialItem {
  id: number;
  name: string;
  provided_by_instructor: boolean;
  notes: string;
}

export interface LearningProgramInfo {
  id: number;
  recurrence_pattern: string;
  syllabus_summary: string;
  certificate_included: boolean;
}

export interface CommunityEvent {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  skill_category: number | null;
  skill: number | null;
  skill_name: string;
  banner_image: string | null;
  banner_url: string;
  provider: number;
  provider_name: string;
  provider_role: string;
  provider_rating: string | number;
  society: number;
  society_name: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  venue: number;
  venue_name: string;
  event_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  total_sessions: number;
  program_type: ProgramType;
  learning_format: LearningFormat;
  skill_level: SkillLevel;
  age_group: AgeGroup;
  max_participants: number;
  current_registrations: number;
  allow_waitlist: boolean;
  cancellation_deadline_hours: number;
  waitlist_count: number;
  price: string | number;
  approval_status: ApprovalStatus;
  admin_feedback: string;
  learning_objectives: string[];
  required_materials: string[];
  highlights: string[];
  tags: string[];
  class_sessions: ClassSessionItem[];
  materials: WorkshopMaterialItem[];
  learning_program: LearningProgramInfo | null;
  average_rating: number | null;
  review_count: number;
  match_reasons?: string[];
  recommendation_score?: number;
  scoring_method?: string;
}

export interface BookingReceipt {
  id: number;
  registration: number;
  receipt_number: string;
  event_title: string;
  society_name: string;
  provider_name: string;
  resident_name: string;
  gross_amount: string | number;
  commission_rate_pct: string | number;
  platform_fee: string | number;
  provider_net_amount: string | number;
  currency: string;
  payment_method_label: string;
  payment_reference: string;
  status: 'issued' | 'refunded' | 'voided';
  issued_at: string;
}

export interface RefundRequest {
  id: number;
  registration: number;
  event_title: string;
  resident_name: string;
  reason: string;
  refund_amount: string | number;
  policy_eligible: boolean;
  status: 'pending' | 'approved' | 'processed' | 'declined';
  resolution_note: string;
  reviewed_at: string | null;
  created_at: string;
}

export interface PlatformCommissionConfig {
  id: number;
  name: string;
  standard_commission_pct: string | number;
  growth_commission_pct: string | number;
  pro_commission_pct: string | number;
  default_free_cancellation_hours: number;
  is_active: boolean;
  updated_at: string;
}

export interface EventRegistration {
  id: number;
  event: number;
  event_title: string;
  event_date: string;
  event_start_time: string;
  event_end_time: string;
  event_venue: string;
  event_society: string;
  event_category: string;
  event_banner: string;
  event_status: ApprovalStatus;
  event_price: string | number;
  cancellation_deadline_hours: number;
  resident: string;
  resident_name: string;
  resident_email: string;
  apartment_unit: string;
  notes: string;
  registration_status: 'confirmed' | 'waitlisted' | 'cancelled';
  waitlist_position: number | null;
  attendance_status: 'registered' | 'attended' | 'absent';
  payment_status: 'free' | 'paid' | 'refund_pending' | 'refunded' | 'not_required';
  amount_paid: string | number;
  cancelled_at: string | null;
  receipt?: BookingReceipt | null;
  refund_request?: RefundRequest | null;
  registered_at: string;
}

export interface LearningPathTrack {
  track_title: string;
  category: string;
  steps: {
    step: number;
    event_id: number;
    title: string;
    skill_level: SkillLevel;
    society_name: string;
    event_date: string;
  }[];
}

export interface RecommendationMetrics {
  algorithm: string;
  impressions_shown: number;
  clicks: number;
  conversions: number;
  dismissals: number;
  ctr_pct: number;
  conversion_rate_pct: number;
  average_match_score: number;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface EventReview {
  id: number;
  event: number;
  event_title: string;
  resident: string;
  resident_name: string;
  rating: number;
  feedback: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PublicOverviewAnalytics {
  active_learners: number;
  monthly_salons: number;
  retention_rate: number;
  partnered_societies: number;
  confirmed_registrations: number;
  growth_series: { month: string; sessions: number; residents: number }[];
}

export interface AdminAnalyticsData {
  approved_events_count: number;
  pending_approvals_count: number;
  total_residents_registered: number;
  total_capacity: number;
  fill_rate_pct: number;
  waitlist_demand_count: number;
  active_venues_count: number;
  average_venue_utilization: number;
  gross_gmv: number;
  platform_commission_total: number;
  approval_stats: {
    pending: number;
    approved: number;
    completed: number;
    rejected: number;
    changes_requested: number;
  };
  category_breakdown: { category: string; sessions: number; registrations: number }[];
  weekly_series: { week: string; attendance: number; capacity: number }[];
}

export interface ProviderAnalyticsData {
  rating: number;
  sessions_hosted: number;
  pending_requests: number;
  total_registrations: number;
  estimated_revenue: number;
  gross_revenue: number;
  platform_fees: number;
  net_payout: number;
  commission_rate_pct: number;
  subscription_tier: 'starter' | 'growth' | 'pro';
  attendance_rate_pct: number;
  waitlisted_demand: number;
  workshop_performance: {
    event_id: number;
    title: string;
    category: string;
    registrations: number;
    capacity: number;
    fill_pct: number;
    revenue: number;
    status: string;
  }[];
  monthly_series: { month: string; bookings: number; earnings: number }[];
}

export interface ResidentAnalyticsData {
  confirmed_total: number;
  upcoming_confirmed: number;
  waitlisted_count: number;
  attended_count: number;
  completed_workshops: number;
  total_learning_hours: number;
  attendance_rate_pct: number;
  reviews_submitted: number;
  category_breakdown: { category: string; sessions: number; hours: number }[];
}
