import { useEffect, useRef } from 'react';

export interface MapMarker {
  id: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
}

interface MapViewProps {
  markers: MapMarker[];
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  heightClass?: string;
}

export function MapView({
  markers,
  centerLat,
  centerLng,
  zoom = 10,
  heightClass = 'h-72 md:h-full md:min-h-[28rem]',
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lat = centerLat ?? markers[0]?.lat ?? 39.8283;
  const lng = centerLng ?? markers[0]?.lng ?? -98.5795;
  const markersKey = JSON.stringify(markers);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let cancelled = false;
    let mapInstance: { remove: () => void } | null = null;

    void (async () => {
      const [{ Map, Marker, Popup, NavigationControl, LngLatBounds }] = await Promise.all([
        import('maplibre-gl'),
        import('maplibre-gl/dist/maplibre-gl.css'),
      ]);
      if (cancelled || !el) return;

      el.innerHTML = '';
      const map = new Map({
        container: el,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [lng, lat],
        zoom: markers.length ? zoom : 3.5,
      });
      mapInstance = map;
      map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

      const bounds = new LngLatBounds();
      for (const m of markers) {
        const popupContent = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = m.name;
        const br = document.createElement('br');
        const link = document.createElement('a');
        link.href = `/operator/${encodeURIComponent(m.slug)}`;
        link.textContent = `View ${m.name} profile`;
        popupContent.appendChild(title);
        popupContent.appendChild(br);
        popupContent.appendChild(link);

        const popup = new Popup({ offset: 16 }).setDOMContent(popupContent);
        new Marker({ color: '#ff4d00' })
          .setLngLat([m.lng, m.lat])
          .setPopup(popup)
          .addTo(map);
        bounds.extend([m.lng, m.lat]);
      }

      if (markers.length > 1) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 12 });
      }
    })();

    return () => {
      cancelled = true;
      mapInstance?.remove();
    };
  }, [lat, lng, zoom, markersKey]);

  return (
    <div ref={containerRef} className={['map-view card overflow-hidden', heightClass].join(' ')}>
      <div className="flex h-full items-center justify-center bg-charcoal-100 font-mono text-xs uppercase tracking-widest text-muted">
        Loading map…
      </div>
    </div>
  );
}
