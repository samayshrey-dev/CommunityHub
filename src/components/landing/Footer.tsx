import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#201A2C]/10 bg-[#F8F6FC] py-12">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-12 sm:px-6 lg:px-8">
        <div className="sm:col-span-6">
          <p className="text-lg font-bold tracking-tight text-[#201A2C]">
            Community{' '}
            <span className="font-bold text-[#7047EB]">
              EventHub
            </span>
          </p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#777180]">
            A digital ecosystem connecting residential societies, vetted skill providers,
            and curious neighbors through curated learning experiences.
          </p>
        </div>

        <div className="space-y-2 text-xs sm:col-span-3">
          <p className="text-xs font-semibold text-[#201A2C]">
            Platform
          </p>
          <div className="flex flex-col gap-1.5 text-[#777180]">
            <Link to="/" className="hover:text-[#7047EB]">
              Landing Story
            </Link>
            <Link to="/explore" className="hover:text-[#7047EB]">
              Event Marketplace
            </Link>
          </div>
        </div>

        <div className="space-y-2 text-xs sm:col-span-3">
          <p className="text-xs font-semibold text-[#201A2C]">
            Account
          </p>
          <div className="flex flex-col gap-1.5 text-[#777180]">
            <Link to="/login" className="hover:text-[#7047EB]">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-[#7047EB]">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
