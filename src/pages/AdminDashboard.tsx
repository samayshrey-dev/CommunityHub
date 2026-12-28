import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Layers,
  MessageSquareWarning,
  Plus,
  Search,
  Sparkles,
  Tags,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, DashboardTab } from '../components/dashboard/DashboardShell';
import { useHub } from '../context/HubContext';
import { EventCalendar } from '../components/explore/EventCalendar';
import {
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../services/api';
import { downloadCsv } from '../utils/exports';

const CHART_COLORS = ['#7047EB', '#45218F', '#9F7AEA', '#6B46C1', '#B794F4'];

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    events,
    providers,
    societies,
    venues,
    notifications,
    refundRequests,
    commissionConfig,
    adminAnalytics,
    skillCategories,
    reviewEventDecision,
    decideRefund,
    upgradeSocietyPlan,
    updateCommissionConfig,
    triggerEventReminders,
    createVenue,
    createCategory,
    createSkill,
    deleteCategory,
  } = useHub();

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedPendingId, setSelectedPendingId] = useState<number | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [chartScope, setChartScope] = useState<'weekly' | 'categories'>('weekly');

  const [venueName, setVenueName] = useState('');
  const [venueCap, setVenueCap] = useState('25');
  const [venueFacs, setVenueFacs] = useState('Projector, Tables, Acoustic Treatment');

  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Sparkles');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [skillInputs, setSkillInputs] = useState<Record<number, string>>({});

  const pendingEvents = useMemo(
    () => events.filter((e) => e.approval_status === 'pending'),
    [events]
  );

  const approvedEvents = useMemo(
    () =>
      events.filter((e) =>
        ['approved', 'rescheduled', 'completed'].includes(e.approval_status)
      ),
    [events]
  );

  useEffect(() => {
    if (pendingEvents.length > 0 && !pendingEvents.some((p) => p.id === selectedPendingId)) {
      setSelectedPendingId(pendingEvents[0].id);
    }
  }, [pendingEvents, selectedPendingId]);

  const activePending =
    pendingEvents.find((e) => e.id === selectedPendingId) || pendingEvents[0] || null;
  const activePendingProvider = activePending
    ? providers.find((p) => p.id === activePending.provider)
    : null;

  const filteredTableEvents = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return events.filter((ev) => {
      const statusOk = statusFilter === 'all' || ev.approval_status === statusFilter;
      const qOk =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.provider_name.toLowerCase().includes(q) ||
        ev.venue_name.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [events, statusFilter, tableSearch]);

  const tabs: DashboardTab[] = [
    { id: 'overview', label: 'Operations Overview', icon: Activity },
    {
      id: 'approvals',
      label: 'Approval Inbox',
      icon: ClipboardCheck,
      badge: pendingEvents.length,
    },
    { id: 'events', label: 'Events Directory', icon: Layers },
    { id: 'categories', label: 'Skill Categories', icon: Tags, badge: skillCategories.length },
    { id: 'venues', label: 'Venues & Spaces', icon: Building2 },
  ];

  const handleDecision = async (
    eventId: number,
    action: 'approve' | 'request_changes' | 'reject'
  ) => {
    await reviewEventDecision(eventId, action, feedbackDraft);
    setFeedbackDraft('');
  };

  const handleAddVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venueName.trim() || societies.length === 0) return;
    await createVenue({
      society: societies[0].id,
      name: venueName.trim(),
      capacity: Number(venueCap) || 20,
      facilities: venueFacs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setVenueName('');
  };

  return (
    <DashboardShell
      role="admin"
      title="Society Operations Console"
      subtitle="Govern venue approvals, monitor community velocity, and coordinate active practitioners."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        pendingEvents.length > 0 ? (
          <button
            onClick={() => setActiveTab('approvals')}
            className="inline-flex items-center gap-2 rounded-full bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#45218F]"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Review {pendingEvents.length} Pending
          </button>
        ) : undefined
      }
    >
      {/* Dense 6-Metric Operations Ribbon */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: 'Total Events', value: events.length, icon: Layers },
          {
            label: 'Pending Approvals',
            value: adminAnalytics?.pending_approvals_count ?? pendingEvents.length,
            icon: Clock,
            highlight: pendingEvents.length > 0,
          },
          { label: 'Skill Providers', value: providers.length, icon: Sparkles },
          {
            label: 'Registered Residents',
            value: adminAnalytics?.total_residents_registered ?? 0,
            icon: Users,
          },
          {
            label: 'Upcoming Salons',
            value: adminAnalytics?.approved_events_count ?? approvedEvents.length,
            icon: CalendarClock,
          },
          {
            label: 'Venue Utilization',
            value: `${adminAnalytics?.average_venue_utilization ?? 0}%`,
            icon: Building2,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`surface-card rounded-2xl p-3.5 ${
                kpi.highlight ? 'border-[#7047EB]/45 bg-[#F1ECFF]/40' : ''
              }`}
            >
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

      {activeTab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Engagement & Category Analytics */}
          <div className="surface-card rounded-2xl p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#201A2C]/8 pb-3">
              <div>
                <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                  Society Engagement
                </p>
                <h2 className="font-display text-base font-bold text-[#201A2C]">
                  {chartScope === 'weekly'
                    ? 'Attendance vs. Venue Capacity'
                    : 'Category Distribution'}
                </h2>
              </div>
              <div className="inline-flex rounded-full bg-[#F8F6FC] p-0.5 text-[11px]">
                <button
                  onClick={() => setChartScope('weekly')}
                  className={`rounded-full px-3 py-1 font-semibold ${
                    chartScope === 'weekly'
                      ? 'bg-[#7047EB] text-white'
                      : 'text-[#777180]'
                  }`}
                >
                  Weekly
                </button>
                <button
                  onClick={() => setChartScope('categories')}
                  className={`rounded-full px-3 py-1 font-semibold ${
                    chartScope === 'categories'
                      ? 'bg-[#7047EB] text-white'
                      : 'text-[#777180]'
                  }`}
                >
                  Categories
                </button>
              </div>
            </div>

            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                {chartScope === 'weekly' ? (
                  <BarChart data={adminAnalytics?.weekly_series || []}>
                    <CartesianGrid
                      stroke="rgba(32,26,44,0.06)"
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis dataKey="week" stroke="#777180" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#777180" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'rgba(112,71,235,0.2)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="capacity" name="Capacity" fill="#F1ECFF" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="attendance" name="Confirmed" fill="#7047EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                ) : (
                  <BarChart
                    data={adminAnalytics?.category_breakdown || []}
                    layout="vertical"
                    margin={{ left: 20 }}
                  >
                    <CartesianGrid stroke="rgba(32,26,44,0.06)" horizontal={false} />
                    <XAxis type="number" stroke="#777180" fontSize={11} />
                    <YAxis dataKey="category" type="category" width={120} stroke="#201A2C" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'rgba(112,71,235,0.2)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="registrations" name="Registrations" radius={[0, 6, 6, 0]}>
                      {(adminAnalytics?.category_breakdown || []).map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>

            {/* Recent Activity Timeline */}
            <div className="mt-5 border-t border-[#201A2C]/8 pt-4">
              <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#777180] uppercase">
                Recent Governance Activity
              </p>
              <div className="mt-3 space-y-2">
                {notifications.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start justify-between gap-3 rounded-xl bg-[#F8F6FC] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#201A2C]">{n.title}</p>
                      <p className="text-[11px] text-[#777180]">{n.message}</p>
                    </div>
                    <span className="shrink-0 font-mono-tech text-[10px] text-[#777180]">
                      {new Date(n.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Weekly Calendar + Venue Availability Quick Matrix */}
          <div className="space-y-5 lg:col-span-5">
            <EventCalendar
              events={approvedEvents}
              onSelectEvent={(id) => navigate(`/events/${id}`)}
            />

            <div className="surface-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                    Commerce, Subscriptions & Policy
                  </p>
                  <p className="mt-1 text-xs text-[#201A2C]">
                    GMV: <strong className="font-mono-tech">₹{adminAnalytics?.gross_gmv ?? 0}</strong> · Commission:{' '}
                    <strong className="font-mono-tech text-[#7047EB]">₹{adminAnalytics?.platform_commission_total ?? 0}</strong> · Waitlist:{' '}
                    <strong className="font-mono-tech">{adminAnalytics?.waitlist_demand_count ?? 0}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerEventReminders(48)}
                  className="rounded-full bg-[#F1ECFF] px-3 py-1.5 text-[11px] font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
                >
                  Dispatch 48h Reminders
                </button>
              </div>

              {societies[0] && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#201A2C]/8 pt-3">
                  <span className="text-[11px] font-semibold text-[#777180]">
                    Society Tier ({societies[0].name}):
                  </span>
                  {(['community', 'plus', 'enterprise'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => upgradeSocietyPlan(societies[0].id, tier)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase ${
                        societies[0].subscription_tier === tier
                          ? 'bg-[#7047EB] text-white'
                          : 'bg-[#F8F6FC] text-[#201A2C] hover:bg-[#F1ECFF]'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                  {commissionConfig && (
                    <button
                      type="button"
                      onClick={() =>
                        updateCommissionConfig({
                          standard_commission_pct:
                            Number(commissionConfig.standard_commission_pct) === 12 ? 10 : 12,
                        })
                      }
                      className="ml-auto rounded-full border border-[#7047EB]/25 px-3 py-1 text-[11px] font-semibold text-[#45218F] hover:bg-[#F1ECFF]"
                    >
                      Std Fee: {commissionConfig.standard_commission_pct}%
                    </button>
                  )}
                </div>
              )}

              {refundRequests.filter((r) => r.status === 'pending').length > 0 && (
                <div className="mt-3 space-y-2 border-t border-[#201A2C]/8 pt-3">
                  <p className="font-mono-tech text-[10px] font-bold text-[#45218F] uppercase">
                    Pending Refund Requests
                  </p>
                  {refundRequests
                    .filter((r) => r.status === 'pending')
                    .slice(0, 3)
                    .map((rf) => (
                      <div
                        key={rf.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F6FC] px-3 py-2 text-xs"
                      >
                        <span className="truncate">
                          {rf.resident_name} · ₹{Number(rf.refund_amount)} ({rf.event_title})
                        </span>
                        <div className="flex shrink-0 gap-1.5">
                          <button
                            type="button"
                            onClick={() => decideRefund(rf.id, 'approved', 'Society approved')}
                            className="rounded-lg bg-[#7047EB] px-2.5 py-1 text-[10px] font-semibold text-white"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => decideRefund(rf.id, 'declined', 'Outside policy')}
                            className="rounded-lg border border-rose-200 px-2.5 py-1 text-[10px] font-semibold text-rose-600"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="surface-card rounded-2xl p-4">
              <p className="font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
                Venue Availability
              </p>
              <div className="mt-3 space-y-2">
                {venues.slice(0, 4).map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-xl border border-[#201A2C]/8 bg-[#F8F6FC] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#201A2C]">{v.name}</p>
                      <p className="text-[10px] text-[#777180]">
                        Cap {v.capacity} · Next: {v.next_available}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#45218F] uppercase">
                      {v.availability_status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'approvals' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Approval Inbox List */}
          <div className="surface-card space-y-2 rounded-2xl p-4 lg:col-span-5">
            <p className="px-1 font-mono-tech text-[10px] font-bold tracking-widest text-[#7047EB] uppercase">
              Pending Request Queue ({pendingEvents.length})
            </p>
            {pendingEvents.length === 0 ? (
              <div className="py-12 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-[#7047EB]" />
                <p className="mt-2 font-display text-sm font-bold text-[#201A2C]">
                  Inbox Clear
                </p>
                <p className="text-xs text-[#777180]">All workshop proposals reviewed.</p>
              </div>
            ) : (
              pendingEvents.map((ev) => {
                const selected = activePending?.id === ev.id;
                return (
                  <button
                    key={ev.id}
                    onClick={() => setSelectedPendingId(ev.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-[#7047EB] bg-[#F1ECFF]/70'
                        : 'border-[#201A2C]/8 bg-[#F8F6FC]/50 hover:border-[#7047EB]/35'
                    }`}
                  >
                    <img
                      src={resolveEventBanner(ev.banner_image, ev.banner_url)}
                      alt={ev.title}
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-xs font-bold text-[#201A2C]">
                        {ev.title}
                      </p>
                      <p className="truncate text-[11px] text-[#777180]">
                        {ev.provider_name} · {ev.venue_name}
                      </p>
                      <p className="font-mono-tech text-[10px] text-[#7047EB]">
                        {formatEventDateLabel(ev.event_date)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Dedicated Request Inspector */}
          <div className="surface-card rounded-2xl p-6 lg:col-span-7">
            {!activePending ? (
              <div className="flex h-full items-center justify-center py-16 text-xs text-[#777180]">
                Select a pending proposal to inspect details and approve.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#201A2C]/8 pb-4">
                  <div>
                    <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#45218F] uppercase">
                      {activePending.category}
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-bold text-[#201A2C]">
                      {activePending.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#777180]">
                      {activePending.society_name} · {activePending.venue_name} ·{' '}
                      {formatEventDateLabel(activePending.event_date)} (
                      {formatEventTimeRange(
                        activePending.start_time,
                        activePending.end_time
                      )}
                      )
                    </p>
                  </div>
                  <span className="font-mono-tech text-xl font-bold text-[#201A2C]">
                    ₹{Number(activePending.price)}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#201A2C]">
                  {activePending.description}
                </p>

                <div className="grid gap-3 rounded-xl border border-[#201A2C]/8 bg-[#F8F6FC] p-4 sm:grid-cols-2">
                  <div>
                    <p className="font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                      Skill Provider
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#201A2C]">
                      {activePending.provider_name}
                    </p>
                    <p className="text-[11px] text-[#777180]">
                      {activePendingProvider?.expertise || activePending.provider_role}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono-tech text-[10px] font-bold text-[#777180] uppercase">
                      Requested Capacity
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#201A2C]">
                      {activePending.max_participants} seats
                    </p>
                    <p className="text-[11px] text-[#777180]">
                      Venue checked for availability
                    </p>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#201A2C]">
                    Governance Note / Conditions
                  </label>
                  <textarea
                    rows={2}
                    value={feedbackDraft}
                    onChange={(e) => setFeedbackDraft(e.target.value)}
                    placeholder="Add venue instructions, setup times, or revision feedback..."
                    className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] p-3 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 border-t border-[#201A2C]/8 pt-4">
                  <button
                    onClick={() => handleDecision(activePending.id, 'approve')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#7047EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45218F]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve & Publish
                  </button>
                  <button
                    onClick={() => handleDecision(activePending.id, 'request_changes')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#7047EB]/30 bg-[#F1ECFF] px-5 py-2.5 text-xs font-semibold text-[#45218F] hover:bg-[#e5daff]"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5" />
                    Request Revisions
                  </button>
                  <button
                    onClick={() => handleDecision(activePending.id, 'reject')}
                    className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#201A2C]/12 bg-[#F8F6FC] px-3 py-2">
              <Search className="h-3.5 w-3.5 text-[#7047EB]" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter events, providers, venues..."
                className="bg-transparent text-xs text-[#201A2C] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#201A2C]/12 bg-[#F8F6FC] px-3 py-2 text-xs font-semibold text-[#201A2C]"
              >
                <option value="all">All Statuses</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="changes_requested">Changes Requested</option>
              </select>
              <button
                onClick={() =>
                  downloadCsv(
                    'society-events-directory.csv',
                    ['Title', 'Category', 'Instructor', 'Society', 'Venue', 'Date', 'Booked', 'Capacity', 'Status'],
                    filteredTableEvents.map((ev) => [
                      ev.title,
                      ev.category,
                      ev.provider_name,
                      ev.society_name,
                      ev.venue_name,
                      ev.event_date,
                      ev.current_registrations,
                      ev.max_participants,
                      ev.approval_status,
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

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#201A2C]/10 text-[11px] font-semibold text-[#777180]">
                  <th className="py-2.5 pr-4">Workshop</th>
                  <th className="py-2.5 pr-4">Provider</th>
                  <th className="py-2.5 pr-4">Venue & Date</th>
                  <th className="py-2.5 pr-4">Occupancy</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#201A2C]/6">
                {filteredTableEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#F8F6FC]/80">
                    <td className="py-3 pr-4 font-semibold text-[#201A2C]">{ev.title}</td>
                    <td className="py-3 pr-4 text-[#777180]">{ev.provider_name}</td>
                    <td className="py-3 pr-4 text-[#777180]">
                      {ev.venue_name} · {formatEventDateLabel(ev.event_date)}
                    </td>
                    <td className="py-3 pr-4 font-mono-tech text-[#201A2C]">
                      {ev.current_registrations}/{ev.max_participants}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#45218F] uppercase">
                        {ev.approval_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {ev.approval_status === 'approved' ? (
                        <button
                          onClick={() =>
                            reviewEventDecision(ev.id, 'complete', 'Marked completed.')
                          }
                          className="font-semibold text-[#7047EB] hover:underline"
                        >
                          Mark Completed
                        </button>
                      ) : (
                        <button
                          onClick={() => navigate(`/events/${ev.id}`)}
                          className="font-semibold text-[#777180] hover:text-[#201A2C]"
                        >
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newCatName.trim()) return;
              await createCategory({
                name: newCatName.trim(),
                icon_name: newCatIcon,
                accent_color: '#7047EB',
                description: newCatDesc.trim() || 'Community skill workshops and learning sessions.',
              });
              setNewCatName('');
              setNewCatDesc('');
            }}
            className="surface-card grid gap-3 rounded-2xl p-4 sm:grid-cols-12"
          >
            <div className="sm:col-span-3">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New skill category name"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
              />
            </div>
            <div className="sm:col-span-2">
              <select
                value={newCatIcon}
                onChange={(e) => setNewCatIcon(e.target.value)}
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
              >
                {['Music', 'Sparkles', 'Palette', 'Code2', 'HeartPulse', 'ChefHat', 'GraduationCap'].map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short category description"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C]"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45218F]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Category
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {skillCategories.map((cat) => (
              <div key={cat.id} className="surface-card rounded-2xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#201A2C]">
                      {cat.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#777180]">{cat.description}</p>
                  </div>
                  <button
                    onClick={() => deleteCategory(cat.id)}
                    aria-label={`Remove ${cat.name}`}
                    className="rounded-lg p-1.5 text-[#777180] hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {cat.skills.map((sk) => (
                    <span
                      key={sk.id}
                      className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 text-[11px] font-medium text-[#45218F]"
                    >
                      {sk.name}
                    </span>
                  ))}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const val = (skillInputs[cat.id] || '').trim();
                    if (!val) return;
                    await createSkill({ category: cat.id, name: val });
                    setSkillInputs((prev) => ({ ...prev, [cat.id]: '' }));
                  }}
                  className="mt-4 flex gap-2 border-t border-[#201A2C]/8 pt-3"
                >
                  <input
                    type="text"
                    value={skillInputs[cat.id] || ''}
                    onChange={(e) =>
                      setSkillInputs((prev) => ({ ...prev, [cat.id]: e.target.value }))
                    }
                    placeholder={`Add skill to ${cat.name}...`}
                    className="flex-1 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#F1ECFF] px-3 py-1.5 text-xs font-semibold text-[#45218F] hover:bg-[#7047EB] hover:text-white"
                  >
                    Add Skill
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'venues' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddVenue}
            className="surface-card grid gap-3 rounded-2xl p-4 sm:grid-cols-12"
          >
            <div className="sm:col-span-4">
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="New venue name (e.g., Sunset Conservatory)"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <input
                type="number"
                required
                min={4}
                value={venueCap}
                onChange={(e) => setVenueCap(e.target.value)}
                placeholder="Capacity"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={venueFacs}
                onChange={(e) => setVenueFacs(e.target.value)}
                placeholder="Facilities (comma separated)"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC] px-3 py-2 text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45218F]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Venue
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {venues.map((v) => (
              <div key={v.id} className="surface-card rounded-2xl p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-mono-tech text-[10px] font-bold text-[#7047EB] uppercase">
                      {v.society_name}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#201A2C]">
                      {v.name}
                    </h3>
                  </div>
                  <span className="rounded-full bg-[#F1ECFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#45218F] uppercase">
                    {v.availability_status}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {v.facilities.map((am) => (
                    <span
                      key={am}
                      className="rounded-full border border-[#201A2C]/10 bg-[#F8F6FC] px-2.5 py-0.5 text-[11px] text-[#201A2C]"
                    >
                      {am}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#201A2C]/8 pt-3 text-xs text-[#777180]">
                  <span>Capacity: {v.capacity}</span>
                  <span className="font-semibold text-[#7047EB]">
                    Utilization: {v.utilization_pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
