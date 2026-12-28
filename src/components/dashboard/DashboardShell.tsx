import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  LogOut,
  LucideIcon,
} from 'lucide-react';
import { UserRole } from '../../types';
import { useHub } from '../../context/HubContext';

export interface DashboardTab {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface DashboardShellProps {
  role: UserRole;
  title: string;
  subtitle: string;
  tabs: DashboardTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  role,
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  headerAction,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useHub();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8F6FC] pt-20 pb-12">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 sm:px-6 lg:flex-row lg:px-8">
        {/* Compact Collapsible SaaS Sidebar */}
        <aside
          className={`surface-card shrink-0 rounded-2xl p-3 transition-all duration-300 lg:sticky lg:top-20 lg:self-start ${
            collapsed ? 'lg:w-16' : 'lg:w-60'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#201A2C]/8 pb-3">
            {!collapsed && (
              <div className="min-w-0 px-1">
                <span className="inline-block rounded-md bg-[#F1ECFF] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#45218F]">
                  {role} workspace
                </span>
                <p className="mt-1 truncate font-display text-xs font-bold text-[#201A2C]">
                  {user?.full_name || title}
                </p>
              </div>
            )}
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-7 w-7 items-center justify-center rounded-lg border border-[#201A2C]/10 text-[#777180] transition hover:border-[#7047EB] hover:text-[#45218F] lg:flex"
            >
              {collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <nav
            aria-label="Dashboard sections"
            className="mt-3 flex gap-1 overflow-x-auto lg:flex-col"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  title={collapsed ? tab.label : undefined}
                  className={`flex shrink-0 items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-[#7047EB] text-white shadow-[0_6px_16px_rgba(112,71,235,0.25)]'
                      : 'text-[#777180] hover:bg-[#F1ECFF]/65 hover:text-[#201A2C]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{tab.label}</span>}
                  </span>
                  {!collapsed && typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                        isActive
                          ? 'bg-white text-[#7047EB]'
                          : 'bg-[#F1ECFF] text-[#45218F]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!collapsed && (
            <div className="mt-5 hidden space-y-1 border-t border-[#201A2C]/8 pt-3 lg:block">
              <button
                onClick={() => navigate('/explore')}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#7047EB] hover:bg-[#F1ECFF]"
              >
                <Compass className="h-3.5 w-3.5" />
                Marketplace
              </button>
              <button
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#777180] hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </aside>

        {/* Main Dense Content Canvas */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Compact Contextual Header */}
          <div className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#201A2C] sm:text-2xl">
                {title}
              </h1>
              <p className="mt-0.5 text-xs font-normal text-[#777180]">{subtitle}</p>
            </div>
            {headerAction && <div>{headerAction}</div>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};
