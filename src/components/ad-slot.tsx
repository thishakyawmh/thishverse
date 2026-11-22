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
 * - AdSense does not officially support the Sinhala language. To prevent "Unsupported language"
 *   policy violations, AdSense is automatically disabled on Sinhala ('si') routes.
 * - Ad units are constrained by min-height to reduce Cumulative Layout Shift (CLS).
 * - Safe pushing to `(window.adsbygoogle || []).push({})` prevents React double-invocation issues.
 * - Displays an intuitive placeholder when in development or unconfigured.
 */
export function AdSlot({
  slot,
  lang,
  adSlotId,
  format = "auto",
  responsive = true,
  className = "",
}: AdSlotProps) {
  const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "true"
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID
  const isPushed = useRef(false)

  // AdSense policy protection: Do not serve Google ads on unsupported languages like Sinhala ('si')
  const isUnsupportedLanguage = lang === "si"

  // Height / layout constraints to avoid Cumulative Layout Shift (CLS)
  const slotStyles: Record<string, string> = {
    "below-title": "min-h-[90px] md:min-h-[100px]",
    "mid-article": "min-h-[250px] md:min-h-[280px]",
    "end-article": "min-h-[250px] md:min-h-[280px]",
    sidebar: "min-h-[250px] lg:min-h-[600px]",
  }

  useEffect(() => {
    // Only push when AdSense script is enabled, configured, on supported language, and hasn't been pushed yet
    if (!adsEnabled || isUnsupportedLanguage || !clientId || !adSlotId || isPushed.current) return

    try {
      if (typeof window !== "undefined") {
        (window.adsbygoogle = window.adsbygoogle || []).push({})
        isPushed.current = true
      }
    } catch (err) {
      console.debug("AdSense push error (adblocker or duplicate call):", err)
    }
  }, [adsEnabled, isUnsupportedLanguage, clientId, adSlotId])

  if (!adsEnabled) {
    return null
  }

  // Prevent AdSense policy strikes on Sinhala content (unsupported by Google AdSense)
  if (isUnsupportedLanguage) {
    if (process.env.NODE_ENV === "development") {
      return (
        <div
          className={cn(
            "w-full my-4 bg-amber-500/10 border border-dashed border-amber-500/30 rounded-lg",
            "flex flex-col items-center justify-center p-3 text-muted-foreground text-xs select-none",
            className
          )}
        >
          <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
            AdSense Disabled on Sinhala Content
          </span>
          <span className="text-[10px] opacity-80">
            Google AdSense policy does not support Sinhala. Slot safely hidden on /si routes.
          </span>
        </div>
      )
    }
    return null
  }

  // Placeholder when not yet fully configured with a live slot ID or in local dev
  const isDevOrUnconfigured =
    !clientId ||
    clientId.includes("XXXXXXXXXXXXXXXX") ||
    !adSlotId ||
    process.env.NODE_ENV === "development"

  if (isDevOrUnconfigured) {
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
