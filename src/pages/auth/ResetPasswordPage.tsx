import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useHub } from '../../context/HubContext';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { AuthLayout } from './AuthLayout';

export const ResetPasswordPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pushToast } = useHub();

  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/accounts/reset-password/', {
        method: 'POST',
        body: JSON.stringify({ token: token.trim(), new_password: newPassword }),
      });
      pushToast({
        title: 'Password Updated',
        description: 'You can now sign in with your new password.',
        variant: 'success',
      });
      navigate('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired token.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Security Update"
      headline="Choose a strong new"
      accentWord="password."
      subtitle="Tokens expire automatically after 30 minutes and cannot be reused once applied."
      image="/images/yoga-sunrise.jpg"
    >
      <p className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] text-[#7047EB] uppercase">
        Reset Password
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold text-[#201A2C]">
        Set a new password
      </h2>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#201A2C]">
            Reset Token
          </label>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
            <KeyRound className="h-4 w-4 text-[#7047EB]" />
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
              className="w-full bg-transparent font-mono-tech text-xs text-[#201A2C] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#201A2C]">
            New Password (8+ chars)
          </label>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
            <Lock className="h-4 w-4 text-[#7047EB]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full bg-transparent text-sm text-[#201A2C] focus:outline-none"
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
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        <MagneticButton type="submit" disabled={submitting} className="w-full py-3.5">
          {submitting ? 'Updating...' : 'Update Password'}
          <ArrowRight className="h-4 w-4" />
        </MagneticButton>
      </form>

      <p className="mt-6 text-center text-xs text-[#777180]">
        <Link to="/login" className="font-semibold text-[#7047EB] hover:underline">
          Back to Login
        </Link>
      </p>
    </AuthLayout>
  );
};
