import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { AuthLayout } from './AuthLayout';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [debugToken, setDebugToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; reset_token?: string | null }>(
        '/accounts/forgot-password/',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() }),
        }
      );
      setSent(true);
      if (res.reset_token) setDebugToken(res.reset_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      headline="Recover your community"
      accentWord="access."
      subtitle="We generate a secure, time-limited password reset token valid for 30 minutes."
      image="/images/design-sketch.jpg"
    >
      <p className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] text-[#7047EB] uppercase">
        Password Recovery
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold text-[#201A2C]">
        Forgot your password?
      </h2>
      <p className="mt-1.5 text-xs text-[#777180]">
        Enter your registered email address and we will issue a secure reset token.
      </p>

      {sent ? (
        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-[#7047EB]/20 bg-[#F1ECFF]/70 p-4 text-xs text-[#201A2C]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7047EB]" />
            <div>
              <p className="font-semibold">Reset instructions dispatched</p>
              <p className="mt-1 text-[#777180]">
                If an account matches {email}, a time-limited token has been sent.
              </p>
            </div>
          </div>

          {debugToken && (
            <div className="rounded-2xl border border-[#7047EB]/25 bg-[#F8F6FC] p-4 text-xs">
              <p className="font-mono-tech text-[10px] font-semibold text-[#7047EB] uppercase">
                Dev Mode Reset Token
              </p>
              <p className="mt-1 break-all font-mono-tech text-[11px] text-[#201A2C]">
                {debugToken}
              </p>
              <Link
                to={`/reset-password?token=${debugToken}`}
                className="mt-2.5 inline-flex items-center gap-1 font-semibold text-[#7047EB] hover:underline"
              >
                Continue to Reset Password →
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#201A2C]">
              Registered Email
            </label>
            <div className="flex items-center gap-2.5 rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
              <Mail className="h-4 w-4 text-[#7047EB]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@community.com"
                className="w-full bg-transparent text-sm text-[#201A2C] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <MagneticButton type="submit" disabled={submitting} className="w-full py-3.5">
            {submitting ? 'Sending...' : 'Send Reset Token'}
            <ArrowRight className="h-4 w-4" />
          </MagneticButton>
        </form>
      )}

      <p className="mt-6 text-center text-xs text-[#777180]">
        <Link to="/login" className="font-semibold text-[#7047EB] hover:underline">
          Return to Login
        </Link>
      </p>
    </AuthLayout>
  );
};
