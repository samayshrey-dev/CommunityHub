import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CommunityEvent } from '../../types';
import { formatEventDateLabel } from '../../services/api';

interface SocietyMapProps {
  events: CommunityEvent[];
  activeEventId?: number | null;
  onSelectEvent: (eventId: number) => void;
}

export const SocietyMap: React.FC<SocietyMapProps> = ({
  events,
  activeEventId,
  onSelectEvent,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapRef.current || instanceRef.current) return;

    const map = L.map(mapRef.current, {
      center: [12.958, 77.618],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    markersRef.current = L.layerGroup().addTo(map);
    instanceRef.current = map;

    return () => {
      map.remove();
      instanceRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = markersRef.current;
    const map = instanceRef.current;
    if (!group || !map) return;

    group.clearLayers();

    events.forEach((ev) => {
      const isActive = ev.id === activeEventId;
      const icon = L.divIcon({
        className: 'custom-event-pin',
        html: `<div style="
          width:${isActive ? '22px' : '16px'};
          height:${isActive ? '22px' : '16px'};
          border-radius:999px;
          background:${isActive ? '#45218F' : '#7047EB'};
          border:2.5px solid #FFFFFF;
          box-shadow:0 0 18px ${isActive ? 'rgba(69,33,143,0.65)' : 'rgba(112,71,235,0.55)'};
          transition:all 0.2s ease;
        "></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const marker = L.marker([Number(ev.latitude), Number(ev.longitude)], { icon });
      marker.bindPopup(
        `<div style="min-width:190px;padding:4px 2px;">
          <p style="font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:#7047EB;font-weight:700;margin:0 0 4px;">${ev.neighborhood}</p>
          <p style="font-weight:700;font-size:13px;margin:0 0 4px;color:#211B2B;">${ev.title}</p>
          <p style="font-size:11px;color:#777180;margin:0 0 8px;">${ev.society_name} · ${formatEventDateLabel(ev.event_date)}</p>
          <button id="popup-btn-${ev.id}" style="background:#7047EB;color:#fff;border:none;border-radius:999px;padding:5px 12px;font-size:11px;font-weight:600;cursor:pointer;">Inspect Session</button>
        </div>`
      );

      marker.on('popupopen', () => {
        const btn = document.getElementById(`popup-btn-${ev.id}`);
        if (btn) {
          btn.onclick = () => onSelectEvent(ev.id);
        }
      });

      marker.addTo(group);
    });
  }, [events, activeEventId, onSelectEvent]);

  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-[28px] border border-[#7047EB]/20 bg-[#F7F4FF] shadow-sm">
      <div ref={mapRef} className="h-full w-full" />
      <div className="glass-pill pointer-events-none absolute bottom-4 left-4 z-[400] rounded-full px-3.5 py-1.5 font-mono-tech text-[10px] font-semibold tracking-wider text-[#45218F]">
        {events.length} SOCIETY VENUES MAPPED
      </div>
    </div>
  );
};
