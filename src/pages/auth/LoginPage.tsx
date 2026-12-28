import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { UserRole } from '../../types';
import { AuthLayout } from './AuthLayout';

const DEMO_ACCOUNTS: { role: UserRole; label: string; email: string; pass: string }[] = [
  {
    role: 'resident',
    label: 'Resident',
    email: 'resident@eventhub.local',
    pass: 'EventHubResident123!',
  },
  {
    role: 'provider',
    label: 'Skill Provider',
    email: 'anya@eventhub.local',
    pass: 'EventHubProvider123!',
  },
  {
    role: 'admin',
    label: 'Society Admin',
    email: 'admin@eventhub.local',
    pass: 'EventHubAdmin123!',
  },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useHub();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = (location.state as { from?: string } | null)?.from;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(email.trim(), password);
      const roleHome =
        signedInUser.role === 'admin'
          ? '/dashboard/admin'
          : signedInUser.role === 'provider'
          ? '/dashboard/provider'
          : '/dashboard/resident';
      navigate(from || roleHome, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Member Access"
      headline="Step back into your neighborhood"
      accentWord="studio."
      subtitle="Access personalized workshop recommendations, live clubhouse approvals, and upcoming community passes."
      image="/images/pottery-session.jpg"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] text-[#7047EB] uppercase">
            Welcome Back
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#201A2C] sm:text-3xl">
            Sign in to EventHub
          </h2>
        </div>
      </div>

      {/* Quick Seeded Fill Bar */}
      <div className="mt-5 rounded-2xl border border-[#7047EB]/15 bg-[#F8F6FC] p-3.5">
        <p className="font-mono-tech text-[10px] font-semibold tracking-widest text-[#777180] uppercase">
          Demo Account Quick-Fill
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.role}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword(acc.pass);
                setError('');
              }}
              className="rounded-full border border-[#7047EB]/20 bg-white px-3 py-1 text-[11px] font-semibold text-[#45218F] transition hover:border-[#7047EB] hover:bg-[#F1ECFF]"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#201A2C]">
            Email Address
          </label>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
            <Mail className="h-4 w-4 text-[#7047EB]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@community.com"
              className="w-full bg-transparent text-sm text-[#201A2C] placeholder:text-[#777180]/60 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#201A2C]">Password</label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#7047EB] hover:text-[#45218F] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
            <Lock className="h-4 w-4 text-[#7047EB]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-transparent text-sm text-[#201A2C] placeholder:text-[#777180]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="text-[#777180] hover:text-[#201A2C]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <MagneticButton
          type="submit"
          variant="primary"
          disabled={submitting}
          className="mt-2 w-full py-3.5"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
          <ArrowRight className="h-4 w-4" />
        </MagneticButton>
      </form>

      <p className="mt-6 text-center text-xs text-[#777180]">
        New to Community EventHub?{' '}
        <Link
          to="/signup"
          className="font-semibold text-[#7047EB] hover:text-[#45218F] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};
