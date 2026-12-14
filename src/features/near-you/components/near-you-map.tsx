"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { NearbyStoreItem } from "@/features/near-you/types";

type NearYouMapProps = {
  center: { lat: number; lng: number };
  radiusKm: number;
  hasActiveRadius: boolean;
  stores: NearbyStoreItem[];
  selectedStoreId: string | null;
  onSelectStore: (storeId: string) => void;
};

function formatDistanceLabel(meters: number | null): string {
  if (meters === null) return "";
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createStoreMarkerIcon(isSelected: boolean): L.DivIcon {
  const fill = isSelected ? "#111827" : "#0F5132";
  const size = isSelected ? 34 : 28;
  return L.divIcon({
    className: "ghifar-store-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="#ffffff" stroke-width="1.8" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#ffffff"/></svg>`,
  });
}

function createCenterIcon(): L.DivIcon {
  return L.divIcon({
    className: "ghifar-user-pin",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:#111827;border:3px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div>`,
  });
}

export function NearYouMap({
  center,
  radiusKm,
  hasActiveRadius,
  stores,
  selectedStoreId,
  onSelectStore,
}: NearYouMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (hasActiveRadius) {
      L.circle([center.lat, center.lng], {
        radius: radiusKm * 1000,
        color: "#0F5132",
        fillColor: "#0F5132",
        fillOpacity: 0.08,
        weight: 1.5,
      }).addTo(group);

      L.marker([center.lat, center.lng], { icon: createCenterIcon() })
        .bindPopup("<strong>Titik Pencarian Anda</strong>")
        .addTo(group);
    }

    const boundsPoints: L.LatLngExpression[] = [[center.lat, center.lng]];

    for (const store of stores) {
      if (store.latitude === null || store.longitude === null) continue;
      const isSelected = store.storeId === selectedStoreId;
      const distanceText = formatDistanceLabel(store.distanceMeters);

      const popupHtml = `
        <div style="min-width:180px;font-family:system-ui,sans-serif;">
          <p style="margin:0;font-weight:700;font-size:14px;color:#111827;">${escapeHtml(store.storeName)}</p>
          <p style="margin:4px 0 0;font-size:12px;color:#4b5563;">${escapeHtml(store.addressLine)}</p>
          ${distanceText ? `<p style="margin:4px 0 0;font-size:12px;font-weight:600;color:#0F5132;">Jarak: ${escapeHtml(distanceText)}</p>` : ""}
          <div style="margin-top:8px;display:flex;gap:8px;">
            <a href="/toko/${encodeURIComponent(store.storeSlug)}" style="font-size:12px;font-weight:600;color:#0F5132;text-decoration:underline;">Buka Profil Toko</a>
          </div>
        </div>
      `;

      const marker = L.marker([store.latitude, store.longitude], {
        icon: createStoreMarkerIcon(isSelected),
      })
        .bindPopup(popupHtml)
        .on("click", () => onSelectStore(store.storeId))
        .addTo(group);

      if (isSelected) {
        marker.openPopup();
      }

      boundsPoints.push([store.latitude, store.longitude]);
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [40, 40],
        maxZoom: 14,
      });
    } else {
      const zoomLevel = radiusKm <= 2 ? 14 : radiusKm <= 6 ? 13 : radiusKm <= 15 ? 12 : 11;
      map.setView([center.lat, center.lng], zoomLevel);
    }
  }, [center, radiusKm, hasActiveRadius, stores, selectedStoreId, onSelectStore]);

  return (
    <div
      ref={containerRef}
      aria-label="Peta toko terdekat Ghifar Near You"
      className="h-[380px] w-full rounded-2xl border border-neutral-200 bg-neutral-100 sm:h-[460px]"
    />
  );
}
