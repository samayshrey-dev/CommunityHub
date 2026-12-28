import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  AdminAnalyticsData,
  AgeGroup,
  ApprovalStatus,
  AuthUser,
  CommunityEvent,
  EventRegistration,
  LearningFormat,
  LearningPathTrack,
  NotificationItem,
  PaginatedResponse,
  PlatformCommissionConfig,
  ProgramType,
  ProviderAnalyticsData,
  PublicOverviewAnalytics,
  RecommendationMetrics,
  RefundRequest,
  ResidentAnalyticsData,
  ResidentialSociety,
  SkillCategory,
  SkillLevel,
  SkillProvider,
  UserRole,
  VenueSlot,
} from '../types';
import {
  apiRequest,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from '../services/api';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'info' | 'success' | 'warning';
}

export interface SignupPayload {
  full_name: string;
  email: string;
  password: string;
  phone_number?: string;
  role: UserRole;
  apartment_unit?: string;
  professional_title?: string;
  expertise?: string;
  preferred_categories?: string[];
}

export interface CreateEventPayload {
  title: string;
  subtitle?: string;
  description: string;
  category: string;
  skill_category?: number | null;
  skill?: number | null;
  society: number;
  venue: number;
  event_date: string;
  start_time: string;
  end_time: string;
  duration_minutes?: number;
  total_sessions?: number;
  program_type?: ProgramType;
  learning_format?: LearningFormat;
  skill_level?: SkillLevel;
  age_group?: AgeGroup;
  max_participants: number;
  price: number;
  learning_objectives?: string[];
  required_materials?: string[];
  highlights?: string[];
  tags?: string[];
}

interface HubContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  backendReachable: boolean;
  skillCategories: SkillCategory[];
  events: CommunityEvent[];
  eventsLoading: boolean;
  societies: ResidentialSociety[];
  providers: SkillProvider[];
  venues: VenueSlot[];
  registrations: EventRegistration[];
  refundRequests: RefundRequest[];
  notifications: NotificationItem[];
  recommendations: CommunityEvent[];
  learningPaths: LearningPathTrack[];
  recMetrics: RecommendationMetrics | null;
  overviewAnalytics: PublicOverviewAnalytics | null;
  adminAnalytics: AdminAnalyticsData | null;
  providerAnalytics: ProviderAnalyticsData | null;
  residentAnalytics: ResidentAnalyticsData | null;
  commissionConfig: PlatformCommissionConfig | null;
  savedIds: number[];
  toasts: ToastMessage[];
  selectedEventId: number | null;
  prefersReducedMotion: boolean;
  setSelectedEventId: (id: number | null) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  toggleSavedEvent: (eventId: number) => void;
  refreshPublicData: () => Promise<void>;
  refreshUserWorkspace: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (payload: SignupPayload) => Promise<{ user: AuthUser; verification_token?: string | null }>;
  logout: () => Promise<void>;
  verifyEmail: (token: string) => Promise<AuthUser>;
  registerForEvent: (eventId: number, apartmentUnit?: string, notes?: string) => Promise<EventRegistration>;
  cancelRegistration: (registrationId: number) => Promise<void>;
  requestRefund: (registrationId: number, reason: string) => Promise<void>;
  decideRefund: (refundId: number, decision: 'approved' | 'processed' | 'declined', resolutionNote?: string) => Promise<void>;
  upgradeProviderPlan: (tier: 'starter' | 'growth' | 'pro') => Promise<void>;
  upgradeSocietyPlan: (societyId: number, tier: 'community' | 'plus' | 'enterprise') => Promise<void>;
  updateNotificationPreferences: (prefs: { email_notifications?: boolean; push_notifications?: boolean; reminder_notifications?: boolean }) => Promise<void>;
  triggerEventReminders: (hoursAhead?: number) => Promise<void>;
  recordRecommendationFeedback: (eventId: number, action: 'clicked' | 'registered' | 'dismissed', score?: number, reasons?: string[]) => Promise<void>;
  updateCommissionConfig: (payload: Partial<PlatformCommissionConfig>) => Promise<void>;
  submitReview: (eventId: number, rating: number, feedback: string) => Promise<void>;
  createEventProposal: (payload: CreateEventPayload) => Promise<CommunityEvent>;
  reviewEventDecision: (
    eventId: number,
    action: 'approve' | 'reject' | 'request_changes' | 'complete' | 'cancel' | 'reschedule',
    feedback?: string
  ) => Promise<void>;
  markNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateAttendance: (registrationId: number, attendanceStatus: 'registered' | 'attended' | 'absent') => Promise<void>;
  createVenue: (payload: {
    society: number;
    name: string;
    capacity: number;
    facilities: string[];
  }) => Promise<void>;
  createCategory: (payload: {
    name: string;
    icon_name: string;
    accent_color: string;
    description: string;
  }) => Promise<void>;
  createSkill: (payload: { category: number; name: string; description?: string }) => Promise<void>;
  deleteCategory: (categoryId: number) => Promise<void>;
}

