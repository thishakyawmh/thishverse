"use client"

import { useState, useEffect, useCallback } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface AdSlotProps {
    slot: "below-title" | "mid-article" | "end-article" | "sidebar" | "bottom-sticky" | "popup"
    className?: string
}

export function AdSlot({ slot, className = "" }: AdSlotProps) {
    const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "true"

    if (!adsEnabled) {
        return null
    }

    // Different sizes for different placements
    const slotStyles: Record<string, string> = {
        "below-title": "min-h-[90px] md:min-h-[120px]",
        "mid-article": "min-h-[250px] md:min-h-[280px]",
        "end-article": "min-h-[250px] md:min-h-[280px]",
        sidebar: "min-h-[250px] lg:min-h-[600px]",
        "bottom-sticky": "min-h-[60px] sm:min-h-[90px]",
        popup: "min-h-[250px] w-[300px] sm:w-[336px]",
    }

    if (slot === "bottom-sticky") {
        return <StickyBottomAd className={className} styles={slotStyles[slot]} />
    }

    if (slot === "popup") {
        return <PopupAd className={className} styles={slotStyles[slot]} />
    }

    return (
        <div
            className={cn(
                "bg-muted/30 border border-dashed border-border rounded-lg",
                "flex items-center justify-center text-muted-foreground text-sm",
                slotStyles[slot],
                className
            )}
            data-ad-slot={slot}
            aria-label="Advertisement"
        >
            {/* 
        AdSense Integration:
        Replace this placeholder with your AdSense ad unit code.
        
        Example:
        <ins 
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
          data-ad-slot="XXXXXXXXXX"
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
        
        Then add the AdSense script to your layout:
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
          crossOrigin="anonymous"
        />
      */}
            <span className="opacity-50">Advertisement</span>
        </div>
    )
}

/** Sticky bottom banner ad - shows after scrolling and can be dismissed */
function StickyBottomAd({ className, styles }: { className: string; styles: string }) {
    const [visible, setVisible] = useState(false)
    const [dismissed, setDismissed] = useState(false)

    useEffect(() => {
        if (dismissed) return

        const handleScroll = () => {
            // Show after scrolling down 40% of the page
            const scrollPercent = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
            if (scrollPercent > 40) {
                setVisible(true)
            }
        }

        window.addEventListener("scroll", handleScroll, { passive: true })
        return () => window.removeEventListener("scroll", handleScroll)
    }, [dismissed])

    if (dismissed || !visible) return null

    return (
        <div
            className={cn(
                "fixed bottom-0 left-0 right-0 z-40",
                "bg-background/95 backdrop-blur-sm border-t shadow-lg",
                "flex items-center justify-center",
                "animate-in slide-in-from-bottom duration-300",
                "px-4 py-2",
                className
            )}
            data-ad-slot="bottom-sticky"
            aria-label="Advertisement"
        >
            <div className={cn(
                "bg-muted/30 border border-dashed border-border rounded-lg",
                "flex items-center justify-center text-muted-foreground text-sm",
                "flex-1 max-w-4xl",
                styles
            )}>
                <span className="opacity-50">Advertisement</span>
            </div>
            <Button
                variant="ghost"
                size="icon"
                onClick={() => setDismissed(true)}
                className="absolute top-1 right-1 h-7 w-7 rounded-full hover:bg-muted"
                aria-label="Dismiss ad"
            >
                <X className="h-3.5 w-3.5" />
            </Button>
        </div>
    )
}

/** Popup ad - shows after a delay and can be dismissed */
function PopupAd({ className, styles }: { className: string; styles: string }) {
    const [visible, setVisible] = useState(false)
    const [dismissed, setDismissed] = useState(false)

    const dismiss = useCallback(() => {
        setDismissed(true)
        setVisible(false)
    }, [])

    useEffect(() => {
        if (dismissed) return

        // Show popup ad after 45 seconds of reading
        const timer = setTimeout(() => {
            setVisible(true)
        }, 45000)

        return () => clearTimeout(timer)
    }, [dismissed])

    if (!visible) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={dismiss}
        >
            <div
                className={cn(
                    "relative bg-background rounded-2xl shadow-2xl border p-1",
                    "animate-in zoom-in-95 duration-300",
                    className
                )}
                onClick={(e) => e.stopPropagation()}
            >
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={dismiss}
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-background border shadow-md hover:bg-muted z-10"
                    aria-label="Close ad"
                >
                    <X className="h-4 w-4" />
                </Button>
                <div
                    className={cn(
                        "bg-muted/30 border border-dashed border-border rounded-xl",
                        "flex items-center justify-center text-muted-foreground text-sm",
                        styles
                    )}
                    data-ad-slot="popup"
                    aria-label="Advertisement"
                >
                    <span className="opacity-50">Advertisement</span>
                </div>
            </div>
        </div>
    )
}
