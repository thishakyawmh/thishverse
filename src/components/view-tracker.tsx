"use client"

import { useEffect } from "react"
import { v4 as uuidv4 } from "uuid"
import { supabase } from "@/lib/supabase/client"

const VISITOR_ID_KEY = "visitor_id"

function getVisitorId(): string {
    if (typeof window === "undefined") return ""

    let visitorId = localStorage.getItem(VISITOR_ID_KEY)

    if (!visitorId) {
        visitorId = uuidv4()
        localStorage.setItem(VISITOR_ID_KEY, visitorId)
    }

    return visitorId
}

interface ViewTrackerProps {
    postId: string
}

export function ViewTracker({ postId }: ViewTrackerProps) {
    useEffect(() => {
        const recordView = async () => {
            if (!supabase) return
            const visitorId = getVisitorId()
            if (!visitorId) return

            try {
                // Use shared supabase singleton
                await supabase.rpc("record_post_view", {
                    p_post_id: postId,
                    p_visitor_id: visitorId,
                })
            } catch (error) {
                console.error("Failed to record view:", error)
            }
        }

        // Delay view recording slightly to ensure real page loads
        const timeout = setTimeout(recordView, 1000)
        return () => clearTimeout(timeout)
    }, [postId])

    return null
}
