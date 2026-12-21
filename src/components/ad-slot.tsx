"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[]
  }
}

interface AdSlotProps {
  slot: "below-title" | "mid-article" | "end-article" | "sidebar"
  lang?: string
  adSlotId?: string
  format?: "auto" | "fluid" | "rectangle" | "horizontal" | "vertical"
  responsive?: boolean
  className?: string
}

/**
 * AdSlot renders a Google AdSense ad unit.
 *
 * AdSense Guidelines & Policy compliance:
 * - Ad units are constrained by min-height to reduce Cumulative Layout Shift (CLS).
 * - Safe pushing to `(window.adsbygoogle || []).push({})` prevents React double-invocation issues.
 * - Displays an intuitive placeholder when in development or unconfigured.
 */
export function AdSlot({
  slot,
  adSlotId,
  format = "auto",
  responsive = true,
  className = "",
}: AdSlotProps) {
  const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "true"
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID
  const insRef = useRef<HTMLModElement | null>(null)

  // Height / layout constraints to avoid Cumulative Layout Shift (CLS)
  const slotStyles: Record<string, string> = {
    "below-title": "min-h-[90px] md:min-h-[100px]",
    "mid-article": "min-h-[250px] md:min-h-[280px]",
    "end-article": "min-h-[250px] md:min-h-[280px]",
    sidebar: "min-h-[250px] lg:min-h-[600px]",
  }

  useEffect(() => {
    // Only push in production when AdSense is enabled, configured, and this <ins> hasn't been pushed
    if (process.env.NODE_ENV === "development" || !adsEnabled || !clientId || !adSlotId) return
    const el = insRef.current
    if (!el || el.dataset.adPushed === "true" || el.getAttribute("data-adsbygoogle-status")) return

    try {
      if (typeof window !== "undefined") {
        el.dataset.adPushed = "true"
        ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      }
    } catch (err) {
      console.debug("AdSense push error (adblocker or duplicate call):", err)
    }
  }, [adsEnabled, clientId, adSlotId])

  if (!adsEnabled) {
    return null
  }

  const isConfigured =
    Boolean(clientId) &&
    !clientId?.includes("XXXXXXXXXXXXXXXX") &&
    Boolean(adSlotId)

  // In local development, show a layout preview placeholder
  if (process.env.NODE_ENV === "development") {
    return (
      <div
        className={cn(
          "w-full my-6 bg-muted/30 border border-dashed border-border rounded-lg",
          "flex flex-col items-center justify-center p-4 text-muted-foreground text-xs select-none",
          slotStyles[slot] || "min-h-[100px]",
          className
        )}
        data-ad-slot={slot}
        aria-label="Advertisement Placeholder"
      >
        <span className="font-semibold text-foreground/70 uppercase tracking-wider text-[11px] mb-1">
          Advertisement ({slot})
        </span>
        <span className="text-[10px] opacity-70">
          {!clientId || clientId.includes("XXXXXXXXXXXXXXXX")
            ? "Configure NEXT_PUBLIC_ADSENSE_CLIENT_ID in .env.local"
            : !adSlotId
            ? "Pass adSlotId prop to show custom Ad Unit, or enable Auto Ads"
            : "AdSense preview active in development"}
        </span>
      </div>
    )
  }

  // In production, hide unconfigured slots cleanly instead of showing empty placeholder boxes
  if (!isConfigured) {
    return null
  }

  return (
    <div
      className={cn(
        "w-full my-6 flex justify-center items-center overflow-hidden",
        slotStyles[slot] || "min-h-[100px]",
        className
      )}
      aria-label="Advertisement"
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block", width: "100%" }}
        data-ad-client={clientId}
        data-ad-slot={adSlotId}
        data-ad-format={format}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  )
}
