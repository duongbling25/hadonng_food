'use client';
import { useEffect, useRef, useState } from 'react';

interface Store {
  id: number; name: string; type: string; status: string;
  address: string; district: string; phone: string; hours: string;
  price: number; rating: number; reviews: number; notes: string;
  lat?: number; lng?: number; image_url?: string;
}

const CATEGORIES: Record<string, { icon: string; color: string }> = {
  'Phở': { icon: '🍜', color: '#f97316' },
  'Bún': { icon: '🍝', color: '#3b82f6' },
  'Cơm': { icon: '🍚', color: '#22c55e' },
  'Bánh mì / Bánh': { icon: '🥖', color: '#ec4899' },
  'Lẩu': { icon: '🫕', color: '#a855f7' },
  'Nướng / BBQ': { icon: '🍖', color: '#ef4444' },
  'Hải sản': { icon: '🦐', color: '#6366f1' },
  'Chay': { icon: '🥗', color: '#84cc16' },
  'Fast food': { icon: '🍔', color: '#eab308' },
  'Cà phê': { icon: '☕', color: '#d97706' },
  'Khác': { icon: '🍽️', color: '#64748b' },
};

export default function MapView({ stores, onEdit }: {
  stores: Store[];
  onEdit: (s: Store) => void;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [selected, setSelected] = useState<Store | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Init map
  useEffect(() => {
    let cancelled = false;

    const initMap = async () => {
      if (!mapRef.current || mapInstanceRef.current) return;

      const L = (await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');

      if (cancelled || !mapRef.current || mapInstanceRef.current) return;

      const map = L.map(mapRef.current, {
        center: [20.9712, 105.7801],
        zoom: 14,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;

      // ✅ Báo map đã sẵn sàng
      if (!cancelled) setMapReady(true);
    };

    initMap();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        setMapReady(false);
      }
    };
  }, []);

  // ✅ Chỉ render markers SAU KHI mapReady = true
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;

    const addMarkers = async () => {
      const L = (await import('leaflet')).default;
      const map = mapInstanceRef.current;
      if (!map) return;

      // Xóa markers cũ
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];

      const validStores = stores.filter(s => s.lat && s.lng);

      validStores.forEach(store => {
        const cat = CATEGORIES[store.type] || CATEGORIES['Khác'];
        const color = store.status === 'Đang mở' ? cat.color : '#94a3b8';
        const statusColor = store.status === 'Đang mở' ? '#16a34a' : store.status === 'Đóng cửa' ? '#dc2626' : '#d97706';

        const icon = L.divIcon({
          html: `<div style="width:40px;height:40px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-size:18px;">${cat.icon}</div>`,
          className: '',
          iconSize: [40, 40],
          iconAnchor: [20, 40],
          popupAnchor: [0, -44],
        });

        const marker = L.marker([store.lat!, store.lng!], { icon })
          .addTo(map)
          .bindPopup(`
            <div style="min-width:200px;font-family:sans-serif;padding:4px">
              <div style="font-size:15px;font-weight:700;margin-bottom:4px">${store.name}</div>
              <div style="font-size:12px;color:#64748b;margin-bottom:6px">${cat.icon} ${store.type}</div>
              <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px;background:${statusColor}22;color:${statusColor};display:inline-block;margin-bottom:8px">${store.status}</span>
              <div style="font-size:12px;color:#475569">📍 ${store.address}</div>
              ${store.hours ? `<div style="font-size:12px;color:#475569;margin-top:3px">🕐 ${store.hours}</div>` : ''}
              ${store.price ? `<div style="font-size:12px;color:#475569;margin-top:3px">💰 ~${store.price}k/người</div>` : ''}
              ${store.rating ? `<div style="font-size:12px;color:#f59e0b;margin-top:3px">★ ${store.rating} (${store.reviews} đánh giá)</div>` : ''}
            </div>
          `, { maxWidth: 260 });

        marker.on('click', () => setSelected(store));
        markersRef.current.push(marker);
      });
    };

    addMarkers();
  }, [stores, mapReady]);

  const flyTo = (store: Store) => {
    if (!mapInstanceRef.current || !store.lat || !store.lng) return;
    setSelected(store);
    mapInstanceRef.current.flyTo([store.lat, store.lng], 17, { duration: 1 });
    // Mở popup của marker tương ứng
    const idx = stores.filter(s => s.lat && s.lng).findIndex(s => s.id === store.id);
    if (idx >= 0 && markersRef.current[idx]) {
      setTimeout(() => markersRef.current[idx]?.openPopup(), 1100);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      {/* Map */}
      <div ref={mapRef} style={{ flex: 1, zIndex: 1 }} />

      {/* Side panel */}
      <div style={{ width: 300, background: 'white', borderLeft: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>🗺️ Bản đồ Hà Đông</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
            {mapReady ? `${stores.length} cửa hàng có tọa độ` : 'Đang tải bản đồ...'}
          </div>
        </div>

        {selected && (
          <div style={{ padding: '12px 16px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', marginBottom: 4 }}>📌 Đang xem</div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{selected.name}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, marginBottom: 8 }}>{selected.address}</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => onEdit(selected)} style={{ flex: 1, padding: '5px 0', borderRadius: 6, border: '1px solid #bfdbfe', background: 'white', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>✏️ Sửa</button>
              <button onClick={() => setSelected(null)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #e2e8f0', background: 'white', fontSize: 12, cursor: 'pointer' }}>✕</button>
            </div>
          </div>
        )}

        <div style={{ overflowY: 'auto', flex: 1, padding: '8px' }}>
          {stores.map(store => {
            const cat = CATEGORIES[store.type] || CATEGORIES['Khác'];
            const isSelected = selected?.id === store.id;
            return (
              <div key={store.id} onClick={() => flyTo(store)}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 8, cursor: 'pointer', marginBottom: 4, background: isSelected ? '#eff6ff' : 'transparent', border: `1px solid ${isSelected ? '#bfdbfe' : 'transparent'}`, transition: 'all 0.15s' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: store.status === 'Đang mở' ? cat.color : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>
                  {cat.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{store.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{store.type} · {store.district}</div>
                </div>
                {store.rating && store.rating > 0
                  ? <div style={{ fontSize: 11, color: '#f59e0b', fontWeight: 600, flexShrink: 0 }}>★{store.rating}</div>
                  : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}