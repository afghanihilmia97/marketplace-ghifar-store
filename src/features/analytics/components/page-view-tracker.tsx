"use client";

import { useEffect, useRef } from "react";
import { trackClickEvent } from "@/features/analytics/client";

type PageViewTrackerProps = {
  eventType: "store_view" | "product_view";
  storeId: string;
  productId?: string | null;
  source?: string;
};

export function PageViewTracker({
  eventType,
  storeId,
  productId,
  source = "public_page",
}: PageViewTrackerProps) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (sentRef.current) return;
    sentRef.current = true;
    trackClickEvent({
      eventType,
      storeId,
      productId: productId ?? null,
      source,
    });
  }, [eventType, storeId, productId, source]);

  return null;
}
