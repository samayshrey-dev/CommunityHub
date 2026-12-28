import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { UserRole } from '../../types';
import { AuthLayout } from './AuthLayout';

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyEmail, user } = useHub();

  const state = location.state as {
    email?: string;
    debugToken?: string;
    role?: UserRole;
  } | null;

  const [token, setToken] = useState(params.get('token') || state?.debugToken || '');
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const urlToken = params.get('token');
    if (urlToken && !verified) {
      verifyEmail(urlToken)
        .then(() => setVerified(true))
        .catch((err) =>
          setError(err instanceof Error ? err.message : 'Verification failed.')
        );
    }
  }, [params, verified, verifyEmail]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await verifyEmail(token.trim());
      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired token.');
    } finally {
      setSubmitting(false);
    }
  };

  const targetRole = user?.role || state?.role || 'resident';
  const roleDashboard =
    targetRole === 'admin'
      ? '/dashboard/admin'
      : targetRole === 'provider'
      ? '/dashboard/provider'
      : '/dashboard/resident';

  return (
    <AuthLayout
      badge="Verification"
      headline="Activate your neighborhood"
      accentWord="passbook."
      subtitle="Email verification ensures every society resident and practitioner is verified before entering shared venues."
      image="/images/culinary-sourdough.jpg"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1ECFF] text-[#7047EB]">
        {verified ? <CheckCircle2 className="h-6 w-6" /> : <MailCheck className="h-6 w-6" />}
      </div>

      <h2 className="mt-4 font-display text-2xl font-bold text-[#201A2C]">
        {verified ? 'Email Verified!' : 'Verify your email address'}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-[#777180]">
        {verified
          ? 'Your Community EventHub account is active. Step directly into your role workspace.'
          : `Confirm the verification token dispatched to ${
              state?.email || user?.email || 'your inbox'
            }.`}
      </p>

      {verified ? (
        <div className="mt-6">
          <MagneticButton
            onClick={() => navigate(roleDashboard)}
            className="w-full py-3.5"
          >
            Enter Workspace →
          </MagneticButton>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Verification token"
            className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-4 py-3 font-mono-tech text-xs text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
          />
          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}
          <MagneticButton
            type="submit"
            disabled={submitting}
            className="w-full py-3.5"
          >
            {submitting ? 'Verifying...' : 'Confirm Verification'}
          </MagneticButton>
        </form>
      )}
    </AuthLayout>
  );
};
