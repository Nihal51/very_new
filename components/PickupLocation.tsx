'use client';

import { useEffect, useRef, useState } from 'react';
import type { Map as LeafletMap, Marker } from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { CheckIcon, MapPinIcon } from '@/components/icons';
import { Button } from '@/components/ui/Button';
import { rowStyles } from '@/components/ui/Row';
import { Spinner } from '@/components/ui/Spinner';
import type { bookingText } from '@/lib/booking-text';
import { CITY_CENTRES, toPickupGeo, type PickupGeo } from '@/lib/geo';

type Status = 'idle' | 'locating' | 'failed';

/**
 * The exact pickup spot, instead of a typed address. "Use my location" asks the
 * browser for GPS; the map (OpenStreetMap, no key, no bill) is offered only when
 * that did not work, or to check the spot, and he drags the pin to the exact
 * gate. The map's code loads only then.
 */
export function PickupLocation({
  city,
  value,
  onChange,
  text: t,
}: {
  city: string;
  value: PickupGeo | null;
  onChange: (g: PickupGeo | null) => void;
  text: (typeof bookingText)['en'];
}) {
  const [status, setStatus] = useState<Status>('idle');
  const [mapOpen, setMapOpen] = useState(false);

  function locate() {
    if (!navigator.geolocation) return setStatus('failed');
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const g = toPickupGeo(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
        setStatus(g ? 'idle' : 'failed');
        if (g) onChange(g);
      },
      () => setStatus('failed'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-1" aria-live="polite">
        {value ? (
          <p className="text-success flex min-h-14 items-center gap-1.5 pr-2 text-lg font-semibold">
            <span className="bg-success motion-safe:animate-tick flex size-5 items-center justify-center rounded-full text-white">
              <CheckIcon className="size-3.5" />
            </span>
            {t.located}
          </p>
        ) : (
          <button type="button" onClick={locate} disabled={status === 'locating'} className={rowStyles()}>
            {t.locate}
            {status === 'locating' ? <Spinner className="size-5" /> : <MapPinIcon className="size-5" aria-hidden="true" />}
          </button>
        )}
        {!mapOpen && (value || status === 'failed') && (
          <Button type="button" variant="ghost" size="sm" className="px-2.5!" onClick={() => setMapOpen(true)}>
            {value ? t.showMap : t.pin}
          </Button>
        )}
        {value && (
          <Button type="button" variant="ghost" size="sm" className="px-2.5!" onClick={() => onChange(null)}>
            {t.remove}
          </Button>
        )}
      </div>
      {status === 'failed' && !value && <p className="text-fg-muted text-sm">{t.noLocation}</p>}
      {mapOpen && <PinMap city={city} value={value} onChange={onChange} hint={t.dragPin} />}
    </div>
  );
}

/** The map with one draggable pin. Tapping the map moves the pin there too. */
function PinMap({ city, value, onChange, hint }: { city: string; value: PickupGeo | null; onChange: (g: PickupGeo | null) => void; hint: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  // Create the map once.
  useEffect(() => {
    let alive = true;
    void (async () => {
      const L = (await import('leaflet')).default;
      if (!alive || !box.current || map.current) return;
      const start = value ?? CITY_CENTRES[city] ?? CITY_CENTRES.Raipur!;
      const m = L.map(box.current, { zoomControl: true, attributionControl: true }).setView([start.lat, start.lng], value ? 17 : 13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      // A CSS pin: no marker images to bundle.
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:28px;height:28px;margin:-28px 0 0 -14px;border-radius:50% 50% 50% 0;background:#F59E0B;border:3px solid #141210;transform:rotate(-45deg)"></div>',
        iconSize: [0, 0],
      });
      const pin = L.marker([start.lat, start.lng], { draggable: true, icon, keyboard: true, title: 'Pickup spot' }).addTo(m);
      // A hand-placed pin has no GPS accuracy.
      const place = (lat: number, lng: number) => {
        const g = toPickupGeo(lat, lng);
        if (g) changeRef.current(g);
      };
      pin.on('dragend', () => {
        const p = pin.getLatLng();
        place(p.lat, p.lng);
      });
      m.on('click', (e) => {
        pin.setLatLng(e.latlng);
        place(e.latlng.lat, e.latlng.lng);
      });
      map.current = m;
      marker.current = pin;
    })();
    return () => {
      alive = false;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // Created once; later spots move the pin (below).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new GPS fix (or "remove") moves the pin.
  useEffect(() => {
    if (!map.current || !marker.current || !value) return;
    marker.current.setLatLng([value.lat, value.lng]);
    // Without the animation: he may go on to the next question at once, and the map is gone.
    map.current.setView([value.lat, value.lng], Math.max(map.current.getZoom(), 17), { animate: false });
  }, [value]);

  return (
    <div>
      <div ref={box} className="border-border isolate h-64 w-full overflow-hidden rounded-lg border" aria-label={hint} />
      <p className="text-fg-subtle mt-1 text-xs">{hint}</p>
    </div>
  );
}
