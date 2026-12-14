"use client";

import type { ClickEventType } from "@/types/database";

export type TrackEventPayload = {
  eventType: ClickEventType;
  storeId?: string | null;
  productId?: string | null;
  districtId?: string | null;
  source?: string;
};

export function trackClickEvent(payload: TrackEventPayload): void {
  if (typeof window === "undefined") return;

  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/event", blob);
      return;
    }
  } catch {
    // Fallback ke fetch keepalive di bawah
  }

  void fetch("/api/analytics/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {
    // Analytics non-blocking: abaikan kegagalan jaringan
  });
}
