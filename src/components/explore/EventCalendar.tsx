import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { CommunityEvent } from '../../types';
import { formatEventTimeRange } from '../../services/api';

interface EventCalendarProps {
  events: CommunityEvent[];
  onSelectEvent: (eventId: number) => void;
}

export const EventCalendar: React.FC<EventCalendarProps> = ({
  events,
  onSelectEvent,
}) => {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const now = new Date();
  const baseDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const monthName = baseDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventMap = new Map<string, CommunityEvent[]>();
  events.forEach((ev) => {
    const list = eventMap.get(ev.event_date) || [];
    list.push(ev);
    eventMap.set(ev.event_date, list);
  });

  const pad = (n: number) => String(n).padStart(2, '0');
  const activeDayEvents = selectedDay ? eventMap.get(selectedDay) || [] : [];

  return (
    <div className="glass-panel rounded-3xl bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="font-mono-tech text-[10px] font-semibold tracking-[0.2em] text-[#7047EB] uppercase">
            Schedule Matrix
          </p>
          <h3 className="font-display text-base font-bold text-[#211B2B]">
            {monthName}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMonthOffset((m) => m - 1)}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#7047EB]/20 text-[#777180] transition hover:border-[#7047EB] hover:text-[#45218F]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setMonthOffset((m) => m + 1)}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#7047EB]/20 text-[#777180] transition hover:border-[#7047EB] hover:text-[#45218F]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center font-mono-tech text-[10px] font-semibold text-[#777180]">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: firstDayWeekday }).map((_, idx) => (
          <div key={`empty-${idx}`} className="h-9" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const iso = `${year}-${pad(month + 1)}-${pad(dayNum)}`;
          const dayEvents = eventMap.get(iso) || [];
          const hasEvent = dayEvents.length > 0;
          const isSelected = selectedDay === iso;

          return (
            <button
              key={iso}
              onClick={() => setSelectedDay(isSelected ? null : iso)}
              className={`relative flex h-9 flex-col items-center justify-center rounded-xl text-xs transition ${
                isSelected
                  ? 'bg-[#7047EB] font-semibold text-white'
                  : hasEvent
                  ? 'border border-[#7047EB]/35 bg-[#EDE6FF]/75 font-semibold text-[#45218F] hover:bg-[#EDE6FF]'
                  : 'text-[#777180] hover:bg-[#F7F4FF]'
              }`}
            >
              <span>{dayNum}</span>
              {hasEvent && !isSelected && (
                <span className="mt-0.5 h-1 w-1 rounded-full bg-[#7047EB]" />
              )}
            </button>
          );
        })}
      </div>

      {selectedDay && (
        <div className="mt-4 border-t border-[#7047EB]/15 pt-3">
          <p className="font-mono-tech text-[10px] font-semibold text-[#777180] uppercase">
            Sessions on {selectedDay}
          </p>
          {activeDayEvents.length === 0 ? (
            <p className="mt-1.5 text-xs text-[#777180]">
              No workshops scheduled on this date.
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {activeDayEvents.map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => onSelectEvent(ev.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#7047EB]/15 bg-[#F7F4FF] px-3 py-2 text-left transition hover:border-[#7047EB]"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-semibold text-[#211B2B]">
                      {ev.title}
                    </p>
                    <p className="truncate text-[10px] text-[#777180]">
                      {formatEventTimeRange(ev.start_time, ev.end_time)} · {ev.venue_name}
                    </p>
                  </div>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#7047EB]" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