const HubContext = createContext<HubContextValue | null>(null);

export const HubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [backendReachable, setBackendReachable] = useState<boolean>(true);

  const [skillCategories, setSkillCategories] = useState<SkillCategory[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState<boolean>(true);
  const [societies, setSocieties] = useState<ResidentialSociety[]>([]);
  const [providers, setProviders] = useState<SkillProvider[]>([]);
  const [venues, setVenues] = useState<VenueSlot[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [refundRequests, setRefundRequests] = useState<RefundRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [recommendations, setRecommendations] = useState<CommunityEvent[]>([]);
  const [learningPaths, setLearningPaths] = useState<LearningPathTrack[]>([]);
  const [recMetrics, setRecMetrics] = useState<RecommendationMetrics | null>(null);
  const [overviewAnalytics, setOverviewAnalytics] =
    useState<PublicOverviewAnalytics | null>(null);
  const [adminAnalytics, setAdminAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [providerAnalytics, setProviderAnalytics] =
    useState<ProviderAnalyticsData | null>(null);
  const [residentAnalytics, setResidentAnalytics] =
    useState<ResidentAnalyticsData | null>(null);
  const [commissionConfig, setCommissionConfig] =
    useState<PlatformCommissionConfig | null>(null);

  const [savedIds, setSavedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('eventhub_saved_ids');
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const toggleSavedEvent = useCallback(
    (eventId: number) => {
      setSavedIds((prev) => {
        const exists = prev.includes(eventId);
        const next = exists ? prev.filter((id) => id !== eventId) : [...prev, eventId];
        localStorage.setItem('eventhub_saved_ids', JSON.stringify(next));
        pushToast({
          title: exists ? 'Removed from Saved' : 'Saved to Collection',
          variant: 'info',
        });
        return next;
      });
    },
    [pushToast]
  );

  const refreshPublicData = useCallback(async () => {
    setEventsLoading(true);
    try {
      const [catRes, evRes, socRes, provRes, overviewRes] = await Promise.all([
        apiRequest<SkillCategory[]>('/events/categories/'),
        apiRequest<PaginatedResponse<CommunityEvent>>('/events/?page_size=60'),
        apiRequest<PaginatedResponse<ResidentialSociety>>('/societies/?page_size=50'),
        apiRequest<PaginatedResponse<SkillProvider>>('/providers/?page_size=50'),
        apiRequest<PublicOverviewAnalytics>('/analytics/overview/'),
      ]);
      setSkillCategories(catRes);
      setEvents(evRes.results);
      setSocieties(socRes.results);
      setProviders(provRes.results);
      setOverviewAnalytics(overviewRes);
      setBackendReachable(true);
    } catch {
      setBackendReachable(false);
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const refreshUserWorkspace = useCallback(
    async (activeUser?: AuthUser | null) => {
      const targetUser = activeUser === undefined ? user : activeUser;
      if (!targetUser) {
        setRegistrations([]);
        setRefundRequests([]);
        setNotifications([]);
        setRecommendations([]);
        setLearningPaths([]);
        setRecMetrics(null);
        setAdminAnalytics(null);
        setProviderAnalytics(null);
        setResidentAnalytics(null);
        setCommissionConfig(null);
        setVenues([]);
        return;
      }

      try {
        const [regRes, refundRes, notifRes, venueRes, cfgRes] = await Promise.all([
          apiRequest<PaginatedResponse<EventRegistration>>('/registrations/?page_size=50'),
          apiRequest<PaginatedResponse<RefundRequest>>('/registrations/refunds/?page_size=30'),
          apiRequest<PaginatedResponse<NotificationItem>>('/notifications/?page_size=30'),
          apiRequest<PaginatedResponse<VenueSlot>>(
            targetUser.role === 'admin' ? '/venues/?mine=true&page_size=50' : '/venues/?page_size=50'
          ),
          apiRequest<PlatformCommissionConfig>('/registrations/commission-config/'),
        ]);
        setRegistrations(regRes.results);
        setRefundRequests(refundRes.results);
        setNotifications(notifRes.results);
        setVenues(venueRes.results);
        setCommissionConfig(cfgRes);

        if (targetUser.role === 'resident') {
          const [recRes, resAnalytics, metricsRes] = await Promise.all([
            apiRequest<{ count: number; results: CommunityEvent[]; learning_paths?: LearningPathTrack[] }>(
              '/recommendations/'
            ),
            apiRequest<ResidentAnalyticsData>('/analytics/resident/'),
            apiRequest<RecommendationMetrics>('/recommendations/metrics/'),
          ]);
          setRecommendations(recRes.results);
          setLearningPaths(recRes.learning_paths || []);
          setResidentAnalytics(resAnalytics);
          setRecMetrics(metricsRes);
        } else if (targetUser.role === 'admin') {
          const admRes = await apiRequest<AdminAnalyticsData>('/analytics/admin/');
          setAdminAnalytics(admRes);
        } else if (targetUser.role === 'provider') {
          const provRes = await apiRequest<ProviderAnalyticsData>('/analytics/provider/');
          setProviderAnalytics(provRes);
        }
      } catch {
        // Handled per-action
      }
    },
    [user]
  );

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      await refreshPublicData();
      const token = getAccessToken();
      if (token) {
        try {
          const me = await apiRequest<AuthUser>('/accounts/me/');
          if (mounted) {
            setUser(me);
            await refreshUserWorkspace(me);
          }
        } catch {
          clearTokens();
          if (mounted) setUser(null);
        }
      }
      if (mounted) setAuthLoading(false);
    };
    init();
    return () => {
      mounted = false;
    };
  }, [refreshPublicData]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiRequest<{
        user: AuthUser;
        access: string;
        refresh: string;
      }>('/accounts/login/', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setTokens(data.access, data.refresh);
      setUser(data.user);
      await Promise.all([refreshPublicData(), refreshUserWorkspace(data.user)]);
      pushToast({
        title: `Welcome back, ${data.user.full_name}`,
        description: `Signed in as ${data.user.role}`,
        variant: 'success',
      });
      return data.user;
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const signup = useCallback(
    async (payload: SignupPayload) => {
      const data = await apiRequest<{
        user: AuthUser;
        access: string;
        refresh: string;
        verification_token?: string | null;
      }>('/accounts/signup/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setTokens(data.access, data.refresh);
      setUser(data.user);
      await Promise.all([refreshPublicData(), refreshUserWorkspace(data.user)]);
      pushToast({
        title: 'Account Created',
        description: 'Verify your email to activate full community access.',
        variant: 'success',
      });
      return { user: data.user, verification_token: data.verification_token };
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const logout = useCallback(async () => {
    const refresh = getRefreshToken();
    try {
      if (refresh) {
        await apiRequest('/accounts/logout/', {
          method: 'POST',
          body: JSON.stringify({ refresh }),
        });
      }
    } catch {
      // ignore
    } finally {
      clearTokens();
      setUser(null);
      await Promise.all([refreshPublicData(), refreshUserWorkspace(null)]);
      pushToast({ title: 'Signed out', variant: 'info' });
    }
  }, [pushToast, refreshPublicData, refreshUserWorkspace]);

  const verifyEmail = useCallback(
    async (token: string) => {
      const res = await apiRequest<{ message: string; user: AuthUser }>(
        '/accounts/verify-email/',
        {
          method: 'POST',
          body: JSON.stringify({ token }),
        }
      );
      if (user && user.id === res.user.id) {
        setUser(res.user);
      }
      pushToast({
        title: 'Email Verified',
        description: 'Your Community EventHub account is active.',
        variant: 'success',
      });
      return res.user;
    },
    [pushToast, user]
  );

  const registerForEvent = useCallback(
    async (eventId: number, apartmentUnit = '', notes = '') => {
      const created = await apiRequest<EventRegistration>('/registrations/', {
        method: 'POST',
        body: JSON.stringify({
          event: eventId,
          apartment_unit: apartmentUnit,
          notes,
        }),
      });
      await Promise.all([refreshPublicData(), refreshUserWorkspace()]);
      if (created.registration_status === 'waitlisted') {
        pushToast({
          title: `Waitlist Position #${created.waitlist_position || 1}`,
          description: 'You will be auto-promoted with a pass if a seat opens up.',
          variant: 'info',
        });
      } else {
        pushToast({
          title: 'Seat Reserved',
          description: 'Your digital pass & receipt are ready in Resident Sanctuary.',
          variant: 'success',
        });
      }
      return created;
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const cancelRegistration = useCallback(
    async (registrationId: number) => {
      const updated = await apiRequest<EventRegistration>(
        `/registrations/${registrationId}/cancel/`,
        { method: 'POST' }
      );
      await Promise.all([refreshPublicData(), refreshUserWorkspace()]);
      pushToast({
        title: 'Registration Cancelled',
        description:
          updated.payment_status === 'refunded'
            ? 'Seat released & instant refund issued per cancellation policy.'
            : updated.payment_status === 'refund_pending'
            ? 'Seat released & late cancellation refund request logged.'
            : 'Your seat has been released.',
        variant: 'info',
      });
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const requestRefund = useCallback(
    async (registrationId: number, reason: string) => {
      await apiRequest(`/registrations/${registrationId}/request-refund/`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await refreshUserWorkspace();
      pushToast({
        title: 'Refund Request Submitted',
        description: 'Reviewable in Refund Tracker.',
        variant: 'info',
      });
    },
    [pushToast, refreshUserWorkspace]
  );

  const decideRefund = useCallback(
    async (
      refundId: number,
      decision: 'approved' | 'processed' | 'declined',
      resolutionNote = ''
    ) => {
      await apiRequest(`/registrations/refunds/${refundId}/decide/`, {
        method: 'POST',
        body: JSON.stringify({ decision, resolution_note: resolutionNote }),
      });
      await refreshUserWorkspace();
      pushToast({
        title: `Refund ${decision}`,
        variant: decision === 'declined' ? 'warning' : 'success',
      });
    },
    [pushToast, refreshUserWorkspace]
  );

  const upgradeProviderPlan = useCallback(
    async (tier: 'starter' | 'growth' | 'pro') => {
      await apiRequest('/providers/me/upgrade-plan/', {
        method: 'POST',
        body: JSON.stringify({ subscription_tier: tier }),
      });
      await Promise.all([refreshPublicData(), refreshUserWorkspace()]);
      pushToast({
        title: `Provider Plan: ${tier.toUpperCase()}`,
        description: 'Commission rate & practitioner benefits updated.',
        variant: 'success',
      });
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const upgradeSocietyPlan = useCallback(
    async (societyId: number, tier: 'community' | 'plus' | 'enterprise') => {
      await apiRequest(`/societies/${societyId}/upgrade-plan/`, {
        method: 'POST',
        body: JSON.stringify({ subscription_tier: tier }),
      });
      await refreshPublicData();
      pushToast({
        title: `Society Plan: ${tier.toUpperCase()}`,
        description: 'Campus subscription tier updated.',
        variant: 'success',
      });
    },
    [pushToast, refreshPublicData]
  );

  const updateNotificationPreferences = useCallback(
    async (prefs: {
      email_notifications?: boolean;
      push_notifications?: boolean;
      reminder_notifications?: boolean;
    }) => {
      const updated = await apiRequest<AuthUser>('/accounts/me/', {
        method: 'PATCH',
        body: JSON.stringify(prefs),
      });
      setUser(updated);
      pushToast({
        title: 'Notification Preferences Saved',
        variant: 'success',
      });
    },
    [pushToast]
  );

  const triggerEventReminders = useCallback(
    async (hoursAhead = 48) => {
      const res = await apiRequest<{ reminders_dispatched: number }>(
        '/notifications/send-reminders/',
        {
          method: 'POST',
          body: JSON.stringify({ hours_ahead: hoursAhead }),
        }
      );
      await refreshUserWorkspace();
      pushToast({
        title: `${res.reminders_dispatched} Reminder(s) Dispatched`,
        description: 'Deduplicated alerts delivered to confirmed learners.',
        variant: 'success',
      });
    },
    [pushToast, refreshUserWorkspace]
  );

  const recordRecommendationFeedback = useCallback(
    async (
      eventId: number,
      action: 'clicked' | 'registered' | 'dismissed',
      score = 0,
      reasons: string[] = []
    ) => {
      try {
        await apiRequest('/recommendations/feedback/', {
          method: 'POST',
          body: JSON.stringify({ event_id: eventId, action, score, match_reasons: reasons }),
        });
      } catch {
        // Non-blocking telemetry
      }
    },
    []
  );

  const updateCommissionConfig = useCallback(
    async (payload: Partial<PlatformCommissionConfig>) => {
      const updated = await apiRequest<PlatformCommissionConfig>(
        '/registrations/commission-config/',
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      setCommissionConfig(updated);
      pushToast({
        title: 'Commission Policy Updated',
        variant: 'success',
      });
    },
    [pushToast]
  );

  const submitReview = useCallback(
    async (eventId: number, rating: number, feedback: string) => {
      await apiRequest('/reviews/', {
        method: 'POST',
        body: JSON.stringify({ event: eventId, rating, feedback }),
      });
      await refreshPublicData();
      pushToast({
        title: 'Review Published',
        description: 'Thank you for rating your instructor.',
        variant: 'success',
      });
    },
    [pushToast, refreshPublicData]
  );

  const createEventProposal = useCallback(
    async (payload: CreateEventPayload) => {
      const created = await apiRequest<CommunityEvent>('/events/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await Promise.all([refreshPublicData(), refreshUserWorkspace()]);
      pushToast({
        title: 'Workshop Proposal Sent',
        description: `Queued for review at ${created.society_name}.`,
        variant: 'success',
      });
      return created;
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const reviewEventDecision = useCallback(
    async (
      eventId: number,
      action: 'approve' | 'reject' | 'request_changes' | 'complete' | 'cancel' | 'reschedule',
      feedback = ''
    ) => {
      const updated = await apiRequest<CommunityEvent>(
        `/events/${eventId}/review-decision/`,
        {
          method: 'POST',
          body: JSON.stringify({ action, feedback }),
        }
      );
      await Promise.all([refreshPublicData(), refreshUserWorkspace()]);
      const statusLabel: Record<ApprovalStatus, string> = {
        approved: 'Workshop Approved & Published',
        rejected: 'Workshop Rejected',
        changes_requested: 'Revision Requested',
        completed: 'Workshop Marked Completed',
        cancelled: 'Workshop Cancelled',
        rescheduled: 'Workshop Rescheduled',
        pending: 'Pending',
      };
      pushToast({
        title: statusLabel[updated.approval_status],
        description: updated.title,
        variant: updated.approval_status === 'approved' ? 'success' : 'warning',
      });
    },
    [pushToast, refreshPublicData, refreshUserWorkspace]
  );

  const markNotificationRead = useCallback(async (id: number) => {
    await apiRequest(`/notifications/${id}/read/`, { method: 'POST' });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await apiRequest('/notifications/mark-all-read/', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, []);

  const updateAttendance = useCallback(
    async (registrationId: number, attendanceStatus: 'registered' | 'attended' | 'absent') => {
      await apiRequest(`/registrations/${registrationId}/attendance/`, {
        method: 'PATCH',
        body: JSON.stringify({ attendance_status: attendanceStatus }),
      });
      await refreshUserWorkspace();
      pushToast({ title: 'Attendance Updated', variant: 'success' });
    },
    [pushToast, refreshUserWorkspace]
  );

  const createVenue = useCallback(
    async (payload: {
      society: number;
      name: string;
      capacity: number;
      facilities: string[];
    }) => {
      await apiRequest('/venues/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshUserWorkspace();
      pushToast({
        title: 'Venue Added',
        description: `${payload.name} is ready for scheduling.`,
        variant: 'success',
      });
    },
    [pushToast, refreshUserWorkspace]
  );

  const createCategory = useCallback(
    async (payload: {
      name: string;
      icon_name: string;
      accent_color: string;
      description: string;
    }) => {
      await apiRequest('/events/categories/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshPublicData();
      pushToast({
        title: 'Skill Category Created',
        description: payload.name,
        variant: 'success',
      });
    },
    [pushToast, refreshPublicData]
  );

  const createSkill = useCallback(
    async (payload: { category: number; name: string; description?: string }) => {
      await apiRequest('/events/skills/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshPublicData();
      pushToast({
        title: 'Skill Added',
        description: payload.name,
        variant: 'success',
      });
    },
    [pushToast, refreshPublicData]
  );

  const deleteCategory = useCallback(
    async (categoryId: number) => {
      await apiRequest(`/events/categories/${categoryId}/`, {
        method: 'DELETE',
      });
      await refreshPublicData();
      pushToast({ title: 'Category Removed', variant: 'info' });
    },
    [pushToast, refreshPublicData]
  );

  return (
    <HubContext.Provider
      value={{
        user,
        authLoading,
        backendReachable,
        skillCategories,
        events,
        eventsLoading,
        societies,
        providers,
        venues,
        registrations,
        refundRequests,
        notifications,
        recommendations,
        learningPaths,
        recMetrics,
        overviewAnalytics,
        adminAnalytics,
        providerAnalytics,
        residentAnalytics,
        commissionConfig,
        savedIds,
        toasts,
        selectedEventId,
        prefersReducedMotion,
        setSelectedEventId,
        pushToast,
        dismissToast,
        toggleSavedEvent,
        refreshPublicData,
        refreshUserWorkspace,
        login,
        signup,
        logout,
        verifyEmail,
        registerForEvent,
        cancelRegistration,
        requestRefund,
        decideRefund,
        upgradeProviderPlan,
        upgradeSocietyPlan,
        updateNotificationPreferences,
        triggerEventReminders,
        recordRecommendationFeedback,
        updateCommissionConfig,
        submitReview,
        createEventProposal,
        reviewEventDecision,
        markNotificationRead,
        markAllNotificationsRead,
        updateAttendance,
        createVenue,
        createCategory,
        createSkill,
        deleteCategory,
      }}
    >
      {children}
    </HubContext.Provider>
  );
};

export function useHub() {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error('useHub must be used within HubProvider');
  return ctx;
}
