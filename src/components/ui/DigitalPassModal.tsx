import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Download, MapPin, ShieldCheck, Ticket, X } from 'lucide-react';
import { EventRegistration } from '../../types';
import { formatEventDateLabel, formatEventTimeRange } from '../../services/api';
import { downloadIcsEvent } from '../../utils/exports';
import { MOTION_EASE } from '../../utils/motion';

interface DigitalPassModalProps {
  registration: EventRegistration | null;
  onClose: () => void;
}

export const DigitalPassModal: React.FC<DigitalPassModalProps> = ({
  registration,
  onClose,
}) => {
  // Deterministic 9x9 QR-style matrix generated from registration ID + event ID
  const qrCells = useMemo(() => {
    if (!registration) return [];
    const seed = registration.id * 97 + registration.event * 31;
    const cells: boolean[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
        if (isCorner) {
          const inner =
            (r === 1 && c === 1) || (r === 1 && c === 7) || (r === 7 && c === 1);
          const border =
            r === 0 || r === 2 || c === 0 || c === 2 || c === 6 || c === 8 || r === 6 || r === 8;
          cells.push(inner || border);
        } else {
          cells.push(((seed + r * 13 + c * 17) % 5) < 2);
        }
      }
    }
    return cells;
  }, [registration]);

  return (
    <AnimatePresence>
      {registration && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#201A2C]/55 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-[28px] border border-[#7047EB]/25 bg-white shadow-[0_32px_90px_rgba(32,26,44,0.28)]"
          >
            {/* Top Ticket Header */}
            <div className="relative bg-gradient-to-br from-[#7047EB] to-[#45218F] p-6 text-white">
              <button
                onClick={onClose}
                aria-label="Close pass"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                <Ticket className="h-3.5 w-3.5" />
                Verified Society Gate Pass
              </div>
              <h2 className="mt-3 text-xl leading-snug font-bold">
                {registration.event_title}
              </h2>
              <p className="mt-1 text-xs text-[#F1ECFF]/85">
                {registration.event_category}
              </p>
            </div>

            {/* Ticket Tear Divider */}
            <div className="relative flex items-center justify-between bg-[#F8F6FC] px-6 py-2">
              <span className="-ml-9 h-6 w-6 rounded-full bg-[#201A2C]/55" />
              <div className="h-px flex-1 border-t-2 border-dashed border-[#7047EB]/25" />
              <span className="-mr-9 h-6 w-6 rounded-full bg-[#201A2C]/55" />
            </div>

            {/* Pass Body */}
            <div className="space-y-5 p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2 text-xs">
                  <div>
                    <p className="text-[11px] text-[#777180]">Resident</p>
                    <p className="font-bold text-[#201A2C]">{registration.resident_name}</p>
                    <p className="text-[11px] font-medium text-[#7047EB]">
                      {registration.apartment_unit || 'Society Member'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#777180]">Pass ID</p>
                    <p className="font-mono-tech font-bold text-[#201A2C]">
                      EVH-{String(registration.id).padStart(4, '0')}-{registration.event}
                    </p>
                  </div>
                </div>

                {/* Deterministic SVG QR Matrix */}
                <div className="rounded-2xl border border-[#7047EB]/20 bg-[#F8F6FC] p-3">
                  <svg viewBox="0 0 90 90" className="h-24 w-24" aria-label="Gate Pass QR">
                    {qrCells.map((filled, idx) => {
                      if (!filled) return null;
                      const x = (idx % 9) * 10;
                      const y = Math.floor(idx / 9) * 10;
                      return (
                        <rect
                          key={idx}
                          x={x + 1}
                          y={y + 1}
                          width={8}
                          height={8}
                          rx={2}
                          fill="#201A2C"
                        />
                      );
                    })}
                  </svg>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-[#201A2C]/8 bg-[#F8F6FC] p-4 text-xs text-[#201A2C]">
                <p className="flex items-center gap-2 font-medium">
                  <MapPin className="h-3.5 w-3.5 text-[#7047EB]" />
                  {registration.event_venue} · {registration.event_society}
                </p>
                <p className="flex items-center gap-2 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-[#7047EB]" />
                  {formatEventDateLabel(registration.event_date)} ·{' '}
                  {formatEventTimeRange(
                    registration.event_start_time,
                    registration.event_end_time
                  )}
                </p>
                <p className="flex items-center gap-2 text-[11px] text-[#777180]">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Show this pass at the society gate or pavilion check-in desk.
                </p>
              </div>

              <button
                onClick={() =>
                  downloadIcsEvent({
                    title: registration.event_title,
                    description: `Community EventHub session at ${registration.event_venue}, ${registration.event_society}`,
                    location: `${registration.event_venue}, ${registration.event_society}`,
                    date: registration.event_date,
                    startTime: registration.event_start_time,
                    endTime: registration.event_end_time,
                  })
                }
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F1ECFF] py-3 text-xs font-semibold text-[#45218F] transition hover:bg-[#7047EB] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Add to Calendar (.ics)
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
