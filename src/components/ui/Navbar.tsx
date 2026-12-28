import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
  User as UserIcon,
  Palette,
  ShieldCheck,
  ArrowUpRight,
  Search,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { UserRole } from '../../types';
import { cn } from '../../utils/cn';
import { MOTION_EASE } from '../../utils/motion';
import { CommandPalette } from './CommandPalette';

const ROLE_META: Record<
  UserRole,
  { label: string; icon: React.ReactNode; path: string }
> = {
  resident: {
    label: 'Resident',
    icon: <UserIcon className="h-3.5 w-3.5 text-[#7047EB]" />,
    path: '/dashboard/resident',
  },
  provider: {
    label: 'Skill Provider',
    icon: <Palette className="h-3.5 w-3.5 text-[#45218F]" />,
    path: '/dashboard/provider',
  },
  admin: {
    label: 'Society Admin',
    icon: <ShieldCheck className="h-3.5 w-3.5 text-[#7047EB]" />,
    path: '/dashboard/admin',
  },
};

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    logout,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useHub();

  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  const workspacePath = user ? ROLE_META[user.role].path : '/login';

  const navLinks = [
    { label: 'Story', to: '/', icon: Sparkles },
    { label: 'Experiences', to: '/explore', icon: Compass },
    ...(user
      ? [
          {
            label: 'Workspace',
            to: workspacePath,
            icon: LayoutDashboard,
            matchPrefix: '/dashboard',
          },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      <header
        className={cn(
          'fixed top-0 right-0 left-0 z-50 transition-all duration-300',
          scrolled
            ? 'border-b border-[#201A2C]/8 bg-[#FFFFFF]/90 py-2.5 backdrop-blur-xl'
            : 'bg-transparent py-4'
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7047EB] text-white shadow-[0_6px_16px_rgba(112,71,235,0.3)] transition-transform group-hover:scale-105">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            <span className="text-sm font-bold tracking-tight text-[#201A2C]">
              EventHub{' '}
              <span className="hidden font-semibold text-[#7047EB] sm:inline">
                Community
              </span>
            </span>
          </Link>

          {/* Center Nav */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-full border border-[#201A2C]/10 bg-[#F8F6FC]/90 p-1 backdrop-blur-md md:flex"
          >
            {navLinks.map((item) => {
              const isActive = item.matchPrefix
                ? location.pathname.startsWith(item.matchPrefix)
                : location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'font-semibold text-white'
                      : 'text-[#777180] hover:text-[#201A2C]'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[#7047EB]"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCmdOpen(true)}
              aria-label="Quick search"
              className="hidden items-center gap-2 rounded-full border border-[#201A2C]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#777180] shadow-xs transition hover:border-[#7047EB]/45 hover:text-[#201A2C] lg:inline-flex"
            >
              <Search className="h-3.5 w-3.5 text-[#7047EB]" />
              <span>Quick Find</span>
              <kbd className="rounded bg-[#F8F6FC] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#777180]">
                Ctrl K
              </kbd>
            </button>
            {user ? (
              <>
                <Link
                  to={workspacePath}
                  className="hidden items-center gap-2 rounded-full border border-[#201A2C]/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#201A2C] shadow-xs transition hover:border-[#7047EB]/45 sm:inline-flex"
                >
                  {ROLE_META[user.role].icon}
                  <span className="max-w-[110px] truncate">{user.full_name}</span>
                </Link>

                {/* Notification Drawer Trigger */}
                <div className="relative">
                  <button
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#201A2C]/10 bg-white text-[#201A2C] shadow-xs transition hover:border-[#7047EB]/45"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7047EB] px-1 font-mono-tech text-[9px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notifOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.18, ease: MOTION_EASE }}
                        className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-[#201A2C]/12 bg-white p-3 shadow-[0_24px_60px_rgba(32,26,44,0.16)] sm:w-96"
                      >
                        <div className="mb-2 flex items-center justify-between border-b border-[#201A2C]/8 pb-2">
                          <span className="text-xs font-semibold text-[#201A2C]">
                            Notifications
                          </span>
                          {unreadCount > 0 && (
                            <button
                              onClick={markAllNotificationsRead}
                              className="text-[11px] font-semibold text-[#7047EB] hover:underline"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                          {notifications.length === 0 ? (
                            <p className="py-6 text-center text-xs text-[#777180]">
                              No notifications yet.
                            </p>
                          ) : (
                            notifications.map((item) => (
                              <button
                                key={item.id}
                                onClick={() => markNotificationRead(item.id)}
                                className={cn(
                                  'w-full rounded-xl border p-2.5 text-left transition-colors',
                                  !item.is_read
                                    ? 'border-[#7047EB]/30 bg-[#F1ECFF]/70'
                                    : 'border-[#201A2C]/8 bg-[#F8F6FC]/60'
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-[#201A2C]">
                                    {item.title}
                                  </span>
                                  <span className="font-mono-tech text-[10px] text-[#777180]">
                                    {new Date(item.created_at).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="mt-1 text-[11px] leading-relaxed text-[#777180]">
                                  {item.message}
                                </p>
                              </button>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#201A2C]/10 bg-white text-[#777180] transition hover:border-rose-300 hover:text-rose-600 sm:flex"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-xs font-semibold text-[#201A2C] transition hover:bg-[#F1ECFF] hover:text-[#45218F]"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#7047EB] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(112,71,235,0.28)] transition hover:bg-[#45218F]"
                >
                  Get Started
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#201A2C]/12 bg-white text-[#201A2C] md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed inset-x-4 top-16 z-50 rounded-2xl border border-[#201A2C]/12 bg-white p-4 shadow-2xl md:hidden"
          >
            <div className="space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#201A2C] hover:bg-[#F1ECFF]"
                  >
                    <Icon className="h-4 w-4 text-[#7047EB]" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 border-t border-[#201A2C]/10 pt-3">
              {user ? (
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1ECFF] py-2.5 text-xs font-semibold text-[#45218F]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out ({user.full_name})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="rounded-xl border border-[#201A2C]/15 py-2.5 text-center text-xs font-semibold text-[#201A2C]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="rounded-xl bg-[#7047EB] py-2.5 text-center text-xs font-semibold text-white"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
};
