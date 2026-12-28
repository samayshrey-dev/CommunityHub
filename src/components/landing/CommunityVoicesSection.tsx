import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Quote, Star } from 'lucide-react';

const VOICES = [
  {
    quote:
      'Saturday mornings went from quiet elevator rides to Python & AI study tables and acoustic guitar jams right in our clubhouse.',
    author: 'Isha Verma',
    role: 'Resident · The Veranda Residences',
    tag: 'Technology & Music',
  },
  {
    quote:
      'Publishing recurring watercolour cohorts across three societies takes two minutes—approvals, rosters, and attendance all live in one studio.',
    author: 'Anya Deshmukh',
    role: 'Studio Ceramicist & Visual Artist',
    tag: 'Verified Instructor',
  },
  {
    quote:
      'Our management committee finally has clear visibility into clubhouse utilization, venue safety, and resident feedback without WhatsApp chaos.',
    author: 'Rohan Kulkarni',
    role: 'Society Administrator · Indiranagar',
    tag: 'Society Governance',
  },
];

export const CommunityVoicesSection: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className="bg-[#F8F6FC] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-[#201A2C]/10 pb-5">
          <div>
            <span className="text-xs font-semibold text-[#7047EB]">
              05 · Community Voices
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#201A2C] sm:text-4xl">
              Loved by neighbors,{' '}
              <span className="font-bold text-[#7047EB]">instructors</span>, and
              societies.
            </h2>
          </div>
          <button
            onClick={() => navigate('/explore')}
            className="text-xs font-semibold text-[#7047EB] hover:underline"
          >
            Explore live workshops →
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {VOICES.map((v) => (
            <article
              key={v.author}
              className="surface-card flex flex-col justify-between rounded-2xl p-6 transition hover:-translate-y-1 hover:border-[#7047EB]/40"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#F1ECFF] px-3 py-1 text-[11px] font-semibold text-[#45218F]">
                    {v.tag}
                  </span>
                  <div className="flex gap-0.5 text-[#7047EB]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-3.5 w-3.5 fill-[#7047EB]" />
                    ))}
                  </div>
                </div>

                <Quote className="mt-5 h-5 w-5 text-[#7047EB]/35" />
                <p className="mt-2 text-sm leading-relaxed text-[#201A2C]">
                  “{v.quote}”
                </p>
              </div>

              <div className="mt-6 border-t border-[#201A2C]/8 pt-4">
                <p className="text-sm font-bold text-[#201A2C]">{v.author}</p>
                <p className="text-xs text-[#777180]">{v.role}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
