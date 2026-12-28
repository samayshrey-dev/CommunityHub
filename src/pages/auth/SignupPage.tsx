import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Eye, EyeOff, Palette, User } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { UserRole } from '../../types';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { AuthLayout } from './AuthLayout';

const ROLES: {
  id: UserRole;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'resident', label: 'Resident', desc: 'Discover & book workshops', icon: User },
  { id: 'provider', label: 'Skill Provider', desc: 'Pitch & host sessions', icon: Palette },
  { id: 'admin', label: 'Society Admin', desc: 'Govern society venues', icon: Building2 },
];

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signup } = useHub();

  const [role, setRole] = useState<UserRole>('resident');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [apartmentUnit, setApartmentUnit] = useState('');
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [expertise, setExpertise] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signup({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        phone_number: phone.trim(),
        role,
        apartment_unit: apartmentUnit.trim(),
        professional_title: professionalTitle.trim(),
        expertise: expertise.trim(),
      });
      navigate('/verify-email', {
        state: {
          email: res.user.email,
          debugToken: res.verification_token || '',
          role: res.user.role,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Create Profile"
      headline="Bring extraordinary learning into your"
      accentWord="community."
      subtitle="Join residential societies, vetted makers, and neighbors transforming shared spaces into creative studios."
      image="/images/botanical-terrace.jpg"
    >
      <p className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] text-[#7047EB] uppercase">
        Join Community EventHub
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold text-[#201A2C] sm:text-3xl">
        Create your account
      </h2>

      {/* Role Selector */}
      <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {ROLES.map((item) => {
          const Icon = item.icon;
          const selected = role === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                selected
                  ? 'border-[#7047EB] bg-[#F1ECFF] shadow-xs'
                  : 'border-[#201A2C]/10 bg-[#F8F6FC]/60 hover:border-[#7047EB]/40'
              }`}
            >
              <Icon className={`h-4 w-4 ${selected ? 'text-[#7047EB]' : 'text-[#777180]'}`} />
              <p className="mt-2 font-display text-xs font-bold text-[#201A2C]">
                {item.label}
              </p>
              <p className="mt-0.5 text-[11px] text-[#777180]">{item.desc}</p>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Isha Verma"
              className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="isha@example.com"
              className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 00000"
              className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
              Password * (8+ chars)
            </label>
            <div className="flex items-center rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 focus-within:border-[#7047EB] focus-within:bg-white">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong password"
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
        </div>

        {role === 'resident' && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
              Apartment / Tower Unit
            </label>
            <input
              type="text"
              value={apartmentUnit}
              onChange={(e) => setApartmentUnit(e.target.value)}
              placeholder="e.g. Veranda B-402"
              className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        {role === 'provider' && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                Professional Title
              </label>
              <input
                type="text"
                value={professionalTitle}
                onChange={(e) => setProfessionalTitle(e.target.value)}
                placeholder="e.g. Master Ceramicist"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#201A2C]">
                Primary Expertise
              </label>
              <input
                type="text"
                value={expertise}
                onChange={(e) => setExpertise(e.target.value)}
                placeholder="e.g. Wheel Throwing & Glazing"
                className="w-full rounded-xl border border-[#201A2C]/15 bg-[#F8F6FC]/60 px-3.5 py-2.5 text-sm text-[#201A2C] focus:border-[#7047EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <MagneticButton
          type="submit"
          variant="primary"
          disabled={submitting}
          className="mt-1 w-full py-3.5"
        >
          {submitting ? 'Creating Account...' : 'Create Account'}
          <ArrowRight className="h-4 w-4" />
        </MagneticButton>
      </form>

      <p className="mt-5 text-center text-xs text-[#777180]">
        Already registered?{' '}
        <Link
          to="/login"
          className="font-semibold text-[#7047EB] hover:text-[#45218F] hover:underline"
        >
          Sign in instead
        </Link>
      </p>
    </AuthLayout>
  );
};
